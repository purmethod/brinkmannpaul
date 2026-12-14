import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { recordPaid, recordReleased } from "@/lib/payments";
import { verifyStripeSignature, webhookSecret, type StripeSession } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/** The page that shows what a checkout was for. */
const pathOf = (session: StripeSession) => ({ weekend: "/me", stay: "/live" })[session.metadata?.kind ?? ""] ?? "/build";

/**
 * Stripe tells the house when a checkout is paid or has run out (optional: the thanks page and the
 * admin's check record payments too). Every step can run twice without harm.
 */
export async function POST(request: NextRequest) {
  const payload = await request.text();
  // read again at most every two seconds: a new "Connect Stripe" counts at once, a flood of forged
  // requests costs the database next to nothing
  const secret = (await webhookSecret(2000)) ?? "";
  if (!verifyStripeSignature(payload, request.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: StripeSession } };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }
  const session = event.data?.object;
  if (!session?.id) return NextResponse.json({ received: true });

  try {
    switch (event.type) {
      case "checkout.session.completed":
        if (await recordPaid(session)) revalidatePath(pathOf(session));
        break;
      case "checkout.session.async_payment_succeeded":
        if (await recordPaid({ ...session, payment_status: "paid" })) revalidatePath(pathOf(session));
        break;
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed":
        await recordReleased(session);
        revalidatePath(pathOf(session));
        break;
    }
  } catch (e) {
    console.error("[stripe webhook]", event.type, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "not processed" }, { status: 500 }); // Stripe tries again
  }
  return NextResponse.json({ received: true });
}
