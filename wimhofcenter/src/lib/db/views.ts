/**
 * What each person may see, read from the document. The public sees approved instructors and
 * retreats; taken and closed days carry no names or reasons. Plain TypeScript, tested directly.
 */
import type { Db, Instructor, Retreat } from "./types.ts";
import { addDays, instructorOf, isApprovedInstructor, plaqueIsTaken, seatsTaken, waitlistCount } from "./rules.ts";

/** Files are served by /files/… (access is checked there). */
export const fileUrl = (path: string | null | undefined) => (path ? `/files/${path}` : null);

export type RetreatView = Retreat & {
  seats_taken: number;
  waitlist_count: number;
  instructor: Pick<Instructor, "slug" | "display_name" | "country" | "photo_path" | "cert_level"> | null;
  cover: string | null;
  instructorPhoto: string | null;
};

export function retreatView(db: Db, r: Retreat): RetreatView {
  const i = instructorOf(db, r.instructor_id);
  return {
    ...r,
    seats_taken: seatsTaken(db, r.id),
    waitlist_count: waitlistCount(db, r.id),
    instructor: i ? { slug: i.slug, display_name: i.display_name, country: i.country, photo_path: i.photo_path, cert_level: i.cert_level } : null,
    cover: fileUrl(r.cover_path),
    instructorPhoto: fileUrl(i?.photo_path),
  };
}

const byStart = (a: Retreat, b: Retreat) => (a.starts_on < b.starts_on ? -1 : a.starts_on > b.starts_on ? 1 : 0);

/** Approved retreats that have not ended, soonest first. */
export function upcomingRetreats(db: Db, today: string, limit = 50): RetreatView[] {
  return db.retreats
    .filter((r) => r.status === "approved" && r.ends_on >= today)
    .sort(byStart)
    .slice(0, limit)
    .map((r) => retreatView(db, r));
}

