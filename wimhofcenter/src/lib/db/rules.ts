/**
 * The house rules. Each function takes the whole document and changes it in place, or throws a
 * RuleError with a sentence for the person in front of the screen. They run inside a
 * compare-and-swap (store.ts), so every check and every change happen on the latest state.
 *
 * Plain TypeScript (no Next.js), so the tests run them directly: node --test tests/
 */
import { randomBytes, randomUUID } from "node:crypto";
import type {
  Application,
  BookingStatus,
  Db,
  HouseBooking,
  Instructor,
  PaidStatus,
  Plaque,
  PlaqueStatus,
  Registration,
  Retreat,
  RetreatStatus,
  Role,
  User,
} from "./types.ts";
import { DEFAULT_BEDS, DEFAULT_SPOTS } from "./types.ts";

export class RuleError extends Error {
  code: string;
  constructor(message: string, code = "rule") {
    super(message);
    this.code = code;
  }
}

export function emptyDb(now = new Date().toISOString()): Db {
  return {
    version: 1,
    secret: randomBytes(32).toString("hex"),
    settings: { beds: DEFAULT_BEDS, updated_at: now },
    users: [],
    instructors: [],
    applications: [],
    codes: [],
    blocks: [],
    bookings: [],
    retreats: [],
    registrations: [],
    ideas: [],
    spots: DEFAULT_SPOTS.map((s) => ({ ...s })),
    plaques: [],
    contributions: [],
  };
}

// ───────────── small tools

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (v: string) => ISO_DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Inclusive day ranges. */
export const overlaps = (a1: string, a2: string, b1: string, b2: string) => a1 <= b2 && b1 <= a2;

export const normEmail = (email: string) => email.trim().toLowerCase();

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/ø/g, "o")
    .replace(/ß/g, "ss")
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/đ/g, "d")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueSlug(base: string, taken: (s: string) => boolean): string {
  let candidate = base;
  for (let n = 2; taken(candidate); n++) candidate = `${base}-${n}`;
  return candidate;
}

const ACTIVE_BOOKING: BookingStatus[] = ["requested", "confirmed"];
const ACTIVE_RETREAT: RetreatStatus[] = ["draft", "pending", "approved"];

function need<T>(value: T | undefined | null, message: string): T {
  if (value === undefined || value === null) throw new RuleError(message, "not_found");
  return value;
}

// ───────────── people

export function userById(db: Db, id: string | null | undefined): User | null {
  return id ? db.users.find((u) => u.id === id) ?? null : null;
}

export function userByEmail(db: Db, email: string): User | null {
  const address = normEmail(email);
  return db.users.find((u) => u.email === address) ?? null;
}

export function instructorOf(db: Db, id: string | null | undefined): Instructor | null {
  return id ? db.instructors.find((i) => i.id === id) ?? null : null;
}

export const isAdmin = (db: Db, userId: string | null | undefined) => userById(db, userId)?.role === "admin";
export const isApprovedInstructor = (db: Db, userId: string | null | undefined) =>
  instructorOf(db, userId)?.status === "approved";

export function createUser(
  db: Db,
  input: { email: string; password: string; full_name?: string | null; phone?: string | null; role?: Role },
  now: string,
): User {
  const email = normEmail(input.email);
  if (userByEmail(db, email)) throw new RuleError("This e-mail already has an account. Please sign in.", "exists");
  const user: User = {
    id: randomUUID(),
    email,
    full_name: input.full_name?.trim() || null,
    phone: input.phone?.trim() || null,
    role: input.role ?? "participant",
    password: input.password,
    created_at: now,
    updated_at: now,
  };
  db.users.push(user);
  return user;
}

/** The first admin of the house. Only while there is none. */
export function setupAdmin(db: Db, input: { email: string; password: string; full_name: string }, now: string): User {
  if (db.users.some((u) => u.role === "admin")) throw new RuleError("The house already has its admin.", "closed");
  const existing = userByEmail(db, input.email);
  if (existing) {
    existing.role = "admin";
    existing.password = input.password;
    existing.full_name = existing.full_name ?? (input.full_name.trim() || null);
    existing.updated_at = now;
    return existing;
  }
  return createUser(db, { ...input, role: "admin" }, now);
}

export function setPassword(db: Db, userId: string, hash: string, now: string) {
  const user = need(userById(db, userId), "Account not found.");
  user.password = hash;
  user.updated_at = now;
}

export function updateMyDetails(db: Db, userId: string, fullName: string, phone: string, now: string) {
  const user = need(userById(db, userId), "Account not found.");
  user.full_name = fullName.trim().slice(0, 120) || null;
  user.phone = phone.trim().slice(0, 40) || null;
  user.updated_at = now;
}

