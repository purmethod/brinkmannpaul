import { houseDay } from "./day";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 'YYYY-MM-DD' → parts, without time-zone drift. */
export function parseDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return { y, m: m - 1, d };
}

export function formatDay(day: string, short = false): string {
  const { y, m, d } = parseDay(day);
  return `${d} ${short ? SHORT[m] : MONTHS[m]} ${y}`;
}

/** 12 – 14 March 2027 · 30 March – 2 April 2027 */
export function formatRange(start: string, endOrNull: string | null): string {
  const end = endOrNull ?? start;
  const a = parseDay(start);
  const b = parseDay(end);
  if (start === end) return formatDay(start);
  if (a.y === b.y && a.m === b.m) return `${a.d} – ${b.d} ${MONTHS[b.m]} ${b.y}`;
  if (a.y === b.y) return `${a.d} ${MONTHS[a.m]} – ${b.d} ${MONTHS[b.m]} ${b.y}`;
  return `${formatDay(start)} – ${formatDay(end)}`;
}

export function formatShortRange(start: string, endOrNull: string | null): string {
  const end = endOrNull ?? start;
  const a = parseDay(start);
  const b = parseDay(end);
  if (a.m === b.m && a.y === b.y) return `${String(a.d).padStart(2, "0")}–${String(b.d).padStart(2, "0")} ${SHORT[a.m]}`;
  return `${String(a.d).padStart(2, "0")} ${SHORT[a.m]} – ${String(b.d).padStart(2, "0")} ${SHORT[b.m]}`;
}

export function formatPrice(cents: number, currency = "EUR"): string {
  if (cents === 0) return "By donation";
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function seatsLabel(capacity: number, taken: number): string {
  const free = Math.max(capacity - taken, 0);
  if (free === 0) return "Full · waitlist open";
  return `${plural(free, "place")} left`;
}

/** Today at the house, in Polish time. */
export function todayIso(): string {
  return houseDay();
}

export function addDays(day: string, n: number): string {
  const { y, m, d } = parseDay(day);
  const date = new Date(Date.UTC(y, m, d + n));
  return date.toISOString().slice(0, 10);
}

/** First day of this month and last day of the month twelve months on. */
export function calendarWindow(today: string): { from: string; to: string } {
  const { y, m } = parseDay(today);
  const from = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const to = new Date(Date.UTC(y, m + 12, 0)).toISOString().slice(0, 10);
  return { from, to };
}

export function formatDateTime(ts: string): string {
  const date = new Date(ts);
  return `${date.getUTCDate()} ${SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")} UTC`;
}

/** "8 – 11 April" (the year only when asked) */
export function formatWeekend(thursday: string, withYear = false): string {
  const end = addDays(thursday, 3);
  const a = parseDay(thursday);
  const b = parseDay(end);
  const year = withYear ? ` ${b.y}` : "";
  if (a.m === b.m) return `${a.d} – ${b.d} ${MONTHS[b.m]}${year}`;
  return `${a.d} ${SHORT[a.m]} – ${b.d} ${SHORT[b.m]}${year}`;
}

export function euros(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency, maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}
