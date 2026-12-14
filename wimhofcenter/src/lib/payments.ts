import "server-only";
import { transact } from "@/lib/db";
import { addContribution, markPlaquePaid, markRegistrationPaid, markStayPaid, releasePlaque, releaseStay } from "@/lib/db/rules";
import { sendOutboxSoon } from "@/lib/outbox";
import type { StripeSession } from "@/lib/stripe";

/**
 * What a paid Checkout Session means for the house. Called by the webhook, by the thanks page
 * (with the session asked from Stripe) and by the admin's check: each step happens once.
 * Returns true when something new was recorded.
 */
export async function recordPaid(session: StripeSession): Promise<boolean> {
  if (session.payment_status !== "paid") return false;
  const kind = session.metadata?.kind;
  const amount = session.amount_total ?? 0;

  if (kind === "support") {
    return transact((db, now) =>
      Boolean(
        addContribution(
          db,
          {
            stripe_session_id: session.id,
            amount_cents: amount,
            currency: (session.currency ?? "eur").toLowerCase(),
            email: session.customer_details?.email ?? session.customer_email ?? null,
            full_name: session.customer_details?.name ?? null,
          },
          now,
        ),
      ),
    );
  }

  if (kind === "weekend") {
    const registrationId = session.metadata?.registration_id ?? session.client_reference_id;
    if (!registrationId) return false;
    const recorded = await transact((db, now) => Boolean(markRegistrationPaid(db, registrationId, session.id, now)));
    if (recorded) sendOutboxSoon();
    return recorded;
  }

  if (kind === "stay") {
    const stayId = session.metadata?.stay_id ?? session.client_reference_id;
    if (!stayId) return false;
    const recorded = await transact((db, now) => Boolean(markStayPaid(db, stayId, session.id, amount, now)));
    if (recorded) sendOutboxSoon();
    return recorded;
  }

  if (kind === "plaque") {
    const plaqueId = session.metadata?.plaque_id ?? session.client_reference_id;
    if (!plaqueId) return false;
    return transact((db, now) => Boolean(markPlaquePaid(db, plaqueId, session.id, amount, now)));
  }
  return false;
}

/** The checkout ran out or failed: a held place is free again. */
export async function recordReleased(session: StripeSession): Promise<void> {
  if (session.metadata?.kind === "stay") {
    const stayId = session.metadata?.stay_id ?? session.client_reference_id;
    if (stayId) await transact((db, now) => releaseStay(db, stayId, now));
    return;
  }
  if (session.metadata?.kind !== "plaque") return;
  const plaqueId = session.metadata?.plaque_id ?? session.client_reference_id;
  if (!plaqueId) return;
  await transact((db, now) => releasePlaque(db, plaqueId, now));
}
