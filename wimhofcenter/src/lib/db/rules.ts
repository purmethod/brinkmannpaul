/**
 * The house rules. Each function takes the whole document and changes it in place, or throws a
 * RuleError with a sentence for the person in front of the screen. They run inside a
 * compare-and-swap (store.ts), so every check and every change happen on the latest state.
 *
 * Plain TypeScript (no Next.js), so the tests run them directly: node --test tests/
 */
import { randomBytes, randomUUID } from "node:crypto";
import type { AirbnbBooking, AirbnbCalendar, Application, Db, Instructor, Mail, PaidStatus, Plaque, PlaqueStatus, Registration, Retreat, Role, Stay, User } from "./types.ts";
import { DEFAULT_BEDS, DEFAULT_PRICE_CENTS, DEFAULT_SPOTS, HOLD_HOURS, RETIRED_SPOTS, STAY_BEDS, STAY_WEEK_CENTS, STAY_WEEKS_MAX, TEAM_SIZE } from "./types.ts";
import { linkToken } from "../session.ts";
import { houseDay } from "../day.ts";
import { stayEnd } from "../stay-days.ts";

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
    settings: { beds: DEFAULT_BEDS, price_cents: DEFAULT_PRICE_CENTS, open_weekends: null, call_at: null, call_link: null, arrival_note: null, after_note: null, updated_at: now },
    users: [],
    instructors: [],
    applications: [],
    codes: [],
    blocks: [],
    retreats: [],
    team: [],
    registrations: [],
    ideas: [],
    messages: [],
    spots: DEFAULT_SPOTS.map((s) => ({ ...s })),
    plaques: [],
    contributions: [],
    stays: [],
    airbnb_calendars: [],
    airbnb_bookings: [],
    mails: [],
  };
}

// ───────────── small tools

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A real day: "2027-04-31" is none (Date would roll it on to 1 May). */
export const isDay = (v: string) => ISO_DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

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
  input: { email: string; password: string; full_name?: string | null; phone?: string | null; role?: Role; newsletter?: boolean },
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
    newsletter_at: input.newsletter ? now : null,
  };
  db.users.push(user);
  return user;
}

