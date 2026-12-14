/** The days of a stay, for the rules and the booking form alike (plain TypeScript, no Node, no Next.js). */

/** The day of leaving: the same day of the month, `months` later (31 January + 1 month: 28 February). */
export function stayEnd(start: string, months: number): string {
  const [y, m, d] = start.split("-").map(Number);
  const total = m - 1 + months;
  const ey = y + Math.floor(total / 12);
  const em = total % 12;
  const last = new Date(Date.UTC(ey, em + 1, 0)).getUTCDate();
  return `${ey}-${String(em + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
