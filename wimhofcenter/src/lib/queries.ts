import "server-only";
import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  approvedInstructors,
  houseSchedule,
  plaquePlaces,
  plaqueWall,
  publicInstructor,
  retreatForViewer,
  upcomingRetreats,
} from "@/lib/db/views";
import { todayIso } from "@/lib/format";

export type { PlaqueSpot, ScheduleEntry } from "@/lib/db/views";
export { DEFAULT_BEDS } from "@/lib/db/types";

export type PublicRetreat = Awaited<ReturnType<typeof getUpcomingRetreats>>[number];

/** Approved retreats that have not ended, soonest first. */
export async function getUpcomingRetreats(limit = 50) {
  return upcomingRetreats(await getDb(), todayIso(), limit);
}

/** The retreat in the house today, else the next one to arrive. */
export function nowAndNext<T extends { starts_on: string; ends_on: string | null }>(retreats: T[], today = todayIso()) {
  const now = retreats.find((r) => r.starts_on <= today && (r.ends_on ?? r.starts_on) >= today) ?? null;
  const next = retreats.find((r) => r.starts_on > today) ?? null;
  return { now, next };
}

/** The public house calendar: public retreats by name, other taken or closed days without. */
export async function getHouseSchedule(from: string, to: string) {
  return houseSchedule(await getDb(), from, to);
}

/** How many people the house sleeps (set by the admin). */
export async function getBeds(): Promise<number> {
  return (await getDb()).settings.beds;
}

/** One retreat as the viewer may see it: public if approved, otherwise only for its instructor and the admin. */
export async function getRetreat(slug: string) {
  const viewer = await getViewer();
  return retreatForViewer(await getDb(), slug, viewer ? { id: viewer.id, admin: viewer.role === "admin" } : null);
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
