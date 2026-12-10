import { NextResponse, type NextRequest } from "next/server";
import { safeNext, startSession } from "@/lib/auth";
import { readDbNow } from "@/lib/db";
import { userById } from "@/lib/db/rules";
import { tokenUser, verifyLink } from "@/lib/session";

export const dynamic = "force-dynamic";

/** The link from an e-mail: signs this device in and goes on (to the weekends, by default). */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("t");
  const next = safeNext(request.nextUrl.searchParams.get("next") ?? "/me");
  let db;
  try {
    db = await readDbNow();
  } catch {
    // the database did not answer: the link is still good, a moment later
    return NextResponse.redirect(new URL("/login?link=busy", request.url));
  }
  const user = userById(db, tokenUser(token));
  if (!user || !verifyLink(db.secret, token, user.password)) {
    return NextResponse.redirect(new URL("/login?link=old", request.url));
  }
  await startSession(db.secret, user);
  return NextResponse.redirect(new URL(next === "/account" ? "/me" : next, request.url));
}