// ───────────── applications and invitations

export type ApplicationInput = Omit<
  Application,
  "id" | "user_id" | "status" | "reviewed_by" | "reviewed_at" | "instructor_id" | "created_at"
>;

export type ApplyOutcome = "pending" | "declined" | "duplicate" | "member";

/**
 * The rule: Level 2+, or invited by an instructor of the house. One open application per address.
 * The applicant's account is the signed-in one, or a new one with the password they chose.
 */
export function submitApplication(
  db: Db,
  input: ApplicationInput,
  account: { userId: string } | { passwordHash: string },
  now: string,
): { outcome: ApplyOutcome; application?: Application; user?: User } {
  const email = normEmail(input.email);
  const code = input.referral_code ? input.referral_code.trim().toUpperCase() : "";
  const codeRow = code
    ? db.codes.find((c) => c.code === code && !c.used_by_application && isApprovedInstructor(db, c.instructor_id)) ?? null
    : null;

  if (input.cert_level < 2 && !codeRow) return { outcome: "declined" };
  if (db.applications.some((a) => a.status === "pending" && a.email === email)) return { outcome: "duplicate" };
  const existing = userByEmail(db, email);
  if (existing && instructorOf(db, existing.id)) return { outcome: "member" };

  let user: User;
  if ("userId" in account) {
    user = need(userById(db, account.userId), "Account not found.");
    if (user.email !== email) throw new RuleError("Apply with the e-mail of your account.");
  } else {
    if (existing) throw new RuleError("This e-mail already has an account. Sign in first, then apply.", "exists");
    user = createUser(db, { email, password: account.passwordHash, full_name: input.full_name, phone: input.phone }, now);
  }

  const application: Application = {
    ...input,
    email,
    referral_code: codeRow?.code ?? null,
    id: randomUUID(),
    user_id: user.id,
    status: "pending",
    reviewed_by: null,
    reviewed_at: null,
    instructor_id: null,
    created_at: now,
  };
  db.applications.push(application);
  if (codeRow) {
    codeRow.used_by_application = application.id;
    codeRow.used_at = now;
  }
  return { outcome: "pending", application, user };
}

function newCode(db: Db): string {
  for (;;) {
    const hex = randomBytes(4).toString("hex").toUpperCase();
    const code = `WH-${hex.slice(0, 4)}-${hex.slice(4)}`;
    if (!db.codes.some((c) => c.code === code)) return code;
  }
}

/** The applicant becomes an instructor of the house: public profile, three invitations to pass on. */
export function approveApplication(
  db: Db,
  applicationId: string,
  adminId: string,
  now: string,
  photoPath: string | null = null,
): { slug: string; codes: string[]; userId: string } {
  const a = db.applications.find((x) => x.id === applicationId);
  if (!a || a.status !== "pending") throw new RuleError("This application is not waiting for review.", "not_found");
  const user = userById(db, a.user_id) ?? userByEmail(db, a.email);
  if (!user) throw new RuleError("The applicant has no account.");

  if (user.role !== "admin") user.role = "instructor";
  user.full_name = user.full_name ?? a.full_name;
  user.phone = user.phone ?? a.phone;
  user.updated_at = now;

  let instructor = instructorOf(db, user.id);
  if (instructor) {
    Object.assign(instructor, {
      status: "approved",
      approved_at: now,
      cert_level: a.cert_level,
      years_experience: a.years_experience,
      sessions_led: a.sessions_led,
      bio: instructor.bio ?? a.bio?.slice(0, 2000) ?? null,
      instagram: instructor.instagram ?? a.instagram,
      website: instructor.website ?? a.website,
      photo_path: instructor.photo_path ?? photoPath,
      updated_at: now,
    } satisfies Partial<Instructor>);
  } else {
    const base = slugify(a.full_name) || "instructor";
    instructor = {
      id: user.id,
      slug: uniqueSlug(base, (s) => db.instructors.some((i) => i.slug === s)),
      display_name: a.full_name,
      country: a.country,
      cert_level: a.cert_level,
      years_experience: a.years_experience,
      sessions_led: a.sessions_led,
      headline: null,
      bio: a.bio?.slice(0, 2000) ?? null,
      photo_path: photoPath,
      instagram: a.instagram,
      website: a.website,
      video_url: a.video_url,
      status: "approved",
      approved_at: now,
      created_at: now,
      updated_at: now,
    };
    db.instructors.push(instructor);
  }

  const codes: string[] = [];
  while (codes.length < 3) {
    const code = newCode(db);
    db.codes.push({ code, instructor_id: user.id, used_by_application: null, used_at: null, created_at: now });
    codes.push(code);
  }

  a.status = "approved";
  a.reviewed_by = adminId;
  a.reviewed_at = now;
  a.instructor_id = user.id;
  a.user_id = user.id;
  return { slug: instructor.slug, codes, userId: user.id };
}

