import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/stripe|favicon.ico|icon|media/|house/|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|mp4|webm)$).*)"],
};
