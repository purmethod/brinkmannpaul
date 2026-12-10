"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import type { WeekendView } from "@/lib/queries";
import { look, type Look } from "@/components/weekends";

const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Monday 0 … Sunday 6 */
const col = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;

const TONE: Record<Look, string> = {
  free: "bg-glacier/55 text-ink hover:bg-glacier",
  waitlist: "bg-[#e6d38f] text-ink hover:bg-[#dcc66f]",
  booked: "bg-[repeating-linear-gradient(135deg,rgb(10_10_10/0.2)_0_2px,transparent_2px_7px)] text-mute",
};

const WORD: Record<Look, string> = { free: "free", waitlist: "waitlist", booked: "booked" };

function label(w: WeekendView) {
  const l = look(w);
  const places = l === "free" ? `, ${w.left} ${w.left === 1 ? "place" : "places"} free` : "";
  return `Weekend ${w.starts_on} to ${w.ends_on}: ${WORD[l]}${places}`;
}

/**
 * The house month by month. Thursday to Sunday is a band, free, waitlist or booked: tap it to sign up.
 * Swipe or use the arrows for the next months.
 */
export function WeekendCalendar({ weekends, today, months = 12 }: { weekends: WeekendView[]; today: string; months?: number }) {
  const strip = useRef<HTMLDivElement>(null);

  const grid = useMemo(() => {
    const byThursday = new Map(weekends.map((w) => [w.starts_on, w]));
    const [y, m] = today.split("-").map(Number);
    return Array.from({ length: months }, (_, k) => {
      const first = new Date(Date.UTC(y, m - 1 + k, 1));
      const last = new Date(Date.UTC(y, m + k, 0));
      const days: { day: string; weekend: WeekendView | null; band: "start" | "mid" | "end" | "solo" | null }[] = [];
      for (let t = first.getTime(); t <= last.getTime(); t += 86_400_000) {
        const day = iso(t);
        const c = col(day);
        let weekend: WeekendView | null = null;
        if (c >= 3) weekend = byThursday.get(iso(dayMs(day) - (c - 3) * 86_400_000)) ?? null;
        let band: (typeof days)[number]["band"] = null;
        if (weekend) {
          const isStart = c === 3 || day.endsWith("-01");
          const isEnd = c === 6 || iso(t + 86_400_000).endsWith("-01");
          band = isStart && isEnd ? "solo" : isStart ? "start" : isEnd ? "end" : "mid";
        }
        days.push({ day, weekend, band });
      }
      return { key: iso(first.getTime()).slice(0, 7), y: first.getUTCFullYear(), m: first.getUTCMonth(), lead: col(iso(first.getTime())), days };
    });
  }, [weekends, today, months]);

  const scroll = (dir: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    const month = el.querySelector("section");
    const step = month ? month.getBoundingClientRect().width + 40 : el.clientWidth;
    el.scrollBy({ left: dir * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="min-w-0">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <ul className="flex flex-wrap gap-x-6 gap-y-3 text-[14px] text-mute" aria-label="Legend">
          <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded-[4px] bg-glacier/55" /> Free</li>
          <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded-[4px] bg-[#e6d38f]" /> Waitlist</li>
          <li className="flex items-center gap-2">
            <span className="h-3.5 w-5 rounded-[4px] bg-[repeating-linear-gradient(135deg,rgb(10_10_10/0.28)_0_2px,transparent_2px_6px)]" /> Booked
          </li>
        </ul>
        <div className="flex gap-2">
          <button type="button" onClick={() => scroll(-1)} className="btn btn-line btn-sm h-11 w-11 !px-0" aria-label="Earlier months">
            ←
          </button>
          <button type="button" onClick={() => scroll(1)} className="btn btn-line btn-sm h-11 w-11 !px-0" aria-label="Later months">
            →
          </button>
        </div>
      </div>

      <div
        ref={strip}
        className="-mx-[var(--pad)] flex snap-x snap-mandatory gap-10 overflow-x-auto scroll-px-[var(--pad)] px-[var(--pad)] pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {grid.map((month) => (
          <section
            key={month.key}
            aria-label={`${MONTHS[month.m]} ${month.y}`}
            className="w-[min(100%,420px)] shrink-0 snap-start md:w-[calc((100%-40px)/2)] xl:w-[calc((100%-80px)/3)]"
          >
            <h3 className="mb-5 font-serif text-[1.6rem] leading-none">
              {MONTHS[month.m]} <span className="text-mute">{month.y}</span>
            </h3>
            <div className="grid grid-cols-7 gap-y-1.5">
              {WEEK.map((w, i) => (
                <span key={w} aria-hidden="true" className={`eyebrow pb-2 text-center ${i < 3 ? "text-mute/60" : "text-mute"}`}>
                  {w}
                </span>
              ))}
              {Array.from({ length: month.lead }).map((_, i) => (
                <span key={`lead-${i}`} aria-hidden="true" />
              ))}
              {month.days.map(({ day, weekend, band }) => {
                const n = Number(day.slice(8));
                const isToday = day === today;
                const number = (
                  <span className={`relative ${isToday ? "underline decoration-1 underline-offset-[5px]" : ""}`}>{n}</span>
                );
                if (!weekend || day <= today) {
                  // rest days, days gone by, and weekends further out than the list
                  const rest = col(day) < 3;
                  return (
                    <span
                      key={day}
                      className={`meta flex h-11 items-center justify-center text-[13px] ${day < today ? "opacity-30" : rest ? "text-mute/60" : "text-mute"}`}
                    >
                      {number}
                    </span>
                  );
                }
                const shape =
                  band === "solo" ? "rounded-[8px]" : band === "start" ? "rounded-l-[8px]" : band === "end" ? "rounded-r-[8px]" : "";
                const l = look(weekend);
                const cls = `meta flex h-11 items-center justify-center text-[13px] transition-colors ${shape} ${TONE[l]}`;
                const first = band === "start" || band === "solo";
                if (l === "booked") {
                  return (
                    <span key={day} className={cls} aria-label={first ? label(weekend) : undefined} title="Booked">
                      {number}
                    </span>
                  );
                }
                return (
                  <Link
                    key={day}
                    href={`/retreats/${weekend.slug}`}
                    className={cls}
                    aria-label={first ? label(weekend) : undefined}
                    aria-hidden={first ? undefined : true}
                    tabIndex={first ? undefined : -1}
                    title={l === "free" ? `${weekend.left} ${weekend.left === 1 ? "place" : "places"} free` : "Waitlist"}
                  >
                    {number}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