/** Declined: the invitation goes back to the instructor who gave it. */
export function rejectApplication(db: Db, applicationId: string, adminId: string, now: string) {
  const a = db.applications.find((x) => x.id === applicationId);
  if (!a || a.status !== "pending") throw new RuleError("This application is not waiting for review.", "not_found");
  a.status = "rejected";
  a.reviewed_by = adminId;
  a.reviewed_at = now;
  for (const c of db.codes) {
    if (c.used_by_application === a.id) {
      c.used_by_application = null;
      c.used_at = null;
    }
  }
}

// ───────────── the house: bookings and closed days

const CLOSED = "The house is closed on some of these days.";
const TAKEN = "These dates are no longer free in the house. Choose other days in the calendar.";

/** One group in the house at a time, never on closed days. */
function assertBookable(db: Db, start: string, end: string, exceptBookingId?: string) {
  if (db.blocks.some((b) => overlaps(b.starts_on, b.ends_on, start, end))) throw new RuleError(CLOSED, "closed");
  if (
    db.bookings.some(
      (b) => b.id !== exceptBookingId && ACTIVE_BOOKING.includes(b.status) && overlaps(b.starts_on, b.ends_on, start, end),
    )
  ) {
    throw new RuleError(TAKEN, "taken");
  }
}

export function holdDates(
  db: Db,
  instructorId: string,
  start: string,
  end: string,
  note: string,
  today: string,
  now: string,
): HouseBooking {
  if (!isApprovedInstructor(db, instructorId)) throw new RuleError("Only instructors of the house book the house.", "forbidden");
  if (!isDay(start) || !isDay(end) || end < start) throw new RuleError("Select the days in the calendar.");
  if (start <= today) throw new RuleError("Choose dates from tomorrow on.");
  if (daysBetween(start, end) > 30) throw new RuleError("A booking can be 31 days at most.");
  assertBookable(db, start, end);
  const booking: HouseBooking = {
    id: randomUUID(),
    instructor_id: instructorId,
    starts_on: start,
    ends_on: end,
    status: "requested",
    note: note.trim().slice(0, 500) || null,
    decided_at: null,
    created_at: now,
    updated_at: now,
  };
  db.bookings.push(booking);
  return booking;
}

const activeRetreatsOn = (db: Db, bookingId: string, exceptRetreatId?: string) =>
  db.retreats.filter((r) => r.booking_id === bookingId && r.id !== exceptRetreatId && ACTIVE_RETREAT.includes(r.status));

/** An instructor releases their days; a retreat in review or public on them goes first. */
export function withdrawBooking(db: Db, instructorId: string, bookingId: string, now: string) {
  const b = db.bookings.find((x) => x.id === bookingId && x.instructor_id === instructorId);
  if (!b || !ACTIVE_BOOKING.includes(b.status)) throw new RuleError("You can only withdraw a booking.", "forbidden");
  if (activeRetreatsOn(db, b.id).some((r) => r.status === "pending" || r.status === "approved")) {
    throw new RuleError("Withdraw the retreat on these dates first.");
  }
  b.status = "cancelled";
  b.decided_at = now;
  b.updated_at = now;
}

/** The house confirms a booking or releases the days. */
export function decideBooking(db: Db, bookingId: string, decision: "confirmed" | "declined", now: string) {
  const b = need(db.bookings.find((x) => x.id === bookingId), "Booking not found.");
  if (!ACTIVE_BOOKING.includes(b.status)) throw new RuleError("This booking is already decided.");
  if (decision === "confirmed" && db.blocks.some((k) => overlaps(k.starts_on, k.ends_on, b.starts_on, b.ends_on))) {
    throw new RuleError(CLOSED, "closed");
  }
  if (b.status !== decision) {
    b.status = decision;
    b.decided_at = now;
    b.updated_at = now;
  }
}

export function blockDays(db: Db, start: string, end: string, note: string, adminId: string, now: string) {
  if (!isDay(start) || !isDay(end) || end < start) throw new RuleError("Select the days in the calendar.");
  if (db.bookings.some((b) => b.status === "confirmed" && overlaps(b.starts_on, b.ends_on, start, end))) {
    throw new RuleError("A confirmed retreat is in the house on these days.", "taken");
  }
  db.blocks.push({
    id: randomUUID(),
    starts_on: start,
    ends_on: end,
    note: note.trim().slice(0, 200) || null,
    created_by: adminId,
    created_at: now,
  });
}

