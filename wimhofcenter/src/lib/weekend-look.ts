import type { WeekendView } from "@/lib/db/views";

/**
 * Where a weekend stands: free, full, booked (and, in waves, opens soon). A visitor sees free or
 * booked only: a full weekend reads as booked, and asking for a place there puts you on the list
 * for the next free one, out of sight.
 *
 * On its own here, without the site's words: the calendar runs in the browser, and whatever this file
 * imported would go to every visitor with it (once it was the texts of all eight languages, 95 KB).
 */
export type Look = "free" | "full" | "booked" | "soon";
export function look(w: WeekendView): Look {
  if (w.state === "booked" || w.state === "cancelled") return "booked";
  if (w.soon) return "soon";
  return w.left > 0 ? "free" : "full";
}
