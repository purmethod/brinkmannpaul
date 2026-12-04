/**
 * The house rules, run directly: node --test tests/
 * Each test starts from an empty house; dates are fixed so nothing depends on today.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/lib/db/rules.ts";
import * as V from "../src/lib/db/views.ts";
import type { ApplicationInput } from "../src/lib/db/rules.ts";
import type { Db } from "../src/lib/db/types.ts";

const TODAY = "2027-03-01";
const NOW = "2027-03-01T10:00:00.000Z";

function application(over: Partial<ApplicationInput> = {}): ApplicationInput {
  return {
    full_name: "Anna Nowak",
    email: "anna@example.com",
    country: "Poland",
    cert_level: 2,
    certificate_path: "applications/x/certificate.pdf",
    years_experience: 4,
    sessions_led: 30,
    video_url: "https://example.com/v",
    motivation: "Breath.",
    referral_code: null,
    phone: null,
    website: null,
    instagram: null,
    bio: null,
    photo_path: null,
    ...over,
  };
}

/** A house with one admin and approved instructors. */
function house(instructors = ["Anna Nowak"]) {
  const db = R.emptyDb(NOW);
  const admin = R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  const ids = instructors.map((name, i) => {
    const r = R.submitApplication(db, application({ full_name: name, email: `i${i}@example.com` }), { passwordHash: `h${i}` }, NOW);
    return R.approveApplication(db, r.application!.id, admin.id, NOW).userId;
  });
  return { db, admin, ids };
}

function retreat(db: Db, instructorId: string, starts_on = "2027-04-10", over: Partial<R.RetreatFacts> = {}, intent: "draft" | "pending" = "pending") {
  return R.saveRetreat(
    db,
    instructorId,
    null,
    { title: "Breath and Ice", summary: null, description: "Four days.", program: null },
    { starts_on, duration_days: 4, capacity: 3, price_cents: 90000, ...over },
    intent,
    TODAY,
    NOW,
  ).retreat;
}

const guest = (db: Db, n: number) => R.createUser(db, { email: `guest${n}@example.com`, password: "h" }, NOW).id;
const book = (db: Db, userId: string, retreatId: string) =>
  R.register(db, userId, retreatId, { full_name: "Guest Person", phone: "+48 600 000 000", health: true, waiver: true }, TODAY, NOW);

// ───────────── accounts

test("one account per e-mail, case and spaces ignored", () => {
  const db = R.emptyDb(NOW);
  R.createUser(db, { email: "A@Example.com ", password: "h" }, NOW);
  assert.throws(() => R.createUser(db, { email: "a@example.com", password: "h" }, NOW), /already has an account/);
});

test("the first admin is set up once", () => {
  const db = R.emptyDb(NOW);
  R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  assert.throws(() => R.setupAdmin(db, { email: "x@example.com", password: "h", full_name: "X" }, NOW), /already has its admin/);
});

// ───────────── applications

test("Level 1 without an invitation is declined and nothing is stored", () => {
  const db = R.emptyDb(NOW);
  const r = R.submitApplication(db, application({ cert_level: 1 }), { passwordHash: "h" }, NOW);
  assert.equal(r.outcome, "declined");
  assert.equal(db.applications.length, 0);
  assert.equal(db.users.length, 0);
});

test("an application makes the account; a second one is a duplicate", () => {
  const db = R.emptyDb(NOW);
  const r = R.submitApplication(db, application(), { passwordHash: "h" }, NOW);
  assert.equal(r.outcome, "pending");
  assert.equal(db.users[0].email, "anna@example.com");
  assert.equal(R.submitApplication(db, application(), { passwordHash: "h" }, NOW).outcome, "duplicate");
});