/** Yes or no to the newsletter; a yes keeps the day it was first given. */
export function setNewsletter(db: Db, userId: string, on: boolean, now: string) {
  const u = userById(db, userId);
  if (!u) throw new RuleError("Account not found.", "not_found");
  const at = on ? (u.newsletter_at ?? now) : null;
  if ((u.newsletter_at ?? null) === at) return;
  u.newsletter_at = at;
  u.updated_at = now;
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

/** The e-mail and page text for someone who applied to teach, in their language ({name}, {time}). */
export type ApplyWords = {
  /** the language tag the call's time is written in, e.g. "de" */
  tag: string;
  subject: string;
  hello: string;
  received: string;
  callSet: string;
  callLater: string;
  status: string;
};
export const APPLY_WORDS_EN: ApplyWords = {
  tag: "en-GB",
  subject: "We have your application · Wim Hof Center",
  hello: "Hello {name},",
  received: "we have received your application to teach at the Wim Hof Center. Thank you.",
  callSet: "Next comes a video call in which you introduce yourself. The next one is on {time} (Polish time); the invitation with the link comes by e-mail.",
  callLater: "Next comes a video call in which you introduce yourself. We write to you with the date and time.",
  status: "You can see where it stands here:",
};

export type ApplicationInput = {
  full_name: string;
  email: string;
  /** a certified Wim Hof Method instructor */
  whm_certified: boolean;
  /** a retired one: every Wim Hof Method instructor may teach here */
  whm_retired?: boolean;
  /** a yoga teacher: teaches in a team with a Wim Hof Method instructor, never leads alone */
  yoga_teacher?: boolean;
  /** the profile in the official instructor directory, or a page that shows the teaching */
  profile_url?: string | null;
  /** optional: @name, name, or a link to the profile (see instagramName) */
  instagram?: string | null;
  /** from an instructor of the house: in at once */
  referral_code?: string | null;
  /** the confirmation in the applicant's language (English without) */
  words?: ApplyWords;
};

/** What an applicant said they are, in a few words for the admin. */
export function applicantIs(a: Pick<Application, "whm_certified" | "whm_retired" | "yoga_teacher">): string {
  return [
    a.whm_certified ? "Certified Wim Hof Method instructor" : null,
    a.whm_retired ? "Retired Wim Hof Method instructor" : null,
    a.yoga_teacher ? "Yoga teacher" : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export type ApplyOutcome = "pending" | "approved" | "duplicate" | "member";

const URL_RE = /^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]+$/i;

/**
 * Apply to teach: name, e-mail, Wim Hof Method instructor (certified or retired) or yoga teacher, a link if there is one. A valid invitation code from
 * an instructor of the house approves at once; every other application waits for the admin, who
 * meets each applicant in a group video call first (the profile link helps to prepare it).
 * The account is the signed-in one, the one this address already has, or a new one without a password.
 */
export function submitApplication(
  db: Db,
  input: ApplicationInput,
  account: { userId: string } | { passwordHash: string },
  now: string,
): { outcome: ApplyOutcome; application?: Application; user?: User; newUser?: boolean } {
  const email = normEmail(input.email);
  const fullName = input.full_name.trim();
  const profileUrl = input.profile_url?.trim() || null;
  const code = input.referral_code ? input.referral_code.trim().toUpperCase() : "";
  if (fullName.length < 2 || fullName.length > 120) throw new RuleError("Please enter your full name.");
  if (!input.whm_certified && !input.whm_retired && !input.yoga_teacher) {
    throw new RuleError("Tick what you are: Wim Hof Method instructor, certified or retired, or yoga teacher.", "neither");
  }
  if (input.whm_certified && input.whm_retired) throw new RuleError("Certified or retired: tick one of the two.", "both");
  if (profileUrl && (!URL_RE.test(profileUrl) || profileUrl.length > 300)) throw new RuleError("The link starts with https://");
  const instagram = instagramName(input.instagram);
  const codeRow = code
    ? db.codes.find((c) => c.code === code && !c.used_by_application && isApprovedInstructor(db, c.instructor_id)) ?? null
    : null;
  if (code && !codeRow) throw new RuleError("This invitation code is not valid, or has been used. Check it, or leave it empty.", "code");

  const existing = userByEmail(db, email);
  if (existing && instructorOf(db, existing.id)?.status === "approved") return { outcome: "member" };
  if (db.applications.some((a) => a.status === "pending" && a.email === email)) return { outcome: "duplicate" };

  let user: User;
  let newUser = false;
  if ("userId" in account) {
    user = need(userById(db, account.userId), "Account not found.");
    if (user.email !== email) throw new RuleError("Apply with the e-mail of your account.");
  } else if (existing) {
    user = existing;
  } else {
    user = createUser(db, { email, password: account.passwordHash, full_name: fullName }, now);
    newUser = true;
  }

  const application: Application = {
    id: randomUUID(),
    user_id: user.id,
    full_name: fullName,
    email,
    country: "",
    cert_level: input.whm_certified || input.whm_retired ? 1 : 0,
    certificate_path: "",
    years_experience: 0,
    sessions_led: 0,
    video_url: "",
    motivation: "",
    referral_code: codeRow?.code ?? null,
    phone: null,
    website: null,
    instagram,
    bio: null,
    photo_path: null,
    whm_certified: input.whm_certified,
    whm_retired: Boolean(input.whm_retired),
    yoga_teacher: Boolean(input.yoga_teacher),
    profile_url: profileUrl,
    status: "pending",
    reviewed_by: null,
    reviewed_at: null,
    instructor_id: null,
    invited_to: null,
    created_at: now,
  };
  db.applications.push(application);

  // the admin hears of every application
  const what = applicantIs(application);
  for (const admin of db.users.filter((u) => u.role === "admin")) {
    queueMail(
      db,
      {
        to: admin.email,
        topic: `application:${application.id}`,
        subject: codeRow ? `New instructor, invited: ${fullName}` : `Instructor application: ${fullName}`,
        body: [
          hello(admin.full_name),
          `${fullName} (${email}) ${codeRow ? "has joined with an invitation" : "applies to teach"}: ${what}.`,
          profileUrl ? `Profile: ${profileUrl}` : "No profile link.",
          ...(instagram ? [`Instagram: https://instagram.com/${instagram}`] : []),
          codeRow ? "Nothing to do: the invitation approved them." : "Approve or decline it here:",
          signInLink(db, admin.id, now, `/admin/applications/${application.id}`),
        ].join("\n\n"),
      },
      now,
    );
  }

  if (codeRow) {
    codeRow.used_by_application = application.id;
    codeRow.used_at = now;
    approveApplication(db, application.id, codeRow.instructor_id, now);
    return { outcome: "approved", application, user, newUser };
  }

  // the applicant hears at once: received, and next a video call to introduce themselves
  const w = input.words ?? APPLY_WORDS_EN;
  queueMail(
    db,
    {
      to: email,
      topic: `applied:${application.id}`,
      subject: w.subject,
      body: [
        w.hello.replace("{name}", fullName.split(/\s+/)[0] || fullName),
        w.received,
        applicationNext(db, now, w),
        w.status,
        signInLink(db, user.id, now, "/me"),
      ].join("\n\n"),
    },
    now,
  );
  return { outcome: "pending", application, user, newUser };
}

/** What happens next with an application that waits: one or two sentences, for the mail and the page. */
export function applicationNext(db: Db, now: string, w: ApplyWords = APPLY_WORDS_EN): string {
  const call = nextCall(db, now);
  if (!call) return w.callLater;
  const time =
    w.tag === "en-GB"
      ? houseTime(call.at)
      : new Intl.DateTimeFormat(w.tag, { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(call.at));
  return w.callSet.replace("{time}", time);
}

// ───────────── the group video call with new instructors

/** The next group video call, if one is set and still ahead. */
export function nextCall(db: Db, now: string): { at: string; link: string } | null {
  const { call_at: at, call_link: link } = db.settings;
  return at && link && at > now ? { at, link } : null;
}

/** Sets the next call (on the house's clock, as a date-time field gives it), or clears it. */
export function setCall(db: Db, houseClock: string | null, link: string | null, now: string) {
  if (!houseClock) {
    db.settings.call_at = null;
    db.settings.updated_at = now;
    return;
  }
  const at = fromHouseClock(houseClock);
  if (!at) throw new RuleError("Enter the date and time of the call.");
  if (at <= now) throw new RuleError("The call has to be ahead.");
  if (Date.parse(at) - Date.parse(now) > 366 * 86_400_000) throw new RuleError("Set a call within the next year.");
  const url = (link ?? "").trim();
  if (!/^https:\/\//i.test(url) || !URL_RE.test(url) || url.length > 500) {
    throw new RuleError("Enter the link of the call (https://…), as Zoom, Google Meet or Jitsi give it.");
  }
  db.settings.call_at = at;
  db.settings.call_link = url;
  db.settings.updated_at = now;
}

/** Applicants who wait and are not invited to the next call yet. */
export const toInvite = (db: Db, now: string) => {
  const call = nextCall(db, now);
  return call ? db.applications.filter((a) => a.status === "pending" && a.invited_to !== call.at) : [];
};

/** The invitation to the next call, as a mail: date, time and link. */
export function callInvitation(db: Db, name: string | null, now: string): { subject: string; body: string } {
  const call = need(nextCall(db, now), "Set the date and the link of the next call first.");
  return {
    subject: `Video call on ${houseTime(call.at)} (Polish time) · Wim Hof Center`,
    body: [
      hello(name),
      "thank you for applying to teach at the Wim Hof Center. We meet new instructors in a short group video call, and we would like to meet you:",
      `${houseTime(call.at)} (Polish time)\n${call.link}`,
      "It takes about 45 minutes. If you cannot come, reply to this e-mail, and we invite you to the next one.",
    ].join("\n\n"),
  };
}

/**
 * On the day of the call (the daily run, early in the morning): a reminder with the time and the link
 * to everyone invited to it who still waits, once. Returns how many were written.
 */
export function callReminders(db: Db, now: string): number {
  const call = nextCall(db, now);
  if (!call || houseDay(call.at) !== houseDay(now)) return 0;
  const clock = houseTime(call.at).split(", ").at(-1);
  let written = 0;
  for (const a of db.applications.filter((x) => x.status === "pending" && x.invited_to === call.at)) {
    const mail = queueMail(
      db,
      {
        to: a.email,
        topic: `call-today:${a.id}:${call.at}`,
        subject: `Today at ${clock} (Polish time): our video call · Wim Hof Center`,
        body: [
          hello(a.full_name),
          `a short reminder: we meet today at ${clock} (Polish time), for about 45 minutes.`,
          call.link,
          "If you cannot come, reply to this e-mail, and we invite you to the next one.",
        ].join("\n\n"),
      },
      now,
    );
    if (mail) written++;
  }
  return written;
}

/** Invites every applicant who waits to the next call, once each. Returns how many were invited. */
export function inviteToCall(db: Db, now: string): number {
  const call = need(nextCall(db, now), "Set the date and the link of the next call first.");
  const invite = toInvite(db, now);
  for (const a of invite) {
    queueMail(db, { to: a.email, topic: `call:${a.id}:${call.at}`, ...callInvitation(db, a.full_name, now) }, now);
    a.invited_to = call.at;
  }
  return invite.length;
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
  reviewerId: string,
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
      // a Wim Hof Method instructor stays one, whatever a later application ticks
      cert_level: Math.max(a.cert_level, instructor.cert_level),
      years_experience: a.years_experience || instructor.years_experience,
      sessions_led: a.sessions_led || instructor.sessions_led,
      yoga_teacher: a.yoga_teacher || instructor.yoga_teacher,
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
      country: a.country || null,
      cert_level: a.cert_level,
      years_experience: a.years_experience || null,
      sessions_led: a.sessions_led || null,
      headline: null,
      bio: a.bio?.slice(0, 2000) ?? null,
      photo_path: photoPath,
      instagram: a.instagram,
      website: a.website,
      video_url: a.video_url || null,
      yoga_teacher: a.yoga_teacher,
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
  a.reviewed_by = reviewerId;
  a.reviewed_at = now;
  a.instructor_id = user.id;
  a.user_id = user.id;

  queueMail(
    db,
    {
      to: user.email,
      topic: `welcome:${a.id}`,
      subject: "Welcome: you teach at the Wim Hof Center",
      body: [
        hello(a.full_name),
        "welcome to the house. You teach at the Wim Hof Center now, at the place where the method was born.",
        "First, add a photo and a few lines about you. That is your profile on the website:",
        signInLink(db, user.id, now, "/dashboard/profile"),
        "When a weekend is full, you get an e-mail. Take it on in your dashboard: the first instructor to take it on leads it. Your dashboard also has three invitations to pass on to instructors you trust.",
      ].join("\n\n"),
    },
    now,
  );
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

// ───────────── the outbox

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Links in mails start with this; the sender puts in the site's address. */
export const SITE = "{site}";

/** "Thursday 10 to Sunday 13 June 2027" */
export function weekendLabel(thursday: string): string {
  const a = new Date(`${thursday}T00:00:00Z`);
  const b = new Date(`${weekendEnd(thursday)}T00:00:00Z`);
  const month = (d: Date) => MONTH_NAMES[d.getUTCMonth()];
  const head = `${DAY_NAMES[a.getUTCDay()]} ${a.getUTCDate()}`;
  const tail = `${DAY_NAMES[b.getUTCDay()]} ${b.getUTCDate()} ${month(b)} ${b.getUTCFullYear()}`;
  if (a.getUTCMonth() === b.getUTCMonth()) return `${head} to ${tail}`;
  if (a.getUTCFullYear() === b.getUTCFullYear()) return `${head} ${month(a)} to ${tail}`;
  return `${head} ${month(a)} ${a.getUTCFullYear()} to ${tail}`;
}

/** "10–13 June" */
function shortWeekend(thursday: string): string {
  const a = new Date(`${thursday}T00:00:00Z`);
  const b = new Date(`${weekendEnd(thursday)}T00:00:00Z`);
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()}–${b.getUTCDate()} ${MONTH_NAMES[b.getUTCMonth()]}`;
  return `${a.getUTCDate()} ${MONTH_NAMES[a.getUTCMonth()]} – ${b.getUTCDate()} ${MONTH_NAMES[b.getUTCMonth()]}`;
}

export function euros(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency, maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}

const SIGNATURE = "Wim Hof Center · Śnieżka, Poland\nA house of the Wim Hof Foundation";
const hello = (name: string | null | undefined) => `Hello ${(name ?? "").trim().split(/\s+/)[0] || "there"},`;

/** Writes an e-mail to the outbox. The same topic goes to the same address once. */
export function queueMail(db: Db, input: { to: string; subject: string; body: string; topic: string }, now: string): Mail | null {
  const to = normEmail(input.to);
  if (!to || db.mails.some((m) => m.topic === input.topic && m.to_email === to)) return null;
  const nowMs = Date.parse(now);
  // sent mails are kept for four months
  db.mails = db.mails.filter((m) => !m.sent_at || nowMs - Date.parse(m.sent_at) < 120 * 86_400_000);
  const mail: Mail = {
    id: randomUUID(),
    to_email: to,
    subject: input.subject,
    body: `${input.body.trim()}\n\n${SIGNATURE}\n`,
    topic: input.topic,
    created_at: now,
    sent_at: null,
    tries: 0,
    next_try_at: null,
    error: null,
  };
  db.mails.push(mail);
  return mail;
}

export const MAX_TRIES = 6;

/** The sender takes the mails that are due and holds them for a while, so two senders never send one twice. */
/** Is a mail due to go out (new, or its pause after a failed try is over)? */
export function mailsDue(db: Db, now: string): boolean {
  const nowMs = Date.parse(now);
  return db.mails.some((m) => !m.sent_at && m.tries < MAX_TRIES && (!m.next_try_at || Date.parse(m.next_try_at) <= nowMs));
}

export function claimMails(db: Db, now: string, limit = 20): Mail[] {
  const nowMs = Date.parse(now);
  const due = db.mails
    .filter((m) => !m.sent_at && m.tries < MAX_TRIES && (!m.next_try_at || Date.parse(m.next_try_at) <= nowMs))
    .slice(0, limit);
  for (const m of due) {
    m.tries += 1;
    m.next_try_at = new Date(nowMs + 10 * 60_000 * m.tries).toISOString();
  }
  return due.map((m) => ({ ...m, body: freshLinks(db, m.body, m.to_email, nowMs) }));
}

/**
 * A waiting mail, to send from the admin's own mailbox while the house has none (or after it failed):
 * its links are signed afresh. Null for one already sent, or one that is not to go out.
 */
export function mailByHand(db: Db, mailId: string, now: string): Mail | null {
  const m = db.mails.find((x) => x.id === mailId);
  if (!m || m.sent_at || m.error === NOT_SENT) return null;
  return { ...m, body: freshLinks(db, m.body, m.to_email, Date.parse(now)) };
}

/** The admin sent it from their own mailbox: the outbox does not send it again. */
export function sentByHand(db: Db, mailId: string, now: string) {
  const m = need(db.mails.find((x) => x.id === mailId), "Mail not found.");
  if (m.sent_at || m.error === NOT_SENT) return;
  mailSent(db, m.id, now);
}

const LINK_IN_MAIL = /\/in\?t=([0-9a-f-]{36})\.\d+\.[\w-]+/g;

/**
 * A mail can wait in the outbox for days (until the mailbox is set up, or while it retries). Its
 * sign-in links are signed again when it goes out, so they work for 7 days from then: only for the
 * account the mail goes to.
 */
function freshLinks(db: Db, body: string, to: string, nowMs: number): string {
  return body.replace(LINK_IN_MAIL, (link, userId: string) => {
    const u = userById(db, userId);
    if (!u || normEmail(u.email) !== normEmail(to)) return link;
    return `/in?t=${linkToken(db.secret, u.id, u.password, nowMs)}`;
  });
}

export function mailSent(db: Db, mailId: string, now: string) {
  const m = db.mails.find((x) => x.id === mailId);
  if (!m) return;
  m.sent_at = now;
  m.next_try_at = null;
  m.error = null;
  holdFromMail(db, m.topic, now);
}

/** Mails that tell someone a place is held for them who did not see it on the site: payments opened, or they moved up. */
const TOLD_BY_MAIL = /^(hold|promoted):/;

/** The 24 hours to pay count from when that mail went out, not from when it was written. */
function holdFromMail(db: Db, topic: string, now: string) {
  if (!TOLD_BY_MAIL.test(topic)) return;
  const g = db.registrations.find((x) => x.id === topic.split(":")[1]);
  if (!g || g.status !== "confirmed" || !g.hold_until || (g.paid_status !== "unpaid" && g.paid_status !== "pending")) return;
  const end = holdEnd(now);
  if (end > g.hold_until) {
    g.hold_until = end;
    g.updated_at = now;
  }
}

/** Has the person not yet been told of their held place (the mail waits, or keeps failing)? */
function notYetTold(db: Db, registrationId: string): boolean {
  return db.mails.some(
    (m) => !m.sent_at && m.error !== NOT_SENT && TOLD_BY_MAIL.test(m.topic) && m.topic.split(":")[1] === registrationId,
  );
}

/** Tried later again, after a longer pause each time. */
export function mailFailed(db: Db, mailId: string, error: string) {
  const m = db.mails.find((x) => x.id === mailId);
  if (m) m.error = error.slice(0, 300);
}

/** The admin sends a mail again from the start. */
export function retryMail(db: Db, mailId: string) {
  const m = need(db.mails.find((x) => x.id === mailId), "Mail not found.");
  // one held back on purpose (a deadline from before payments opened) stays back: its place has a fresh mail
  if (m.sent_at || m.error === NOT_SENT) return;
  m.tries = 0;
  m.next_try_at = null;
  m.error = null;
}

// ───────────── the house: weekends and closed days

/** Places for participants: the house's beds less the instructors' three. */
/** Places for a weekend: the beds, less the team's and the five for stays (Paul: 20 beds, 3 + 5 + 12). */
export const placesFor = (beds: number) => Math.max(beds - TEAM_SIZE - STAY_BEDS, 1);
/** 0 Sunday, 1 Monday … 4 Thursday … 6 Saturday */
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const isThursday = (day: string) => isDay(day) && weekday(day) === 4;
/** The first Thursday on or after this day. */
export const nextThursday = (day: string) => addDays(day, (4 - weekday(day) + 7) % 7);
export const weekendEnd = (thursday: string) => addDays(thursday, 3);
export const weekendSlug = (thursday: string) => `weekend-${thursday}`;
export function thursdayOfSlug(slug: string): string | null {
  const m = /^weekend-(\d{4}-\d{2}-\d{2})$/.exec(slug);
  return m && isThursday(m[1]) ? m[1] : null;
}
/** Thursday to Sunday is a retreat; Monday to Wednesday the house rests and is looked after. */
export const isRestDay = (day: string) => [1, 2, 3].includes(weekday(day));

export const weekendOf = (db: Db, thursday: string) => db.retreats.find((r) => r.starts_on === thursday) ?? null;
export const weekendBlock = (db: Db, thursday: string) =>
  db.blocks.find((b) => overlaps(b.starts_on, b.ends_on, thursday, weekendEnd(thursday))) ?? null;

const SIGN_UP_AHEAD = 400;

/** The weekend's row, made with its first sign-up. */
export function openWeekend(db: Db, thursday: string, today: string, now: string): Retreat {
  if (!isThursday(thursday)) throw new RuleError("Retreats run Thursday to Sunday. Choose a weekend in the calendar.");
  if (thursday <= today) throw new RuleError("Applications for this weekend have closed.", "closed");
  if (daysBetween(today, thursday) > SIGN_UP_AHEAD) throw new RuleError("Applications open a year ahead. Choose an earlier weekend.");
  if (weekendBlock(db, thursday)) throw new RuleError("This weekend is booked. Choose another one.", "closed");
  const found = weekendOf(db, thursday);
  if (found) {
    if (found.status !== "approved") throw new RuleError("This weekend does not take place. Choose another one.", "closed");
    return found;
  }
  const r: Retreat = {
    id: randomUUID(),
    instructor_id: null,
    slug: weekendSlug(thursday),
    title: "Weekend retreat",
    starts_on: thursday,
    duration_days: 4,
    ends_on: weekendEnd(thursday),
    capacity: placesFor(db.settings.beds),
    price_cents: db.settings.price_cents,
    currency: "EUR",
    summary: null,
    description: "",
    program: null,
    cover_path: null,
    status: "approved",
    review_note: null,
    submitted_at: null,
    approved_at: now,
    full_at: null,
    led_at: null,
    created_at: now,
    updated_at: now,
  };
  db.retreats.push(r);
  return r;
}

export function blockDays(db: Db, start: string, end: string, note: string, adminId: string, now: string) {
  if (!isDay(start) || !isDay(end) || end < start) throw new RuleError("Select the days in the calendar.");
  const signedUp = db.retreats.some(
    (r) =>
      r.status === "approved" &&
      overlaps(r.starts_on, r.ends_on, start, end) &&
      db.registrations.some((g) => g.retreat_id === r.id && g.status !== "cancelled"),
  );
  if (signedUp) throw new RuleError("People have signed up for a weekend on these days. Cancel that weekend first.", "taken");
  if (db.airbnb_bookings.some((b) => b.starts_on <= end && start < b.ends_on)) {
    throw new RuleError("A booking on Airbnb falls on these days. Cancel it on Airbnb first.", "taken");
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

/** More or fewer beds: weekends no instructor has taken on yet get the new number of places. */
export function setBeds(db: Db, beds: number, now: string) {
  if (!Number.isInteger(beds) || beds < TEAM_SIZE + STAY_BEDS + 1 || beds > 200) {
    throw new RuleError(`Enter a number of beds between ${TEAM_SIZE + STAY_BEDS + 1} and 200.`);
  }
  db.settings.beds = beds;
  db.settings.updated_at = now;
  const today = houseDay(now);
  for (const r of db.retreats) {
    if (r.status !== "approved" || r.instructor_id || r.starts_on <= today) continue;
    r.capacity = placesFor(beds);
    r.updated_at = now;
    promoteWaitlist(db, r.id, now);
    noteFull(db, r, now);
  }
}

const MAX_PRICE_CENTS = 1_000_000;

/** The price of a place: weekends ahead take it; places already paid keep theirs. */
export function setPrice(db: Db, priceCents: number, now: string) {
  if (!Number.isInteger(priceCents) || priceCents < 0 || priceCents > MAX_PRICE_CENTS) {
    throw new RuleError("Enter the price of a place in euros, up to 10,000.");
  }
  db.settings.price_cents = priceCents;
  db.settings.updated_at = now;
  const today = houseDay(now);
  for (const r of db.retreats) {
    if (r.status !== "approved" || r.starts_on <= today) continue;
    r.price_cents = priceCents;
    r.updated_at = now;
  }
}

/**
 * Weekends open in waves: with a number set, only that many weekends ahead take applications; the
 * next one opens as the first one passes. Null opens every weekend of the year ahead.
 */
export function setOpenWeekends(db: Db, count: number | null, now: string) {
  if (count !== null && (!Number.isInteger(count) || count < 1 || count > 52)) {
    throw new RuleError("Open between 1 and 52 weekends, or all of them.");
  }
  db.settings.open_weekends = count;
  db.settings.updated_at = now;
}

/** A weekend that can take people at all: not booked, not called off. */
const takesPeople = (db: Db, thursday: string) => !weekendBlock(db, thursday) && weekendOf(db, thursday)?.status !== "cancelled";

/**
 * Not open yet: later than the weekends the house has opened. A weekend that already has people
 * in it stays open.
 */
/**
 * The first weekend after `after` (a Thursday) where a place can be taken now, within half a year, or
 * null: for someone who would rather have a sure place than wait.
 */
export function nextFreeWeekend(db: Db, after: string, today: string): string | null {
  let t = nextThursday(addDays(after > today ? after : today, 1));
  for (let n = 0; n < 26; n++, t = addDays(t, 7)) {
    if (opensLater(db, t, today)) continue;
    const r = weekendOf(db, t);
    if (r?.status === "cancelled") continue;
    const taken = r ? seatsTaken(db, r.id) : airbnbPlaces(db, t);
    if (weekendBlock(db, t) && taken === 0) continue;
    if (taken < (r ? r.capacity : placesFor(db.settings.beds))) return t;
  }
  return null;
}

export function opensLater(db: Db, thursday: string, today: string): boolean {
  const open = db.settings.open_weekends;
  if (!open || thursday <= today) return false;
  const r = weekendOf(db, thursday);
  if (r && db.registrations.some((g) => g.retreat_id === r.id && g.status !== "cancelled")) return false;
  if (airbnbPlaces(db, thursday) > 0) return false;
  let before = 0;
  for (let t = nextThursday(addDays(today, 1)); t < thursday; t = addDays(t, 7)) {
    if (takesPeople(db, t) && ++before >= open) return true;
  }
  return false;
}

// ───────────── applying: places, 24 hours to pay, waitlist

/** Places taken: sign-ups with a place, and what bookings on Airbnb take on that weekend. */
export function seatsTaken(db: Db, retreatId: string): number {
  const here = db.registrations.filter((g) => g.retreat_id === retreatId && g.status === "confirmed").length;
  if (!db.airbnb_bookings.length) return here;
  const r = db.retreats.find((x) => x.id === retreatId);
  return r ? here + airbnbPlaces(db, r.starts_on) : here;
}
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

/** A place at no price needs no payment. */
const startingPaidStatus = (r: Retreat): PaidStatus => (r.price_cents === 0 ? "waived" : "unpaid");

/** Until when a place is held for payment, from now. */
export const holdEnd = (now: string) => new Date(Date.parse(now) + HOLD_HOURS * 3_600_000).toISOString();

const WARSAW = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
/** "Friday 11 December, 14:10", in the house's time (Poland). */
export function houseTime(iso: string): string {
  const p = Object.fromEntries(WARSAW.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute}`;
}

const WARSAW_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** A moment as the house's clock shows it: "2027-01-14T19:00" (the value of a date-time field). */
export function toHouseClock(iso: string): string {
  const p = Object.fromEntries(WARSAW_CLOCK.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** "2027-01-14T19:00" on the house's clock (Poland) → the moment, in ISO. Null when it is no such time. */
export function fromHouseClock(clock: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(clock.trim());
  if (!m) return null;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  if (Number.isNaN(wall)) return null;
  // guess the moment, then correct it by what the house's clock shows (twice: once more near a change of time)
  let t = wall;
  for (let i = 0; i < 2; i++) {
    const [y, mo, d, h, mi] = toHouseClock(new Date(t).toISOString()).split(/[-T:]/).map(Number);
    t += wall - Date.UTC(y, mo - 1, d, h, mi);
  }
  const at = new Date(t).toISOString();
  return toHouseClock(at) === `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` ? at : null;
}

/** A place if one is free, else the waitlist. Asking twice keeps the first place. */
export function register(
  db: Db,
  userId: string,
  retreatId: string,
  input: { full_name: string; phone?: string; health?: boolean; waiver?: boolean },
  today: string,
  now: string,
): { registration: Registration; status: "confirmed" | "waitlisted"; waitlist_position: number | null; is_new: boolean } {
  const user = need(userById(db, userId), "Account not found.");
  const fullName = input.full_name.trim();
  const phone = (input.phone ?? "").trim();
  if (fullName.length < 2 || fullName.length > 120) throw new RuleError("Please enter your full name.");
  if (phone && !/^[+0-9 ()./-]{5,40}$/.test(phone)) throw new RuleError("Please enter a phone number we can reach you on.");

  const r = db.retreats.find((x) => x.id === retreatId && x.status === "approved");
  if (!r) throw new RuleError("This weekend is not open for applications.", "not_found");
  if (r.starts_on <= today) throw new RuleError("Applications for this weekend have closed.", "closed");

  const existing = db.registrations.find((g) => g.retreat_id === r.id && g.user_id === user.id);
  const position = (g: Registration) => (g.status === "waitlisted" ? waitlistOrder(db, r.id).indexOf(g) + 1 : null);

  if (existing && existing.status !== "cancelled") {
    return { registration: existing, status: existing.status as "confirmed" | "waitlisted", waitlist_position: position(existing), is_new: false };
  }

  const next = seatsTaken(db, r.id) < r.capacity ? "confirmed" : "waitlisted";
  const paid = startingPaidStatus(r);
  let registration: Registration;
  if (existing) {
    Object.assign(existing, {
      full_name: fullName,
      phone,
      email: user.email,
      health_confirmed: Boolean(input.health),
      waiver_accepted: Boolean(input.waiver),
      status: next,
      paid_status: existing.paid_status === "paid" ? "paid" : paid,
      hold_until: next === "confirmed" && existing.paid_status !== "paid" && paid === "unpaid" ? holdEnd(now) : null,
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
      health_confirmed: Boolean(input.health),
      waiver_accepted: Boolean(input.waiver),
      status: next,
      paid_status: paid,
      hold_until: next === "confirmed" && paid === "unpaid" ? holdEnd(now) : null,
      stripe_session_id: null,
      paid_at: null,
      confirmed_at: next === "confirmed" ? now : null,
      cancelled_at: null,
      created_at: now,
      updated_at: now,
    };
    db.registrations.push(registration);
  }
  user.full_name = user.full_name ?? fullName;
  user.phone = user.phone ?? (phone || null);
  return { registration, status: next, waitlist_position: position(registration), is_new: true };
}

/** What the participant reads about paying for a held place. */
function payLines(db: Db, r: Retreat, g: Registration, now: string): string {
  if (g.paid_status === "waived") return "There is nothing to pay.";
  return [
    `Your place is ${euros(r.price_cents, r.currency)}. Pay within ${HOLD_HOURS} hours, by ${houseTime(g.hold_until ?? holdEnd(g.updated_at))} (Polish time), and it is yours:`,
    signInLink(db, g.user_id, now),
    "If it is not paid by then, it goes to the next person waiting.",
  ].join("\n");
}

const NO_REFUNDS = "Paid places are not refunded. If you cannot come, you move your place to another weekend, in your account.";

/** A link that signs its person in and opens their weekends (7 days; a new password ends it). */
export function signInLink(db: Db, userId: string, now: string, next = "/me"): string {
  const u = userById(db, userId);
  if (!u) return `${SITE}${next}`;
  const query = next === "/me" ? "" : `&next=${encodeURIComponent(next)}`;
  return `${SITE}/in?t=${linkToken(db.secret, u.id, u.password, Date.parse(now))}${query}`;
}

/** Where a sign-in link takes this account: the admin, the dashboard, or the person's weekends. */
export function homeOf(db: Db, userId: string): string {
  const u = userById(db, userId);
  return u?.role === "admin" ? "/admin" : u && isApprovedInstructor(db, u.id) ? "/dashboard" : "/me";
}

/** Someone asks to sign in without a password: the link goes to the address, if it has an account. */
export function mailSignInLink(db: Db, email: string, now: string): boolean {
  const u = userByEmail(db, email);
  if (!u) return false;
  const home = homeOf(db, u.id);
  queueMail(
    db,
    {
      to: u.email,
      topic: `link:${u.id}:${now.slice(0, 15)}`,
      subject: "Your sign-in link: Wim Hof Center",
      body: [hello(u.full_name), "here is your link to sign in. It works for 7 days:", signInLink(db, u.id, now, home), "If you did not ask for it, you can leave this e-mail."].join("\n\n"),
    },
    now,
  );
  return true;
}

/** Before paying: the person confirms the health statement and accepts the waiver, once. */
export function confirmForPayment(db: Db, userId: string, registrationId: string, health: boolean, waiver: boolean, now: string) {
  const g = db.registrations.find((x) => x.id === registrationId && x.user_id === userId);
  if (!g) throw new RuleError("Application not found.", "not_found");
  if (g.health_confirmed && g.waiver_accepted) return;
  if (!health) throw new RuleError("Please confirm the health statement.");
  if (!waiver) throw new RuleError("Please accept the liability waiver.");
  g.health_confirmed = true;
  g.waiver_accepted = true;
  g.updated_at = now;
}

/** Signs a participant up for a weekend; the row is made with the first one. */
/**
 * The admin enters someone who asked by message or on the phone: as if they had applied themselves,
 * with the same place or waiting list and the same e-mails. A new address gets an account without a
 * password; its e-mails sign it in.
 */
export function addPerson(db: Db, input: { thursday: string; full_name: string; email: string }, passwordHash: string, today: string, now: string) {
  const fullName = input.full_name.trim().replace(/\s+/g, " ");
  const email = normEmail(input.email);
  if (fullName.length < 2 || fullName.length > 120) throw new RuleError("Please enter their full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) throw new RuleError("Please enter a valid e-mail address.");
  const known = userByEmail(db, email);
  const userId = known ? known.id : createUser(db, { email, password: passwordHash, full_name: fullName }, now).id;
  return signUp(db, userId, input.thursday, { full_name: fullName }, today, now);
}

export function signUp(
  db: Db,
  userId: string,
  thursday: string,
  input: { full_name: string; phone?: string; health?: boolean; waiver?: boolean },
  today: string,
  now: string,
) {
  if (opensLater(db, thursday, today)) throw new RuleError("This weekend opens for applications soon. Choose an earlier one.", "closed");
  const r = openWeekend(db, thursday, today, now);
  const out = register(db, userId, r.id, input, today, now);
  if (out.is_new) {
    const g = out.registration;
    const when = weekendLabel(r.starts_on);
    if (out.status === "confirmed") {
      queueMail(
        db,
        {
          to: g.email,
          topic: `signup:${g.id}:${g.created_at}`,
          subject:
            g.paid_status === "waived"
              ? `Your place: ${shortWeekend(r.starts_on)} at the Wim Hof Center`
              : `Pay within ${HOLD_HOURS} hours: your place ${shortWeekend(r.starts_on)}`,
          body: [
            hello(g.full_name),
            `a place for the weekend of ${when} is held for you. Arrival is on Thursday, departure on Sunday.`,
            payLines(db, r, g, now),
            NO_REFUNDS,
          ].join("\n\n"),
        },
        now,
      );
    } else {
      queueMail(
        db,
        {
          to: g.email,
          topic: `signup:${g.id}:${g.created_at}`,
          subject: `We will write to you: ${shortWeekend(r.starts_on)} at the Wim Hof Center`,
          body: [
            hello(g.full_name),
            `all places for the weekend of ${when} are taken. When a place frees up, you get an e-mail and can pay. Who asked first hears first.`,
            ...freeInstead(db, r.starts_on, today),
            `Your weekends: ${signInLink(db, g.user_id, now)}`,
          ].join("\n\n"),
        },
        now,
      );
    }
    noteFull(db, r, now);
  }
  return { ...out, retreat: r };
}

/** For the waitlist mail: the next weekend with a free place, as a line with its link. */
function freeInstead(db: Db, thursday: string, today: string): string[] {
  const t = nextFreeWeekend(db, thursday, today);
  return t ? [`Rather a sure place? The weekend of ${weekendLabel(t)} has places: {site}/retreats/${weekendSlug(t)}`] : [];
}

/** Every approved Wim Hof Method instructor of the house, and the admin: the ones who can lead a weekend. */
function whoCanLead(db: Db) {
  return [
    ...db.instructors.filter((i) => i.status === "approved" && leadsWeekends(i)).map((i) => ({ id: i.id, email: userById(db, i.id)?.email, name: i.display_name })),
    ...db.users
      .filter((u) => u.role === "admin" && !db.instructors.some((i) => i.id === u.id && i.status === "approved"))
      .map((u) => ({ id: u.id, email: u.email, name: u.full_name })),
  ];
}

/** When a full weekend without an instructor is asked about again: days before it starts. */
export const LEAD_AGAIN_DAYS = [21, 7];

/**
 * A full weekend that still has no instructor 21 and 7 days before (the daily run): every instructor
 * and the admin hear of it again, once each time. Not in the days right after the first mail.
 * Returns how many were written.
 */
export function leadReminders(db: Db, now: string): number {
  const today = houseDay(now);
  let written = 0;
  for (const r of db.retreats) {
    if (r.status !== "approved" || r.instructor_id || !r.full_at || seatsTaken(db, r.id) < r.capacity) continue;
    const days = daysBetween(today, r.starts_on);
    const at = LEAD_AGAIN_DAYS.filter((d) => days >= 0 && days <= d).at(-1);
    if (at === undefined || daysBetween(houseDay(r.full_at), today) < 3) continue;
    for (const p of whoCanLead(db)) {
      if (!p.email) continue;
      const mail = queueMail(
        db,
        {
          to: p.email,
          topic: `lead-again:${r.id}:${at}`,
          subject: `Still no instructor for ${shortWeekend(r.starts_on)}: ${r.capacity} participants are coming`,
          body: [
            hello(p.name),
            `the weekend of ${weekendLabel(r.starts_on)} is full and starts in ${days === 1 ? "1 day" : `${days} days`}. It still has no instructor.`,
            "If you can lead it, take it on in your dashboard:",
            signInLink(db, p.id, now, "/dashboard"),
            "The first instructor to take it on leads it.",
          ].join("\n\n"),
        },
        now,
      );
      if (mail) written++;
    }
  }
  return written;
}

/** The last place is taken: every instructor of the house (and the admin) hears of it, once. */
export function noteFull(db: Db, r: Retreat, now: string, round = "") {
  if (r.full_at || r.status !== "approved" || seatsTaken(db, r.id) < r.capacity) return;
  r.full_at = now;
  r.updated_at = now;
  if (r.instructor_id) return;
  const when = weekendLabel(r.starts_on);
  for (const p of whoCanLead(db)) {
    if (!p.email) continue;
    queueMail(
      db,
      {
        to: p.email,
        topic: `full:${r.id}${round}`,
        subject: `${r.capacity} participants for ${shortWeekend(r.starts_on)}. Who leads?`,
        body: [
          hello(p.name),
          `the weekend of ${when} at the Wim Hof Center is full: ${r.capacity} participants have their place.`,
          "It needs an instructor. If you want to lead it, take it on in your dashboard:",
          signInLink(db, p.id, now, "/dashboard"),
          "The first instructor to take it on leads it.",
        ].join("\n\n"),
      },
      now,
    );
  }
}

/** Moves people up from the waitlist while places are free, and tells them. Returns who moved up. */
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
      if (g.paid_status !== "paid") g.paid_status = startingPaidStatus(r);
      g.hold_until = g.paid_status === "unpaid" ? holdEnd(now) : null;
      g.updated_at = now;
      queueMail(
        db,
        {
          to: g.email,
          topic: `promoted:${g.id}:${g.created_at}`,
          subject: `A place is free for you: ${shortWeekend(r.starts_on)}`,
          body: [
            hello(g.full_name),
            `a place has freed up for the weekend of ${weekendLabel(r.starts_on)}. It is held for you.`,
            payLines(db, r, g, now),
            NO_REFUNDS,
          ].join("\n\n"),
        },
        now,
      );
      return g.id;
    });
}

/**
 * Own application, or any for the admin. A paid place is not cancelled by its person: it moves to
 * another weekend instead. A freed place goes to the first person waiting.
 */
export function cancelRegistration(db: Db, registrationId: string, actor: { id: string; admin: boolean }, now: string): string[] {
  const g = db.registrations.find((x) => x.id === registrationId);
  if (!g || (g.user_id !== actor.id && !actor.admin)) throw new RuleError("Application not found.", "not_found");
  if (g.status === "cancelled") return [];
  if (g.paid_status === "paid" && !actor.admin) {
    throw new RuleError("A paid place cannot be cancelled. Move it to another weekend instead.", "paid");
  }
  const wasConfirmed = g.status === "confirmed";
  g.status = "cancelled";
  g.cancelled_at = now;
  g.hold_until = null;
  g.updated_at = now;
  return wasConfirmed ? promoteWaitlist(db, g.retreat_id, now) : [];
}

/**
 * Removes a guest or an applicant on their request: the account, their places (a held place goes to
 * the next person waiting), applications, messages, ideas and the mails to them. A paid place stays
 * on record for the books, so such a person is not removed here; nor are instructors and admins.
 * Paid supports and plaques are kept for the books too. Returns what was kept.
 */
export function forgetPerson(db: Db, userId: string, now: string): { email: string; kept: number } {
  const u = need(db.users.find((x) => x.id === userId), "Account not found.");
  if (u.role !== "participant") throw new RuleError("Only guests and applicants are removed here, not instructors or admins.");
  const paid = db.registrations.find((g) => g.user_id === u.id && (g.paid_status === "paid" || g.paid_status === "pending"));
  if (paid) {
    const r = db.retreats.find((x) => x.id === paid.retreat_id);
    throw new RuleError(
      `${u.full_name ?? u.email} has paid for ${r ? shortWeekend(r.starts_on) : "a weekend"}. A paid place stays on record for the books, so the account stays.`,
    );
  }
  const email = u.email;
  for (const g of db.registrations.filter((x) => x.user_id === u.id && x.status !== "cancelled")) {
    cancelRegistration(db, g.id, { id: u.id, admin: true }, now);
  }
  // the admin's morning mails name people without their address
  const names = new Set([u.full_name, ...db.registrations.filter((x) => x.user_id === u.id).map((x) => x.full_name)].filter((n): n is string => !!n?.trim()));
  const apps = new Set(db.applications.filter((a) => a.user_id === u.id || normEmail(a.email) === email).map((a) => a.id));
  for (const c of db.codes) if (c.used_by_application && apps.has(c.used_by_application)) c.used_by_application = null;
  db.registrations = db.registrations.filter((g) => g.user_id !== u.id);
  db.applications = db.applications.filter((a) => !apps.has(a.id));
  db.messages = db.messages.filter((m) => normEmail(m.email) !== email);
  db.ideas = db.ideas.filter((i) => normEmail(i.email) !== email);
  // mails to them, and notices to the admin that name them
  db.mails = db.mails.filter(
    (m) =>
      m.to_email !== email &&
      !m.body.toLowerCase().includes(email) &&
      !(m.topic.startsWith("digest:") && [...names].some((n) => m.body.includes(`- ${n}, `))),
  );
  db.users = db.users.filter((x) => x.id !== u.id);
  const kept =
    db.plaques.filter((p) => normEmail(p.email) === email).length +
    db.contributions.filter((c) => c.email && normEmail(c.email) === email).length +
    db.stays.filter((x) => x.status === "paid" && normEmail(x.email) === email).length;
  // a stay never paid is nothing for the books
  db.stays = db.stays.filter((x) => x.status === "paid" || x.status === "cancelled" || normEmail(x.email) !== email);
  return { email, kept };
}

/** Marks a waiting mail that is not to go out any more; the admin sees why. */
export const NOT_SENT = "Not sent: payment was not open yet. The link to pay goes out when it opens.";

/**
 * While the house cannot take payments and send mail, the 24 hours do not run: no held place has a
 * deadline, and no "pay within 24 hours" mail waits with a time that has passed. Once both are set
 * up, sweepHolds starts each hold and sends the link to pay.
 */
export function pauseHolds(db: Db): void {
  for (const g of db.registrations) {
    if (g.hold_until && g.status === "confirmed" && (g.paid_status === "unpaid" || g.paid_status === "pending")) g.hold_until = null;
  }
  const held = new Set(
    db.registrations.filter((g) => g.status === "confirmed" && g.paid_status === "unpaid" && !g.hold_until).map((g) => g.id),
  );
  for (const m of db.mails) {
    if (m.sent_at || m.tries >= MAX_TRIES || !/^(signup|promoted):/.test(m.topic)) continue;
    if (!held.has(m.topic.split(":")[1])) continue;
    m.tries = MAX_TRIES;
    m.error = NOT_SENT;
  }
}

/** A held place not paid in time, or one held without a time (from before holds). */
function holdState(db: Db, g: Registration, now: string): "start" | "over" | null {
  if (g.status !== "confirmed" || (g.paid_status !== "unpaid" && g.paid_status !== "pending")) return null;
  const r = db.retreats.find((x) => x.id === g.retreat_id);
  if (!r || r.status !== "approved" || r.starts_on <= houseDay(now)) return null;
  if (!g.hold_until) return "start";
  if (g.hold_until > now) return null;
  // nobody loses a place they were never told of: the 24 hours wait for the mail (see holdFromMail)
  return notYetTold(db, g.id) ? null : "over";
}

/** Is there a held place to give on, or a hold to start? (Cheap: reads only.) */
export const holdsDue = (db: Db, now: string) => db.registrations.some((g) => holdState(db, g, now) !== null);

/**
 * Places not paid within the 24 hours go to the next person waiting, who then has 24 hours. Runs
 * with every change and whenever a page finds one due, so nobody has to do it by hand.
 */
export function sweepHolds(db: Db, now: string): number {
  let changed = 0;
  const freed = new Set<string>();
  for (const g of db.registrations) {
    const state = holdState(db, g, now);
    if (!state) continue;
    const r = db.retreats.find((x) => x.id === g.retreat_id)!;
    changed++;
    if (r.price_cents === 0) {
      g.paid_status = "waived";
      g.hold_until = null;
      g.updated_at = now;
      continue;
    }
    if (state === "start") {
      g.hold_until = holdEnd(now);
      g.updated_at = now;
      queueMail(
        db,
        {
          to: g.email,
          topic: `hold:${g.id}:${g.confirmed_at ?? g.created_at}`,
          subject: `Pay within ${HOLD_HOURS} hours: your place ${shortWeekend(r.starts_on)}`,
          body: [hello(g.full_name), `a place for the weekend of ${weekendLabel(r.starts_on)} is held for you.`, payLines(db, r, g, now), NO_REFUNDS].join("\n\n"),
        },
        now,
      );
      continue;
    }
    g.status = "cancelled";
    g.cancelled_at = now;
    g.hold_until = null;
    g.updated_at = now;
    freed.add(r.id);
    queueMail(
      db,
      {
        to: g.email,
        topic: `expired:${g.id}:${g.confirmed_at ?? g.created_at}`,
        subject: `Not paid in time: your place ${shortWeekend(r.starts_on)}`,
        body: [
          hello(g.full_name),
          `your place for the weekend of ${weekendLabel(r.starts_on)} was not paid within ${HOLD_HOURS} hours, so it has gone to the next person.`,
          `You can apply again, for this weekend or another: ${SITE}/retreats`,
        ].join("\n\n"),
      },
      now,
    );
  }
  for (const id of freed) promoteWaitlist(db, id, now);
  return changed;
}

/**
 * Cannot come? A paid place moves to another weekend with a free place: the payment goes with it,
 * and the place left behind goes to the first person waiting there.
 */
export function moveRegistration(db: Db, userId: string, registrationId: string, thursday: string, today: string, now: string): Retreat {
  const g = db.registrations.find((x) => x.id === registrationId && x.user_id === userId);
  if (!g || g.status === "cancelled") throw new RuleError("Application not found.", "not_found");
  if (g.status !== "confirmed" || (g.paid_status !== "paid" && g.paid_status !== "waived")) {
    throw new RuleError("Only a paid place moves to another weekend.");
  }
  const from = need(db.retreats.find((x) => x.id === g.retreat_id), "Weekend not found.");
  if (from.starts_on <= today) throw new RuleError("This weekend has begun.", "closed");
  const to = openWeekend(db, thursday, today, now);
  if (to.id === from.id) throw new RuleError("This is your weekend already. Choose another one.");
  const there = db.registrations.filter((x) => x.retreat_id === to.id && x.user_id === userId);
  if (there.some((x) => x.status !== "cancelled")) throw new RuleError("You are signed up for that weekend already.");
  if (seatsTaken(db, to.id) >= to.capacity) throw new RuleError("That weekend is full. Choose one with a free place.", "taken");
  if (there.some((x) => x.paid_status === "paid")) throw new RuleError("Please write to the house to move to that weekend.");
  // an earlier, ended application for that weekend makes way
  db.registrations = db.registrations.filter((x) => !there.includes(x));
  g.retreat_id = to.id;
  g.confirmed_at = now;
  g.hold_until = null;
  g.updated_at = now;
  queueMail(
    db,
    {
      to: g.email,
      topic: `moved:${g.id}:${now}`,
      subject: `Moved: your place is now ${shortWeekend(to.starts_on)}`,
      body: [
        hello(g.full_name),
        `your place has moved from the weekend of ${weekendLabel(from.starts_on)} to the weekend of ${weekendLabel(to.starts_on)}. Your payment goes with it.`,
        `Arrival is on Thursday, departure on Sunday. Your weekend: ${signInLink(db, g.user_id, now)}`,
      ].join("\n\n"),
    },
    now,
  );
  promoteWaitlist(db, from.id, now);
  noteFull(db, to, now);
  return to;
}

export function setPaidStatus(db: Db, registrationId: string, status: PaidStatus, now: string) {
  if (!["unpaid", "pending", "paid", "refunded", "waived"].includes(status)) throw new RuleError("Choose a payment status.");
  const g = need(db.registrations.find((x) => x.id === registrationId), "Sign-up not found.");
  g.paid_status = status;
  if (status === "paid" && !g.paid_at) g.paid_at = now;
  g.updated_at = now;
}

// ───────────── instructors take weekends on

const teamOf = (db: Db, retreatId: string) => db.team.filter((t) => t.retreat_id === retreatId);

/**
 * A Wim Hof Method instructor (certified or retired) leads a weekend. A yoga teacher never leads one
 * alone: they join the team of a weekend a Wim Hof Method instructor leads, so one is always in it.
 */
export const leadsWeekends = (i: Pick<Instructor, "cert_level">) => i.cert_level > 0;

function weekendForTeam(db: Db, instructorId: string, retreatId: string, today: string): Retreat {
  if (!isApprovedInstructor(db, instructorId)) throw new RuleError("Only instructors of the house lead weekends.", "forbidden");
  const r = db.retreats.find((x) => x.id === retreatId && x.status === "approved");
  if (!r) throw new RuleError("This weekend does not take place.", "not_found");
  if (r.starts_on <= today) throw new RuleError("This weekend has begun.", "closed");
  return r;
}

/** An instructor takes a full weekend on. The first one leads it. */
export function leadWeekend(db: Db, instructorId: string, retreatId: string, today: string, now: string): Retreat {
  const r = weekendForTeam(db, instructorId, retreatId, today);
  if (r.instructor_id === instructorId) return r;
  if (!leadsWeekends(need(instructorOf(db, instructorId), "Instructor not found."))) {
    throw new RuleError("A Wim Hof Method instructor leads every weekend. Once one has taken it on, you can join the team.", "forbidden");
  }
  if (r.instructor_id) throw new RuleError("Another instructor already leads this weekend.", "taken");
  if (!r.full_at) throw new RuleError(`A weekend can be taken on once all ${r.capacity} places are taken.`);
  r.instructor_id = instructorId;
  r.led_at = now;
  r.updated_at = now;
  db.team = db.team.filter((t) => !(t.retreat_id === r.id && t.instructor_id === instructorId));
  // the yoga teachers of the house can join it now
  const lead = instructorOf(db, instructorId)!;
  for (const i of db.instructors.filter((x) => x.status === "approved" && !leadsWeekends(x))) {
    const email = userById(db, i.id)?.email;
    if (!email) continue;
    queueMail(
      db,
      {
        to: email,
        topic: `led:${r.id}:${now}`,
        subject: `${lead.display_name} leads ${shortWeekend(r.starts_on)}: join the team`,
        body: [
          hello(i.display_name),
          `${lead.display_name} leads the weekend of ${weekendLabel(r.starts_on)} at the Wim Hof Center, with ${r.capacity} participants.`,
          "The team has room. If you want to teach with them, join it in your dashboard:",
          signInLink(db, i.id, now, "/dashboard"),
          `The first ${TEAM_SIZE - 1} to join are the team.`,
        ].join("\n\n"),
      },
      now,
    );
  }
  return r;
}

/** One of the two other instructors of the weekend. */
export function joinWeekend(db: Db, instructorId: string, retreatId: string, today: string, now: string) {
  const r = weekendForTeam(db, instructorId, retreatId, today);
  if (!r.full_at && !r.instructor_id) throw new RuleError(`The team forms once all ${r.capacity} places are taken.`);
  // a yoga teacher teaches alongside a Wim Hof Method instructor: the lead comes first
  if (!r.instructor_id && !leadsWeekends(need(instructorOf(db, instructorId), "Instructor not found."))) {
    throw new RuleError("A Wim Hof Method instructor leads every weekend. Once one has taken it on, you can join the team.", "forbidden");
  }
  if (r.instructor_id === instructorId) return;
  const team = teamOf(db, r.id);
  if (team.some((t) => t.instructor_id === instructorId)) return;
  if (team.length >= TEAM_SIZE - 1) throw new RuleError(`The team of this weekend is complete: ${TEAM_SIZE} instructors.`, "taken");
  db.team.push({ id: randomUUID(), retreat_id: r.id, instructor_id: instructorId, created_at: now });
}

export function leaveWeekend(db: Db, instructorId: string, retreatId: string, today: string) {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Weekend not found.");
  if (r.starts_on <= today) throw new RuleError("This weekend has begun.", "closed");
  db.team = db.team.filter((t) => !(t.retreat_id === retreatId && t.instructor_id === instructorId));
}

/** The admin frees a weekend's lead again; the participants' places and payments stay. */
export function releaseLead(db: Db, retreatId: string, now: string) {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Weekend not found.");
  if (!r.instructor_id) return;
  r.instructor_id = null;
  r.led_at = null;
  r.updated_at = now;
  // the instructors hear of it again
  r.full_at = null;
  noteFull(db, r, now, `:${now}`);
}

/** The weekend does not take place: every sign-up ends, and everyone hears of it. */
export function cancelRetreat(db: Db, retreatId: string, now: string): Retreat {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Weekend not found.");
  if (r.status === "cancelled") return r;
  r.status = "cancelled";
  r.updated_at = now;
  const when = weekendLabel(r.starts_on);
  for (const g of db.registrations) {
    if (g.retreat_id !== r.id || g.status === "cancelled") continue;
    g.status = "cancelled";
    g.cancelled_at = now;
    g.updated_at = now;
    queueMail(
      db,
      {
        to: g.email,
        topic: `cancelled:${r.id}:${now}`,
        subject: `The weekend ${shortWeekend(r.starts_on)} does not take place`,
        body: [
          hello(g.full_name),
          `we are sorry: the weekend of ${when} at the Wim Hof Center does not take place.`,
          g.paid_status === "paid" ? "You have paid for it. The house refunds you in full." : "You have not paid anything for it.",
          `Other weekends: ${SITE}/retreats`,
        ].join("\n\n"),
      },
      now,
    );
  }
  for (const id of [r.instructor_id, ...teamOf(db, r.id).map((t) => t.instructor_id)]) {
    const u = userById(db, id);
    if (!u) continue;
    queueMail(
      db,
      {
        to: u.email,
        topic: `cancelled:${r.id}:${now}`,
        subject: `The weekend ${shortWeekend(r.starts_on)} does not take place`,
        body: [hello(instructorOf(db, id)?.display_name ?? u.full_name), `the house has cancelled the weekend of ${when}.`].join("\n\n"),
      },
      now,
    );
  }
  return r;
}

/** A cancelled weekend opens for sign-up again (earlier sign-ups stay cancelled). */
export function reopenRetreat(db: Db, retreatId: string, now: string) {
  const r = need(db.retreats.find((x) => x.id === retreatId), "Weekend not found.");
  if (r.status === "approved") return;
  r.status = "approved";
  r.full_at = null;
  r.updated_at = now;
}

// ───────────── paying for a place

/** May this place be paid now? Held, with a price, not yet paid, not yet begun. */
export function canPay(db: Db, g: Registration, today: string): boolean {
  const r = db.retreats.find((x) => x.id === g.retreat_id);
  return Boolean(
    r && r.status === "approved" && r.price_cents > 0 && r.starts_on > today &&
      g.status === "confirmed" && (g.paid_status === "unpaid" || g.paid_status === "pending"),
  );
}

/**
 * The checkout is open until `until`: the place stays held at least that long, so nobody pays
 * for a place that has gone on.
 */
export function attachRegistrationSession(db: Db, registrationId: string, sessionId: string, until: string | null, now: string) {
  const g = db.registrations.find((x) => x.id === registrationId);
  if (!g) return;
  g.stripe_session_id = sessionId;
  if (until && g.status === "confirmed" && g.hold_until && g.hold_until < until) g.hold_until = until;
  g.updated_at = now;
}

/** Stripe says paid. Recorded once; returns null when it already was. */
export function markRegistrationPaid(db: Db, registrationId: string, sessionId: string, now: string): Registration | null {
  const g = db.registrations.find((x) => x.id === registrationId);
  if (!g || g.paid_status === "paid") return null;
  g.paid_status = "paid";
  g.paid_at = now;
  g.stripe_session_id = sessionId;
  g.hold_until = null;
  // paid after all: the person keeps the place, even if the house sleeps one more
  if (g.status !== "confirmed") {
    g.status = "confirmed";
    g.confirmed_at = now;
    g.cancelled_at = null;
  }
  g.updated_at = now;
  const r = db.retreats.find((x) => x.id === g.retreat_id);
  if (r) {
    queueMail(
      db,
      {
        to: g.email,
        topic: `paid:${g.id}`,
        subject: `Paid: your weekend ${shortWeekend(r.starts_on)}`,
        body: [
          hello(g.full_name),
          `thank you. Your place for the weekend of ${weekendLabel(r.starts_on)} is paid and safe.`,
          NO_REFUNDS,
          `See you on Thursday at the foot of Śnieżka. Your weekend: ${signInLink(db, g.user_id, now)}`,
        ].join("\n\n"),
      },
      now,
    );
  }
  return g;
}

// ───────────── instructors

/**
 * An Instagram name from whatever is typed or pasted: "@name", "name" or a link to the profile
 * (instagram.com/name, with or without https and www). Empty: null. Anything else is refused.
 */
export function instagramName(raw: string | null | undefined): string | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const link = s.match(/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\/([^/?#\s]+)/i);
  const name = (link ? link[1] : s).replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(name)) throw new RuleError("That Instagram name looks wrong: letters, numbers, dots and underscores, up to 30.", "instagram");
  return name;
}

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
    instagram: instagramName(p.instagram),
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

// ───────────── the contact page

export const MESSAGE_MAX = 3000;

/** A question from the contact page: kept for the admin, who hears of it by e-mail when mail runs. */
export function addMessage(db: Db, input: { full_name: string; email: string; message: string }, now: string) {
  const fullName = input.full_name.trim();
  const email = normEmail(input.email);
  const text = input.message.trim();
  if (fullName.length < 2 || fullName.length > 120) throw new RuleError("Please enter your name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) throw new RuleError("Please enter a valid e-mail address.");
  if (text.length < 5) throw new RuleError("Please write a few words.");
  if (text.length > MESSAGE_MAX) throw new RuleError(`Your message can be ${MESSAGE_MAX} characters at most.`);
  const message = { id: randomUUID(), full_name: fullName, email, message: text, status: "new" as const, created_at: now };
  db.messages.push(message);
  for (const admin of db.users.filter((u) => u.role === "admin")) {
    queueMail(
      db,
      {
        to: admin.email,
        topic: `message:${message.id}`,
        subject: `Message from ${fullName}`,
        body: [
          hello(admin.full_name),
          `${fullName} (${email}) writes through the contact page:`,
          text,
          `Answer by replying to ${email}. All messages:`,
          signInLink(db, admin.id, now, "/admin/messages"),
        ].join("\n\n"),
      },
      now,
    );
  }
  return message;
}

export function markMessage(db: Db, messageId: string, status: "new" | "answered" | "archived") {
  const m = db.messages.find((x) => x.id === messageId);
  if (m) m.status = status;
}

/** Advertising and other unwanted messages: gone for good, with the e-mail about it that has not gone out yet. */
export function deleteMessage(db: Db, messageId: string) {
  db.messages = db.messages.filter((m) => m.id !== messageId);
  db.mails = db.mails.filter((m) => m.sent_at || m.topic !== `message:${messageId}`);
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
  // a place the house no longer offers is no place to choose
  const spot = db.spots.find((s) => s.key === input.spot && !RETIRED_SPOTS.includes(s.key));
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

// ───────────── stays: a week or longer in the house

export { stayEnd };

/** The first and the last day one can arrive: tomorrow, and a year from today. */
export function stayArrivals(now: string): { first: string; last: string } {
  const today = houseDay(now);
  return { first: addDays(today, 1), last: addDays(today, 365) };
}

/** Paid, or held while its checkout runs. */
export function stayIsTaken(x: Stay, nowMs: number): boolean {
  if (x.status === "paid") return true;
  return x.status === "held" && x.held_until !== null && Date.parse(x.held_until) > nowMs;
}

/** Beds for stays: five of the house's beds, apart from the weekends' (see placesFor). */
export const stayBeds = () => STAY_BEDS;

/** The most stays in the house on any one night from `start` up to (not including) `end`. */
export function staysOn(db: Db, start: string, end: string, nowMs: number): number {
  const live = db.stays.filter((x) => stayIsTaken(x, nowMs) && x.starts_on < end && start < x.ends_on);
  // the count only rises on a day someone arrives: the first night, and each arrival after it
  const nights = [start, ...live.map((x) => x.starts_on).filter((d) => d > start)];
  return Math.max(0, ...nights.map((n) => live.filter((x) => x.starts_on <= n && n < x.ends_on).length));
}

const longDay = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const weeksText = (n: number) => `${n} week${n === 1 ? "" : "s"}`;

/** "from Friday 1 January 2027 to Friday 8 January 2027 (1 week)" */
export const stayWhen = (starts_on: string, weeks: number) =>
  `from ${longDay(starts_on)} to ${longDay(stayEnd(starts_on, weeks))} (${weeksText(weeks)})`;

/**
 * Holds a stay while the guest pays: from the day of arrival, whole weeks (€1,000 each). Full when
 * every bed is taken on any night of it.
 */
export function holdStay(
  db: Db,
  input: { full_name: string; email: string; starts_on: string; weeks: number },
  now: string,
  minutes = 35,
): { outcome: "held" | "full"; stay?: Stay } {
  const fullName = input.full_name.trim();
  const email = normEmail(input.email);
  if (fullName.length < 2 || fullName.length > 120) throw new RuleError("Please enter your name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) throw new RuleError("Please enter a valid e-mail address.");
  const { first, last } = stayArrivals(now);
  if (!isDay(input.starts_on) || input.starts_on < first || input.starts_on > last) throw new RuleError("Please choose the day you arrive.");
  if (!Number.isInteger(input.weeks) || input.weeks < 1 || input.weeks > STAY_WEEKS_MAX) throw new RuleError("Please choose how long you stay.");
  const nowMs = Date.parse(now);
  const ends = stayEnd(input.starts_on, input.weeks);
  if (staysOn(db, input.starts_on, ends, nowMs) >= stayBeds()) return { outcome: "full" };
  const stay: Stay = {
    id: randomUUID(),
    full_name: fullName,
    email,
    starts_on: input.starts_on,
    ends_on: ends,
    weeks: input.weeks,
    status: "held",
    held_until: new Date(nowMs + minutes * 60_000).toISOString(),
    amount_cents: input.weeks * STAY_WEEK_CENTS,
    currency: "eur",
    stripe_session_id: null,
    paid_at: null,
    created_at: now,
    updated_at: now,
  };
  db.stays.push(stay);
  return { outcome: "held", stay };
}

export function attachStaySession(db: Db, stayId: string, sessionId: string, now: string) {
  const x = db.stays.find((s) => s.id === stayId);
  if (x) {
    x.stripe_session_id = sessionId;
    x.updated_at = now;
  }
}

/** Stripe says paid: the stay is booked, once. Paid after its hold ran out, the guest keeps it all the same. */
export function markStayPaid(db: Db, stayId: string, sessionId: string, amountCents: number, now: string): Stay | null {
  const x = db.stays.find((s) => s.id === stayId);
  if (!x || (x.status !== "held" && x.status !== "expired")) return null;
  x.status = "paid";
  x.paid_at = now;
  x.held_until = null;
  x.stripe_session_id = sessionId;
  if (amountCents) x.amount_cents = amountCents;
  x.updated_at = now;
  const when = stayWhen(x.starts_on, x.weeks);
  queueMail(
    db,
    {
      to: x.email,
      topic: `stay:${x.id}`,
      subject: `Booked: Wim Hof's house from ${longDay(x.starts_on)}`,
      body: [
        hello(x.full_name),
        `thank you. Your spot in Wim Hof's house is booked and paid: ${when}.`,
        "The meditation room, the magic waterfall and Śnieżka are yours. The house writes to you before you arrive.",
      ].join("\n\n"),
    },
    now,
  );
  for (const admin of db.users.filter((u) => u.role === "admin")) {
    queueMail(
      db,
      {
        to: admin.email,
        topic: `stay-paid:${x.id}`,
        subject: `Paid: ${x.full_name} lives in the house from ${longDay(x.starts_on)}`,
        body: [
          hello(admin.full_name),
          `${x.full_name} (${x.email}) has booked and paid a stay: ${when}, €${(x.amount_cents / 100).toLocaleString("en-GB")}.`,
          `All stays: ${signInLink(db, admin.id, now, "/admin/stays")}`,
        ].join("\n\n"),
      },
      now,
    );
  }
  return x;
}

/** The checkout ran out: the bed is free again. */
export function releaseStay(db: Db, stayId: string, now: string) {
  const x = db.stays.find((s) => s.id === stayId);
  if (x && x.status === "held") {
    x.status = "expired";
    x.updated_at = now;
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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The admin's morning mail (the daily cron): who signed up, paid or cancelled since the last one,
 * what else came in, and how full the next weekends are. Nothing new: no mail. One a day at most.
 * Returns how many were written.
 */
export function morningDigest(db: Db, now: string): number {
  const nowMs = Date.parse(now);
  const today = houseDay(now);
  let written = 0;
  for (const admin of db.users.filter((u) => u.role === "admin")) {
    const to = normEmail(admin.email);
    const last = Math.max(0, ...db.mails.filter((m) => m.to_email === to && m.topic.startsWith("digest:")).map((m) => Date.parse(m.created_at)));
    // since the last one; the first, or after a long pause: the last day, at most a week
    const since = Math.max(last || nowMs - 86_400_000, nowMs - 7 * 86_400_000);
    const inWindow = (at: string | null) => !!at && Date.parse(at) > since && Date.parse(at) <= nowMs;
    const weekend = (r: Registration) => {
      const w = db.retreats.find((x) => x.id === r.retreat_id);
      return w ? shortWeekend(w.starts_on) : "a weekend";
    };

    const joined = db.registrations.filter((r) => inWindow(r.created_at));
    const paid = db.registrations.filter((r) => r.paid_status === "paid" && inWindow(r.paid_at));
    const cancelled = db.registrations.filter((r) => r.status === "cancelled" && inWindow(r.cancelled_at));
    const others = [
      [db.applications.filter((a) => inWindow(a.created_at)).length, "instructor application"],
      [db.messages.filter((m) => inWindow(m.created_at)).length, "message"],
      [db.ideas.filter((i) => inWindow(i.created_at)).length, "idea for the house"],
      [db.plaques.filter((p) => inWindow(p.paid_at)).length, "name plaque paid", "name plaques paid"],
      [db.contributions.filter((c) => inWindow(c.created_at)).length, "contribution to the build", "contributions to the build"],
      [db.stays.filter((x) => x.status === "paid" && inWindow(x.paid_at)).length, "stay in the house paid", "stays in the house paid"],
    ] as const;
    const otherNews = others.filter(([n]) => n > 0).map(([n, one, many]) => plural(n, one, many));
    if (!joined.length && !paid.length && !cancelled.length && !otherNews.length) continue;

    const sections: string[] = [];
    if (joined.length) {
      sections.push(
        [
          `New (${joined.length}):`,
          ...joined.map((r) => {
            const state = r.status === "confirmed" ? "has a place" : r.status === "waitlisted" ? "on the waiting list" : "cancelled again";
            return `- ${r.full_name}, ${weekend(r)}: ${state}`;
          }),
        ].join("\n"),
      );
    }
    if (paid.length) sections.push([`Paid (${paid.length}):`, ...paid.map((r) => `- ${r.full_name}, ${weekend(r)}`)].join("\n"));
    if (cancelled.length) sections.push([`Cancelled (${cancelled.length}):`, ...cancelled.map((r) => `- ${r.full_name}, ${weekend(r)}`)].join("\n"));
    if (otherNews.length) sections.push(`Also: ${otherNews.join(", ")}.`);

    // the next weekends anyone has signed up for
    const ahead = db.retreats
      .filter((w) => w.status !== "cancelled" && w.starts_on >= today)
      .map((w) => {
        const live = db.registrations.filter((r) => r.retreat_id === w.id && r.status === "confirmed");
        const waiting = db.registrations.filter((r) => r.retreat_id === w.id && r.status === "waitlisted").length;
        return { w, taken: live.length, paidCount: live.filter((r) => r.paid_status === "paid").length, waiting };
      })
      .filter((x) => x.taken > 0)
      .sort((a, b) => a.w.starts_on.localeCompare(b.w.starts_on))
      .slice(0, 6);
    if (ahead.length) {
      sections.push(
        [
          "The next weekends:",
          ...ahead.map(({ w, taken, paidCount, waiting }) => {
            const lead = w.instructor_id ? userById(db, w.instructor_id)?.full_name : null;
            const bits = [`${taken} of ${w.capacity} places`, `${paidCount} paid`, waiting ? `${waiting} waiting` : null, lead ? `led by ${lead}` : "no lead yet"];
            return `- ${shortWeekend(w.starts_on)}: ${bits.filter(Boolean).join(", ")}`;
          }),
        ].join("\n"),
      );
    }

    const headline = [
      joined.length ? plural(joined.length, "new sign-up") : null,
      paid.length ? `${paid.length} paid` : null,
      cancelled.length ? `${cancelled.length} cancelled` : null,
    ].filter(Boolean);
    const mail = queueMail(
      db,
      {
        to,
        topic: `digest:${today}`,
        subject: headline.length ? `The house: ${headline.join(", ")}` : "The house: news since yesterday",
        body: [
          hello(admin.full_name),
          last ? "Since the last morning mail:" : "In the last 24 hours:",
          ...sections,
          "Everything, in the admin:",
          signInLink(db, admin.id, now, "/admin"),
        ].join("\n\n"),
      },
      now,
    );
    if (mail) written++;
  }
  return written;
}

/** How many days before a weekend its arrival note goes out. */
export const ARRIVAL_DAYS = 7;
export const ARRIVAL_NOTE_MAX = 3000;

/** One of the admin's notes for the people of a weekend. Empty: that e-mail does not go out. */
function setNote(db: Db, which: "arrival_note" | "after_note", text: string, now: string) {
  const note = text.replace(/\r\n?/g, "\n").trim();
  if (note.length > ARRIVAL_NOTE_MAX) throw new RuleError(`The note can be ${ARRIVAL_NOTE_MAX.toLocaleString("en")} characters at most.`);
  db.settings[which] = note || null;
  db.settings.updated_at = now;
}

/** The admin's note for arrival (address, how to get there, what to bring). Empty: no arrival mail. */
export const setArrivalNote = (db: Db, text: string, now: string) => setNote(db, "arrival_note", text, now);

/** The admin's note for the day after a weekend (thanks, a few words back). Empty: no mail. */
export const setAfterNote = (db: Db, text: string, now: string) => setNote(db, "after_note", text, now);

/**
 * A week before each weekend everyone with a place gets the admin's arrival note; whoever takes a
 * place later, with the next daily run. Without a note: nothing. Returns how many were written.
 */
export function arrivalMails(db: Db, now: string): number {
  const note = db.settings.arrival_note?.trim();
  if (!note) return 0;
  const today = houseDay(now);
  let written = 0;
  for (const r of db.retreats) {
    if (r.status === "cancelled") continue;
    const days = daysBetween(today, r.starts_on);
    if (days < 0 || days > ARRIVAL_DAYS) continue;
    for (const g of db.registrations.filter((x) => x.retreat_id === r.id && x.status === "confirmed")) {
      const mail = queueMail(
        db,
        {
          to: g.email,
          topic: `arrival:${r.id}`,
          subject: `Your weekend ${shortWeekend(r.starts_on)}: arriving at the Wim Hof Center`,
          body: [
            hello(g.full_name),
            `your weekend at the Wim Hof Center is close: ${weekendLabel(r.starts_on)}. For your arrival:`,
            note,
            `Your weekends: ${signInLink(db, g.user_id, now)}`,
          ].join("\n\n"),
        },
        now,
      );
      if (mail) written++;
    }
  }
  return written;
}

/**
 * The day after a weekend, everyone who had a place gets the admin's note; up to a week later for a
 * note written after the weekend. Without a note: nothing. Returns how many were written.
 */
export function afterMails(db: Db, now: string): number {
  const note = db.settings.after_note?.trim();
  if (!note) return 0;
  const today = houseDay(now);
  let written = 0;
  for (const r of db.retreats) {
    if (r.status === "cancelled") continue;
    const since = daysBetween(r.ends_on, today);
    if (since < 1 || since > 7) continue;
    for (const g of db.registrations.filter((x) => x.retreat_id === r.id && x.status === "confirmed")) {
      const mail = queueMail(
        db,
        {
          to: g.email,
          topic: `after:${r.id}`,
          subject: `Your weekend ${shortWeekend(r.starts_on)} at the Wim Hof Center`,
          body: [hello(g.full_name), note].join("\n\n"),
        },
        now,
      );
      if (mail) written++;
    }
  }
  return written;
}

// ───────────── Airbnb: the weekend retreats on Airbnb too (Paul, 15 Dec 2026)
//
// Each Airbnb listing is one calendar. The house reads Airbnb's calendar: a booking there takes the
// listing's places on the weekend it falls on, like a sign-up here. And it gives Airbnb one back where
// every night is closed except the nights of a weekend (Thursday, Friday, Saturday) that has room
// for the listing: so Airbnb sells only Thursday to Sunday, and nothing the house has already given.

export const AIRBNB_PLACES_MAX = 12;
/** Airbnb's export link: https, one of Airbnb's own domains, its calendar path. Nothing else is read. */
const AIRBNB_HOST = /^(?:www\.|[a-z]{2}\.)?airbnb\.(?:[a-z]{2,3})(?:\.[a-z]{2})?$/;

export function airbnbLinkOk(url: string, testOrigin?: string | null): boolean {
  if (testOrigin && url.startsWith(`${testOrigin}/`)) return true;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  return u.protocol === "https:" && !u.port && !u.username && AIRBNB_HOST.test(u.hostname) && u.pathname.startsWith("/calendar/ical/");
}

/** Do a booking's nights (arrival up to departure) meet the weekend of `thursday` (Thursday, Friday, Saturday night)? */
const meetsWeekend = (b: Pick<AirbnbBooking, "starts_on" | "ends_on">, thursday: string) =>
  b.starts_on < weekendEnd(thursday) && thursday < b.ends_on;

/** Places Airbnb bookings take on the weekend of `thursday` (leaving one listing out, for its own calendar). */
export function airbnbPlaces(db: Db, thursday: string, exceptCalendar?: string): number {
  let n = 0;
  for (const b of db.airbnb_bookings) {
    if (b.calendar_id === exceptCalendar || !meetsWeekend(b, thursday)) continue;
    n += db.airbnb_calendars.find((c) => c.id === b.calendar_id)?.places ?? 0;
  }
  return n;
}

/** The Thursdays of the weekends a booking meets. */
function weekendsOf(b: Pick<AirbnbBooking, "starts_on" | "ends_on">): string[] {
  const out: string[] = [];
  // the Thursday of the weekend its first night belongs to (a Sunday to Wednesday night: the next one)
  const wd = weekday(b.starts_on);
  let t = [4, 5, 6].includes(wd) ? addDays(b.starts_on, -(wd - 4)) : nextThursday(b.starts_on);
  for (let n = 0; n < 60 && t < b.ends_on; n++, t = addDays(t, 7)) if (meetsWeekend(b, t)) out.push(t);
  return out;
}

export function addAirbnbCalendar(
  db: Db,
  input: { label: string; url: string; places: number },
  now: string,
  testOrigin?: string | null,
): AirbnbCalendar {
  const label = input.label.trim();
  const url = input.url.trim();
  if (label.length < 1 || label.length > 60) throw new RuleError("Give the listing a short name, as you know it on Airbnb.");
  if (!airbnbLinkOk(url, testOrigin)) {
    throw new RuleError("Paste the export link from Airbnb: Calendar, Availability, Connect calendars. It starts with https://www.airbnb and has /calendar/ical/ in it.");
  }
  if (!Number.isInteger(input.places) || input.places < 1 || input.places > AIRBNB_PLACES_MAX) {
    throw new RuleError(`Places per booking: 1 to ${AIRBNB_PLACES_MAX}.`);
  }
  if (db.airbnb_calendars.some((c) => c.url === url)) throw new RuleError("This Airbnb calendar is here already.", "taken");
  const cal: AirbnbCalendar = {
    id: randomUUID(),
    label,
    url,
    places: input.places,
    token: randomBytes(18).toString("base64url"),
    synced_at: null,
    tried_at: null,
    error: null,
    created_at: now,
  };
  db.airbnb_calendars.push(cal);
  return cal;
}

/** The listing leaves the house's calendar, with its bookings: their places are free here again. */
export function removeAirbnbCalendar(db: Db, calendarId: string, now: string) {
  const gone = db.airbnb_bookings.filter((b) => b.calendar_id === calendarId);
  db.airbnb_bookings = db.airbnb_bookings.filter((b) => b.calendar_id !== calendarId);
  db.airbnb_calendars = db.airbnb_calendars.filter((c) => c.id !== calendarId);
  const today = houseDay(now);
  for (const t of new Set(gone.flatMap(weekendsOf))) {
    const r = weekendOf(db, t);
    if (r && t > today) promoteWaitlist(db, r.id, now);
  }
}

/** A read of Airbnb's calendar that did not work: kept for the admin to see; the bookings stay as they were. */
export function airbnbFailed(db: Db, calendarId: string, error: string, now: string) {
  const cal = db.airbnb_calendars.find((c) => c.id === calendarId);
  if (!cal) return;
  cal.tried_at = now;
  cal.error = error.slice(0, 300);
}

export type AirbnbEvent = { uid: string; starts_on: string; ends_on: string };

/**
 * What Airbnb's calendar shows now becomes the listing's bookings: new ones take their places (the
 * weekend is made, and fills, as with a sign-up), cancelled ones free them for the next person waiting.
 * The admin hears of each new booking, and at once of a weekend that has more people than places.
 */
export function applyAirbnbCalendar(db: Db, calendarId: string, events: AirbnbEvent[], now: string): { added: number; removed: number; over: string[] } {
  const cal = db.airbnb_calendars.find((c) => c.id === calendarId);
  if (!cal) return { added: 0, removed: 0, over: [] };
  const today = houseDay(now);
  const keepFrom = addDays(today, -30);
  const seen = new Map<string, AirbnbEvent>();
  for (const e of events) {
    if (!e.uid || !isDay(e.starts_on) || !isDay(e.ends_on) || e.ends_on <= e.starts_on || e.ends_on < keepFrom) continue;
    if (daysBetween(e.starts_on, e.ends_on) > 400) continue;
    seen.set(e.uid, e);
  }
  const mine = db.airbnb_bookings.filter((b) => b.calendar_id === cal.id);
  const touched = new Set<string>();
  const fresh: AirbnbBooking[] = [];
  let removed = 0;
  for (const b of mine) {
    const e = seen.get(b.uid);
    if (!e) {
      // gone from Airbnb: cancelled (or long past)
      db.airbnb_bookings.splice(db.airbnb_bookings.indexOf(b), 1);
      if (b.ends_on > today) removed++;
      weekendsOf(b).forEach((t) => touched.add(t));
    } else if (e.starts_on !== b.starts_on || e.ends_on !== b.ends_on) {
      weekendsOf(b).forEach((t) => touched.add(t));
      b.starts_on = e.starts_on;
      b.ends_on = e.ends_on;
      weekendsOf(b).forEach((t) => touched.add(t));
    }
    seen.delete(b.uid);
  }
  for (const e of seen.values()) {
    const b: AirbnbBooking = { id: randomUUID(), calendar_id: cal.id, uid: e.uid, starts_on: e.starts_on, ends_on: e.ends_on, created_at: now };
    db.airbnb_bookings.push(b);
    weekendsOf(b).forEach((t) => touched.add(t));
    if (b.ends_on > today) fresh.push(b);
  }
  cal.synced_at = now;
  cal.tried_at = now;
  cal.error = null;

  const over: string[] = [];
  for (const t of [...touched].sort()) {
    if (t <= today) continue;
    let r = weekendOf(db, t);
    if (!r && airbnbPlaces(db, t) > 0) {
      try {
        r = openWeekend(db, t, today, now);
      } catch {
        r = null; // a booked or closed weekend: below, the admin hears of it
      }
    }
    const closed = Boolean(weekendBlock(db, t)) || r?.status === "cancelled";
    if (r && r.status === "approved") {
      promoteWaitlist(db, r.id, now);
      noteFull(db, r, now);
    }
    const capacity = r ? r.capacity : placesFor(db.settings.beds);
    const taken = r ? seatsTaken(db, r.id) : airbnbPlaces(db, t);
    if (airbnbPlaces(db, t) > 0 && (closed || taken > capacity)) over.push(t);
  }

  for (const admin of db.users.filter((u) => u.role === "admin")) {
    for (const b of fresh) {
      const ts = weekendsOf(b);
      queueMail(
        db,
        {
          to: admin.email,
          topic: `airbnb:${b.id}`,
          subject: `Airbnb booking: ${ts.length ? shortWeekend(ts[0]) : longDay(b.starts_on)}`,
          body: [
            hello(admin.full_name),
            `${cal.label} on Airbnb is booked from ${longDay(b.starts_on)} to ${longDay(b.ends_on)}: ${cal.places} place${cal.places === 1 ? "" : "s"}.`,
            ...ts.map((t) => {
              const r = weekendOf(db, t);
              return `${weekendLabel(t)}: ${r ? seatsTaken(db, r.id) : airbnbPlaces(db, t)} of ${r ? r.capacity : placesFor(db.settings.beds)} places taken.`;
            }),
            "Who the guest is, Airbnb tells you in its app.",
          ].join("\n\n"),
        },
        now,
      );
    }
    for (const t of over) {
      queueMail(
        db,
        {
          to: admin.email,
          topic: `airbnb-over:${t}:${now.slice(0, 10)}`,
          subject: `Too many people for ${shortWeekend(t)}: Airbnb`,
          body: [
            hello(admin.full_name),
            `A booking on Airbnb falls on the weekend of ${weekendLabel(t)}, which ${weekendBlock(db, t) || weekendOf(db, t)?.status === "cancelled" ? "does not take place" : "has more people than places now"}.`,
            "Cancel one of the bookings, on Airbnb or in the admin:",
            signInLink(db, admin.id, now, "/admin/weekends"),
          ].join("\n\n"),
        },
        now,
      );
    }
  }
  return { added: fresh.length, removed, over };
}

/** Are any of the listings due to be read again (none read in the last `minutes`)? */
export const airbnbDue = (db: Db, now: string, minutes = 15) =>
  db.airbnb_calendars.some((c) => !c.tried_at || Date.parse(now) - Date.parse(c.tried_at) > minutes * 60_000);

/**
 * The nights Airbnb may not sell for one listing, from today for `days` days, as runs of days
 * ([first night, the day after the last)). Open are only the nights of a weekend that takes people,
 * has opened, has not begun and has room for one more booking of this listing; and the listing's own
 * bookings, so Airbnb never sees them as a clash.
 */
export function airbnbClosed(db: Db, calendarId: string, today: string, days = 365): { from: string; to: string }[] {
  const cal = db.airbnb_calendars.find((c) => c.id === calendarId);
  const own = db.airbnb_bookings.filter((b) => b.calendar_id === calendarId);
  const weekendOpen = new Map<string, boolean>();
  const opens = (t: string) => {
    let open = weekendOpen.get(t);
    if (open === undefined) {
      const r = weekendOf(db, t);
      const capacity = r ? r.capacity : placesFor(db.settings.beds);
      const site = r ? db.registrations.filter((g) => g.retreat_id === r.id && g.status === "confirmed").length : 0;
      open =
        Boolean(cal) &&
        t > today &&
        takesPeople(db, t) &&
        (!r || r.status === "approved") &&
        !opensLater(db, t, today) &&
        site + airbnbPlaces(db, t, calendarId) + cal!.places <= capacity;
      weekendOpen.set(t, open);
    }
    return open;
  };
  const out: { from: string; to: string }[] = [];
  let run: string | null = null;
  for (let i = 0; i <= days; i++) {
    const d = addDays(today, i);
    const wd = weekday(d);
    const free = own.some((b) => b.starts_on <= d && d < b.ends_on) || ([4, 5, 6].includes(wd) && opens(addDays(d, -(wd - 4))));
    if (!free && run === null) run = d;
    if (free && run !== null) {
      out.push({ from: run, to: d });
      run = null;
    }
  }
  if (run !== null) out.push({ from: run, to: addDays(today, days + 1) });
  return out;
}