export function releaseBlock(db: Db, blockId: string) {
  db.blocks = db.blocks.filter((b) => b.id !== blockId);
}

export function setBeds(db: Db, beds: number, now: string) {
  if (!Number.isInteger(beds) || beds < 1 || beds > 200) throw new RuleError("Enter a number of beds between 1 and 200.");
  db.settings.beds = beds;
  db.settings.updated_at = now;
}

// ───────────── retreats

export type RetreatText = { title: string; summary: string | null; description: string; program: string | null };
export type RetreatFacts = { starts_on: string; duration_days: number; capacity: number; price_cents: number; currency?: string };

function checkText(t: RetreatText) {
  if (t.title.trim().length < 3 || t.title.length > 120) throw new RuleError("Please give the retreat a title.");
  if (t.description.trim().length < 1 || t.description.length > 5000) throw new RuleError("Please describe the retreat.");
  if ((t.summary ?? "").length > 280) throw new RuleError("The short line can be 280 characters at most.");
  if ((t.program ?? "").length > 5000) throw new RuleError("The programme can be 5000 characters at most.");
}

function checkFacts(db: Db, f: RetreatFacts, today: string) {
  if (!isDay(f.starts_on) || f.starts_on <= today) throw new RuleError("Choose a start date from tomorrow on.");
  if (!Number.isInteger(f.duration_days) || f.duration_days < 1 || f.duration_days > 14) throw new RuleError("A retreat lasts 1 to 14 days.");
  if (!Number.isInteger(f.capacity) || f.capacity < 1 || f.capacity > 60) throw new RuleError("Places: between 1 and 60.");
  const beds = db.settings.beds;
  if (f.capacity > beds) throw new RuleError(`The house sleeps ${beds}. A retreat takes at most ${beds} participants.`);
  if (!Number.isInteger(f.price_cents) || f.price_cents < 0 || f.price_cents > 10_000_000) throw new RuleError("Please enter the price in euros.");
}

/** A retreat in draft, review or public holds its days in the house. */
function prepareBooking(db: Db, r: Retreat, now: string) {
  if (!ACTIVE_RETREAT.includes(r.status)) return;
  const own = r.booking_id ? db.bookings.find((b) => b.id === r.booking_id && b.instructor_id === r.instructor_id) : undefined;
  if (own && ACTIVE_BOOKING.includes(own.status) && own.starts_on <= r.starts_on && own.ends_on >= r.ends_on) return;
  if (own && own.status === "requested" && activeRetreatsOn(db, own.id, r.id).length === 0) {
    assertBookable(db, r.starts_on, r.ends_on, own.id);
    own.starts_on = r.starts_on;
    own.ends_on = r.ends_on;
    own.updated_at = now;
    return;
  }
  const covering = db.bookings
    .filter((b) => b.instructor_id === r.instructor_id && ACTIVE_BOOKING.includes(b.status) && b.starts_on <= r.starts_on && b.ends_on >= r.ends_on)
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "confirmed" ? -1 : 1))[0];
  if (covering) {
    r.booking_id = covering.id;
    return;
  }
  assertBookable(db, r.starts_on, r.ends_on);
  const booking: HouseBooking = {
    id: randomUUID(),
    instructor_id: r.instructor_id,
    starts_on: r.starts_on,
    ends_on: r.ends_on,
    status: "requested",
    note: null,
    decided_at: null,
    created_at: now,
    updated_at: now,
  };
  db.bookings.push(booking);
  r.booking_id = booking.id;
}

/** After review: confirm the days, or give them back. */
function syncBooking(db: Db, r: Retreat, before: RetreatStatus | null, now: string) {
  const b = r.booking_id ? db.bookings.find((x) => x.id === r.booking_id) : undefined;
  if (!b) return;
  if (r.status === "approved") {
    if (b.status === "requested") decideBooking(db, b.id, "confirmed", now);
  } else if ((r.status === "rejected" || r.status === "cancelled") && before !== r.status) {
    if (ACTIVE_BOOKING.includes(b.status) && activeRetreatsOn(db, b.id, r.id).length === 0) {
      b.status = r.status === "rejected" ? "declined" : "cancelled";
      b.decided_at = now;
      b.updated_at = now;
    }
  }
}

