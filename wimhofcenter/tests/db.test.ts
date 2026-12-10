/**
 * The house's data in Postgres: what goes in comes back the same, in the same order, and many
 * changes at once never lose one or give the last seat twice.
 *   TEST_DATABASE_URL=postgres://… npm test   (the tests empty the schema "whc" of that database)
 */
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { allow, closeDb, configure, loadDb, transact } from "../src/lib/db/pg.ts";
import * as R from "../src/lib/db/rules.ts";
import type { Db } from "../src/lib/db/types.ts";

const URL = process.env.TEST_DATABASE_URL;
const skip = URL ? false : "set TEST_DATABASE_URL to run the database tests";
const NOW = "2027-03-01T10:00:00.000Z";
const TODAY = "2027-03-01";

beforeEach(async () => {
  if (!URL) return;
  await configure(null);
  const client = new pg.Client({ connectionString: URL });
  await client.connect();
  await client.query("DROP SCHEMA IF EXISTS whc CASCADE");
  await client.end();
  await configure({ url: URL });
});
after(() => closeDb());

const applicant = (name: string, email: string) => ({
  full_name: name, email, country: "PL", cert_level: 2, certificate_path: "applications/x/c.pdf", years_experience: 3, sessions_led: 40,
  video_url: "https://example.com/v", motivation: "Breath.", referral_code: null, phone: "+48 600 000 000", website: null,
  instagram: "breath", bio: "Cold and calm.", photo_path: null,
});
const guest = { full_name: "Guest Person", phone: "+48 600 000 001", health: true, waiver: true };
const copy = (db: Db): Db => JSON.parse(JSON.stringify(db));

const THU = "2027-04-08";

/** A house with an admin, an instructor, a weekend of `capacity` places (its first sign-up made it) and `guests` accounts. */
function house(db: Db, capacity: number, guests: number) {
  const admin = R.setupAdmin(db, { email: "admin@example.com", password: "h", full_name: "Admin" }, NOW);
  const a = R.submitApplication(db, applicant("Anna Nowak", "anna@example.com"), { passwordHash: "h" }, NOW);
  const { userId } = R.approveApplication(db, a.application!.id, admin.id, NOW);
  R.setBeds(db, capacity + 3, NOW);
  const opener = R.createUser(db, { email: "first@example.com", password: "h" }, NOW).id;
  const { retreat, registration } = R.signUp(db, opener, THU, guest, TODAY, NOW);
  R.cancelRegistration(db, registration.id, { id: opener, admin: false }, NOW);
  const ids = Array.from({ length: guests }, (_, i) => R.createUser(db, { email: `g${i}@example.com`, password: "h" }, NOW).id);
  return { admin, instructorId: userId, retreatId: retreat.id, guests: ids };
}

test("a whole house goes in and comes back the same", { skip }, async () => {
  const written = await transact((db) => {
    const h = house(db, 3, 5);
    const regs = h.guests.map((g) => R.signUp(db, g, THU, guest, TODAY, NOW).registration);
    R.cancelRegistration(db, regs[0].id, { id: h.guests[0], admin: false }, NOW); // the first waiting moves up
    R.addIdea(db, { full_name: "Ida", email: "ida@example.com", idea: "A sauna by the lake.", link: null }, NOW);
    const held = R.reservePlaque(db, { spot: "door", full_name: "Piet", email: "piet@example.com", inscription: "Breathe.", note: null }, NOW);
    R.attachPlaqueSession(db, held.plaque!.id, "cs_test_1", NOW);
    R.addContribution(db, { stripe_session_id: "cs_test_2", amount_cents: 5000, currency: "eur", email: null, full_name: null }, NOW);
    R.blockDays(db, "2027-05-01", "2027-05-03", "Repairs", h.admin.id, NOW);
    R.signUp(db, h.guests[4], "2027-04-15", guest, TODAY, NOW);
    R.leadWeekend(db, h.instructorId, h.retreatId, 45000, TODAY, NOW);
    R.markRegistrationPaid(db, regs[1].id, "cs_test_3", NOW);
    R.setBeds(db, 18, NOW);
    return copy(db);
  });
  const loaded = await loadDb();
  assert.deepEqual(loaded, written);
  assert.equal(loaded.registrations.filter((g) => g.status === "confirmed" && g.retreat_id === loaded.retreats[0].id).length, 3);
  assert.equal(loaded.retreats[0].instructor_id, loaded.instructors[0].id);
  assert.equal(loaded.retreats[1].capacity, 15);
  assert.ok(loaded.mails.length > 5);
  assert.equal(loaded.settings.beds, 18);
});

