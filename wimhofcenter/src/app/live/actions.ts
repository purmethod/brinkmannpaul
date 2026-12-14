"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { addMessage, attachStaySession, holdStay, isDay, normEmail, releaseStay, stayArrivals, stayWhen } from "@/lib/db/rules";
import { STAY_MONTH_CENTS, STAY_MONTHS_MAX } from "@/lib/db/types";
import { filledByBot } from "@/lib/honeypot";
import { sendOutboxSoon } from "@/lib/outbox";
import { isRefusal, rescue } from "@/lib/rescue";
import { createCheckout, stripeReady } from "@/lib/stripe";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const HOLD_MINUTES = 35; // the checkout itself closes after 31

/**
 * A spot in the house (Paul): name, e-mail, the day of arrival and how many months. The bed is held,
 * the guest pays on Stripe, and the stay is booked. While the house takes no payments yet, the same
 * form reaches the admin as a message, who answers by e-mail.
 */
export async function bookStay(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = viewer ? viewer.email : normEmail(String(formData.get("email") ?? ""));
  const startsOn = String(formData.get("starts_on") ?? "");
  const months = Number(formData.get("months"));
  const fields = { full_name: fullName, email, starts_on: startsOn, months: String(formData.get("months") ?? "") };
  const fail = (error: string): FormState => ({ error, fields });

  if (filledByBot(formData)) return { ok: true }; // a bot filled the hidden field
  if (fullName.length < 2 || fullName.length > 120) return fail("Please enter your name.");
  if (!EMAIL.test(email) || email.length > 200) return fail("Please enter a valid e-mail address.");
  const { first, last } = stayArrivals(new Date().toISOString());
  if (!isDay(startsOn) || startsOn < first || startsOn > last) return fail("Please choose the day you arrive.");
  if (!Number.isInteger(months) || months < 1 || months > STAY_MONTHS_MAX) return fail("Please choose how long you stay.");
  if (!hasStore()) return fail("Messages open soon.");
  if (!(await allowRequest(`stay:${email}`, 5, 60)) || !(await allowRequest(`stay-ip:${await clientIp()}`, 15, 60))) {
    return fail("Too many attempts. Please try again in an hour.");
  }

  // no payments yet: the request reaches the house
  if (!stripeReady()) {
    const price = `€${((months * STAY_MONTH_CENTS) / 100).toLocaleString("en-GB")}`;
    const f = { full_name: fullName, email, message: `Wants to live in the house: ${stayWhen(startsOn, months)}, ${price}. Payment online is not open yet: please write to them.` };
    try {
      await transact((db, now) => addMessage(db, f, now));
    } catch (error) {
      if (!isRefusal(error) && (await rescue("message", f, error))) return { ok: true };
      return fail(messageOf(error));
    }
    sendOutboxSoon();
    return { ok: true };
  }

  let hold;
  try {
    hold = await transact((db, now) => holdStay(db, { full_name: fullName, email, starts_on: startsOn, months }, now, HOLD_MINUTES));
  } catch (error) {
    return fail(messageOf(error));
  }
  if (hold.outcome === "full" || !hold.stay) return fail("The house is full on some of these nights. Please choose another day.");
  const stay = hold.stay;

  let url: string;
  try {
    const session = await createCheckout({
      kind: "stay",
      amountCents: stay.amount_cents,
      name: `Live in Wim Hof's house · ${months} month${months === 1 ? "" : "s"}`,
      description: `A spot in Wim Hof's original house, ${stayWhen(startsOn, months).replace(/ \(.*\)$/, "")}.`,
      email,
      reference: stay.id,
      metadata: { stay_id: stay.id, starts_on: stay.starts_on, ends_on: stay.ends_on },
      expiresInMinutes: 31,
    });
    await transact((db, now) => attachStaySession(db, stay.id, session.id, now));
    url = session.url;
    revalidatePath("/admin/stays");
  } catch (e) {
    console.error("[stay] checkout", e instanceof Error ? e.message : e);
    await transact((db, now) => releaseStay(db, stay.id, now)).catch(() => undefined);
    return fail("The payment page could not open. Please try again.");
  }
  redirect(url);
}
