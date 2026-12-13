import Link from "next/link";
import type { WeekendView } from "@/lib/queries";
import { fill, MESSAGES, type Messages } from "@/i18n";
import { moneyIn, weekendIn } from "@/i18n/format";
import type { Locale } from "@/i18n/locales";

/**
 * Where a weekend stands: free, full, booked (and, in waves, opens soon). A visitor sees free or
 * booked only: a full weekend reads as booked, and asking for a place there puts you on the list
 * for the next free one, out of sight.
 */
export type Look = "free" | "full" | "booked" | "soon";
export function look(w: WeekendView): Look {
  if (w.state === "booked" || w.state === "cancelled") return "booked";
  if (w.soon) return "soon";
  return w.left > 0 ? "free" : "full";
}

/** The word a visitor reads for a look: full is booked. */
export function shown(l: Look): "free" | "booked" | "soon" {
  return l === "full" ? "booked" : l;
}

/** The word, the tone and the next step for a visitor. */
export function weekendStatus(w: WeekendView): { label: string; tone: "live" | "wait" | "off" | "ink"; action: string | null } {
  switch (look(w)) {
    case "free":
      return { label: "Free", tone: "live", action: "Apply" };
    case "full":
      return { label: "Booked", tone: "wait", action: "Ask for a place" };
    case "soon":
      return { label: "Opens soon", tone: "off", action: null };
    default:
      return { label: "Booked", tone: "wait", action: null };
  }
}

/** For the house and its instructors: where a weekend stands inside. */
function innerStatus(w: WeekendView): { label: string; tone: "live" | "wait" | "off" | "ink" } {
  switch (w.state) {
    case "open":
      return { label: "Filling", tone: "live" };
    case "full":
      return { label: "Full · no instructor yet", tone: "wait" };
    case "led":
      return { label: "Takes place", tone: "ink" };
    case "booked":
      return { label: "Booked", tone: "off" };
    default:
      return { label: "Cancelled", tone: "off" };
  }
}

export function WeekendPill({
  weekend,
  inner = false,
  words,
  innerWords,
}: {
  weekend: WeekendView;
  inner?: boolean;
  words?: Messages["weekends"];
  innerWords?: Messages["dashboard"]["inner"];
}) {
  const s = inner ? innerStatus(weekend) : weekendStatus(weekend);
  const l = look(weekend);
  const state = weekend.state === "open" || weekend.state === "full" || weekend.state === "led" || weekend.state === "booked" ? weekend.state : "cancelled";
  return (
    <span className="pill" data-tone={s.tone}>
      {inner ? (innerWords ? innerWords[state] : s.label) : words ? words[shown(l)] : s.label}
    </span>
  );
}

