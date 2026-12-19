import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/auth";
import { allowRequest, hasStore, keepCopy, transact } from "@/lib/db";
import { afterMails, arrivalMails, callReminders, leadReminders, morningDigest } from "@/lib/db/rules";
import { mailConfigured, sendOutbox } from "@/lib/outbox";
import { enterRescued } from "@/lib/rescue";
import { syncAirbnb } from "@/lib/airbnb";

export const dynamic = "force-dynamic";

/**
 * Once a day (vercel.json), whether anyone visits or not: held places whose 24 hours are over go to
 * the next person waiting, what was kept during an outage is entered, Airbnb's calendars are read, the admin's morning mail, the notes before and after a weekend and the reminders (a video call today, a full weekend still without an instructor) are written, and the outbox
 * is sent, and today's copy of the data is kept. Every page view does the same when one is due, except these mails. With CRON_SECRET set, only Vercel's
 * scheduler may call it.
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
  // what was kept during an outage goes in first, with its e-mails, and is in the morning mail
  const rescued = await enterRescued();
  // Airbnb's calendars, whether anyone visits or not
  const airbnb = await syncAirbnb(true);
  // without a mailbox the morning mails would pile up and all arrive on the day it is set up
  const mailing = mailConfigured();
  const { digests, arrivals, afters, calls, leads } = await transact((db, now) =>
    mailing
      ? {
          digests: morningDigest(db, now),
          arrivals: arrivalMails(db, now),
          afters: afterMails(db, now),
          calls: callReminders(db, now),
          leads: leadReminders(db, now),
        }
      : { digests: 0, arrivals: 0, afters: 0, calls: 0, leads: 0 },
  );
  // the public pages are cached for a minute: show the freed places right away
  revalidatePath("/", "layout");
  const mail = await sendOutbox();
  const copied = await keepCopy().catch((error) => {
    console.error("[cron] copy", error);
    return false;
  });
  return NextResponse.json({ ok: true, rescued: rescued.entered, airbnb, digests, arrivals, afters, calls, leads, sent: mail.sent, failed: mail.failed, copied });
}
