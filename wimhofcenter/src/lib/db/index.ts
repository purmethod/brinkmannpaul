import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { after } from "next/server";
import { getDriver, readDoc, StoreBusyError, transactDoc } from "./store";
import { emptyDb, RuleError } from "./rules";
import type { Db } from "./types";

export { RuleError };

/** Is a store connected? Without one the public pages still show, empty. */
export const hasStore = () => getDriver() !== null;

/** The whole document, read once per request. Public pages never fail on a bad read: they show empty. */
export const getDb = cache(async (): Promise<Db> => {
  try {
    return await readDoc("db", emptyDb);
  } catch (error) {
    console.error("[db] read", error);
    return emptyDb();
  }
});

/** A copy a day, kept for 30 days, written after the response. */
let lastBackup = "";
function backupOnce(text: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (lastBackup === day) return;
  lastBackup = day;
  const d = getDriver();
  if (!d) return;
  const keep = () => d.keep(`db-${day}`, text, 30).catch((e) => console.error("[db] backup", e));
  try {
    after(keep);
  } catch {
    void keep();
  }
}

/**
 * Changes the document atomically, on its latest version. `change` may run more than once;
 * it must only touch the document. A RuleError inside stores nothing and reaches the caller.
 */
export function transact<T>(change: (db: Db, now: string) => T): Promise<T> {
  return transactDoc("db", emptyDb, (db: Db) => change(db, new Date().toISOString()), backupOnce);
}

/** The sentence for the person, or a plain one when something else went wrong. */
export function messageOf(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof RuleError || error instanceof StoreBusyError) return error.message;
  console.error(error);
  return fallback;
}

// ───────────── throttle

type Limits = Record<string, number[]>;

/** At most `limit` times in `minutes` for this key (an address, an IP). Only hashes are stored, in a document of their own. */
export async function allowRequest(key: string, limit: number, minutes: number): Promise<boolean> {
  if (!hasStore()) return true;
  const hash = createHash("sha256").update(key).digest("hex").slice(0, 32);
  try {
    return await transactDoc("limits", (): Limits => ({}), (doc: Limits) => {
      const now = Date.now();
      // forget everything older than a day
      for (const k of Object.keys(doc)) {
        doc[k] = doc[k].filter((t) => now - t < 24 * 3600_000);
        if (doc[k].length === 0) delete doc[k];
      }
      const recent = (doc[hash] ?? []).filter((t) => now - t < minutes * 60_000);
      if (recent.length >= limit) return false;
      doc[hash] = [...(doc[hash] ?? []), now];
      return true;
    });
  } catch (error) {
    console.error("[limits]", error);
    return true;
  }
}
