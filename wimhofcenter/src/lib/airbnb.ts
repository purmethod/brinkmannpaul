import "server-only";
import { revalidatePath } from "next/cache";
import { hasStore, transact } from "@/lib/db";
import { loadDb } from "@/lib/db/pg";
import { airbnbClosed, airbnbFailed, airbnbLinkOk, applyAirbnbCalendar, type AirbnbEvent } from "@/lib/db/rules";
import type { AirbnbCalendar, Db } from "@/lib/db/types";
import { houseDay } from "@/lib/day";
import { icsCalendar } from "@/lib/ics";
import { readCalendar } from "@/lib/ical-read";
import { siteUrl } from "@/lib/env";

/**
 * The weekend retreats on Airbnb (Paul, 15 Dec 2026). The house reads each listing's calendar on
 * Airbnb (when Airbnb fetches the house's calendar, on the pages every quarter of an hour, once a day
 * by the daily run, and when the admin asks) and gives Airbnb back the nights it may not sell.
 */

/** Locally, the end-to-end test serves its own "Airbnb" calendar: only from this origin, never in production on Vercel. */
export const testOrigin = () => (process.env.VERCEL ? null : process.env.AIRBNB_TEST_ORIGIN || null);

const MAX_BYTES = 2_000_000;

/** Airbnb's calendar as text. Follows a redirect only to another Airbnb calendar link. */
async function fetchCalendar(url: string): Promise<string> {
  let at = url;
  for (let hop = 0; hop < 4; hop++) {
    if (!airbnbLinkOk(at, testOrigin())) throw new Error("not an Airbnb calendar link");
    const res = await fetch(at, {
      redirect: "manual",
      cache: "no-store",
      headers: { accept: "text/calendar, text/plain;q=0.5" },
      signal: AbortSignal.timeout(8_000),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      at = new URL(res.headers.get("location")!, at).toString();
      continue;
    }
    if (!res.ok) throw new Error(`Airbnb answered ${res.status}`);
    const text = await res.text();
    if (text.length > MAX_BYTES) throw new Error("the calendar is too large");
    if (!text.includes("BEGIN:VCALENDAR")) throw new Error("this is no calendar");
    return text;
  }
  throw new Error("too many redirects");
}

async function readOne(cal: AirbnbCalendar): Promise<{ id: string; events: AirbnbEvent[] } | { id: string; error: string }> {
  try {
    const events = readCalendar(await fetchCalendar(cal.url))
      .filter((e) => e.booking)
      .map(({ uid, starts_on, ends_on }) => ({ uid, starts_on, ends_on }));
    return { id: cal.id, events };
  } catch (error) {
    return { id: cal.id, error: (error as Error).message || "could not be read" };
  }
}

/** Only one read at a time in this instance. */
let running: Promise<{ read: number; failed: number }> | null = null;

/** Reads the listings' calendars (those due, or all with `all`) and enters what changed. */
export function syncAirbnb(all = false): Promise<{ read: number; failed: number }> {
  if (!hasStore()) return Promise.resolve({ read: 0, failed: 0 });
  running ??= (async () => {
    try {
      const db = await loadDb();
      const now = new Date().toISOString();
      // a listing read in the last five minutes waits (unless the admin asks)
      const due = db.airbnb_calendars.filter((c) => all || !c.tried_at || Date.parse(now) - Date.parse(c.tried_at) > 5 * 60_000);
      if (!due.length) return { read: 0, failed: 0 };
      const results = await Promise.all(due.map(readOne));
      let changed = false;
      await transact((d, at) => {
        for (const r of results) {
          if ("error" in r) airbnbFailed(d, r.id, r.error, at);
          else {
            const out = applyAirbnbCalendar(d, r.id, r.events, at);
            if (out.added || out.removed) changed = true;
          }
        }
      });
      if (changed) {
        void import("./outbox").then((m) => m.sendOutboxSoon()).catch(() => undefined);
        try {
          revalidatePath("/", "layout");
        } catch {
          // read while a page renders: the pages catch up within their minute
        }
      }
      const failed = results.filter((r) => "error" in r).length;
      return { read: results.length - failed, failed };
    } catch (error) {
      console.error("[airbnb] read", error);
      return { read: 0, failed: 1 };
    } finally {
      running = null;
    }
  })();
  return running;
}

/** The house's link for one listing, to paste into Airbnb ("Import calendar"). */
export const houseCalendarUrl = (cal: Pick<AirbnbCalendar, "token">) => `${siteUrl()}/api/airbnb/${cal.token}.ics`;

/** The calendar Airbnb reads for one listing: every night it may not sell, as runs of closed days. */
export function houseCalendarFor(db: Db, cal: AirbnbCalendar, now = new Date().toISOString()): string {
  const today = houseDay(now);
  const closed = airbnbClosed(db, cal.id, today);
  return icsCalendar(
    closed.map((c) => ({
      uid: `${c.from}-${cal.token.slice(0, 8)}@wimhofcenter.com`,
      title: "Not available",
      days: { from: c.from, until: c.to },
    })),
    now,
  );
}
