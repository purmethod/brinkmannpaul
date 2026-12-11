import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { recordPaid, recordReleased } from "@/lib/payments";
import { verifyStripeSignature, webhookSecret, type StripeSession } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * Stripe tells the house when a checkout is paid or has run out (optional: the thanks page and the
 * admin's check record payments too). Every step can run twice without harm.
 */
export async function POST(request: NextRequest) {
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  const signed = async (fresh: boolean) => verifyStripeSignature(payload, signature, (await webhookSecret(fresh)) ?? "");
  // a secret kept from before a new "Connect Stripe" is read again once
  if (!(await signed(false)) && !(await signed(true))) {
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
        if (await recordPaid(session)) revalidatePath(session.metadata?.kind === "weekend" ? "/me" : "/build");
        break;
      case "checkout.session.async_payment_succeeded":
        if (await recordPaid({ ...session, payment_status: "paid" })) revalidatePath(session.metadata?.kind === "weekend" ? "/me" : "/build");
        break;
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed":
        await recordReleased(session);
        revalidatePath("/build");
        break;
    }
  } catch (e) {
    console.error("[stripe webhook]", event.type, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "not processed" }, { status: 500 }); // Stripe tries again
  }
  return NextResponse.json({ received: true });
}
