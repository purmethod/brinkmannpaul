/**
 * Demo data for a local database (never production): an admin, three instructors, three retreats, closed days.
 *   DATABASE_URL=postgres://localhost/whc node scripts/seed.mts
 * Every demo account signs in with the password "demo-password".
 */
import { closeDb, transact } from "../src/lib/db/pg.ts";
import * as R from "../src/lib/db/rules.ts";
import type { Db } from "../src/lib/db/types.ts";
import { hashPassword } from "../src/lib/password.ts";

const url = process.env.DATABASE_URL ?? "";
if (!url) {
  console.error("Set DATABASE_URL to a local database, e.g. DATABASE_URL=postgres://localhost/whc node scripts/seed.mts");
  process.exit(1);
}
if (/neon\.tech|vercel|amazonaws/.test(url) && process.env.SEED_ANYWAY !== "yes") {
  console.error("This looks like a hosted database. Demo data goes into a local one only.");
  process.exit(1);
}

const day = (offset: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

const password = await hashPassword("demo-password");
const now = new Date().toISOString();

const people = [
  {
    email: "lena@example.com", name: "Lena Vos", phone: "+31 6 0000 0011", country: "Netherlands", level: 3, years: 9, sessions: 240,
    headline: "Cold water, slow breath, a quiet mind.",
    bio: "Lena has taught the method since its early days in the Netherlands. Her retreats are slow and precise: breath at dawn, ice at noon, long silence in between.",
    instagram: "lena.vos",
  },
  {
    email: "tomasz@example.com", name: "Tomasz Nowak", phone: "+48 600 000 012", country: "Poland", level: 2, years: 6, sessions: 120,
    headline: "Mountains, snow and the breath that carries you through.",
    bio: "Tomasz trained in the Karkonosze mountains and leads groups into the cold with calm and humour. He believes the body knows more than we allow it to.",
    instagram: null,
  },
  {
    email: "maya@example.com", name: "Maya Lindqvist", phone: "+46 70 000 00 13", country: "Sweden", level: 2, years: 4, sessions: 64,
    headline: "From the Baltic to the ice bath.",
    bio: "Maya brings a Nordic sense of simplicity to every session. Breath, cold and rest, nothing added.",
    instagram: "maya.lindqvist",
  },
];

const retreats = [
  {
    who: 0, slug: "three-days-of-cold-and-breath", title: "Three Days of Cold and Breath", start: 21, days: 3, capacity: 12, price: 129000,
    summary: "Three days in the house: breath at dawn, the ice bath at noon, the heath at dusk.",
    description: "A small group, three days, one rhythm. We breathe before sunrise, walk the heath barefoot, and meet the cold every day, a little longer each time. Meals are simple and shared. Evenings are quiet.\n\nNo experience needed. Curiosity is.",
    program: "Day 1: Arrival, first breath session, introduction to the cold\nDay 2: Dawn breathing, ice bath, heath walk, mindset\nDay 3: Long breath session, final immersion, closing circle",
  },
  {
    who: 1, slug: "winter-immersion", title: "Winter Immersion", start: 49, days: 4, capacity: 10, price: 159000,
    summary: "Four days to go deeper: longer sessions, longer cold, longer silence.",
    description: "For those who know the basics and want more. Four days of breath work, daily cold exposure and long walks in the forest around the house.",
    program: "Day 1: Arrival and breath\nDay 2: Cold, breath, forest\nDay 3: The long session\nDay 4: Integration and departure",
  },
  {
    who: 2, slug: "breath-at-first-light", title: "Breath at First Light", start: -1, days: 3, capacity: 14, price: 98000,
    summary: "Three slow days: breath before sunrise, the cold at noon, rest in the afternoon.",
    description: "A gentle start for those new to the method. Maya keeps the group small and the days unhurried.",
    program: "Day 1: Arrival, first breath\nDay 2: Dawn breath, ice bath, forest walk\nDay 3: Closing session and departure",
  },
];

await transact((db: Db) => {
  if (db.users.length) throw new Error("The database already has data. Seed an empty one.");
  const admin = R.setupAdmin(db, { email: "admin@example.com", password, full_name: "House Admin" }, now);

  const ids = people.map((p) => {
    const a = R.submitApplication(
      db,
      {
        full_name: p.name, email: p.email, country: p.country, cert_level: p.level, certificate_path: "applications/demo/certificate.pdf",
        years_experience: p.years, sessions_led: p.sessions, video_url: "https://example.com/video", motivation: "Demo.",
        referral_code: null, phone: p.phone, website: null, instagram: p.instagram, bio: p.bio, photo_path: null,
      },
      { passwordHash: password },
      now,
    );
    const { userId } = R.approveApplication(db, a.application!.id, admin.id, now);
    R.instructorOf(db, userId)!.headline = p.headline;
    return userId;
  });

  for (const r of retreats) {
    // created a little in the future, then moved to its days: the one in the house now started yesterday
    const { retreat } = R.saveRetreat(
      db, ids[r.who], null,
      { title: r.title, summary: r.summary, description: r.description, program: r.program },
      { starts_on: day(Math.max(r.start, 300 + r.who * 10)), duration_days: r.days, capacity: r.capacity, price_cents: r.price },
      "pending", day(0), now,
    );
    R.approveRetreat(db, retreat.id, now);
    const booking = db.bookings.find((b) => b.id === retreat.booking_id)!;
    retreat.slug = r.slug;
    retreat.starts_on = booking.starts_on = day(r.start);
    retreat.ends_on = booking.ends_on = R.addDays(retreat.starts_on, r.days - 1);
  }

  R.blockDays(db, day(35), day(38), "Maintenance", admin.id, now);
});

await closeDb();
console.log('Seeded: admin@example.com and three instructors, password "demo-password".');
