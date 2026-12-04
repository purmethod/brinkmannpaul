"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ScheduleEntry } from "@/lib/queries";

const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type Day = {
  day: string;
  state: "free" | "retreat" | "taken" | "closed";
  entry?: ScheduleEntry;
};

function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

function placesText(n: number | null | undefined) {
  if (n === null || n === undefined) return "";
  return n === 0 ? "full, waitlist open" : `${n} ${n === 1 ? "place" : "places"} left`;
}

/**
 * The house, month by month, for everyone: free days, public retreats (tap to open),
 * days taken by a group, days the house is closed.
 */
export function PublicCalendar({
  entries,
  from,
  to,
  today,
  initialMonths = 3,
}: {
  entries: ScheduleEntry[];
  from: string;
  to: string;
  today: string;
  initialMonths?: number;
}) {
  const [all, setAll] = useState(false);

  const months = useMemo(() => {
    const rank = { retreat: 3, closed: 2, reserved: 1 } as const;
    const byDay = new Map<string, ScheduleEntry>();
    for (const e of entries) {
      for (const d of eachDay(e.starts_on > from ? e.starts_on : from, e.ends_on < to ? e.ends_on : to)) {
        const current = byDay.get(d);
        if (!current || rank[e.kind] > rank[current.kind]) byDay.set(d, e);
      }
    }
    const groups = new Map<string, Day[]>();
    for (const day of eachDay(from, to)) {
      const e = byDay.get(day);
      const state: Day["state"] = !e ? "free" : e.kind === "retreat" ? "retreat" : e.kind === "closed" ? "closed" : "taken";
      const key = day.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push({ day, state, entry: e });
    }
    return [...groups.entries()];
  }, [entries, from, to]);

  const shown = all ? months : months.slice(0, initialMonths);

  return (
    <div>
      <ul className="mb-10 flex flex-wrap gap-x-7 gap-y-3 text-[13px] text-mute" aria-label="Legend">
        <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] border border-line bg-paper" /> Free</li>
        <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] bg-glacier" /> Retreat · tap to open</li>
        <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] bg-ink/15" /> Taken</li>
        <li className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-[4px] bg-[repeating-linear-gradient(135deg,rgb(10_10_10/0.25)_0_2px,transparent_2px_6px)]" /> Closed
        </li>
      </ul>

      <div className="grid gap-x-12 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(([key, days]) => {
          const [y, m] = key.split("-").map(Number);
          const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
          return (
            <section key={key} aria-label={`${MONTHS[m - 1]} ${y}`}>
              <h3 className="mb-4 font-serif text-[1.6rem] leading-none">
                {MONTHS[m - 1]} <span className="text-mute">{y}</span>
              </h3>
              <div className="grid grid-cols-7 gap-1">
                {WEEK.map((w) => (
                  <span key={w} aria-hidden="true" className="eyebrow pb-1 text-center text-mute">{w}</span>
                ))}
                {Array.from({ length: lead }).map((_, i) => <span key={`lead-${i}`} aria-hidden="true" />)}
                {days.map((d) => {
                  const past = d.day < today;
                  const n = Number(d.day.slice(8));
                  const base = `meta relative flex aspect-square min-h-10 items-center justify-center rounded-[6px] text-[13px] ${
                    past ? "opacity-30" : ""
                  } ${d.day === today ? "ring-1 ring-ink ring-offset-1 ring-offset-paper" : ""}`;
                  if (d.state === "retreat" && d.entry?.retreat_slug && !past) {
                    const label = `${d.day}: ${d.entry.retreat_title} with ${d.entry.instructor_name}, ${placesText(d.entry.places_left)}`;
                    return (
                      <Link
                        key={d.day}
                        href={`/retreats/${d.entry.retreat_slug}`}
                        title={`${d.entry.retreat_title} · ${d.entry.instructor_name}`}
                        aria-label={label}
                        className={`${base} bg-glacier text-ink transition-colors hover:bg-ink hover:text-paper`}
                      >
                        {n}
                      </Link>
                    );
                  }
                  const tone =
                    d.state === "retreat"
                      ? "bg-glacier/60"
                      : d.state === "taken"
                        ? "bg-ink/15 text-ink/70"
                        : d.state === "closed"
                          ? "bg-[repeating-linear-gradient(135deg,rgb(10_10_10/0.16)_0_2px,transparent_2px_7px)] text-mute"
                          : "border border-line bg-paper";
                  const word = d.state === "retreat" ? "retreat" : d.state;
                  return (
                    <span key={d.day} className={`${base} ${tone}`} aria-label={`${d.day}: ${word}`} title={word}>
                      {n}
                    </span>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {months.length > initialMonths ? (
        <div className="mt-12">
          <button type="button" className="btn btn-line btn-sm" onClick={() => setAll((v) => !v)} aria-expanded={all}>
            {all ? "Show fewer months" : "Show the whole year"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
