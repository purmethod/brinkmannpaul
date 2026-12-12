import type { PayMode } from "@/lib/db/types";
import type { Messages } from "@/i18n/messages/en";

/** What someone whose place is held reads, while there is no deadline yet. */
export function heldText(mode: PayMode, p: Messages["pay"]): string {
  return mode === "open" ? p.heldOpen : mode === "timed" ? p.heldTimed : p.heldSoon;
}

/** What someone on the waitlist reads. */
export function waitText(mode: PayMode, p: Messages["pay"]): string {
  return mode === "timed" ? p.waitTimed : p.waitOther;
}