/** New or changed retreat, by its instructor. A public retreat keeps its dates, places and price. */
export function saveRetreat(
  db: Db,
  instructorId: string,
  retreatId: string | null,
  text: RetreatText,
  facts: RetreatFacts | null,
  intent: "draft" | "pending",
  today: string,
  now: string,
): { retreat: Retreat; submitted: boolean } {
  if (!isApprovedInstructor(db, instructorId)) throw new RuleError("Only instructors of the house create retreats.", "forbidden");
  checkText(text);
  const clean = {
    title: text.title.trim(),
    summary: text.summary?.trim() || null,
    description: text.description.trim(),
    program: text.program?.trim() || null,
  };

  if (!retreatId) {
    if (!facts) throw new RuleError("Choose a start date from tomorrow on.");
    checkFacts(db, facts, today);
    const base = slugify(`${clean.title} ${MONTHS[Number(facts.starts_on.slice(5, 7)) - 1]} ${facts.starts_on.slice(0, 4)}`) || "retreat";
    const retreat: Retreat = {
      id: randomUUID(),
      instructor_id: instructorId,
      booking_id: null,
      slug: uniqueSlug(base, (s) => db.retreats.some((r) => r.slug === s)),
      ...clean,
      starts_on: facts.starts_on,
      duration_days: facts.duration_days,
      ends_on: addDays(facts.starts_on, facts.duration_days - 1),
      capacity: facts.capacity,
      price_cents: facts.price_cents,
      currency: facts.currency ?? "EUR",
      cover_path: null,
      status: intent,
      review_note: null,
      submitted_at: intent === "pending" ? now : null,
      approved_at: null,
      created_at: now,
      updated_at: now,
    };
    prepareBooking(db, retreat, now);
    db.retreats.push(retreat);
    return { retreat, submitted: intent === "pending" };
  }

  const r = db.retreats.find((x) => x.id === retreatId && x.instructor_id === instructorId);
  if (!r) throw new RuleError("Retreat not found.", "not_found");
  const before = r.status;
  const next: RetreatStatus = before === "approved" ? "approved" : intent;

  if (facts) {
    const changed =
      facts.starts_on !== r.starts_on ||
      facts.duration_days !== r.duration_days ||
      facts.capacity !== r.capacity ||
      facts.price_cents !== r.price_cents ||
      (facts.currency ?? r.currency) !== r.currency;
    if (before === "approved" && changed) {
      throw new RuleError("Dates, seats and price of a public retreat are changed by the house.", "forbidden");
    }
    if (changed) {
      if (facts.starts_on !== r.starts_on && (!isDay(facts.starts_on) || facts.starts_on <= today)) {
        throw new RuleError("Choose a start date from tomorrow on.");
      }
      if (!Number.isInteger(facts.duration_days) || facts.duration_days < 1 || facts.duration_days > 14) throw new RuleError("A retreat lasts 1 to 14 days.");
      if (!Number.isInteger(facts.capacity) || facts.capacity < 1 || facts.capacity > 60) throw new RuleError("Places: between 1 and 60.");
      if (facts.capacity !== r.capacity && facts.capacity > db.settings.beds) {
        throw new RuleError(`The house sleeps ${db.settings.beds}. A retreat takes at most ${db.settings.beds} participants.`);
      }
      if (!Number.isInteger(facts.price_cents) || facts.price_cents < 0 || facts.price_cents > 10_000_000) throw new RuleError("Please enter the price in euros.");
      r.starts_on = facts.starts_on;
      r.duration_days = facts.duration_days;
      r.ends_on = addDays(facts.starts_on, facts.duration_days - 1);
      r.capacity = facts.capacity;
      r.price_cents = facts.price_cents;
      r.currency = facts.currency ?? r.currency;
    }
  }

  Object.assign(r, clean);
  r.status = next;
  if (next === "pending" && before !== "pending") r.submitted_at = now;
  r.updated_at = now;
  prepareBooking(db, r, now);
  syncBooking(db, r, before, now);
  return { retreat: r, submitted: next === "pending" && before !== "pending" };
}

export function setRetreatCover(db: Db, retreatId: string, instructorId: string | null, coverPath: string, now: string) {
  const r = db.retreats.find((x) => x.id === retreatId && (instructorId === null || x.instructor_id === instructorId));
  if (!r) throw new RuleError("Retreat not found.", "not_found");
  r.cover_path = coverPath;
  r.updated_at = now;
}

