import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/auth";
import { allowRequest, hasStore, transact } from "@/lib/db";
import { sendOutbox } from "@/lib/outbox";

export const dynamic = "force-dynamic";

/**
 * Once a day (vercel.json), whether anyone visits or not: held places whose 24 hours are over go to
 * the next person waiting, and the outbox is sent. Every page view does the same when one is due.
 * With CRON_SECRET set, only Vercel's scheduler may call it.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!hasStore()) return NextResponse.json({ ok: true, store: false });
  // without a secret anyone may call it, but not often
  if (!secret && !(await allowRequest(`cron:${await clientIp()}`, 12, 60))) {
    return NextResponse.json({ error: "too many" }, { status: 429 });
  }
  await transact(() => null);
  // the public pages are cached for a minute: show the freed places right away
  revalidatePath("/", "layout");
  const mail = await sendOutbox();
  return NextResponse.json({ ok: true, sent: mail.sent, failed: mail.failed });
}
