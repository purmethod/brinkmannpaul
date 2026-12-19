/**
 * The house's data, as one document. Field names follow the old tables, so pages read the same.
 * Kept in the private Vercel Blob store (or a folder, locally); every write is a compare-and-swap.
 */

export type Role = "admin" | "instructor" | "participant";
export type InstructorStatus = "pending" | "approved" | "rejected";
export type RetreatStatus = "draft" | "pending" | "approved" | "rejected" | "cancelled";
export type RegistrationStatus = "confirmed" | "waitlisted" | "cancelled";
export type PaidStatus = "unpaid" | "pending" | "paid" | "refunded" | "waived";
export type PlaqueStatus = "held" | "paid" | "approved" | "installed" | "expired" | "cancelled";
export type IdeaStatus = "new" | "read" | "archived";

export type User = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: Role;
  /** salted scrypt hash, "s1$salt$key" */
  password: string;
  created_at: string;
  updated_at: string;
  /** when the person said yes to the newsletter (once a month); empty: no */
  newsletter_at?: string | null;
};

export type Instructor = {
  id: string; // the user's id
  slug: string;
  display_name: string;
  country: string | null;
  cert_level: number;
  years_experience: number | null;
  sessions_led: number | null;
  headline: string | null;
  bio: string | null;
  photo_path: string | null;
  instagram: string | null;
  website: string | null;
  video_url: string | null;
  /** also teaches yoga (shown on the profile) */
  yoga_teacher: boolean;
  status: InstructorStatus;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Application = {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  country: string;
  cert_level: number;
  certificate_path: string;
  years_experience: number;
  sessions_led: number;
  video_url: string;
  motivation: string;
  referral_code: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  bio: string | null;
  photo_path: string | null;
  /** the two questions of the application */
  whm_certified: boolean;
  /** a Wim Hof Method instructor who no longer holds the certificate: every instructor may teach here */
  whm_retired: boolean;
  /** a yoga teacher: teaches in a team a Wim Hof Method instructor leads, never alone */
  yoga_teacher: boolean;
  /** the profile in the official Wim Hof Method instructor directory, or another page that shows the teaching */
  profile_url: string | null;
  status: InstructorStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  instructor_id: string | null;
  /** the group video call (its time) this applicant was last invited to */
  invited_to: string | null;
  created_at: string;
};

export type ReferralCode = {
  code: string;
  instructor_id: string;
  used_by_application: string | null;
  used_at: string | null;
  created_at: string;
};

export type HouseBlock = {
  id: string;
  starts_on: string;
  ends_on: string;
  note: string | null;
  created_by: string | null;
  created_at: string;
};

/**
 * A retreat is one weekend in the house: Thursday arrival to Sunday departure. Monday to Wednesday
 * the house rests. The row is made with the first sign-up; `instructor_id` is the instructor who
 * leads it, empty until one takes it on after the weekend has filled.
 */
export type Retreat = {
  id: string;
  instructor_id: string | null;
  slug: string;
  title: string;
  starts_on: string;
  duration_days: number;
  ends_on: string;
  capacity: number;
  price_cents: number;
  currency: string;
  summary: string | null;
  description: string;
  program: string | null;
  cover_path: string | null;
  status: RetreatStatus;
  review_note: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  /** when the last place was taken (and the instructors were told) */
  full_at: string | null;
  /** when an instructor took the weekend on */
  led_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Instructors who lead a weekend together with its lead. */
export type TeamMember = {
  id: string;
  retreat_id: string;
  instructor_id: string;
  created_at: string;
};

export type Registration = {
  id: string;
  retreat_id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  health_confirmed: boolean;
  waiver_accepted: boolean;
  status: RegistrationStatus;
  paid_status: PaidStatus;
  /** a place not yet paid is held until then; after it, the next person waiting gets it */
  hold_until: string | null;
  stripe_session_id: string | null;
  paid_at: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Idea = {
  id: string;
  full_name: string;
  email: string;
  idea: string;
  link: string | null;
  status: IdeaStatus;
  created_at: string;
};

/** A question from the contact page, for the admin; answered by e-mail. */
export type MessageStatus = "new" | "answered" | "archived";

export type Message = {
  id: string;
  full_name: string;
  email: string;
  message: string;
  status: MessageStatus;
  created_at: string;
};

export type PlaqueSpotRow = {
  key: string;
  label: string;
  description: string;
  places: number;
  price_cents: number;
  sort: number;
};

export type Plaque = {
  id: string;
  spot: string;
  full_name: string;
  email: string;
  inscription: string;
  note: string | null;
  status: PlaqueStatus;
  held_until: string | null;
  amount_cents: number;
  currency: string;
  stripe_session_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

/** A stay in the house, a week or longer (Paul, 15 Dec 2026): held while the guest pays on Stripe. */
export type StayStatus = "held" | "paid" | "expired" | "cancelled";

export type Stay = {
  id: string;
  full_name: string;
  email: string;
  /** the day of arrival and the day of leaving (that night is no longer theirs) */
  starts_on: string;
  ends_on: string;
  weeks: number;
  status: StayStatus;
  held_until: string | null;
  amount_cents: number;
  currency: string;
  stripe_session_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * An Airbnb listing for the weekend retreats (Paul, 15 Dec 2026: Airbnb only for Thursday to Sunday).
 * The house reads its calendar (`url`, Airbnb's export link: private, for the admin only) and gives
 * Airbnb one back (/api/airbnb/<token>.ics) where every night is closed but the free weekend nights.
 * `places`: how many of the weekend's places one Airbnb booking takes (a bed: 1).
 */
export type AirbnbCalendar = {
  id: string;
  label: string;
  url: string;
  places: number;
  token: string;
  /** the last read that worked, the last try, and what went wrong with it (null: nothing) */
  synced_at: string | null;
  tried_at: string | null;
  error: string | null;
  created_at: string;
};

/** A booking on Airbnb, as its calendar shows it: only the days, never who (Airbnb keeps that). */
export type AirbnbBooking = {
  id: string;
  calendar_id: string;
  /** the event's own id in Airbnb's calendar */
  uid: string;
  /** arrival and departure (that night is no longer theirs) */
  starts_on: string;
  ends_on: string;
  created_at: string;
};

export type Contribution = {
  id: string;
  stripe_session_id: string;
  amount_cents: number;
  currency: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
};

/** The outbox: every e-mail the house sends, written with the change that caused it. */
export type Mail = {
  id: string;
  to_email: string;
  subject: string;
  body: string;
  /** what it is about; the same topic goes to the same address once */
  topic: string;
  created_at: string;
  sent_at: string | null;
  tries: number;
  /** while sending, and after a failure: not before this time again */
  next_try_at: string | null;
  error: string | null;
};

export type Db = {
  version: 1;
  /** signs the login cookies; made once, never shown */
  secret: string;
  /** beds in the house; price of a place in cents (euros) */
  /** open_weekends: only the next N weekends take applications (null: all of them) */
  /** call_at, call_link: the next group video call with new instructors */
  /** arrival_note: the admin's text for arrival, mailed a week before each weekend (null: none) */
  /** after_note: the admin's text for the day after a weekend (null: none) */
  settings: {
    beds: number;
    price_cents: number;
    open_weekends: number | null;
    call_at: string | null;
    call_link: string | null;
    arrival_note: string | null;
    after_note: string | null;
    updated_at: string;
  };
  users: User[];
  instructors: Instructor[];
  applications: Application[];
  codes: ReferralCode[];
  blocks: HouseBlock[];
  retreats: Retreat[];
  team: TeamMember[];
  registrations: Registration[];
  ideas: Idea[];
  messages: Message[];
  spots: PlaqueSpotRow[];
  plaques: Plaque[];
  contributions: Contribution[];
  stays: Stay[];
  airbnb_calendars: AirbnbCalendar[];
  airbnb_bookings: AirbnbBooking[];
  mails: Mail[];
};

export const DEFAULT_BEDS = 20;
/** A place for one weekend, in cents. */
export const DEFAULT_PRICE_CENTS = 140_000;
/** How long an unpaid place is held for its person. */
export const HOLD_HOURS = 24;
/** A week in the house (Paul, 15 Dec 2026: €1,000 a week, not a month), and the longest stay booked at once. */
export const STAY_WEEK_CENTS = 100_000;
export const STAY_WEEKS_MAX = 12;
/** Beds for guests who stay a week or longer (Paul, 14 Dec 2026: five spots, to begin with). */
export const STAY_BEDS = 5;
/** Instructors in the house each weekend: the lead and two more. Their beds are not for sign-up. */
export const TEAM_SIZE = 3;

/** The places on the house for a plaque: Paul, 14.12.2026: only the walls of the entrance. */
export const DEFAULT_SPOTS: PlaqueSpotRow[] = [
  { key: "entrance", label: "The entrance", description: "On the walls as you come in. The first thing everyone sees.", places: 12, price_cents: 100000, sort: 1 },
];
/**
 * Places the house no longer offers (Paul, 14.12.2026: not the door, not the stairs). A house set up
 * before keeps their rows, for any plaque already there, but no one can choose them.
 */
export const RETIRED_SPOTS: readonly string[] = ["door", "stairs"];

/**
 * How a held place is paid right now: "soon" (no payments yet), "open" (pay in the account, no
 * deadline while the house sends no mail) or "timed" (pay within 24 hours of the e-mail).
 */
export type PayMode = "soon" | "open" | "timed";
