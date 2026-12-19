import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { after } from "next/server";
import { getDriver } from "./store";
import { allow, BusyError, hasDatabase, loadDb, setImportSource, transact as transactPg } from "./pg";
import { RuleError } from "./rules";
import { smtpConfig } from "../smtp";
import { airbnbDue, emptyDb, holdsDue, mailsDue, pauseHolds, sweepHolds } from "./rules";
import type { Db, PayMode } from "./types";

export { BusyError, RuleError };

// an empty database takes over what the earlier document store held, once
setImportSource(async () => {
  const doc = await getDriver()?.read("db");
  if (!doc) return null;
  const db = JSON.parse(doc.text) as Db;
  return db.version === 1 && Array.isArray(db.users) ? db : null;
});

/** Is the database set up? Without one the public pages still show, empty. */
export const hasStore = () => hasDatabase();

// ───────────── while the database cannot be reached

/** The last data this instance read, or the daily copy: shown, read-only, while the database cannot be reached. */
let lastGood: { db: Db; at: string } | null = null;
/** After a failed read, pages use that copy for a short while instead of waiting on the database again. */
let downUntil = 0;
const DOWN_MS = 10_000;
/** An outage was seen here: once the database answers again, what was kept meanwhile is entered. */
let sawOutage = false;

/** Per request: the time of the copy this page shows, when it is not the live data. */
const shownCopy = cache(() => ({ at: null as string | null }));
/** When the page shows a copy (the database could not be reached): the copy's time; otherwise null. */
export const staleSince = () => shownCopy().at;

export function noteOutage() {
  sawOutage = true;
}

function recovered() {
  if (!sawOutage) return;
  sawOutage = false;
  const run = () =>
    import("../rescue")
      .then((m) => m.enterRescued())
      .then(({ entered }) => {
        if (entered) sendSoon();
      })
      .catch((error) => console.error("[rescue] after the outage", error));
  try {
    after(run);
  } catch {
    void run();
  }
}

/** The daily copy in the file store: today's or yesterday's. */
async function savedCopy(): Promise<{ db: Db; at: string } | null> {
  const store = getDriver();
  if (!store) return null;
  for (const back of [0, 1]) {
    const day = new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);
    const text = await store.readKept(`db-${day}`).catch(() => null);
    if (!text) continue;
    try {
      const db = JSON.parse(text) as Db;
      if (Array.isArray(db.users) && Array.isArray(db.retreats)) return { db, at: day };
    } catch {
      console.error("[db] unreadable copy", day);
    }
  }
  return null;
}

/**
 * Read now, not from this request's earlier read: after a change made while rendering. A held place
 * whose 24 hours are over goes to the next person first, so every page shows what is true now.
 *
 * A read that fails (after one more try on a fresh connection) shows the last good data instead: what
 * this instance read last, or the daily copy. The forms keep working (what they send is kept and
 * entered later, lib/rescue.ts). Without any copy it throws: a cached page then keeps its last good
 * version, and any other page shows the error page. Never an empty house, which would read as "no
 * weekends", a 404 for a real weekend, or a signed-in person sent to the login.
 */
export async function readDbNow(): Promise<Db> {
  if (!hasDatabase()) return emptyDb();
  let db: Db | null = null;
  let failure: unknown = null;
  // it did not answer a moment ago: the copy, without waiting on it again
  if (!lastGood || Date.now() >= downUntil) {
    try {
      db = await loadDb();
    } catch (error) {
      console.error("[db] read failed, showing the last good data:", error);
      failure = error;
      downUntil = Date.now() + DOWN_MS;
      sawOutage = true;
    }
  }
  if (!db) {
    const copy = lastGood ?? (await savedCopy());
    if (!copy) throw failure ?? new Error("The data cannot be reached.");
    lastGood = copy;
    shownCopy().at = copy.at;
    // a copy for this page only: nothing is swept or sent from it
    return structuredClone(copy.db);
  }
  lastGood = { db, at: new Date().toISOString() };
  recovered();
  const now = new Date().toISOString();
  // a mail that waits (or failed and may try again) goes out after this response, not only after the next form
  if (mailsDue(db, now)) sendSoon();
  // Airbnb's calendars, read again after this response when a quarter of an hour has passed
  if (airbnbDue(db, now) && Date.now() - lastAirbnb > 60_000) {
    lastAirbnb = Date.now();
    later(() => import("../airbnb").then((m) => m.syncAirbnb()).then(() => undefined));
  }
  if (!holdsRun() || !holdsDue(db, now)) return db;
  try {
    await transact(() => null);
    sendSoon();
    return await loadDb();
  } catch (error) {
    // the places move on with the next view
    console.error("[db] sweep", error);
    return db;
  }
}

