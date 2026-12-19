/**
 * Reads a calendar file (RFC 5545) as Airbnb gives it: its events with their days. A booking reads
 * "Reserved" (with a link to the reservation); days the host closed read "Not available" and are no
 * booking. Only the days and the event's id are kept: never a name, a phone number or a code.
 */
export type ReadEvent = { uid: string; starts_on: string; ends_on: string; booking: boolean };

const asDay = (v: string | undefined): string | null => {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec((v ?? "").trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
};

function nextDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

export function readCalendar(text: string): ReadEvent[] {
  // a long line goes on in the next one after a space or a tab
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const out: ReadEvent[] = [];
  let e: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      e = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (e) {
        const start = asDay(e.DTSTART);
        const end = asDay(e.DTEND) ?? (start ? nextDay(start) : null);
        const summary = e.SUMMARY ?? "";
        const description = e.DESCRIPTION ?? "";
        if (start && end && e.UID) {
          out.push({
            uid: e.UID.trim(),
            starts_on: start,
            ends_on: end,
            booking: !/not available|blocked/i.test(summary) && (/reserved/i.test(summary) || /reservations\/details/i.test(description)),
          });
        }
      }
      e = null;
      continue;
    }
    if (!e) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    // "DTSTART;VALUE=DATE:20270401": the name before any parameters
    const name = line.slice(0, colon).split(";")[0].toUpperCase();
    if (!(name in e)) e[name] = line.slice(colon + 1);
  }
  return out;
}
