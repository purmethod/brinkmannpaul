import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/**
 * Service role: bypasses RLS. Only for the few things no user may do themselves:
 * storing an application from someone without an account, creating the account of an
 * approved instructor, signing login links, signing the admin's certificate links.
 * Every caller checks who is asking before using it.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.supabaseUrl || !key) {
    throw new Error("SUPABASE_SECRET_KEY is not set.");
  }
  return createClient<Database>(env.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
