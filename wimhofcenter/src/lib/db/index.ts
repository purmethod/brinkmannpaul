import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { after } from "next/server";
import { getDriver } from "./store";
import { allow, BusyError, hasDatabase, loadDb, setImportSource, transact as transactPg } from "./pg";
import { RuleError } from "./rules";
import { smtpConfig } from "../smtp";
import { emptyDb, holdsDue, mailsDue, pauseHolds, sweepHolds } from "./rules";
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

/**
 * Read now, not from this request's earlier read: after a change made while rendering. A held place
 * whose 24 hours are over goes to the next person first, so every page shows what is true now.
 *
 * A read that fails (after one more try on a fresh connection) throws: a cached page then keeps its
 * last good version, and any other page shows the error page. Never an empty house, which would read
 * as "no weekends", a 404 for a real weekend, or a signed-in person sent to the login.
 */
export async function readDbNow(): Promise<Db> {
  if (!hasDatabase()) return emptyDb();
  const db = await loadDb();
  const now = new Date().toISOString();
  // a mail that waits (or failed and may try again) goes out after this response, not only after the next form
  if (mailsDue(db, now)) sendSoon();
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

function sendSoon() {
  void import("../outbox").then((m) => m.sendOutboxSoon()).catch(() => undefined);
}

/** All of the house's data, read once per request. Without a database the pages show an empty house. */
export const getDb = cache(readDbNow);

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
  }, backupOnce);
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
