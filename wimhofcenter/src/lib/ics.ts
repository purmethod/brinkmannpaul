/**
 * Calendar files (RFC 5545) for "Add to calendar": one event, nothing personal unless the person
 * asked for it while signed in.
 */
export type IcsEvent = {
  uid: string;
  title: string;
  /** an all-day event: first day and the day after the last (YYYY-MM-DD) */
  days?: { from: string; until: string };
  /** a timed event, in ISO */
  at?: { start: string; end: string };
  location?: string;
  description?: string;
  url?: string;
};

const escape = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const day = (d: string) => d.replace(/-/g, "");

/** Lines longer than 75 octets go on in the next line, after a space. */
function fold(line: string): string {
  const out: string[] = [];
  let current = "";
  for (const ch of line) {
    if (Buffer.byteLength(current + ch) > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
    }
    current += ch;
  }
  out.push(current);
  return out.join("\r\n ");
}

export function icsFile(e: IcsEvent, now = new Date().toISOString()): string {
  return icsCalendar([e], now);
}

/** A calendar of several events (the nights Airbnb may not sell, for one). */
export function icsCalendar(events: IcsEvent[], now = new Date().toISOString()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wim Hof Center//wimhofcenter.com//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events.flatMap((e) => eventLines(e, now)),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

function eventLines(e: IcsEvent, now: string): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${stamp(now)}`,
    ...(e.days ? [`DTSTART;VALUE=DATE:${day(e.days.from)}`, `DTEND;VALUE=DATE:${day(e.days.until)}`] : []),
    ...(e.at ? [`DTSTART:${stamp(e.at.start)}`, `DTEND:${stamp(e.at.end)}`] : []),
    `SUMMARY:${escape(e.title)}`,
    ...(e.location ? [`LOCATION:${escape(e.location)}`] : []),
    ...(e.description ? [`DESCRIPTION:${escape(e.description)}`] : []),
    ...(e.url ? [`URL:${e.url}`] : []),
    "END:VEVENT",
  ];
}

export function icsResponse(body: string, name: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
