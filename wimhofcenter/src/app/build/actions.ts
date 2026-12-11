"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { INSCRIPTION_MAX } from "@/content/build";
import { clientIp } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { addIdea, attachPlaqueSession, releasePlaque, reservePlaque } from "@/lib/db/rules";
import { createCheckout, stripeReady } from "@/lib/stripe";
import { filledByBot } from "@/lib/honeypot";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const HOLD_MINUTES = 35; // the checkout itself closes after 31

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

/** An idea for the house: stored for the admin, who reads it in the build overview. */
export async function sendIdea(_: FormState, formData: FormData): Promise<FormState> {
  const f = {
    full_name: text(formData, "full_name"),
    email: text(formData, "email").toLowerCase(),
    idea: text(formData, "idea"),
    link: text(formData, "link"),
  };
  const fail = (error: string): FormState => ({ error, fields: f });

  if (filledByBot(formData)) return { ok: true }; // a bot filled the hidden field
  if (f.full_name.length < 2 || f.full_name.length > 120) return fail("Please enter your name.");
  if (!EMAIL.test(f.email) || f.email.length > 200) return fail("Please enter a valid e-mail address.");
  if (f.idea.length < 10) return fail("Tell us a little more: ten characters at least.");
  if (f.idea.length > 2000) return fail("Your idea can be 2000 characters at most.");
  if (f.link && !/^https?:\/\/\S+\.\S+/.test(f.link)) return fail("A link starts with https://");
  if (f.link.length > 500) return fail("Please shorten the link.");
  if (!hasStore()) return fail("Ideas open soon. Until then, write to us on the contact page.");

  const ip = await clientIp();
  if (!(await allowRequest(`idea:${f.email}`, 3, 60)) || !(await allowRequest(`idea-ip:${ip}`, 10, 60))) {
    return fail("Thank you, that is plenty for now. Please try again in an hour.");
  }

  try {
    await transact((db, now) => addIdea(db, { full_name: f.full_name, email: f.email, idea: f.idea, link: f.link || null }, now));
  } catch (error) {
    return fail(messageOf(error));
  }
  return { ok: true, message: "idea" };
}

/** Support of any amount: straight to Stripe Checkout. */
export async function supportBuild(_: FormState, formData: FormData): Promise<FormState> {
  const choice = text(formData, "amount");
  const custom = text(formData, "custom").replace(/[€\s.]/g, "").replace(",", ".");
  const euros = choice === "other" ? Number(custom) : Number(choice);
  const fields = { amount: choice, custom };

  if (!Number.isFinite(euros) || !Number.isInteger(euros)) return { error: "Please choose an amount in whole euros.", fields };
  if (euros < 5) return { error: "Support starts at €5.", fields };
  if (euros > 10000) return { error: "For more than €10,000, please write to us on the contact page.", fields };
  if (!stripeReady()) return { error: "Online support opens soon. Until then, write to us on the contact page.", fields };
  if (!(await allowRequest(`support-ip:${await clientIp()}`, 20, 60))) {
    return { error: "Too many attempts. Please try again in an hour.", fields };
  }

  let url: string;
  try {
    const session = await createCheckout({
      kind: "support",
      amountCents: euros * 100,
      name: "Support · Wim Hof Center",
      description: "Support for building the house. Not a tax-deductible donation.",
      reference: crypto.randomUUID(),
    });
    url = session.url;
  } catch (e) {
    console.error("[support]", e instanceof Error ? e.message : e);
    return { error: "The payment page could not open. Please try again.", fields };
  }
  redirect(url);
}

/** A place on the house: hold it, then pay for it on Stripe. Unpaid, the place is free again after 35 minutes. */
export async function reservePlace(_: FormState, formData: FormData): Promise<FormState> {
  const f = {
    spot: text(formData, "spot"),
    inscription: text(formData, "inscription").replace(/\s+/g, " "),
    full_name: text(formData, "full_name"),
    email: text(formData, "email").toLowerCase(),
    note: text(formData, "note"),
  };
  const fail = (error: string): FormState => ({ error, fields: f });

  if (filledByBot(formData)) return { ok: true };
  if (!f.spot) return fail("Please choose where your plaque goes.");
  if (f.inscription.length < 1) return fail("Please write the text for your plaque.");
  if (f.inscription.length > INSCRIPTION_MAX) return fail(`The text can be ${INSCRIPTION_MAX} characters at most.`);
  if (f.full_name.length < 2 || f.full_name.length > 120) return fail("Please enter your full name.");
  if (!EMAIL.test(f.email) || f.email.length > 200) return fail("Please enter a valid e-mail address.");
  if (f.note.length > 1000) return fail("Your note can be 1000 characters at most.");
  if (formData.get("review") !== "on") return fail("Please confirm that we read the text before it is made.");
  if (!hasStore() || !stripeReady()) return fail("Places on the house open soon. Until then, write to us on the contact page.");

  const ip = await clientIp();
  if (!(await allowRequest(`place:${f.email}`, 5, 60)) || !(await allowRequest(`place-ip:${ip}`, 15, 60))) {
    return fail("Too many attempts. Please try again in an hour.");
  }

  let hold;
  try {
    hold = await transact((db, now) =>
      reservePlaque(db, { spot: f.spot, full_name: f.full_name, email: f.email, inscription: f.inscription, note: f.note || null }, now, HOLD_MINUTES),
    );
  } catch (error) {
    return fail(messageOf(error));
  }
  if (hold.outcome === "unknown") return fail("Please choose where your plaque goes.");
  if (hold.outcome === "full" || !hold.plaque) return fail(`${hold.label ?? "This spot"} is complete. Please choose another place.`);
  const plaque = hold.plaque;

  let url: string;
  try {
    const session = await createCheckout({
      kind: "plaque",
      amountCents: plaque.amount_cents,
      name: `A place on the house · ${hold.label}`,
      description: `Wooden plaque: “${f.inscription}”. The text is read before it is made.`,
      email: f.email,
      reference: plaque.id,
      metadata: { plaque_id: plaque.id, spot: f.spot },
      expiresInMinutes: 31,
    });
    await transact((db, now) => attachPlaqueSession(db, plaque.id, session.id, now));
    url = session.url;
    revalidatePath("/build"); // one place fewer while the checkout runs
  } catch (e) {
    console.error("[place] checkout", e instanceof Error ? e.message : e);
    await transact((db, now) => releasePlaque(db, plaque.id, now)).catch(() => undefined);
    return fail("The payment page could not open. Please try again.");
  }
  redirect(url);
}
