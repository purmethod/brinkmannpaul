import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { after } from "next/server";
import { getDriver } from "./store";
import { allow, BusyError, hasDatabase, loadDb, setImportSource, transact as transactPg } from "./pg";
import { RuleError } from "./rules";
import { emptyDb, holdsDue, sweepHolds } from "./rules";
import type { Db } from "./types";

export { RuleError };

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
 */
export async function readDbNow(): Promise<Db> {
  if (!hasDatabase()) return emptyDb();
  try {
    const db = await loadDb();
    if (!holdsDue(db, new Date().toISOString())) return db;
    await transact(() => null);
    void import("../outbox").then((m) => m.sendOutboxSoon()).catch(() => undefined);
    return await loadDb();
  } catch (error) {
    console.error("[db] read", error);
    return emptyDb();
  }
}

/** All of the house's data, read once per request. Public pages never fail on a bad read: they show empty. */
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
  return transactPg((db, now) => {
    sweepHolds(db, now);
    return change(db, now);
  }, backupOnce);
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
