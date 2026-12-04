/**
 * The house's data, as one document. Field names follow the old tables, so pages read the same.
 * Kept in the private Vercel Blob store (or a folder, locally); every write is a compare-and-swap.
 */

export type Role = "admin" | "instructor" | "participant";
export type InstructorStatus = "pending" | "approved" | "rejected";
export type BookingStatus = "requested" | "confirmed" | "declined" | "cancelled";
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
  status: InstructorStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  instructor_id: string | null;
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

export type HouseBooking = {
  id: string;
  instructor_id: string;
  starts_on: string;
  ends_on: string;
  status: BookingStatus;
  note: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Retreat = {
  id: string;
  instructor_id: string;
  booking_id: string | null;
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
  created_at: string;
  updated_at: string;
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

export type Contribution = {
  id: string;
  stripe_session_id: string;
  amount_cents: number;
  currency: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
};

export type Db = {
  version: 1;
  /** signs the login cookies; made once, never shown */
  secret: string;
  settings: { beds: number; updated_at: string };
  users: User[];
  instructors: Instructor[];
  applications: Application[];
  codes: ReferralCode[];
  blocks: HouseBlock[];
  bookings: HouseBooking[];
  retreats: Retreat[];
  registrations: Registration[];
  ideas: Idea[];
  spots: PlaqueSpotRow[];
  plaques: Plaque[];
  contributions: Contribution[];
};

export const DEFAULT_BEDS = 20;

export const DEFAULT_SPOTS: PlaqueSpotRow[] = [
  { key: "entrance", label: "The entrance", description: "Beside the way in. The first thing everyone sees.", places: 12, price_cents: 100000, sort: 1 },
  { key: "door", label: "The door", description: "On the door itself. Touched by every hand that enters.", places: 8, price_cents: 100000, sort: 2 },
  { key: "stairs", label: "The stairs", description: "Along the stairs, one step at a time.", places: 24, price_cents: 100000, sort: 3 },
];
