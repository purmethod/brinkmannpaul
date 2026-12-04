import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { adminEmails } from "@/lib/auth";
import { safeNext } from "@/lib/login-link";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** The link from the e-mail lands here: verify the one-time token, set the session cookie, go on. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "magiclink") as EmailOtpType;
  const next = safeNext(searchParams.get("next"));

  if (tokenHash) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error && data.user) {
      // the house's own address becomes admin on first sign-in (ADMIN_EMAILS)
      const email = data.user.email?.toLowerCase();
      if (email && adminEmails().includes(email)) {
        await createAdminClient().from("profiles").update({ role: "admin" }).eq("id", data.user.id);
      }
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  return NextResponse.redirect(new URL(`/login?error=link&next=${encodeURIComponent(next)}`, request.url));
}
