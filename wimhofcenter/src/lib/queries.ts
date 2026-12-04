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
  const images = await signedMedia(supabase, data.map((r) => r.cover_path));
  return data.map((r) => ({ ...r, cover: r.cover_path ? images[r.cover_path] ?? null : null }));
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