test("twelve guests at once for three places: three seats, nine on the waitlist", { skip }, async () => {
  const setup = await transact((db) => house(db, 3, 12));
  const results = await Promise.all(
    setup.guests.map((g) => transact((db) => R.register(db, g, setup.retreatId, guest, TODAY, NOW))),
  );
  assert.equal(results.filter((r) => r.status === "confirmed").length, 3);
  assert.equal(results.filter((r) => r.status === "waitlisted").length, 9);
  const positions = results.map((r) => r.waitlist_position).filter((p) => p !== null).sort((a, b) => a! - b!);
  assert.deepEqual(positions, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const db = await loadDb();
  assert.equal(R.seatsTaken(db, setup.retreatId), 3);
  assert.equal(db.registrations.length, 13);
});

test("who books again goes to the back of the waitlist, and stays there", { skip }, async () => {
  const setup = await transact((db) => house(db, 1, 4));
  const regs: { id: string }[] = [];
  for (const g of setup.guests) regs.push(await transact((db) => R.register(db, g, setup.retreatId, guest, TODAY, NOW).registration));
  // guests 1, 2, 3 wait; guest 1 leaves and comes back
  await transact((db) => R.cancelRegistration(db, regs[1].id, { id: setup.guests[1], admin: false }, NOW));
  await transact((db) => R.register(db, setup.guests[1], setup.retreatId, guest, TODAY, NOW));
  const db = await loadDb();
  assert.equal(R.waitlistPosition(db, regs[2].id), 1);
  assert.equal(R.waitlistPosition(db, regs[3].id), 2);
  assert.equal(R.waitlistPosition(db, regs[1].id), 3);
  assert.equal(db.registrations.at(-1)!.id, regs[1].id);
});

test("forty ideas at once: none is lost", { skip }, async () => {
  await Promise.all(
    Array.from({ length: 40 }, (_, i) =>
      transact((db) => R.addIdea(db, { full_name: `Person ${i}`, email: `p${i}@example.com`, idea: `Idea number ${i}.`, link: null }, NOW)),
    ),
  );
  assert.equal((await loadDb()).ideas.length, 40);
});

test("a rule that says no stores nothing; what is removed is gone", { skip }, async () => {
  await assert.rejects(
    transact((db) => {
      R.createUser(db, { email: "x@example.com", password: "h" }, NOW);
      throw new R.RuleError("no");
    }),
    /no/,
  );
  assert.equal((await loadDb()).users.length, 0);

  const block = await transact((db) => {
    const admin = R.setupAdmin(db, { email: "admin@example.com", password: "h", full_name: "Admin" }, NOW);
    R.blockDays(db, "2027-05-01", "2027-05-02", "", admin.id, NOW);
    return db.blocks[0];
  });
  assert.equal((await loadDb()).blocks.length, 1);
  await transact((db) => R.releaseBlock(db, block.id));
  assert.equal((await loadDb()).blocks.length, 0);
});

test("the throttle lets three through, then waits", { skip }, async () => {
  const results = [];
  for (let i = 0; i < 4; i++) results.push(await allow("hash-a", 3, 15));
  assert.deepEqual(results, [true, true, true, false]);
  assert.equal(await allow("hash-b", 3, 15), true);
});

test("an empty database takes over the earlier store's data once, login key included", { skip }, async () => {
  const old = R.emptyDb(NOW);
  const h = house(old, 2, 3);
  for (const g of h.guests) R.register(old, g, h.retreatId, guest, TODAY, NOW);
  const doc = copy(old);
  let asked = 0;
  await configure({
    url: URL!,
    importFrom: async () => {
      asked++;
      return copy(doc);
    },
  });
  assert.deepEqual(await loadDb(), doc);
  await configure({ url: URL!, importFrom: async () => (asked++, R.emptyDb()) });
  assert.equal((await loadDb()).secret, doc.secret);
  assert.equal(asked, 1);
});
