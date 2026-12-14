/** The months one can arrive in: the next twelve, from next month on ("2027-01"). */
export function arrivalMonths(today: string): string[] {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const n = m + i; // m is 1-based, so this is next month first
    return `${y + Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
  });
}