/** One retreat as the viewer may see it: public if approved, otherwise only for its instructor and the admin. */
export function retreatForViewer(db: Db, slug: string, viewer: { id: string; admin: boolean } | null): RetreatView | null {
  const r = db.retreats.find((x) => x.slug === slug);
  if (!r) return null;
  if (r.status !== "approved" && !(viewer && (viewer.admin || viewer.id === r.instructor_id))) return null;
  return retreatView(db, r);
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
export function houseSchedule(db: Db, from: string, to: string): ScheduleEntry[] {
  const out: ScheduleEntry[] = [];
  for (const r of db.retreats) {
    if (r.status !== "approved" || r.starts_on > to || r.ends_on < from) continue;
    const i = instructorOf(db, r.instructor_id);
    out.push({
      kind: "retreat",
      starts_on: r.starts_on,
      ends_on: r.ends_on,
      retreat_slug: r.slug,
      retreat_title: r.title,
      instructor_name: i?.display_name ?? null,
      places_left: Math.max(r.capacity - seatsTaken(db, r.id), 0),
    });
  }
  const none = { retreat_slug: null, retreat_title: null, instructor_name: null, places_left: null };
  for (const b of db.bookings) {
    if ((b.status === "requested" || b.status === "confirmed") && b.starts_on <= to && b.ends_on >= from) {
      out.push({ kind: "reserved", starts_on: b.starts_on, ends_on: b.ends_on, ...none });
    }
  }
  for (const k of db.blocks) {
    if (k.starts_on <= to && k.ends_on >= from) out.push({ kind: "closed", starts_on: k.starts_on, ends_on: k.ends_on, ...none });
  }
  const rank = { retreat: 0, reserved: 1, closed: 2 };
  return out.sort((a, b) => (a.starts_on === b.starts_on ? rank[a.kind] - rank[b.kind] : a.starts_on < b.starts_on ? -1 : 1));
}

export type CalendarDayState = { day: string; state: "open" | "blocked" | "held" | "booked"; mine: boolean };

/** Day by day for instructors and the admin: open, closed, held, booked, and whether it is theirs. No names. */
export function houseCalendar(db: Db, from: string, to: string, viewerId: string | null): CalendarDayState[] {
  const days: CalendarDayState[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const blocked = db.blocks.some((b) => d >= b.starts_on && d <= b.ends_on);
    const k = db.bookings.find((b) => (b.status === "requested" || b.status === "confirmed") && d >= b.starts_on && d <= b.ends_on);
    days.push({
      day: d,
      state: blocked ? "blocked" : k?.status === "confirmed" ? "booked" : k ? "held" : "open",
      mine: Boolean(k && viewerId && k.instructor_id === viewerId),
    });
    if (days.length > 400) break;
  }
  return days;
}

export function approvedInstructors(db: Db) {
  return db.instructors
    .filter((i) => i.status === "approved")
    .sort((a, b) => ((a.approved_at ?? "") < (b.approved_at ?? "") ? -1 : 1))
    .map((i) => ({ ...i, photo: fileUrl(i.photo_path) }));
}

export function publicInstructor(db: Db, slug: string, today: string) {
  const i = db.instructors.find((x) => x.slug === slug && x.status === "approved");
  if (!i) return null;
  const retreats = db.retreats
    .filter((r) => r.instructor_id === i.id && r.status === "approved" && r.ends_on >= today)
    .sort(byStart)
    .map((r) => ({ ...r, seats_taken: seatsTaken(db, r.id) }));
  return { ...i, photo: fileUrl(i.photo_path), retreats };
}

// ───────────── help build the center

export type PlaqueSpot = { key: string; label: string; description: string; places: number; places_left: number; price_cents: number };

export function plaquePlaces(db: Db, nowMs: number): PlaqueSpot[] {
  return [...db.spots]
    .sort((a, b) => a.sort - b.sort)
    .map((s) => {
      const taken = db.plaques.filter((p) => p.spot === s.key && plaqueIsTaken(p, nowMs)).length;
      return { key: s.key, label: s.label, description: s.description, places: s.places, places_left: Math.max(s.places - taken, 0), price_cents: s.price_cents };
    });
}

/** The texts on the house: accepted or installed, without names or e-mails. */
export function plaqueWall(db: Db): { spot_label: string; inscription: string }[] {
  const order = new Map(db.spots.map((s) => [s.key, s.sort]));
  const label = new Map(db.spots.map((s) => [s.key, s.label]));
  return db.plaques
    .filter((p) => p.status === "approved" || p.status === "installed")
    .sort((a, b) => (order.get(a.spot) ?? 0) - (order.get(b.spot) ?? 0) || ((a.paid_at ?? "") < (b.paid_at ?? "") ? -1 : 1))
    .map((p) => ({ spot_label: label.get(p.spot) ?? p.spot, inscription: p.inscription }));
}

/** May this file be shown to this viewer? Media of approved instructors are public; applications only for the admin. */
export function fileAccess(db: Db, filePath: string, viewer: { id: string; admin: boolean } | null): "public" | "private" | null {
  const [area, owner] = filePath.split("/");
  if (area === "media" && owner) {
    if (isApprovedInstructor(db, owner)) return "public";
    if (viewer && (viewer.admin || viewer.id === owner)) return "private";
    return null;
  }
  if (area === "applications") return viewer?.admin ? "private" : null;
  return null;
}

// ───────────── for the admin

/** Every retreat with its seats and instructor, by start date. */
export function allRetreats(db: Db): RetreatView[] {
  return [...db.retreats].sort(byStart).map((r) => retreatView(db, r));
}

/** Registrations with their retreat, newest first; one retreat's only when given. */
export function registrationRows(db: Db, retreatId?: string | null) {
  return db.registrations
    .filter((g) => !retreatId || g.retreat_id === retreatId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((g) => {
      const r = db.retreats.find((x) => x.id === g.retreat_id);
      const i = r ? instructorOf(db, r.instructor_id) : null;
      return {
        ...g,
        retreat: r
          ? { id: r.id, title: r.title, starts_on: r.starts_on, ends_on: r.ends_on, price_cents: r.price_cents, currency: r.currency, status: r.status, instructor: i ? { display_name: i.display_name } : null }
          : null,
      };
    });
}