/** One mark per place: dark is taken, light is free. */
export function PlacesMeter({ weekend, className = "" }: { weekend: WeekendView; className?: string }) {
  if (weekend.state === "booked" || weekend.state === "cancelled") return null;
  return (
    <span className={`flex items-center gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: weekend.places }, (_, i) => (
        <span key={i} className={`h-3 w-[5px] rounded-[1px] ${i < weekend.taken ? "bg-ink" : "bg-ink/12"}`} />
      ))}
    </span>
  );
}

/** For the public: the size of the group ("17 places"), never a count of what is left. */
export function placesText(w: WeekendView): string {
  const l = shown(look(w));
  if (l === "booked") return "Booked";
  if (l === "soon") return "Opens soon";
  return `${w.places} places`;
}

/** placesText in the visitor's language */
export function placesTextIn(w: WeekendView, t: Messages["weekends"], locale?: Locale): string {
  const l = shown(look(w));
  if (l === "booked") return t.booked;
  if (l === "soon") return t.soon;
  return fill(t.places, { n: w.places }, locale);
}

/** For the team: how many places are still free. */
export function freeText(w: WeekendView): string {
  const l = look(w);
  if (l === "full") return "Full";
  if (l !== "free") return placesText(w);
  return `${w.left} ${w.left === 1 ? "place" : "places"} free`;
}

/** freeText in the instructor's language */
export function freeTextIn(w: WeekendView, t: Messages, locale: Locale): string {
  const l = look(w);
  if (l === "full") return t.dashboard.full;
  if (l !== "free") return placesTextIn(w, t.weekends, locale);
  return fill(t.dashboard.free, { n: w.left }, locale);
}

/** A weekend as one tappable row, in the visitor's language: dates, state, places, the next step. */
export function WeekendRow({ weekend, t, locale }: { weekend: WeekendView; t: Messages; locale: Locale }) {
  const l = look(weekend);
  const action = l === "free" ? t.weekend.applyFree : l === "full" ? t.weekend.askPlace : null;
  const places = placesTextIn(weekend, t.weekends, locale);
  const body = (
    <>
      <div className="col-span-12 sm:col-span-4">
        <p className="font-serif text-[1.75rem] leading-none md:text-[2rem]">{weekendIn(weekend.starts_on, locale)}</p>
        <p className="meta mt-2 text-mute">{t.instructorsPage.days} · {weekend.starts_on.slice(0, 4)}</p>
      </div>
      <div className="col-span-12 flex flex-col gap-3 sm:col-span-5">
        <div className="flex flex-wrap items-center gap-3">
          <WeekendPill weekend={weekend} words={t.weekends} />
        </div>
        <span className="meta text-[13px] text-mute">{places}</span>
      </div>
      <div className="col-span-12 sm:col-span-3 sm:text-end">
        {action ? (
          <span className="arrow-link text-[15px] group-hover:underline group-hover:underline-offset-4">
            {action} <span aria-hidden="true" className="flip-rtl">→</span>
          </span>
        ) : null}
      </div>
    </>
  );
  const row = "grid grid-cols-12 items-center gap-x-4 gap-y-4 border-b border-line py-6 md:py-7";
  if (!action) return <div className={`${row} opacity-55`}>{body}</div>;
  return (
    <Link
      href={`/retreats/${weekend.slug}`}
      className={`group ${row} transition-colors hover:bg-mist/50`}
    >
      {body}
    </Link>
  );
}

/** How to get a place, in three steps a child can follow: apply, pay, confirmed. */
export function placeSteps(priceCents: number, locale: Locale = "en") {
  const t = MESSAGES[locale].steps;
  const price = moneyIn(priceCents, locale);
  return [
    { n: "1", title: t.applyTitle, text: t.applyText },
    { n: "2", title: t.payTitle, text: fill(t.payText, { price }) },
    { n: "3", title: t.confirmTitle, text: t.confirmText },
  ];
}

/** Under the three steps, not one of them: no refunds, the place moves. */
export function CannotCome({ locale = "en", dark = false, className = "" }: { locale?: Locale; dark?: boolean; className?: string }) {
  const t = MESSAGES[locale].steps;
  return (
    <p className={`text-[15px] ${dark ? "text-paper/70" : "text-mute"} ${className}`}>
      <span className={`font-bold ${dark ? "text-paper" : "text-ink"}`}>{t.moveTitle}</span> {t.moveText}
    </p>
  );
}

export function HowItWorks({
  price,
  className = "",
  dark = false,
  locale = "en",
}: {
  price: number;
  className?: string;
  dark?: boolean;
  locale?: Locale;
}) {
  const steps = placeSteps(price, locale);
  return (
    <div className={className}>
      {/* hairlines between the steps, and the page's honeycomb shows through them */}
      <ol className="grid md:grid-cols-3">
        {steps.map((s) => (
          <li
            key={s.n}
            className={`${dark ? "border-white/15" : "border-line"} border-t py-7 pe-6 first:border-t-0 md:border-t-0 md:border-s md:px-7 md:first:border-s-0 md:first:ps-0`}
          >
            <span className={`text-[2.4rem] font-bold leading-none ${dark ? "text-sun" : "text-sea"}`}>{s.n}</span>
            <h3 className="title mt-4">{s.title}</h3>
            <p className={`mt-3 max-w-[32ch] text-[15px] ${dark ? "text-paper/70" : "text-mute"}`}>{s.text}</p>
          </li>
        ))}
      </ol>
      <CannotCome locale={locale} dark={dark} className={`mt-6 border-t pt-6 ${dark ? "border-white/15" : "border-line"}`} />
    </div>
  );
}