test("approval: instructor with a public slug and three invitations; an invitation lets Level 1 apply, once", () => {
  const { db, ids } = house();
  const codes = db.codes.filter((c) => c.instructor_id === ids[0]);
  assert.equal(codes.length, 3);
  assert.match(codes[0].code, /^WH-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(R.instructorOf(db, ids[0])!.slug, "anna-nowak");
  assert.equal(R.userById(db, ids[0])!.role, "instructor");

  const invited = R.submitApplication(db, application({ email: "new@example.com", cert_level: 1, referral_code: codes[0].code.toLowerCase() }), { passwordHash: "h" }, NOW);
  assert.equal(invited.outcome, "pending");
  assert.equal(codes[0].used_by_application, invited.application!.id);
  const again = R.submitApplication(db, application({ email: "other@example.com", cert_level: 1, referral_code: codes[0].code }), { passwordHash: "h" }, NOW);
  assert.equal(again.outcome, "declined");
});

test("a declined application gives the invitation back", () => {
  const { db, admin, ids } = house();
  const code = db.codes.find((c) => c.instructor_id === ids[0])!;
  const r = R.submitApplication(db, application({ email: "new@example.com", cert_level: 1, referral_code: code.code }), { passwordHash: "h" }, NOW);
  R.rejectApplication(db, r.application!.id, admin.id, NOW);
  assert.equal(code.used_by_application, null);
});

test("same names get their own slugs", () => {
  const { db, ids } = house(["Anna Nowak", "Anna Nowak"]);
  assert.deepEqual(ids.map((id) => R.instructorOf(db, id)!.slug), ["anna-nowak", "anna-nowak-2"]);
});

// ───────────── the house

test("one group at a time: overlapping days are refused, touching days too", () => {
  const { db, ids } = house(["A One", "B Two"]);
  R.holdDates(db, ids[0], "2027-04-10", "2027-04-13", "", TODAY, NOW);
  assert.throws(() => R.holdDates(db, ids[1], "2027-04-13", "2027-04-15", "", TODAY, NOW), /no longer free/);
  R.holdDates(db, ids[1], "2027-04-14", "2027-04-15", "", TODAY, NOW);
});

test("closed days, past days and long stretches are refused", () => {
  const { db, admin, ids } = house();
  R.blockDays(db, "2027-05-01", "2027-05-03", "repairs", admin.id, NOW);
  assert.throws(() => R.holdDates(db, ids[0], "2027-05-03", "2027-05-04", "", TODAY, NOW), /closed/);
  assert.throws(() => R.holdDates(db, ids[0], TODAY, "2027-03-03", "", TODAY, NOW), /from tomorrow/);
  assert.throws(() => R.holdDates(db, ids[0], "2027-06-01", "2027-07-02", "", TODAY, NOW), /31 days/);
});

test("only approved instructors book the house", () => {
  const db = R.emptyDb(NOW);
  const id = guest(db, 1);
  assert.throws(() => R.holdDates(db, id, "2027-04-10", "2027-04-11", "", TODAY, NOW), /Only instructors/);
});

test("confirmed days cannot be closed", () => {
  const { db, admin, ids } = house();
  const r = retreat(db, ids[0]);
  R.approveRetreat(db, r.id, NOW);
  assert.throws(() => R.blockDays(db, "2027-04-11", "2027-04-11", "", admin.id, NOW), /confirmed retreat/);
});

// ───────────── retreats

test("a new retreat holds its days; approval confirms them; a second group is refused", () => {
  const { db, ids } = house(["A One", "B Two"]);
  const r = retreat(db, ids[0]);
  assert.equal(r.ends_on, "2027-04-13");
  assert.equal(r.slug, "breath-and-ice-apr-2027");
  const b = db.bookings.find((x) => x.id === r.booking_id)!;
  assert.equal(b.status, "requested");
  assert.throws(() => retreat(db, ids[1], "2027-04-12"), /no longer free/);
  R.approveRetreat(db, r.id, NOW);
  assert.equal(b.status, "confirmed");
});

test("a retreat on days the instructor holds uses that booking", () => {
  const { db, ids } = house();
  const held = R.holdDates(db, ids[0], "2027-04-09", "2027-04-14", "", TODAY, NOW);
  const r = retreat(db, ids[0]);
  assert.equal(r.booking_id, held.id);
  assert.equal(db.bookings.length, 1);
});

test("capacity never exceeds the beds", () => {
  const { db, ids } = house();
  R.setBeds(db, 12, NOW);
  assert.throws(() => retreat(db, ids[0], "2027-04-10", { capacity: 13 }), /sleeps 12/);
});

test("dates, places and price of a public retreat stay with the house; text can change", () => {
  const { db, ids } = house();
  const r = retreat(db, ids[0]);
  R.approveRetreat(db, r.id, NOW);
  const text = { title: "Breath and Ice", summary: "New line", description: "Four days.", program: null };
  assert.throws(
    () => R.saveRetreat(db, ids[0], r.id, text, { starts_on: r.starts_on, duration_days: 4, capacity: 3, price_cents: 1 }, "pending", TODAY, NOW),
    /changed by the house/,
  );
  const saved = R.saveRetreat(db, ids[0], r.id, text, null, "pending", TODAY, NOW);
  assert.equal(saved.retreat.status, "approved");
  assert.equal(saved.retreat.summary, "New line");
});

test("a rejected retreat frees its days; a deleted draft too", () => {
  const { db, ids } = house(["A One", "B Two"]);
  const r = retreat(db, ids[0]);
  R.rejectRetreat(db, r.id, "Not yet", NOW);
  assert.equal(db.bookings.find((b) => b.id === r.booking_id)!.status, "declined");
  const d = retreat(db, ids[1], "2027-04-10", {}, "draft");
  R.withdrawRetreat(db, ids[1], d.id, NOW);
  assert.equal(db.retreats.some((x) => x.id === d.id), false);
  assert.equal(db.bookings.find((b) => b.id === d.booking_id)!.status, "cancelled");
  retreat(db, ids[0]); // the days are free again
});

test("an instructor cannot withdraw days under a retreat in review", () => {
  const { db, ids } = house();
  const r = retreat(db, ids[0]);
  assert.throws(() => R.withdrawBooking(db, ids[0], r.booking_id!, NOW), /Withdraw the retreat/);
});

// ───────────── registrations

test("seats, then the waitlist in order; a freed seat goes to the first waiting", () => {
  const { db, admin, ids } = house();
  const r = retreat(db, ids[0], "2027-04-10", { capacity: 2 });
  assert.throws(() => book(db, guest(db, 0), r.id), /not open/); // not public yet
  R.approveRetreat(db, r.id, NOW);
  const [a, b, c, d] = [1, 2, 3, 4].map((n) => guest(db, n));
  assert.equal(book(db, a, r.id).status, "confirmed");
  assert.equal(book(db, b, r.id).status, "confirmed");
  const third = book(db, c, r.id);
  assert.equal(third.status, "waitlisted");
  assert.equal(third.waitlist_position, 1);
  assert.equal(book(db, d, r.id).waitlist_position, 2);
  assert.equal(book(db, a, r.id).is_new, false);

  const first = db.registrations.find((g) => g.user_id === a)!;
  assert.throws(() => R.cancelRegistration(db, first.id, { id: b, admin: false }, NOW), /not found/);
  const promoted = R.cancelRegistration(db, first.id, { id: a, admin: false }, NOW);
  assert.deepEqual(promoted, [third.registration.id]);
  assert.equal(R.seatsTaken(db, r.id), 2);
  assert.equal(R.waitlistCount(db, r.id), 1);

  // back again: to the end of the waitlist
  const back = book(db, a, r.id);
  assert.equal(back.status, "waitlisted");
  assert.equal(back.waitlist_position, 2);
  R.cancelRegistration(db, third.registration.id, { id: admin.id, admin: true }, NOW);
  assert.equal(db.registrations.find((g) => g.user_id === d)!.status, "confirmed");
});

test("registration closes on the first day; health and waiver are required", () => {
  const { db, ids } = house();
  const r = retreat(db, ids[0], "2027-03-02");
  R.approveRetreat(db, r.id, NOW);
  const g = guest(db, 1);
  assert.throws(
    () => R.register(db, g, r.id, { full_name: "Guest Person", phone: "+48 600", health: true, waiver: false }, TODAY, NOW),
    /waiver/,
  );
  assert.throws(() => R.register(db, g, r.id, { full_name: "Guest Person", phone: "+48 600 000", health: true, waiver: true }, "2027-03-02", NOW), /closed/);
});

test("a free retreat is waived, a paid one unpaid", () => {
  const { db, ids } = house();
  const r = retreat(db, ids[0], "2027-04-10", { price_cents: 0 });
  R.approveRetreat(db, r.id, NOW);
  assert.equal(book(db, guest(db, 1), r.id).registration.paid_status, "waived");
});

// ───────────── help build the center

test("plaque places: held while paying, free again when the checkout runs out, paid once", () => {
  const db = R.emptyDb(NOW);
  R.updateSpot(db, "door", 1, 100000);
  const input = { spot: "door", full_name: "A B", email: "a@example.com", inscription: "For Lena", note: null };
  const first = R.reservePlaque(db, input, NOW, 35);
  assert.equal(first.outcome, "held");
  assert.equal(R.reservePlaque(db, input, NOW, 35).outcome, "full");
  assert.equal(R.reservePlaque(db, { ...input, spot: "roof" }, NOW).outcome, "unknown");

  const later = "2027-03-01T10:40:00.000Z";
  assert.equal(V.plaquePlaces(db, Date.parse(later)).find((s) => s.key === "door")!.places_left, 1);
  const second = R.reservePlaque(db, input, later, 35);
  assert.equal(second.outcome, "held");

  assert.ok(R.markPlaquePaid(db, first.plaque!.id, "cs_1", 100000, later)); // a late payment still counts
  assert.equal(R.markPlaquePaid(db, first.plaque!.id, "cs_1", 100000, later), null);
  assert.deepEqual(V.plaqueWall(db), []);
  R.updatePlaque(db, first.plaque!.id, "approved", "  For   Lena ", later);
  assert.deepEqual(V.plaqueWall(db), [{ spot_label: "The door", inscription: "For Lena" }]);
  assert.throws(() => R.updatePlaque(db, second.plaque!.id, "approved", "x", later), /never paid/);
});

test("support is recorded once per checkout", () => {
  const db = R.emptyDb(NOW);
  const c = { stripe_session_id: "cs_9", amount_cents: 5000, currency: "eur", email: null, full_name: null };
  assert.ok(R.addContribution(db, c, NOW));
  assert.equal(R.addContribution(db, c, NOW), null);
  assert.equal(db.contributions.length, 1);
});

// ───────────── what the public sees

test("the public calendar names public retreats only", () => {
  const { db, admin, ids } = house(["A One", "B Two"]);
  const pub = retreat(db, ids[0], "2027-04-10");
  R.approveRetreat(db, pub.id, NOW);
  R.holdDates(db, ids[1], "2027-05-01", "2027-05-02", "secret plans", TODAY, NOW);
  R.blockDays(db, "2027-06-01", "2027-06-01", "private", admin.id, NOW);
  const s = V.houseSchedule(db, "2027-03-01", "2027-12-31");
  assert.deepEqual(
    s.map((e) => [e.kind, e.retreat_title, e.instructor_name]),
    [
      ["retreat", "Breath and Ice", "A One"],
      ["reserved", null, null],
      ["reserved", null, null],
      ["closed", null, null],
    ],
  );
  assert.equal(JSON.stringify(s).includes("secret"), false);
  assert.equal(JSON.stringify(s).includes("private"), false);
});

test("a retreat in review is seen by its instructor and the admin only", () => {
  const { db, admin, ids } = house(["A One", "B Two"]);
  const r = retreat(db, ids[0]);
  assert.equal(V.retreatForViewer(db, r.slug, null), null);
  assert.equal(V.retreatForViewer(db, r.slug, { id: ids[1], admin: false }), null);
  assert.ok(V.retreatForViewer(db, r.slug, { id: ids[0], admin: false }));
  assert.ok(V.retreatForViewer(db, r.slug, { id: admin.id, admin: true }));
});

test("files: portraits of the house's instructors are public, certificates for the admin only", () => {
  const { db, admin, ids } = house();
  const stranger = guest(db, 1);
  assert.equal(V.fileAccess(db, `media/${ids[0]}/portrait-1.jpg`, null), "public");
  assert.equal(V.fileAccess(db, `media/${stranger}/portrait-1.jpg`, null), null);
  assert.equal(V.fileAccess(db, `media/${stranger}/portrait-1.jpg`, { id: stranger, admin: false }), "private");
  assert.equal(V.fileAccess(db, "applications/x/certificate.pdf", { id: stranger, admin: false }), null);
  assert.equal(V.fileAccess(db, "applications/x/certificate.pdf", { id: admin.id, admin: true }), "private");
  assert.equal(V.fileAccess(db, "data/db.json", { id: admin.id, admin: true }), null);
});

test("slugs speak Polish", () => {
  assert.equal(R.slugify("Śnieżka Łódź Żółć"), "sniezka-lodz-zolc");
});
