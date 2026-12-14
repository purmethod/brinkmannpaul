import "server-only";
import { getDb } from "@/lib/db";
import { placesFor } from "@/lib/db/rules";
import { DEFAULT_BEDS } from "@/lib/db/types";
import { approvedInstructors, plaquePlaces, plaqueWall, publicInstructor, weekendBySlug, weekends } from "@/lib/db/views";
import { todayIso } from "@/lib/format";

export type { PlaqueSpot, WeekendState, WeekendView } from "@/lib/db/views";
export { DEFAULT_BEDS, TEAM_SIZE } from "@/lib/db/types";

/** The next `count` weekends (Thursday to Sunday) with their places, from next Thursday on. */
export async function getWeekends(count = 26) {
  return weekends(await getDb(), todayIso(), count);
}

/** One weekend by its address (weekend-YYYY-MM-DD). */
export async function getWeekend(slug: string) {
  return weekendBySlug(await getDb(), slug, todayIso());
}

/** The price of a place, in cents (set by the admin). */
export async function getPrice(): Promise<number> {
  return (await getDb()).settings.price_cents;
}

/** Places a weekend, for the texts that name them: from the admin's beds (the default while the data is away). */
export async function getPlaces(): Promise<number> {
  return getBeds().then(placesFor, () => placesFor(DEFAULT_BEDS));
}

/** How many people the house sleeps (set by the admin). */
export async function getBeds(): Promise<number> {
  return (await getDb()).settings.beds;
}

export async function getInstructors() {
  return approvedInstructors(await getDb());
}

export async function getInstructor(slug: string) {
  return publicInstructor(await getDb(), slug, todayIso());
}

/** The spots on the house and the places each has left. */
export async function getPlaqueSpots() {
  return plaquePlaces(await getDb(), Date.now());
}

/** The texts that are on the house (accepted by the admin). */
export async function getPlaqueWall() {
  return plaqueWall(await getDb());
}
