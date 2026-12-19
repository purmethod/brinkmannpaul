/**
 * What each person may see, read from the document. The public sees approved instructors and the
 * weekends with their places; booked and closed days carry no names or reasons. Plain TypeScript, tested directly.
 */
import type { Db, Instructor, Registration, Retreat } from "./types.ts";
import { RETIRED_SPOTS } from "./types.ts";
import {
  addDays,
  airbnbPlaces,
  instructorOf,
  isApprovedInstructor,
  nextThursday,
  placesFor,
  plaqueIsTaken,
  seatsTaken,
  thursdayOfSlug,
  waitlistCount,
  waitlistPosition,
  weekendBlock,
  weekendEnd,
  weekendOf,
  weekendSlug,
  opensLater,
} from "./rules.ts";
import { TEAM_SIZE } from "./types.ts";

/** Files are served by /files/… (access is checked there). */
export const fileUrl = (path: string | null | undefined) => (path ? `/files/${path}` : null);

// ───────────── weekends

/**
 * open: places free · full: all places taken, waitlist open, waiting for an instructor ·
 * led: an instructor leads it, it takes place · booked: the house is taken · cancelled: does not take place
 */
export type WeekendState = "open" | "full" | "led" | "booked" | "cancelled";

export type TeamFace = { id: string; slug: string; display_name: string; photo: string | null };

export type WeekendView = {
  starts_on: string;
  ends_on: string;
  slug: string;
  retreat_id: string | null;
  state: WeekendState;
  places: number;
  taken: number;
  /** of them, places taken by bookings on Airbnb */
  airbnb: number;
  left: number;
  waitlist: number;
  /** the last place was taken at some point: instructors may take it on */
  filled: boolean;
  /** the house has not opened it for applications yet (weekends open in waves) */
  soon: boolean;
  lead: TeamFace | null;
  team: TeamFace[];
  /** instructors still welcome in the team */
  team_open: number;
  price_cents: number;
  currency: string;
};

const face = (i: Instructor): TeamFace => ({ id: i.id, slug: i.slug, display_name: i.display_name, photo: fileUrl(i.photo_path) });

export function weekendView(db: Db, thursday: string, today?: string): WeekendView {
  const r = weekendOf(db, thursday);
  const places = r ? r.capacity : placesFor(db.settings.beds);
  const airbnb = airbnbPlaces(db, thursday);
  const taken = r ? seatsTaken(db, r.id) : airbnb;
  const lead = r ? instructorOf(db, r.instructor_id) : null;
  const team = r
    ? db.team
        .filter((t) => t.retreat_id === r.id)
        .map((t) => instructorOf(db, t.instructor_id))
        .filter((i): i is Instructor => Boolean(i))
        .map(face)
    : [];
  const state: WeekendState =
    r?.status === "cancelled"
      ? "cancelled"
      : weekendBlock(db, thursday) && taken === 0
        ? "booked"
        : lead
          ? "led"
          : taken >= places
            ? "full"
            : "open";
  return {
    starts_on: thursday,
    ends_on: weekendEnd(thursday),
    slug: weekendSlug(thursday),
    retreat_id: r?.id ?? null,
    state,
    places,
    taken,
    airbnb,
    left: Math.max(places - taken, 0),
    waitlist: r ? waitlistCount(db, r.id) : 0,
    filled: Boolean(r?.full_at),
    soon: today ? opensLater(db, thursday, today) : false,
    lead: lead ? face(lead) : null,
    team,
    team_open: Math.max(TEAM_SIZE - (lead ? 1 : 0) - team.length, 0),
    price_cents: r?.price_cents ?? db.settings.price_cents,
    currency: r?.currency ?? "EUR",
  };
}

/** `count` weekends from the first Thursday after today (or after `from`). */
export function weekends(db: Db, today: string, count = 26, from?: string): WeekendView[] {
  const out: WeekendView[] = [];
  let t = nextThursday(addDays(from && from > today ? from : today, from && from > today ? 0 : 1));
  for (let n = 0; n < count; n++, t = addDays(t, 7)) out.push(weekendView(db, t, today));
  return out;
}

/** One weekend by its address, or null for an address that is no weekend. */
export function weekendBySlug(db: Db, slug: string, today?: string): WeekendView | null {
  const thursday = thursdayOfSlug(slug);
  return thursday ? weekendView(db, thursday, today) : null;
}

/** The weekend that is in the house today, if any. */
export function weekendNow(db: Db, today: string): WeekendView | null {
  const thursday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 7 - 4) % 7));
  if (today > weekendEnd(thursday)) return null;
  const w = weekendView(db, thursday);
  return w.state === "led" ? w : null;
}

// ───────────── instructors and their weekends

