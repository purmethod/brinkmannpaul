import { addDays, formatDay, formatWeekend } from "@/lib/format";
import { FORMAT_TAG as LANG_TAG, type Locale } from "./locales";

const utc = (day: string) => new Date(`${day}T00:00:00Z`);

/** "8 – 11 April" in English, "8.–11. Apr." in German: Thursday to Sunday */
export function weekendIn(thursday: string, locale: Locale, { year = false, long = false }: { year?: boolean; long?: boolean } = {}): string {
  if (locale === "en") return formatWeekend(thursday, year);
  const f = new Intl.DateTimeFormat(LANG_TAG[locale], {
    day: "numeric",
    month: long ? "long" : "short",
    ...(year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
  return f.formatRange(utc(thursday), utc(addDays(thursday, 3)));
}

/** "8 April" / "8. April" */
export function dayIn(day: string, locale: Locale): string {
  if (locale === "en") return formatDay(day).replace(/ \d{4}$/, "");
  return new Intl.DateTimeFormat(LANG_TAG[locale], { day: "numeric", month: "long", timeZone: "UTC" }).format(utc(day));
}

/** €1,400 / 1.400 € */
export function moneyIn(cents: number, locale: Locale, currency = "EUR"): string {
  const tag = locale === "en" ? "en-IE" : LANG_TAG[locale];
  return new Intl.NumberFormat(tag, { style: "currency", currency, maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}

/** month names and short weekday names for the calendar */
export function monthNames(locale: Locale): string[] {
  const f = new Intl.DateTimeFormat(LANG_TAG[locale], { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, m) => {
    const name = f.format(new Date(Date.UTC(2026, m, 1)));
    return name.charAt(0).toLocaleUpperCase(LANG_TAG[locale]) + name.slice(1);
  });
}

/** where the first two letters of the short name are not what a calendar there shows */
const DAYS: Partial<Record<Locale, string[]>> = { pl: ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"] };

export function weekdayNames(locale: Locale): string[] {
  if (DAYS[locale]) return DAYS[locale];
  // Arabic calendars head their columns with one letter (ن ث ر …): its short names are the whole names
  const f = new Intl.DateTimeFormat(LANG_TAG[locale], { weekday: locale === "ar" ? "narrow" : "short", timeZone: "UTC" });
  // 2026-01-05 is a Monday
  return Array.from({ length: 7 }, (_, i) => {
    const name = f.format(new Date(Date.UTC(2026, 0, 5 + i))).replace(/\.$/, "");
    return (name.charAt(0).toLocaleUpperCase(LANG_TAG[locale]) + name.slice(1)).slice(0, 2);
  });
}

const WARSAW_EN = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "Friday 11 December, 14:10" / "Freitag, 11. Dezember um 14:10": a moment on the house's clock (Poland) */
export function timeIn(iso: string, locale: Locale): string {
  if (locale === "en") {
    const p = Object.fromEntries(WARSAW_EN.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
    return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute}`;
  }
  return new Intl.DateTimeFormat(LANG_TAG[locale], { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
