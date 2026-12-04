import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/env";

/**
 * A one-time sign-in link for this e-mail, created on the server and sent by our own mail
 * (Resend) instead of Supabase's built-in mailer. Creates the account on first use.
 */
export async function createLoginLink(email: string, next = "/account", fullName?: string): Promise<string> {
  const admin = createAdminClient();
  const address = email.trim().toLowerCase();

  let { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: address });
  if (error && /not found|no user/i.test(error.message)) {
    const created = await admin.auth.admin.createUser({
      email: address,
      email_confirm: true,
      user_metadata: fullName ? { full_name: fullName } : undefined,
    });
    if (created.error) throw created.error;
    ({ data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: address }));
  }
  if (error || !data?.properties?.hashed_token) throw error ?? new Error("No login link.");

  const url = new URL("/auth/confirm", siteUrl());
  url.searchParams.set("token_hash", data.properties.hashed_token);
  // a first-time address comes back as "signup", a known one as "magiclink"
  url.searchParams.set("type", data.properties.verification_type ?? "magiclink");
  url.searchParams.set("next", safeNext(next));
  return url.toString();
}

/** Only same-site paths. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/account";
  return next;
}

/** At most 5 links per address in 15 minutes. */
export async function allowLoginRequest(email: string): Promise<boolean> {
  const admin = createAdminClient();
  const hash = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("login_requests")
    .select("id", { count: "exact", head: true })
    .eq("email_hash", hash)
    .gte("created_at", since);
  if ((count ?? 0) >= 5) return false;
  await admin.from("login_requests").insert({ email_hash: hash });
  return true;
}
