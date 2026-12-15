/** The days of a stay, for the rules and the booking form alike (plain TypeScript, no Node, no Next.js). */

/** The day of leaving: the same weekday, `weeks` later (Paul: €1,000 a week, one week at least). */
export function stayEnd(start: string, weeks: number): string {
  const [y, m, d] = start.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + weeks * 7)).toISOString().slice(0, 10);
}