export type TeamWeekend = WeekendView & {
  role: "lead" | "team" | null;
  participants: Pick<Registration, "id" | "full_name" | "email" | "phone" | "status" | "paid_status">[];
};

function teamWeekend(db: Db, r: Retreat, instructorId: string): TeamWeekend {
  const w = weekendView(db, r.starts_on);
  const role = r.instructor_id === instructorId ? "lead" : db.team.some((t) => t.retreat_id === r.id && t.instructor_id === instructorId) ? "team" : null;
  const participants = role
    ? db.registrations
        .filter((g) => g.retreat_id === r.id && g.status !== "cancelled")
        .sort((a, b) => (a.status === b.status ? 0 : a.status === "confirmed" ? -1 : 1))
        .map(({ id, full_name, email, phone, status, paid_status }) => ({ id, full_name, email, phone, status, paid_status }))
    : [];
  return { ...w, role, participants };
}

/** For an instructor's dashboard: full weekends to take on, teams to join, and their own weekends. */
export function instructorWeekends(db: Db, instructorId: string, today: string) {
  const ahead = db.retreats.filter((r) => r.status === "approved" && r.starts_on > today).sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1));
  const mine = db.retreats
    .filter((r) => r.status === "approved" && r.ends_on >= addDays(today, -60))
    .filter((r) => r.instructor_id === instructorId || db.team.some((t) => t.retreat_id === r.id && t.instructor_id === instructorId))
    .sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1))
    .map((r) => teamWeekend(db, r, instructorId));
  const toLead = ahead.filter((r) => r.full_at && !r.instructor_id).map((r) => teamWeekend(db, r, instructorId));
  const toJoin = ahead
    .filter((r) => r.instructor_id && r.instructor_id !== instructorId)
    .map((r) => teamWeekend(db, r, instructorId))
    .filter((w) => w.role === null && w.team_open > 0);
  return { toLead, toJoin, mine };
}

/** What an instructor teaches, as the public reads it: "Wim Hof Method · Yoga". */
export function teaches(i: { cert_level: number; yoga_teacher: boolean }, yoga = "Yoga"): string {
  // the method keeps its name in every language; yoga is said in the visitor's
  return [i.cert_level > 0 ? "Wim Hof Method" : null, i.yoga_teacher ? yoga : null].filter(Boolean).join(" · ");
}

/** A profile is ready for the website once it says something about the teaching. */
export const profileReady = (i: { bio: string | null }) => (i.bio ?? "").trim().length >= 20;

/** The instructors page: approved, with a profile that says something. */
export function approvedInstructors(db: Db) {
  return db.instructors
    .filter((i) => i.status === "approved" && profileReady(i))
    .sort((a, b) => ((a.approved_at ?? "") < (b.approved_at ?? "") ? -1 : 1))
    .map((i) => ({ ...i, photo: fileUrl(i.photo_path) }));
}

export function publicInstructor(db: Db, slug: string, today: string) {
  const i = db.instructors.find((x) => x.slug === slug && x.status === "approved");
  if (!i) return null;
  const weekendsLed = db.retreats
    .filter((r) => r.status === "approved" && r.ends_on >= today)
    .filter((r) => r.instructor_id === i.id || db.team.some((t) => t.retreat_id === r.id && t.instructor_id === i.id))
    .sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1))
    .map((r) => weekendView(db, r.starts_on));
  return { ...i, photo: fileUrl(i.photo_path), weekends: weekendsLed };
}

// ───────────── help build the center

export type PlaqueSpot = { key: string; label: string; description: string; places: number; places_left: number; price_cents: number };

export function plaquePlaces(db: Db, nowMs: number): PlaqueSpot[] {
  return db.spots
    .filter((s) => !RETIRED_SPOTS.includes(s.key))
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

/** Every weekend with a sign-up or a lead, by date. */
export function allWeekends(db: Db): (WeekendView & { status: Retreat["status"] })[] {
  return [...db.retreats]
    .sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1))
    .map((r) => ({ ...weekendView(db, r.starts_on), status: r.status }));
}

/** Sign-ups with their weekend, newest first; one weekend's only when given. */
export function registrationRows(db: Db, retreatId?: string | null) {
  return db.registrations
    .filter((g) => !retreatId || g.retreat_id === retreatId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((g) => {
      const r = db.retreats.find((x) => x.id === g.retreat_id);
      const i = r ? instructorOf(db, r.instructor_id) : null;
      return {
        ...g,
        waitlist_position: waitlistPosition(db, g.id),
        retreat: r
          ? { id: r.id, slug: r.slug, starts_on: r.starts_on, ends_on: r.ends_on, price_cents: r.price_cents, currency: r.currency, status: r.status, instructor: i ? { display_name: i.display_name } : null }
          : null,
      };
    });
}
