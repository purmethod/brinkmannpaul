import "server-only";
import { isConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { signedMedia } from "@/lib/media";
import { todayIso } from "@/lib/format";

const RETREAT_FIELDS =
  "id, slug, title, starts_on, ends_on, duration_days, capacity, seats_taken, waitlist_count, price_cents, currency, summary, description, program, cover_path, status, instructor_id, instructor:instructors(slug, display_name, country, photo_path, cert_level)";

export type PublicRetreat = Awaited<ReturnType<typeof getUpcomingRetreats>>[number];

/** Approved retreats that have not ended, soonest first. */
export async function getUpcomingRetreats(limit = 50) {
  if (!isConfigured) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("retreats")
    .select(RETREAT_FIELDS)
    .eq("status", "approved")
    .gte("ends_on", todayIso())
    .order("starts_on")
    .limit(limit);
  if (error) {
    console.error("[retreats]", error.message);
    return [];
  }
  const images = await signedMedia(supabase, data.flatMap((r) => [r.cover_path, r.instructor?.photo_path]));
  return data.map((r) => ({
    ...r,
    cover: r.cover_path ? images[r.cover_path] ?? null : null,
    instructorPhoto: r.instructor?.photo_path ? images[r.instructor.photo_path] ?? null : null,
  }));
}

/** The retreat in the house today, else the next one to arrive. */
export function nowAndNext<T extends { starts_on: string; ends_on: string | null }>(retreats: T[], today = todayIso()) {
  const now = retreats.find((r) => r.starts_on <= today && (r.ends_on ?? r.starts_on) >= today) ?? null;
  const next = retreats.find((r) => r.starts_on > today) ?? null;
  return { now, next };
}

export type ScheduleEntry = {
  kind: "retreat" | "reserved" | "closed";
  starts_on: string;
  ends_on: string;
  retreat_slug: string | null;
  retreat_title: string | null;
  instructor_name: string | null;
  places_left: number | null;
};

/** The public house calendar: public retreats by name, other taken or closed days without. */
export async function getHouseSchedule(from: string, to: string): Promise<ScheduleEntry[]> {
  if (!isConfigured) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("house_schedule", { p_from: from, p_to: to });
  if (error) {
    console.error("[schedule]", error.message);
    return [];
  }
  return (data ?? []).map((e) => ({
    kind: e.kind as ScheduleEntry["kind"],
    starts_on: e.starts_on,
    ends_on: e.ends_on,
    retreat_slug: e.retreat_slug,
    retreat_title: e.retreat_title,
    instructor_name: e.instructor_name,
    places_left: e.places_left,
  }));
}

export const DEFAULT_BEDS = 20;

/** How many people the house sleeps (set by the admin). */
export async function getBeds(): Promise<number> {
  if (!isConfigured) return DEFAULT_BEDS;
  const supabase = createPublicClient();
  const { data } = await supabase.from("house_settings").select("beds").maybeSingle();
  return data?.beds ?? DEFAULT_BEDS;
}

/** One retreat as the viewer may see it: public if approved, otherwise only for its instructor and the admin. */
export async function getRetreat(slug: string) {
  if (!isConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("retreats").select(RETREAT_FIELDS).eq("slug", slug).maybeSingle();
  if (!data) return null;
  const images = await signedMedia(supabase, [data.cover_path, data.instructor?.photo_path]);
  return {
    ...data,
    cover: data.cover_path ? images[data.cover_path] ?? null : null,
    instructorPhoto: data.instructor?.photo_path ? images[data.instructor.photo_path] ?? null : null,
  };
}

export async function getInstructors() {
  if (!isConfigured) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("instructors")
    .select("id, slug, display_name, country, cert_level, headline, photo_path")
    .eq("status", "approved")
    .order("approved_at");
  if (error) {
    console.error("[instructors]", error.message);
    return [];
  }
  const images = await signedMedia(supabase, data.map((i) => i.photo_path));
  return data.map((i) => ({ ...i, photo: i.photo_path ? images[i.photo_path] ?? null : null }));
}

export async function getInstructor(slug: string) {
  if (!isConfigured) return null;
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("instructors")
    .select("id, slug, display_name, country, cert_level, years_experience, sessions_led, headline, bio, photo_path, instagram, website, video_url")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (!data) return null;
  const [{ data: retreats }, images] = await Promise.all([
    supabase
      .from("retreats")
      .select("id, slug, title, starts_on, ends_on, capacity, seats_taken, price_cents, currency")
      .eq("instructor_id", data.id)
      .eq("status", "approved")
      .gte("ends_on", todayIso())
      .order("starts_on"),
    signedMedia(supabase, [data.photo_path]),
  ]);
  return { ...data, photo: data.photo_path ? images[data.photo_path] ?? null : null, retreats: retreats ?? [] };
}

// ───────────── help build the center

export type PlaqueSpot = {
  key: string;
  label: string;
  description: string;
  places: number;
  places_left: number;
  price_cents: number;
};

/** Without a database the page still shows the three spots, as not yet open. */
const DEFAULT_SPOTS: PlaqueSpot[] = [
  { key: "entrance", label: "The entrance", description: "Beside the way in. The first thing everyone sees.", places: 12, places_left: 12, price_cents: 100000 },
  { key: "door", label: "The door", description: "On the door itself. Touched by every hand that enters.", places: 8, places_left: 8, price_cents: 100000 },
  { key: "stairs", label: "The stairs", description: "Along the stairs, one step at a time.", places: 24, places_left: 24, price_cents: 100000 },
];

/** The spots on the house and the places each has left. */
export async function getPlaqueSpots(): Promise<PlaqueSpot[]> {
  if (!isConfigured) return DEFAULT_SPOTS;
  const { data, error } = await createPublicClient().rpc("plaque_places");
  if (error) {
    console.error("[plaques]", error.message);
    return DEFAULT_SPOTS;
  }
  return data ?? [];
}

/** The texts that are on the house (accepted by the admin). */
export async function getPlaqueWall(): Promise<{ spot_label: string; inscription: string }[]> {
  if (!isConfigured) return [];
  const { data } = await createPublicClient().rpc("plaque_wall");
  return data ?? [];
}
