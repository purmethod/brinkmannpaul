"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { WeekendView } from "@/lib/queries";
import { fill } from "@/i18n/fill";
import type { Messages } from "@/i18n/messages/en";
import { monthNames, weekdayNames, weekendIn } from "@/i18n/format";
import type { Locale } from "@/i18n/locales";
import { look, type Look } from "@/lib/weekend-look";

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Monday 0 … Sunday 6 */
const col = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Free is glacier, booked is sun. A full weekend looks booked, and still opens: asking there puts you on the list. */
const TONE: Record<Look, string> = {
  free: "bg-glacier/60 text-ink hover:bg-glacier",
  full: "bg-sun/45 text-ink hover:bg-sun/70",
  booked: "bg-sun/45 text-ink",
  soon: "bg-ink/[0.06] text-mute",
};

/**
 * The house month by month, from the month of the next weekend on: at the end of a month, when none is
 * left in it, the calendar opens with the one that follows. Thursday to Sunday is a band, free or booked: tap it to apply.
 * Swipe, or use the buttons: each names the month it brings into view ("Jan 2027 →", "← Dec 2026").
 */
export function WeekendCalendar({
  weekends,
  today,
  months = 12,
  level = 3,
  locale = "en",
  words,
}: {
  weekends: WeekendView[];
  today: string;
  months?: number;
  locale?: Locale;
  /** the calendar's words in the visitor's language, from the server: the client gets one language, not six */
  words: Messages["weekends"];
  /** heading level of the month names: 2 right under the page's h1 */
  level?: 2 | 3;
}) {
  const MonthTitle = level === 2 ? "h2" : "h3";
  const t = words;
  const MONTHS = monthNames(locale);
  const WEEK = weekdayNames(locale);
  const WORD: Record<Look, string> = { free: t.free, full: t.booked, booked: t.booked, soon: t.soon };
  /** "Jan 2027": a short "Jan 27" reads as a date */
  const short = (month: { y: number; m: number }) => `${MONTHS[month.m].slice(0, 3)} ${month.y}`;
  /** Read out on the weekend's first day in a month, the day's number first (it is what one sees): "1 January: weekend 31 Dec – 3 Jan, 12 places". */
  const label = (w: WeekendView, day: string) => {
    const l = look(w);
    const state = l === "free" ? fill(t.places, { n: w.places }, locale) : WORD[l].toLocaleLowerCase(locale);
    return `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}: ${fill(t.weekendOf, { range: weekendIn(w.starts_on, locale) })}, ${state}`;
  };
  const strip = useRef<HTMLDivElement>(null);

  const grid = useMemo(() => {
    const byThursday = new Map(weekends.map((w) => [w.starts_on, w]));
    const ahead = weekends.find((w) => w.starts_on > today)?.starts_on ?? today;
    const [y, m] = ahead.split("-").map(Number);
    return Array.from({ length: months }, (_, k) => {
      const first = new Date(Date.UTC(y, m - 1 + k, 1));
      const last = new Date(Date.UTC(y, m + k, 0));
      const month = iso(first.getTime()).slice(0, 7);
      // whole weeks, Monday to Sunday: the days of the months around show in grey, so a weekend
      // that starts on the 31st or ends on the 1st is seen whole in both months
      const from = first.getTime() - col(iso(first.getTime())) * 86_400_000;
      const to = last.getTime() + (6 - col(iso(last.getTime()))) * 86_400_000;
      const days: { day: string; inMonth: boolean; weekend: WeekendView | null; band: "start" | "mid" | "end" | null }[] = [];
      for (let t = from; t <= to; t += 86_400_000) {
        const day = iso(t);
        const c = col(day);
        const weekend = c >= 3 ? byThursday.get(iso(t - (c - 3) * 86_400_000)) ?? null : null;
        days.push({ day, inMonth: day.startsWith(month), weekend, band: weekend ? (c === 3 ? "start" : c === 6 ? "end" : "mid") : null });
      }
      return { key: month, y: first.getUTCFullYear(), m: first.getUTCMonth(), days };
    });
  }, [weekends, today, months]);

  // the first month in view, how many are in view (1 on a phone, up to 3 wide), and whether the last one is
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(1);
  const [end, setEnd] = useState(false);

  const step = () => {
    const s = strip.current?.querySelectorAll("section");
    return s && s.length > 1 ? s[1].getBoundingClientRect().left - s[0].getBoundingClientRect().left : 1;
  };

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      setAt(Math.round(el.scrollLeft / step()));
      const box = el.getBoundingClientRect();
      const whole = [...el.querySelectorAll("section")].filter((m) => {
        const r = m.getBoundingClientRect();
        return r.left >= box.left - 2 && r.right <= box.right + 2;
      }).length;
      setShown(Math.max(1, whole));
      setEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const go = (i: number) => {
    const el = strip.current;
    if (!el) return;
    el.scrollTo({ left: i * step(), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const prev = at > 0 ? grid[at - 1] : null;
  // each button names the month it brings into view
  const next = !end && at + shown < grid.length ? grid[at + shown] : null;

  return (
    <div className="min-w-0">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <ul className="flex flex-wrap gap-x-6 gap-y-3 text-[14px] text-mute" aria-label={t.legend}>
          <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded-[4px] bg-glacier/60" /> {t.free}</li>
          <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded-[4px] bg-sun/45" /> {t.booked}</li>
          {weekends.some((w) => w.soon) ? (
            <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded-[4px] bg-ink/[0.06]" /> {t.soon}</li>
          ) : null}
        </ul>
        <div className="ms-auto flex gap-2">
          {prev ? (
            <button type="button" onClick={() => go(at - 1)} className="btn btn-line btn-sm">
              <span aria-hidden="true" className="flip-rtl">←</span> <span className="sr-only">{t.show} </span>{short(prev)}
            </button>
          ) : null}
          {next ? (
            <button type="button" onClick={() => go(at + 1)} className="btn btn-line btn-sm">
              <span className="sr-only">{t.show} </span>{short(next)} <span aria-hidden="true" className="flip-rtl">→</span>
            </button>
          ) : null}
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
            <MonthTitle className="mb-5 text-[1.5rem] font-bold uppercase leading-none">
              {MONTHS[month.m]} <span className="text-mute">{month.y}</span>
            </MonthTitle>
            <div className="grid grid-cols-7 gap-y-1.5">
              {WEEK.map((w) => (
                <span key={w} aria-hidden="true" className="eyebrow pb-2 text-center text-mute">
                  {w}
                </span>
              ))}
              {month.days.map(({ day, inMonth, weekend, band }) => {
                const n = Number(day.slice(8));
                const isToday = day === today && inMonth;
                const number = (
                  <span className={`relative ${isToday ? "underline decoration-1 underline-offset-[5px]" : ""}`}>{n}</span>
                );
                // a day of the month before or after: grey, and the band of its weekend fainter
                const other = inMonth ? "" : "opacity-40";
                if (!weekend || day <= today) {
                  // rest days, days gone by, and weekends further out than the list
                  const rest = col(day) < 3;
                  return (
                    <span
                      key={day}
                      aria-hidden={inMonth ? undefined : true}
                      className={`meta flex h-11 items-center justify-center text-[13px] ${!inMonth ? "text-mute/50" : day < today ? "opacity-30" : rest ? "text-mute/60" : "text-mute"}`}
                    >
                      {number}
                    </span>
                  );
                }
                const shape = band === "start" ? "rounded-s-[8px]" : band === "end" ? "rounded-e-[8px]" : "";
                const l = look(weekend);
                const cls = `meta flex h-11 items-center justify-center text-[13px] transition-colors ${shape} ${TONE[l]} ${other}`;
                // the weekend is named once a month: on its first day in this month
                const first = inMonth && (band === "start" || day.endsWith("-01"));
                if (l === "booked" || l === "soon") {
                  return (
                    <span key={day} className={cls} data-weekend={weekend.starts_on} role={first ? "img" : undefined} aria-label={first ? label(weekend, day) : undefined} aria-hidden={first ? undefined : true} title={l === "soon" ? t.soon : t.booked}>
                      {number}
                    </span>
                  );
                }
                return (
                  <Link
                    key={day}
                    href={`/retreats/${weekend.slug}`}
                    className={cls}
                    aria-label={first ? label(weekend, day) : undefined}
                    data-weekend={weekend.starts_on}
                    aria-hidden={first ? undefined : true}
                    tabIndex={first ? undefined : -1}
                    title={l === "free" ? fill(t.places, { n: weekend.places }, locale) : t.booked}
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