let lastAirbnb = 0;

/** After this response (outside a request: now). */
function later(run: () => Promise<void>) {
  const safe = () => run().catch((error) => console.error("[db] later", error));
  try {
    after(safe);
  } catch {
    void safe();
  }
}

function sendSoon() {
  void import("../outbox").then((m) => m.sendOutboxSoon()).catch(() => undefined);
}

/** All of the house's data, read once per request. Without a database the pages show an empty house. */
export const getDb = cache(readDbNow);

/**
 * Today's copy from the live data, written by the daily run whether anything changed or not: what the
 * pages show if the database is ever out when a server starts.
 */
export async function keepCopy(): Promise<boolean> {
  const store = getDriver();
  if (!store || !hasDatabase()) return false;
  const day = new Date().toISOString().slice(0, 10);
  if (lastBackup === day) return false; // kept today already (by a change, or an earlier run)
  await store.keep(`db-${day}`, JSON.stringify(await loadDb()), 30);
  lastBackup = day;
  return true;
}

/** A copy a day in the private file store, kept for 30 days, written after the response. */
let lastBackup = "";
function backupOnce(db: Db) {
  const day = new Date().toISOString().slice(0, 10);
  if (lastBackup === day) return;
  lastBackup = day;
  const d = getDriver();
  if (!d) return;
  const keep = () => d.keep(`db-${day}`, JSON.stringify(db), 30).catch((e) => console.error("[db] backup", e));
  try {
    after(keep);
  } catch {
    void keep();
  }
}

/**
 * Changes the house's data atomically, one change at a time. `change` must only touch the data.
 * A RuleError inside stores nothing and reaches the caller.
 */
export function transact<T>(change: (db: Db, now: string) => T): Promise<T> {
  const run = holdsRun();
  return transactPg((db, now) => {
    if (run) sweepHolds(db, now);
    const out = change(db, now);
    if (!run) pauseHolds(db);
    return out;
  }, backupOnce).then((out) => {
    recovered();
    return out;
  });
}

/**
 * The 24 hours to pay run only once the house takes payments (STRIPE_SECRET_KEY) and sends mail
 * (SMTP_URL): nobody loses a place they had no way to pay for.
 */
export function holdsRun(): boolean {
  if (!process.env.STRIPE_SECRET_KEY) return false;
  try {
    return smtpConfig() !== null;
  } catch {
    return false;
  }
}

/** How a held place is paid right now (see PayMode). */
export function payMode(): PayMode {
  if (!process.env.STRIPE_SECRET_KEY) return "soon";
  return holdsRun() ? "timed" : "open";
}

/** The sentence for the person, or a plain one when something else went wrong. */
export function messageOf(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof RuleError || error instanceof BusyError) return error.message;
  console.error(error);
  return fallback;
}

/** At most `limit` times in `minutes` for this key (an address, an IP). Only hashes are stored. */
export async function allowRequest(key: string, limit: number, minutes: number): Promise<boolean> {
  if (!hasDatabase()) return true;
  const hash = createHash("sha256").update(key).digest("hex").slice(0, 32);
  try {
    return await allow(hash, limit, minutes);
  } catch (error) {
    console.error("[limits]", error);
    return true;
  }
}