/** A draft is deleted and frees its days; anything else not yet public is withdrawn. */
export function withdrawRetreat(db: Db, instructorId: string, retreatId: string, now: string) {
  const r = db.retreats.find((x) => x.id === retreatId && x.instructor_id === instructorId);
  if (!r) throw new RuleError("Retreat not found.", "not_found");
  if (r.status === "approved") throw new RuleError("Only the house can change the status of this retreat.", "forbidden");
  if (r.status === "cancelled") return;
  if (r.status === "draft") {
    db.retreats = db.retreats.filter((x) => x.id !== r.id);
    const b = r.booking_id ? db.bookings.find((x) => x.id === r.booking_id) : undefined;
    if (b && b.status === "requested" && activeRetreatsOn(db, b.id).length === 0) {
      b.status = "cancelled";
      b.decided_at = now;
      b.updated_at = now;
    }
    return;
  }
  const before = r.status;
  r.status = "cancelled";
  r.updated_at = now;
  syncBooking(db, r, before, now);
}

export function approveRetreat(db: Db, retreatId: string, now: string): Retreat {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Retreat not found.");
  const before = r.status;
  r.status = "approved";
  r.review_note = null;
  if (before !== "approved") r.approved_at = now;
  r.updated_at = now;
  prepareBooking(db, r, now);
  syncBooking(db, r, before, now);
  return r;
}

export function rejectRetreat(db: Db, retreatId: string, note: string, now: string): Retreat {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Retreat not found.");
  const before = r.status;
  r.status = "rejected";
  r.review_note = note.trim().slice(0, 500) || null;
  r.updated_at = now;
  syncBooking(db, r, before, now);
  return r;
}

export function cancelRetreat(db: Db, retreatId: string, now: string): Retreat {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Retreat not found.");
  const before = r.status;
  r.status = "cancelled";
  r.updated_at = now;
  syncBooking(db, r, before, now);
  return r;
}

// ───────────── registrations: seats and waitlist

export const seatsTaken = (db: Db, retreatId: string) =>
  db.registrations.filter((g) => g.retreat_id === retreatId && g.status === "confirmed").length;
export const waitlistCount = (db: Db, retreatId: string) =>
  db.registrations.filter((g) => g.retreat_id === retreatId && g.status === "waitlisted").length;

function waitlistOrder(db: Db, retreatId: string): Registration[] {
  return db.registrations
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => g.retreat_id === retreatId && g.status === "waitlisted")
    .sort((a, b) => (a.g.created_at === b.g.created_at ? a.i - b.i : a.g.created_at < b.g.created_at ? -1 : 1))
    .map(({ g }) => g);
}

/** Place on the waitlist (1 is next), or null when not waiting. */
export function waitlistPosition(db: Db, registrationId: string): number | null {
  const g = db.registrations.find((x) => x.id === registrationId);
  if (!g || g.status !== "waitlisted") return null;
  return waitlistOrder(db, g.retreat_id).indexOf(g) + 1;
}

/** A seat if one is free, else the waitlist. Asking twice keeps the first place. */
export function register(
  db: Db,
  userId: string,
  retreatId: string,
  input: { full_name: string; phone: string; health: boolean; waiver: boolean },
  today: string,
  now: string,
): { registration: Registration; status: "confirmed" | "waitlisted"; waitlist_position: number | null; is_new: boolean } {
  const user = need(userById(db, userId), "Account not found.");
  if (!input.health || !input.waiver) throw new RuleError("Please confirm your health and accept the waiver.");
  const fullName = input.full_name.trim();
  const phone = input.phone.trim();
  if (fullName.length < 2 || fullName.length > 120) throw new RuleError("Please enter your full name.");
  if (!/^[+0-9 ()./-]{5,40}$/.test(phone)) throw new RuleError("Please enter a phone number we can reach you on.");

  const r = db.retreats.find((x) => x.id === retreatId && x.status === "approved");
  if (!r) throw new RuleError("This retreat is not open for registration.", "not_found");
  if (r.starts_on <= today) throw new RuleError("Registration for this retreat has closed.");

  const existing = db.registrations.find((g) => g.retreat_id === r.id && g.user_id === user.id);
  const position = (g: Registration) => (g.status === "waitlisted" ? waitlistOrder(db, r.id).indexOf(g) + 1 : null);

  if (existing && existing.status !== "cancelled") {
    return { registration: existing, status: existing.status as "confirmed" | "waitlisted", waitlist_position: position(existing), is_new: false };
  }

  const next = seatsTaken(db, r.id) < r.capacity ? "confirmed" : "waitlisted";
  const paid: PaidStatus = r.price_cents === 0 ? "waived" : "unpaid";
  let registration: Registration;
  if (existing) {
    Object.assign(existing, {
      full_name: fullName,
      phone,
      email: user.email,
      health_confirmed: true,
      waiver_accepted: true,
      status: next,
      paid_status: paid,
      confirmed_at: next === "confirmed" ? now : null,
      cancelled_at: null,
      created_at: now,
      updated_at: now,
    } satisfies Partial<Registration>);
    // back of the waitlist: the newest entry is last in the document too
    db.registrations = [...db.registrations.filter((g) => g !== existing), existing];
    registration = existing;
  } else {
    registration = {
      id: randomUUID(),
      retreat_id: r.id,
      user_id: user.id,
      full_name: fullName,
      email: user.email,
      phone,
      health_confirmed: true,
      waiver_accepted: true,
      status: next,
      paid_status: paid,
      confirmed_at: next === "confirmed" ? now : null,
      cancelled_at: null,
      created_at: now,
      updated_at: now,
    };
    db.registrations.push(registration);
  }
  user.full_name = user.full_name ?? fullName;
  user.phone = user.phone ?? phone;
  return { registration, status: next, waitlist_position: position(registration), is_new: true };
}

