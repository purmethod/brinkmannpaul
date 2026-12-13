import "server-only";
import { randomBytes } from "node:crypto";
import { BusyError, noteOutage, RuleError, transact } from "@/lib/db";
import { getDriver } from "@/lib/db/store";
import { addMessage, addPerson, normEmail, submitApplication } from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { noPassword } from "@/lib/password";

/**
 * Nobody who wants to come is lost: when the house's data cannot be reached (an outage, not a rule
 * that says no), a sign-up, an application or a message is kept in the file store, the person reads
 * that it is with us, and the daily run (or the admin, with one click) enters it later, with the
 * same e-mails as at once. What can no longer be entered becomes a message to the admin.
 */

export type RescueKind = "weekend" | "apply" | "message";
export type Rescued = { name: string; kind: RescueKind; fields: Record<string, string>; at: string };

const PREFIX = "inbox-";
const KEEP_DAYS = 30;
const MAX_FIELD = 5000;

/** Is this an error the rules gave (a refusal the person should read), not an outage? */
export const isRefusal = (error: unknown) => error instanceof RuleError;

/** Keeps the request; true when it is safe. */
export async function rescue(kind: RescueKind, fields: Record<string, string>, error: unknown): Promise<boolean> {
  console.error(`[rescue] ${kind} kept for later:`, error);
  noteOutage();
  const store = getDriver();
  if (!store) return false;
  // the limits on requests cannot be counted while the data is out: nothing larger than a form allows is kept
  if (Object.values(fields).some((v) => typeof v !== "string" || v.length > MAX_FIELD)) return false;
  const at = new Date().toISOString();
  const name = `${PREFIX}${at.replace(/[^0-9]/g, "")}-${randomBytes(4).toString("hex")}`;
  try {
    await store.keep(name, JSON.stringify({ kind, fields, at }), KEEP_DAYS);
    return true;
  } catch (e) {
    console.error("[rescue] could not keep it either", e);
    return false;
  }
}

/** What waits to be entered, oldest first. */
export async function rescuedWaiting(): Promise<Rescued[]> {
  const store = getDriver();
  if (!store) return [];
  const names = await store.listKept(PREFIX).catch(() => [] as string[]);
  const out: Rescued[] = [];
  for (const name of names) {
    const text = await store.readKept(name).catch(() => null);
    if (!text) continue;
    try {
      const { kind, fields, at } = JSON.parse(text) as Omit<Rescued, "name">;
      out.push({ name, kind, fields, at });
    } catch {
      console.error("[rescue] unreadable", name);
    }
  }
  return out;
}

const WHAT: Record<RescueKind, string> = { weekend: "weekend application", apply: "instructor application", message: "message" };

/**
 * Enters what waits, through the same rules as at once. A rule that says no now (a weekend gone by)
 * turns it into a message to the admin, so it is still seen. Stops at the first outage: it waits on.
 */
export async function enterRescued(): Promise<{ entered: number; waiting: number }> {
  const store = getDriver();
  const items = await rescuedWaiting();
  let entered = 0;
  for (const item of items) {
    const f = item.fields;
    try {
      await transact((db, now) => {
        // entered already (another server ran at the same time, or a drop failed): not twice
        const email = normEmail(f.email ?? "");
        if (item.kind === "message" && db.messages.some((m) => m.email === email && m.message === (f.message ?? "").trim())) return;
        if (item.kind === "apply" && db.applications.some((a) => a.email === email && a.created_at >= item.at)) return;
        try {
          if (item.kind === "weekend") {
            addPerson(db, { thursday: f.thursday, full_name: f.full_name, email: f.email }, noPassword(), todayIso(), now);
          } else if (item.kind === "apply") {
            submitApplication(
              db,
              {
                full_name: f.full_name,
                email: f.email,
                whm_certified: f.whm === "1",
                whm_retired: f.retired === "1",
                yoga_teacher: f.yoga === "1",
                profile_url: f.profile_url || null,
                instagram: f.instagram || null,
                referral_code: f.referral_code || null,
              },
              { passwordHash: noPassword() },
              now,
            );
          } else {
            addMessage(db, { full_name: f.full_name, email: f.email, message: f.message }, now);
          }
        } catch (error) {
          if (!(error instanceof RuleError)) throw error;
          // seen by the admin all the same, with what it was and why it could not be entered
          const detail = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
          addMessage(
            db,
            {
              full_name: f.full_name || "Someone",
              email: f.email,
              message: `A ${WHAT[item.kind]} from ${item.at.slice(0, 16).replace("T", " ")} UTC, kept during an outage, could not be entered: ${error.message}\n\n${detail}`.slice(0, 3000),
            },
            now,
          );
        }
      });
    } catch (error) {
      if (error instanceof RuleError) {
        // not even as a message (it cannot be, after the form's checks): logged, and not in the way of the rest
        console.error("[rescue] dropped, the rules refuse it:", item.name, error.message);
      } else {
        if (!(error instanceof BusyError)) console.error("[rescue] still out, it waits:", error);
        break;
      }
    }
    await store?.dropKept(item.name).catch((e) => console.error("[rescue] entered, but not dropped", item.name, e));
    entered++;
  }
  return { entered, waiting: items.length - entered };
}
