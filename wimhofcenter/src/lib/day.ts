const HOUSE_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" });

/** The day at the house, in Polish time (YYYY-MM-DD): a weekend begins at midnight there, not in London. */
export function houseDay(at: Date | string = new Date()): string {
  return HOUSE_DAY.format(typeof at === "string" ? new Date(at) : at);
}
