import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, isLive, isLocale } from "@/i18n/locales";

export const dynamic = "force-dynamic";

/** Only a path on this site: never another host ("//evil.example", "/\evil.example"). */
function safePath(to: string | null): string {
  if (!to || !to.startsWith("/") || to.startsWith("//") || to.startsWith("/\\")) return "/";
  return to;
}

/**
 * The letters at the top: /lang/de?to=/retreats keeps the choice for a year and goes back where you were.
 * A plain link, so it works without JavaScript too.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const to = safePath(request.nextUrl.searchParams.get("to"));
  const response = NextResponse.redirect(new URL(to, request.nextUrl.origin), 303);
  if (isLocale(code) && isLive(code)) {
    response.cookies.set(LANG_COOKIE, code, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: request.nextUrl.protocol === "https:" });
  }
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
