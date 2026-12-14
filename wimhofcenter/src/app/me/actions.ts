"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getDb, messageOf, transact } from "@/lib/db";
import {
  attachRegistrationSession,
  canPay,
  cancelRegistration as cancelRule,
  confirmForPayment,
  moveRegistration as moveRule,
  setNewsletter,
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

/** Cannot come: a paid place moves to another weekend with a free place. */
export async function moveWeekend(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const id = String(formData.get("registration_id") ?? "");
  const thursday = String(formData.get("thursday") ?? "");
  let error: string | null = null;
  try {
    await transact((db, now) => moveRule(db, viewer.id, id, thursday, todayIso(), now));
  } catch (e) {
    error = messageOf(e);
  }
  sendOutboxSoon();
  revalidatePath("/me");
  revalidatePath("/retreats", "layout");
  revalidatePath("/");
  revalidatePath("/dashboard");
  redirect(error ? `/me?move=${encodeURIComponent(error)}` : "/me?moved=1");
}

/** To Stripe, to pay a held place. The checkout stays open as long as the place is held (at least 30 minutes). */
export async function payForWeekend(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const id = String(formData.get("registration_id") ?? "");
  const db = await getDb();
  const g = db.registrations.find((x) => x.id === id && x.user_id === viewer.id);
  const r = g ? db.retreats.find((x) => x.id === g.retreat_id) : undefined;
  if (!g || !r || !canPay(db, g, todayIso())) redirect("/me");
  if (!stripeReady()) redirect("/me?pay=soon");
  if (!g.health_confirmed || !g.waiver_accepted) {
    const health = formData.get("health") === "on";
    const waiver = formData.get("waiver") === "on";
    const ok = await transact((d, now) => confirmForPayment(d, viewer.id, g.id, health, waiver, now)).then(
      () => true,
      () => false,
    );
    if (!ok) redirect("/me?pay=confirm");
  }

  // Stripe keeps a checkout open 30 minutes to 24 hours; the hold covers it
  const left = Math.ceil((Date.parse(g.hold_until ?? "") - Date.now()) / 60_000);
  const minutes = Math.min(Math.max(Number.isFinite(left) ? left : 24 * 60, 31), 23 * 60 + 59);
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
      expiresInMinutes: minutes,
      idempotencyKey: `weekend-${g.id}-${r.price_cents}-${g.confirmed_at ?? ""}-${Math.floor(Date.now() / 1_800_000)}`,
    });
    const until = new Date(Date.now() + (minutes + 1) * 60_000).toISOString();
    await transact((d, now) => attachRegistrationSession(d, g.id, session.id, until, now));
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
  const newsletter = formData.get("newsletter") === "on";
  await transact((db, now) => {
    updateDetailsRule(db, viewer.id, fullName, phone, now);
    setNewsletter(db, viewer.id, newsletter, now);
  }).catch((e) => messageOf(e));
  revalidatePath("/me");
}