/** Moves people up from the waitlist while seats are free; returns who moved up. */
export function promoteWaitlist(db: Db, retreatId: string, now: string): string[] {
  const r = db.retreats.find((x) => x.id === retreatId);
  if (!r || r.status !== "approved") return [];
  const free = r.capacity - seatsTaken(db, r.id);
  if (free <= 0) return [];
  return waitlistOrder(db, r.id)
    .slice(0, free)
    .map((g) => {
      g.status = "confirmed";
      g.confirmed_at = now;
      g.updated_at = now;
      return g.id;
    });
}

/** Own registration, or any for the admin. A freed seat goes to the first person waiting. */
export function cancelRegistration(db: Db, registrationId: string, actor: { id: string; admin: boolean }, now: string): string[] {
  const g = db.registrations.find((x) => x.id === registrationId);
  if (!g || (g.user_id !== actor.id && !actor.admin)) throw new RuleError("Registration not found.", "not_found");
  if (g.status === "cancelled") return [];
  const wasConfirmed = g.status === "confirmed";
  g.status = "cancelled";
  g.cancelled_at = now;
  g.updated_at = now;
  return wasConfirmed ? promoteWaitlist(db, g.retreat_id, now) : [];
}

export function setPaidStatus(db: Db, registrationId: string, status: PaidStatus, now: string) {
  if (!["unpaid", "pending", "paid", "refunded", "waived"].includes(status)) throw new RuleError("Choose a payment status.");
  const g = need(db.registrations.find((x) => x.id === registrationId), "Registration not found.");
  g.paid_status = status;
  g.updated_at = now;
}

// ───────────── instructors

export type ProfileInput = {
  display_name: string;
  headline: string | null;
  bio: string | null;
  country: string | null;
  instagram: string | null;
  website: string | null;
  video_url: string | null;
};

