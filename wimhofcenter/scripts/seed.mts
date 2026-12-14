/**
 * Demo data for a local database (never production): an admin, three instructors, four weekends, guests.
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

await transact((db: Db) => {
  if (db.users.length) throw new Error("The database already has data. Seed an empty one.");
  const admin = R.setupAdmin(db, { email: "admin@example.com", password, full_name: "House Admin" }, now);

  const ids = people.map((p) => {
    const a = R.submitApplication(
      db,
      { full_name: p.name, email: p.email, whm_certified: true, yoga_teacher: false, profile_url: "https://example.com/instructor" },
      { passwordHash: password },
      now,
    );
    const { userId } = R.approveApplication(db, a.application!.id, admin.id, now);
    Object.assign(R.instructorOf(db, userId)!, {
      headline: p.headline, country: p.country, cert_level: p.level, years_experience: p.years, sessions_led: p.sessions,
      bio: p.bio, instagram: p.instagram,
    });
    R.userById(db, userId)!.phone = p.phone;
    return userId;
  });

  // weekends: one that takes place (led, partly paid), one full and waiting for an instructor, one filling, one booked
  const thursday = (weeks: number) => R.addDays(R.nextThursday(day(1)), weeks * 7);
  const names = ["Anna", "Piet", "Sofia", "Jonas", "Mila", "Lukas", "Emma", "Noah", "Zofia", "Jan", "Ida", "Oskar", "Lea", "Max", "Ola", "Tim", "Eva", "Ben", "Kai", "Nora"];
  let n = 0;
  const guest = () => {
    const name = `${names[n % names.length]} ${["Berg", "Kowalska", "de Vries", "Lind"][n % 4]}`;
    const u = R.createUser(db, { email: `guest${++n}@example.com`, password, full_name: name, phone: `+48 600 100 ${String(n).padStart(3, "0")}` }, now);
    return u;
  };
  const fill = (thu: string, count: number) => {
    for (let i = 0; i < count; i++) {
      const u = guest();
      R.signUp(db, u.id, thu, { full_name: u.full_name!, phone: u.phone!, health: true, waiver: true }, day(0), now);
    }
  };

  const places = R.placesFor(db.settings.beds);
  fill(thursday(1), places);
  const led = R.weekendOf(db, thursday(1))!;
  R.leadWeekend(db, ids[0], led.id, day(0), now);
  R.joinWeekend(db, ids[1], led.id, day(0), now);
  for (const g of db.registrations.filter((x) => x.retreat_id === led.id).slice(0, 5)) R.markRegistrationPaid(db, g.id, `cs_demo_${g.id.slice(0, 8)}`, now);

  fill(thursday(3), places + 2);
  fill(thursday(5), 6);
  R.blockDays(db, thursday(7), R.weekendEnd(thursday(7)), "Booked", admin.id, now);

  // a participant of a weekend that is still filling
  const me = R.createUser(db, { email: "guest@example.com", password, full_name: "Gesa Guest", phone: "+49 170 0000000" }, now);
  R.signUp(db, me.id, thursday(5), { full_name: "Gesa Guest", phone: "+49 170 0000000", health: true, waiver: true }, day(0), now);

  // demo addresses: what the seed wrote to the outbox counts as sent
  for (const m of db.mails) R.mailSent(db, m.id, now);
});

await closeDb();
console.log('Seeded: admin@example.com, three instructors, guest@example.com and 42 guests; password "demo-password".');
