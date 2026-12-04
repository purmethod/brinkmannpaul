import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { adminEmails } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { verifyStripeSignature, type StripeSession } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Stripe tells the house when a checkout is paid or has run out.
 * Paid support is recorded once; a paid place on the house is marked paid and its text goes to review;
 * a checkout that ran out gives its place back. Every step can run twice without harm.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  const payload = await request.text();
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
        if (session.payment_status === "paid") await paid(session);
        break;
      case "checkout.session.async_payment_succeeded":
        await paid(session);
        break;
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed":
        await released(session);
        break;
    }
  } catch (e) {
    console.error("[stripe webhook]", event.type, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "not processed" }, { status: 500 }); // Stripe tries again
  }
  return NextResponse.json({ received: true });
}

async function paid(session: StripeSession) {
  const admin = createAdminClient();
  const kind = session.metadata?.kind;
  const email = session.customer_details?.email ?? session.customer_email ?? null;
  const name = session.customer_details?.name ?? null;
  const amount = session.amount_total ?? 0;
  const currency = (session.currency ?? "eur").toUpperCase();

  if (kind === "support") {
    const { data, error } = await admin
      .from("contributions")
      .upsert(
        { stripe_session_id: session.id, amount_cents: amount, currency: currency.toLowerCase(), email, full_name: name },
        { onConflict: "stripe_session_id", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) return; // already recorded
    await Promise.all([
      email
        ? sendMail({
            to: email,
            subject: "Thank you · Wim Hof Center",
            heading: "Thank you.",
            paragraphs: [
              `${name ? `${name.split(" ")[0]}, your` : "Your"} support of ${formatPrice(amount, currency)} has arrived. It goes into building the house.`,
              "We will share how the house grows, step by step.",
            ],
          })
        : Promise.resolve(false),
      sendMail({
        to: adminEmails(),
        subject: `Support · ${formatPrice(amount, currency)}${name ? ` · ${name}` : ""}`,
        heading: "Someone supports the build.",
        paragraphs: [`${name ?? "Someone"}${email ? ` (${email})` : ""} gave ${formatPrice(amount, currency)}.`],
        cta: { label: "Open the build", url: `${siteUrl()}/admin/build` },
      }),
    ]);
    return;
  }

  if (kind === "plaque") {
    const plaqueId = session.metadata?.plaque_id ?? session.client_reference_id;
    if (!plaqueId) return;
    const { data, error } = await admin
      .from("plaques")
      .update({ status: "paid", paid_at: new Date().toISOString(), stripe_session_id: session.id, amount_cents: amount || undefined })
      .eq("id", plaqueId)
      .in("status", ["held", "expired"])
      .select("id, full_name, email, inscription, spot, spot_info:plaque_spots(label)")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return; // already paid
    revalidatePath("/build");
    const where = data.spot_info?.label ?? data.spot;
    await Promise.all([
      sendMail({
        to: data.email,
        subject: "Your place on the house · Wim Hof Center",
        heading: "Your place is yours.",
        paragraphs: [
          `${data.full_name.split(" ")[0]}, thank you. Your place at ${where.toLowerCase()} is paid and held for you.`,
          `Your text: “${data.inscription}”.`,
          "We read every text before it is made in wood, and write to you when your plaque is on the house.",
        ],
      }),
      sendMail({
        to: adminEmails(),
        subject: `A place on the house · ${where} · ${formatPrice(amount, currency)}`,
        heading: "A place on the house is paid.",
        paragraphs: [
          `${data.full_name} (${data.email}) for ${where.toLowerCase()}.`,
          `Text: “${data.inscription}”. Accept it, or write to them, in the build overview.`,
        ],
        cta: { label: "Review the text", url: `${siteUrl()}/admin/build` },
      }),
    ]);
  }
}

async function released(session: StripeSession) {
  if (session.metadata?.kind !== "plaque") return;
  const plaqueId = session.metadata?.plaque_id ?? session.client_reference_id;
  if (!plaqueId) return;
  const { error } = await createAdminClient()
    .from("plaques")
    .update({ status: "expired" })
    .eq("id", plaqueId)
    .eq("status", "held");
  if (error) throw new Error(error.message);
  revalidatePath("/build");
}