/** The instructor's own words; level, slug and status stay with the house. */
export function saveProfile(db: Db, instructorId: string, p: ProfileInput, photoPath: string | null, now: string) {
  const i = instructorOf(db, instructorId);
  if (!i || i.status !== "approved") throw new RuleError("Only instructors of the house have a profile.", "forbidden");
  if (p.display_name.trim().length < 2 || p.display_name.length > 120) throw new RuleError("Please enter your name.");
  if ((p.headline ?? "").length > 140) throw new RuleError("The line under your name can be 140 characters at most.");
  if ((p.bio ?? "").length > 2000) throw new RuleError("Your story can be 2000 characters at most.");
  for (const url of [p.website, p.video_url]) {
    if (url && !/^https?:\/\//i.test(url)) throw new RuleError("Links start with https://");
  }
  Object.assign(i, {
    display_name: p.display_name.trim(),
    headline: p.headline?.trim() || null,
    bio: p.bio?.trim() || null,
    country: p.country?.trim().slice(0, 80) || null,
    instagram: p.instagram?.trim().slice(0, 80) || null,
    website: p.website?.trim() || null,
    video_url: p.video_url?.trim() || null,
    ...(photoPath ? { photo_path: photoPath } : {}),
    updated_at: now,
  } satisfies Partial<Instructor>);
}

export function setInstructorStatus(db: Db, instructorId: string, status: "approved" | "rejected", now: string) {
  const i = need(instructorOf(db, instructorId), "Instructor not found.");
  i.status = status;
  i.updated_at = now;
}

// ───────────── help build the center

export function addIdea(db: Db, input: { full_name: string; email: string; idea: string; link: string | null }, now: string) {
  db.ideas.push({
    id: randomUUID(),
    full_name: input.full_name,
    email: normEmail(input.email),
    idea: input.idea,
    link: input.link,
    status: "new",
    created_at: now,
  });
}

export function markIdea(db: Db, ideaId: string, status: "new" | "read" | "archived") {
  const idea = db.ideas.find((i) => i.id === ideaId);
  if (idea) idea.status = status;
}

/** A place counts as taken when it is paid, or held and its checkout has not run out. */
export function plaqueIsTaken(p: Plaque, nowMs: number): boolean {
  if (p.status === "paid" || p.status === "approved" || p.status === "installed") return true;
  return p.status === "held" && p.held_until !== null && Date.parse(p.held_until) > nowMs;
}

/** Holds a place on the house while the buyer pays. */
export function reservePlaque(
  db: Db,
  input: { spot: string; full_name: string; email: string; inscription: string; note: string | null },
  now: string,
  minutes = 35,
): { outcome: "held" | "full" | "unknown"; plaque?: Plaque; label?: string } {
  const spot = db.spots.find((s) => s.key === input.spot);
  if (!spot) return { outcome: "unknown" };
  const nowMs = Date.parse(now);
  const taken = db.plaques.filter((p) => p.spot === spot.key && plaqueIsTaken(p, nowMs)).length;
  if (taken >= spot.places) return { outcome: "full", label: spot.label };
  const plaque: Plaque = {
    id: randomUUID(),
    spot: spot.key,
    full_name: input.full_name,
    email: normEmail(input.email),
    inscription: input.inscription,
    note: input.note,
    status: "held",
    held_until: new Date(nowMs + minutes * 60_000).toISOString(),
    amount_cents: spot.price_cents,
    currency: "eur",
    stripe_session_id: null,
    paid_at: null,
    created_at: now,
    updated_at: now,
  };
  db.plaques.push(plaque);
  return { outcome: "held", plaque, label: spot.label };
}

export function attachPlaqueSession(db: Db, plaqueId: string, sessionId: string, now: string) {
  const p = db.plaques.find((x) => x.id === plaqueId);
  if (p) {
    p.stripe_session_id = sessionId;
    p.updated_at = now;
  }
}

/** Stripe says paid. Only a held (or run-out) place turns paid, once. */
export function markPlaquePaid(db: Db, plaqueId: string, sessionId: string, amountCents: number, now: string): Plaque | null {
  const p = db.plaques.find((x) => x.id === plaqueId);
  if (!p || (p.status !== "held" && p.status !== "expired")) return null;
  p.status = "paid";
  p.paid_at = now;
  p.stripe_session_id = sessionId;
  if (amountCents) p.amount_cents = amountCents;
  p.updated_at = now;
  return p;
}

/** The checkout ran out: the place is free again. */
export function releasePlaque(db: Db, plaqueId: string, now: string) {
  const p = db.plaques.find((x) => x.id === plaqueId);
  if (p && p.status === "held") {
    p.status = "expired";
    p.updated_at = now;
  }
}

/** Support recorded once per Stripe checkout. Returns null when it was already there. */
export function addContribution(
  db: Db,
  input: { stripe_session_id: string; amount_cents: number; currency: string; email: string | null; full_name: string | null },
  now: string,
) {
  if (db.contributions.some((c) => c.stripe_session_id === input.stripe_session_id)) return null;
  const contribution = { id: randomUUID(), ...input, created_at: now };
  db.contributions.push(contribution);
  return contribution;
}

const PLAQUE_REVIEW: PlaqueStatus[] = ["paid", "approved", "installed", "cancelled"];

/** The admin reads the text, corrects it, accepts it, marks it as on the house, or cancels it. */
export function updatePlaque(db: Db, plaqueId: string, status: PlaqueStatus, inscription: string, now: string): Plaque {
  if (!PLAQUE_REVIEW.includes(status)) throw new RuleError("Choose a status.");
  const text = inscription.trim().replace(/\s+/g, " ");
  if (text.length < 1 || text.length > 60) throw new RuleError("The text has 1 to 60 characters.");
  const p = need(db.plaques.find((x) => x.id === plaqueId), "This place was not found.");
  if (p.status === "held" || p.status === "expired") throw new RuleError("This place was never paid.");
  p.status = status;
  p.inscription = text;
  p.updated_at = now;
  return p;
}

export function updateSpot(db: Db, key: string, places: number, priceCents: number) {
  if (!Number.isInteger(places) || places < 0 || places > 500) throw new RuleError("Places: a number from 0 to 500.");
  if (!Number.isInteger(priceCents) || priceCents < 100 || priceCents > 10_000_000) throw new RuleError("Price: whole euros from 1 to 100,000.");
  const spot = need(db.spots.find((s) => s.key === key), "Spot not found.");
  spot.places = places;
  spot.price_cents = priceCents;
}
