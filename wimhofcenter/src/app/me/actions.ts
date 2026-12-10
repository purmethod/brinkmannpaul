"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getDb, messageOf, transact } from "@/lib/db";
import {
  attachRegistrationSession,
  canPay,
  cancelRegistration as cancelRule,
  updateMyDetails as updateDetailsRule,
  weekendLabel,
} from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { sendOutboxSoon } from "@/lib/outbox";
import { createCheckout, stripeReady } from "@/lib/stripe";

export async function cancelRegistration(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const id = String(formData.get("registration_id") ?? "");
  try {
    await transact((db, now) => cancelRule(db, id, { id: viewer.id, admin: false }, now));
  } catch (error) {
    messageOf(error);
    return;
  }
  sendOutboxSoon();
  revalidatePath("/me");
  revalidatePath("/retreats", "layout");
  revalidatePath("/");
  revalidatePath("/dashboard");
}

/** To Stripe, to pay the place of a weekend that takes place. */
export async function payForWeekend(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const id = String(formData.get("registration_id") ?? "");
  const db = await getDb();
  const g = db.registrations.find((x) => x.id === id && x.user_id === viewer.id);
  const r = g ? db.retreats.find((x) => x.id === g.retreat_id) : undefined;
  if (!g || !r || !canPay(db, g, todayIso())) redirect("/me");
  if (!stripeReady()) redirect("/me?pay=soon");

  let url: string;
  try {
    const session = await createCheckout({
      kind: "weekend",
      amountCents: r.price_cents,
      name: `Weekend retreat · ${weekendLabel(r.starts_on)}`,
      description: "Wim Hof Center, Śnieżka, Poland. Arrival Thursday, departure Sunday.",
      email: viewer.email,
      reference: g.id,
      metadata: { registration_id: g.id },
      idempotencyKey: `weekend-${g.id}-${r.price_cents}-${r.led_at ?? ""}`,
    });
    await transact((d, now) => attachRegistrationSession(d, g.id, session.id, now));
    url = session.url;
  } catch (error) {
    console.error("[pay]", error instanceof Error ? error.message : error);
    redirect("/me?pay=error");
  }
  redirect(url);
}

export async function updateMyDetails(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const fullName = String(formData.get("full_name") ?? "");
  const phone = String(formData.get("phone") ?? "");
  await transact((db, now) => updateDetailsRule(db, viewer.id, fullName, phone, now)).catch((e) => messageOf(e));
  revalidatePath("/me");
}
