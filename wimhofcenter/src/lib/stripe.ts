import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/env";

/**
 * Stripe without the SDK: Checkout Sessions over the REST API and signed webhooks.
 * STRIPE_SECRET_KEY creates sessions; STRIPE_WEBHOOK_SECRET checks what Stripe sends back.
 * STRIPE_API_BASE points the tests at a stand-in for Stripe.
 */
export function stripeReady(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export type CheckoutKind = "support" | "plaque" | "weekend";

export type CheckoutInput = {
  kind: CheckoutKind;
  amountCents: number;
  name: string;
  description?: string;
  email?: string;
  reference: string;
  metadata?: Record<string, string>;
  /** Stripe allows 30 minutes to 24 hours; the place stays held a little longer than that. */
  expiresInMinutes?: number;
  /** the same key within 24 hours gives the same checkout back (default: kind and reference) */
  idempotencyKey?: string;
};

function encode(params: Record<string, string | number | undefined>): string {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") body.append(k, String(v));
  return body.toString();
}

export async function createCheckout(input: CheckoutInput): Promise<{ id: string; url: string }> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe is not configured");
  const base = (process.env.STRIPE_API_BASE ?? "https://api.stripe.com").replace(/\/$/, "");
  const site = siteUrl();

  const params: Record<string, string | number | undefined> = {
    mode: "payment",
    success_url:
      input.kind === "weekend"
        ? `${site}/me?paid=1&session_id={CHECKOUT_SESSION_ID}`
        : `${site}/build/thanks?for=${input.kind}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: input.kind === "weekend" ? `${site}/me` : `${site}/build#${input.kind === "plaque" ? "place" : "support"}`,
    "line_items[0][quantity]": 1,
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": input.amountCents,
    "line_items[0][price_data][product_data][name]": input.name,
    "line_items[0][price_data][product_data][description]": input.description,
    customer_email: input.email,
    client_reference_id: input.reference,
    "metadata[kind]": input.kind,
    "payment_intent_data[description]": input.name,
    "payment_intent_data[metadata][kind]": input.kind,
    expires_at: input.expiresInMinutes ? Math.floor(Date.now() / 1000) + input.expiresInMinutes * 60 : undefined,
  };
  for (const [k, v] of Object.entries(input.metadata ?? {})) {
    params[`metadata[${k}]`] = v;
    params[`payment_intent_data[metadata][${k}]`] = v;
  }

  const res = await fetch(`${base}/v1/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": input.idempotencyKey ?? `${input.kind}-${input.reference}`,
    },
    body: encode(params),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !json.id || !json.url) {
    throw new Error(`Stripe ${res.status}: ${json.error?.message ?? "no session"}`);
  }
  return { id: json.id, url: json.url };
}

/**
 * Checks the Stripe-Signature header: t=<unix time>,v1=<hex hmac of "t.payload">.
 * Old events (more than five minutes) are refused, so a captured request cannot be replayed.
 */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSeconds = 300): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!t || !/^\d+$/.test(t) || signatures.length === 0) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(t)) > toleranceSeconds) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"));
  return signatures.some((s) => {
    const given = Buffer.from(s);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

export type StripeSession = {
  id: string;
  amount_total: number | null;
  currency: string | null;
  payment_status: "paid" | "unpaid" | "no_payment_required";
  client_reference_id: string | null;
  metadata: Record<string, string> | null;
  customer_details?: { email?: string | null; name?: string | null } | null;
  customer_email?: string | null;
};

async function stripeGet<T>(path: string): Promise<T | null> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  const base = (process.env.STRIPE_API_BASE ?? "https://api.stripe.com").replace(/\/$/, "");
  const res = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${key}` }, cache: "no-store" });
  if (!res.ok) {
    console.error("[stripe]", res.status, path.split("?")[0]);
    return null;
  }
  return (await res.json()) as T;
}

/** One Checkout Session, asked from Stripe itself (so a return URL cannot be faked). */
export async function getCheckout(id: string): Promise<StripeSession | null> {
  if (!/^cs_[a-zA-Z0-9_]{10,200}$/.test(id)) return null;
  return stripeGet<StripeSession>(`/v1/checkout/sessions/${id}`);
}

/** The Checkout Sessions of the last `days` days, newest first (at most 100). */
export async function recentCheckouts(days = 7): Promise<StripeSession[]> {
  const since = Math.floor(Date.now() / 1000) - days * 86400;
  const list = await stripeGet<{ data: StripeSession[] }>(`/v1/checkout/sessions?limit=100&created[gte]=${since}`);
  return list?.data ?? [];
}
