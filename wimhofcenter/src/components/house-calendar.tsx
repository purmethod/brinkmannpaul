"use client";

import { useMemo, useState, type ReactNode } from "react";

export type CalendarDay = { day: string; state: "open" | "blocked" | "held" | "booked"; mine: boolean; label?: string | null };

const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

/**
 * The house, day by day. Tap a first and a last day to select a stretch.
 * `children` receives the selection and renders the actions (hold, create, block …).
 */
export function HouseCalendar({
  days,
  today,
  selectable = (d) => d.state === "open" && d.day > today,
  children,
}: {
  days: CalendarDay[];
  today: string;
  selectable?: (d: CalendarDay) => boolean;
  children?: (selection: { start: string; end: string; nights: number; days: number } | null, clear: () => void) => ReactNode;
}) {
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const byDay = useMemo(() => new Map(days.map((d) => [d.day, d])), [days]);

  const months = useMemo(() => {
    const groups = new Map<string, CalendarDay[]>();
    for (const d of days) {
      const key = d.day.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(d);
    }
    return [...groups.entries()];
  }, [days]);

  function rangeOk(a: string, b: string) {
    for (const d of days) if (d.day >= a && d.day <= b && !selectable(d)) return false;
    return true;
  }

  function pick(day: CalendarDay) {
    if (!selectable(day)) return;
    if (!start || (start && end)) {
      setStart(day.day);
      setEnd(null);
      return;
    }
    const [a, b] = day.day < start ? [day.day, start] : [start, day.day];
    if (rangeOk(a, b) && daysBetween(a, b) <= 13) {
      setStart(a);
      setEnd(b);
    } else {
      setStart(day.day);
      setEnd(null);
    }
  }

  const selEnd = end ?? start;
  const selection = start && selEnd ? { start, end: selEnd, days: daysBetween(start, selEnd) + 1, nights: daysBetween(start, selEnd) } : null;

  return (
    <div>
      <ul className="mb-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-mute">
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] border border-line bg-paper" /> Open</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-glacier/60" /> Requested</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-ink" /> Booked</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-[repeating-linear-gradient(135deg,rgb(10_10_10/0.25)_0_2px,transparent_2px_6px)]" /> Closed</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] ring-2 ring-glacier ring-offset-1" /> Yours</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] border border-ink bg-glacier" /> Selected</li>
      </ul>

      <div className="grid gap-12 md:grid-cols-2 xl:grid-cols-3">
        {months.map(([key, list]) => {
          const [y, m] = key.split("-").map(Number);
          const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
          return (
            <section key={key} aria-label={`${MONTHS[m - 1]} ${y}`}>
              <h3 className="mb-4 font-serif text-[1.6rem] leading-none">
                {MONTHS[m - 1]} <span className="text-mute">{y}</span>
              </h3>
              <div className="grid grid-cols-7 gap-1" role="grid">
                {WEEK.map((w) => (
                  <span key={w} className="eyebrow pb-1 text-center text-mute">{w}</span>
                ))}
                {Array.from({ length: lead }).map((_, i) => <span key={`lead-${i}`} />)}
                {list.map((d) => {
                  const inSel = selection && d.day >= selection.start && d.day <= selection.end;
                  const past = d.day <= today;
                  const can = selectable(d);
                  const tone =
                    d.state === "booked"
                      ? "bg-ink text-paper"
                      : d.state === "held"
                        ? "bg-glacier/60"
                        : d.state === "blocked"
                          ? "bg-[repeating-linear-gradient(135deg,rgb(10_10_10/0.16)_0_2px,transparent_2px_7px)] text-mute"
                          : "bg-paper";
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => pick(byDay.get(d.day)!)}
                      disabled={!can}
                      title={d.label ?? `${d.day} · ${d.state}`}
                      aria-pressed={Boolean(inSel)}
                      aria-label={`${d.day}, ${d.state}${d.mine ? ", yours" : ""}${d.label ? `, ${d.label}` : ""}`}
                      className={`meta relative flex aspect-square min-h-10 items-center justify-center rounded-[6px] border border-line text-[13px] transition-colors ${tone} ${
                        past ? "opacity-35" : ""
                      } ${d.mine ? "ring-2 ring-glacier ring-offset-1 ring-offset-paper" : ""} ${
                        inSel ? "!border-ink !bg-glacier !text-ink" : ""
                      } ${can ? "cursor-pointer hover:border-ink" : "cursor-default"}`}
                    >
                      {Number(d.day.slice(8))}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {children ? (
        <div className="sticky bottom-0 z-10 -mx-[var(--pad)] mt-10 border-t border-line bg-paper/95 px-[var(--pad)] py-5 backdrop-blur">
          {children(selection, () => {
            setStart(null);
            setEnd(null);
          })}
        </div>
      ) : null}
    </div>
  );
}
