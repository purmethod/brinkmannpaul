/**
 * The house rules, run directly: node --test tests/
 * Each test starts from an empty house; dates are fixed so nothing depends on today (a Monday).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/lib/db/rules.ts";
import * as V from "../src/lib/db/views.ts";
import type { ApplicationInput } from "../src/lib/db/rules.ts";
import { houseDay } from "../src/lib/day.ts";
import { verifyLink } from "../src/lib/session.ts";
import type { Db } from "../src/lib/db/types.ts";

const TODAY = "2027-03-01";
const NOW = "2027-03-01T10:00:00.000Z";

function application(over: Partial<ApplicationInput> = {}): ApplicationInput {
  return {
    full_name: "Anna Nowak",
    email: "anna@example.com",
    whm_certified: true,
    yoga_teacher: false,
    profile_url: "https://example.com/anna",
    referral_code: null,
    ...over,
  };
}

/**
 * A house with one admin and approved instructors. It sleeps 25: 17 places a weekend (the tests count
 * with 17), 5 beds for stays and 3 for the team. The house itself has 20 (see "20 beds" below).
 */
function house(instructors = ["Anna Nowak"]) {
  const db = R.emptyDb(NOW);
  db.settings.beds = 25;
  const admin = R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  const ids = instructors.map((name, i) => {
    const r = R.submitApplication(db, application({ full_name: name, email: `i${i}@example.com` }), { passwordHash: `h${i}` }, NOW);
    return R.approveApplication(db, r.application!.id, admin.id, NOW).userId;
  });
  return { db, admin, ids };
}

const guest = (db: Db, n: number) => R.createUser(db, { email: `guest${n}@example.com`, password: "h" }, NOW).id;
const guestInput: { full_name: string; phone?: string; health?: boolean; waiver?: boolean } = { full_name: "Guest Person", phone: "+48 600 000 000", health: true, waiver: true };
const signUp = (db: Db, userId: string, thursday = "2027-04-08", today = TODAY, over: Partial<typeof guestInput> = {}) =>
  R.signUp(db, userId, thursday, { ...guestInput, ...over }, today, NOW);
/** `n` new guests signed up for one weekend. */
const fill = (db: Db, n: number, thursday = "2027-04-08") => {
  const start = db.users.length;
  return Array.from({ length: n }, (_, i) => signUp(db, guest(db, start + i), thursday));
};

// ───────────── accounts

test("one account per e-mail, case and spaces ignored", () => {
  const db = R.emptyDb(NOW);
  R.createUser(db, { email: "A@Example.com ", password: "h" }, NOW);
  assert.throws(() => R.createUser(db, { email: "a@example.com", password: "h" }, NOW), /already has an account/);
});

test("the newsletter: a yes keeps its first day, a no takes it back", () => {
  const db = R.emptyDb(NOW);
  const yes = R.createUser(db, { email: "yes@example.com", password: "h", newsletter: true }, NOW);
  const no = R.createUser(db, { email: "no@example.com", password: "h" }, NOW);
  assert.equal(yes.newsletter_at, NOW);
  assert.equal(no.newsletter_at, null);
  R.setNewsletter(db, yes.id, true, "2026-12-20T10:00:00.000Z");
  assert.equal(yes.newsletter_at, NOW);
  R.setNewsletter(db, yes.id, false, "2026-12-20T10:00:00.000Z");
  assert.equal(yes.newsletter_at, null);
});

test("the first admin is set up once", () => {
  const db = R.emptyDb(NOW);
  R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  assert.throws(() => R.setupAdmin(db, { email: "x@example.com", password: "h", full_name: "X" }, NOW), /already has its admin/);
});

// ───────────── applications

test("Instagram, optional: @name, name or a link to the profile all become the name; anything else is refused", () => {
  for (const raw of ["@anna.nowak", "anna.nowak", " https://www.instagram.com/anna.nowak/?hl=de ", "instagram.com/anna.nowak", "http://instagr.am/anna.nowak"]) {
    assert.equal(R.instagramName(raw), "anna.nowak", raw);
  }
  assert.equal(R.instagramName(""), null);
  assert.equal(R.instagramName(null), null);
  for (const bad of ["anna nowak", "anna/nowak", "@", "a".repeat(31), "https://example.com/anna"]) assert.throws(() => R.instagramName(bad), /Instagram name looks wrong/, bad);
  const { db } = house();
  const r = R.submitApplication(db, application({ email: "insta@example.com", instagram: "https://www.instagram.com/anna.nowak/" }), { passwordHash: "h" }, NOW);
  assert.equal(r.application!.instagram, "anna.nowak");
  assert.ok(db.mails.some((m) => m.subject.startsWith("Instructor application:") && m.body.includes("Instagram: https://instagram.com/anna.nowak")));
  assert.equal(R.submitApplication(db, application({ email: "plain@example.com" }), { passwordHash: "h" }, NOW).application!.instagram, null);
});

test("applying asks what you are: a Wim Hof Method instructor, certified or retired, or a yoga teacher", () => {
  const db = R.emptyDb(NOW);
  assert.throws(() => R.submitApplication(db, application({ whm_certified: false, yoga_teacher: false }), { passwordHash: "h" }, NOW), /Tick what you are/);
  assert.throws(() => R.submitApplication(db, application({ whm_certified: true, whm_retired: true }), { passwordHash: "h" }, NOW), /tick one of the two/);
  assert.throws(() => R.submitApplication(db, application({ profile_url: "my profile" }), { passwordHash: "h" }, NOW), /https/);
  assert.throws(() => R.submitApplication(db, application({ referral_code: "WH-0000-0000" }), { passwordHash: "h" }, NOW), /not valid/);
  assert.equal(db.applications.length, 0);
  assert.equal(db.users.length, 0);
});

test("an application makes the account (no password), tells the admin and the applicant; a second one is a duplicate", () => {
  const db = R.emptyDb(NOW);
  R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  const r = R.submitApplication(db, application({ whm_certified: false, whm_retired: true }), { passwordHash: "h" }, NOW);
  assert.equal(r.outcome, "pending");
  assert.equal(r.newUser, true);
  assert.equal(r.user!.email, "anna@example.com");
  const toAdmin = db.mails.find((m) => m.to_email === "paul@example.com")!;
  assert.equal(toAdmin.subject, "Instructor application: Anna Nowak");
  assert.match(toAdmin.body, /Retired Wim Hof Method instructor/);
  assert.ok(toAdmin.body.includes(encodeURIComponent(`/admin/applications/${r.application!.id}`)));
  const toThem = db.mails.find((m) => m.to_email === "anna@example.com")!;
  assert.equal(toThem.subject, "We have your application · Wim Hof Center");
  assert.match(toThem.body, /^Hello Anna,/);
  assert.match(toThem.body, /we have received your application to teach/);
  assert.match(toThem.body, /a video call in which you introduce yourself\. We write to you with the date and time\./);
  assert.match(toThem.body, /\/in\?t=/);
  assert.equal(R.submitApplication(db, application(), { passwordHash: "h" }, NOW).outcome, "duplicate");
});

test("without a profile link, or as a retired instructor: the group video call comes first", () => {
  const db = R.emptyDb(NOW);
  const r = R.submitApplication(db, application({ whm_certified: false, whm_retired: true, profile_url: null }), { passwordHash: "h" }, NOW);
  assert.match(db.mails.find((m) => m.topic === `applied:${r.application!.id}`)!.body, /a video call in which you introduce yourself/);
});

test("the confirmation speaks the applicant's language, with the call's time in it", () => {
  const db = R.emptyDb(NOW);
  R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  const de = { tag: "de-DE", subject: "Wir haben deine Bewerbung · Wim Hof Center", hello: "Hallo {name},", received: "wir haben deine Bewerbung erhalten.", callSet: "Videocall am {time} (polnische Zeit).", callLater: "Wir teilen dir den Zeitpunkt mit.", status: "Hier:" };
  const a = R.submitApplication(db, application({ words: de }), { passwordHash: "h" }, NOW).application!;
  const first = db.mails.find((m) => m.topic === `applied:${a.id}`)!;
  assert.equal(first.subject, de.subject);
  assert.match(first.body, /^Hallo Anna,\n\nwir haben deine Bewerbung erhalten\.\n\nWir teilen dir den Zeitpunkt mit\.\n\nHier:\n\n[\s\S]*\/in\?t=/);
  R.setCall(db, "2027-03-11T19:00", "https://meet.example.com/whc", NOW);
  assert.equal(R.applicationNext(db, NOW, de), "Videocall am Donnerstag, 11. März um 19:00 (polnische Zeit).");
});

test("the house clock: a date-time field in Polish time is the right moment, summer and winter", () => {
  assert.equal(R.fromHouseClock("2027-01-14T19:00"), "2027-01-14T18:00:00.000Z"); // winter: UTC+1
  assert.equal(R.fromHouseClock("2027-07-14T19:00"), "2027-07-14T17:00:00.000Z"); // summer: UTC+2
  assert.equal(R.toHouseClock("2027-07-14T17:00:00.000Z"), "2027-07-14T19:00");
  assert.equal(R.fromHouseClock("2027-03-28T02:30"), null, "a time the clock skips");
  assert.equal(R.fromHouseClock("14.01.2027 19:00"), null);
});

test("the group video call: set once, applicants read the date, one click invites everyone who waits, once", () => {
  const db = R.emptyDb(NOW);
  R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  assert.throws(() => R.setCall(db, "2027-02-01T19:00", "https://meet.example.com/x", NOW), /ahead/);
  assert.throws(() => R.setCall(db, "2027-03-11T19:00", "meet.example.com/x", NOW), /https/);
  assert.throws(() => R.setCall(db, "tomorrow", "https://meet.example.com/x", NOW), /date and time/);
  assert.throws(() => R.inviteToCall(db, NOW), /Set the date/);

  const first = R.submitApplication(db, application(), { passwordHash: "h" }, NOW).application!;
  R.setCall(db, "2027-03-11T19:00", "https://meet.example.com/whc", NOW);
  assert.equal(db.settings.call_at, "2027-03-11T18:00:00.000Z");
  const second = R.submitApplication(db, application({ full_name: "Jan Kowal", email: "jan@example.com" }), { passwordHash: "h" }, NOW).application!;
  // a new applicant reads the date at once, without the link
  const applied = db.mails.find((m) => m.topic === `applied:${second.id}`)!.body;
  assert.match(applied, /The next one is on Thursday 11 March, 19:00 \(Polish time\)/);
  assert.ok(!applied.includes("meet.example.com"));

  assert.equal(R.toInvite(db, NOW).length, 2);
  assert.equal(R.inviteToCall(db, NOW), 2);
  const invitation = db.mails.find((m) => m.topic === `call:${first.id}:2027-03-11T18:00:00.000Z`)!;
  assert.equal(invitation.to_email, "anna@example.com");
  assert.match(invitation.subject, /Video call on Thursday 11 March, 19:00/);
  assert.match(invitation.body, /Hello Anna,/);
  assert.match(invitation.body, /https:\/\/meet\.example\.com\/whc/);
  // twice is once; someone decided is not invited
  assert.equal(R.inviteToCall(db, NOW), 0);
  R.submitApplication(db, application({ full_name: "Ola Lis", email: "ola@example.com" }), { passwordHash: "h" }, NOW);
  R.rejectApplication(db, db.applications.at(-1)!.id, db.users.find((u) => u.role === "admin")!.id, NOW);
  assert.equal(R.inviteToCall(db, NOW), 0);
  assert.equal(db.mails.filter((m) => m.topic.startsWith("call:")).length, 2);

  // the next month's call invites those still waiting again
  R.setCall(db, "2027-04-08T19:00", "https://meet.example.com/whc", NOW);
  assert.equal(R.inviteToCall(db, NOW), 2);
  // once the call is over, nothing is set ahead
  assert.equal(R.nextCall(db, "2027-04-09T00:00:00.000Z"), null);
  assert.match(R.applicationNext(db, "2027-04-09T00:00:00.000Z"), /We write to you with the date/);
  R.setCall(db, null, null, NOW);
  assert.equal(R.nextCall(db, NOW), null);
});

test("a known address applies without its password: the application joins that account", () => {
  const db = R.emptyDb(NOW);
  const guest = R.createUser(db, { email: "anna@example.com", password: "secret" }, NOW);
  const r = R.submitApplication(db, application(), { passwordHash: "other" }, NOW);
  assert.equal(r.outcome, "pending");
  assert.equal(r.newUser, false);
  assert.equal(r.user!.id, guest.id);
  assert.equal(guest.password, "secret");
});

test("approval: instructor with a public slug, three invitations and a welcome mail; an invitation approves at once, once", () => {
  const { db, ids } = house();
  const codes = db.codes.filter((c) => c.instructor_id === ids[0]);
  assert.equal(codes.length, 3);
  assert.match(codes[0].code, /^WH-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(R.instructorOf(db, ids[0])!.slug, "anna-nowak");
  assert.equal(R.userById(db, ids[0])!.role, "instructor");
  assert.match(db.mails.find((m) => m.to_email === "i0@example.com" && m.topic.startsWith("welcome:"))!.body, /\/in\?t=.*next=%2Fdashboard%2Fprofile/);

  const invited = R.submitApplication(db, application({ email: "new@example.com", whm_certified: false, whm_retired: true, referral_code: codes[0].code.toLowerCase() }), { passwordHash: "h" }, NOW);
  assert.equal(invited.outcome, "approved");
  assert.equal(codes[0].used_by_application, invited.application!.id);
  const ines = R.instructorOf(db, invited.user!.id)!;
  assert.equal(ines.status, "approved");
  assert.equal(invited.application!.whm_retired, true);
  assert.equal(invited.application!.reviewed_by, ids[0], "approved by the instructor who invited");
  assert.equal(db.mails.find((m) => m.topic === `application:${invited.application!.id}`)!.subject, "New instructor, invited: Anna Nowak");
  assert.throws(() => R.submitApplication(db, application({ email: "other@example.com", referral_code: codes[0].code }), { passwordHash: "h" }, NOW), /not valid/);
  assert.equal(R.submitApplication(db, application({ email: "new@example.com" }), { passwordHash: "h" }, NOW).outcome, "member");
});

test("a declined application gives nothing; the address can apply again", () => {
  const { db, admin } = house();
  const r = R.submitApplication(db, application({ email: "new@example.com" }), { passwordHash: "h" }, NOW);
  R.rejectApplication(db, r.application!.id, admin.id, NOW);
  assert.ok(!R.instructorOf(db, r.user!.id));
  assert.equal(R.submitApplication(db, application({ email: "new@example.com" }), { passwordHash: "h" }, NOW).outcome, "pending");
});

test("same names get their own slugs", () => {
  const { db, ids } = house(["Anna Nowak", "Anna Nowak"]);
  assert.deepEqual(ids.map((id) => R.instructorOf(db, id)!.slug), ["anna-nowak", "anna-nowak-2"]);
});

// ───────────── weekends

const THU = "2027-04-08"; // a Thursday, five weeks after TODAY (a Monday)

test("retreats run Thursday to Sunday; Monday to Wednesday the house rests", () => {
  assert.equal(R.isThursday(THU), true);
  assert.equal(R.isThursday("2027-04-09"), false);
  assert.equal(R.weekendEnd(THU), "2027-04-11");
  assert.equal(R.nextThursday("2027-04-05"), THU);
  assert.equal(R.nextThursday(THU), THU);
  assert.deepEqual(["2027-04-05", "2027-04-06", "2027-04-07", THU, "2027-04-11"].map(R.isRestDay), [true, true, true, false, false]);
  assert.equal(R.weekendLabel(THU), "Thursday 8 to Sunday 11 April 2027");
  assert.equal(R.weekendLabel("2027-04-29"), "Thursday 29 April to Sunday 2 May 2027");
  assert.equal(R.thursdayOfSlug(R.weekendSlug(THU)), THU);
  assert.equal(R.thursdayOfSlug("weekend-2027-04-09"), null);
});

test("20 beds: 12 places a weekend, 5 for stays of a week or longer, 3 for the instructors", () => {
  const db = R.emptyDb(NOW);
  assert.equal(db.settings.beds, 20);
  assert.equal(R.placesFor(20), 12);
  assert.equal(R.stayBeds(), 5);
  assert.equal(V.weekendView(db, THU).places, 12);
  const { retreat } = R.signUp(db, guest(db, 1), THU, { full_name: "Guest One" }, TODAY, NOW);
  assert.equal(retreat.capacity, 12);
  assert.equal(retreat.slug, "weekend-2027-04-08");
  assert.equal(retreat.instructor_id, null);
});

test("applying only for a Thursday ahead, never on a booked weekend; name is enough", () => {
  const { db, admin } = house();
  const g = guest(db, 1);
  assert.throws(() => signUp(db, g, "2027-04-09"), /Thursday to Sunday/);
  assert.throws(() => signUp(db, g, "2027-03-04", "2027-03-04"), /closed/);
  R.blockDays(db, "2027-04-15", "2027-04-18", "Booked", admin.id, NOW);
  assert.throws(() => signUp(db, g, "2027-04-15"), /booked/);
  assert.equal(V.weekendView(db, "2027-04-15").state, "booked");
  assert.equal(db.retreats.length, 0);
  assert.throws(() => R.register(db, g, "nope", guestInput, TODAY, NOW), /not open/);
  // no phone, no health statement yet: those come with paying
  const out = R.signUp(db, g, THU, { full_name: "Guest Person" }, TODAY, NOW);
  assert.equal(out.status, "confirmed");
  assert.equal(out.registration.phone, "");
  assert.equal(out.registration.health_confirmed, false);
  assert.throws(() => R.confirmForPayment(db, g, out.registration.id, false, true, NOW), /health/);
  assert.throws(() => R.confirmForPayment(db, g, out.registration.id, true, false, NOW), /waiver/);
  R.confirmForPayment(db, g, out.registration.id, true, true, NOW);
  assert.equal(out.registration.health_confirmed && out.registration.waiver_accepted, true);
});

test("17 places, each held 24 hours to pay; then the waitlist; the last place tells every instructor and the admin, once", () => {
  const { db, ids } = house(["A One", "B Two"]);
  const out = Array.from({ length: 19 }, (_, n) => signUp(db, guest(db, n)));
  assert.equal(out.filter((o) => o.status === "confirmed").length, 17);
  assert.deepEqual(out.slice(17).map((o) => o.waitlist_position), [1, 2]);
  assert.equal(out[0].registration.hold_until, "2027-03-02T10:00:00.000Z");
  assert.equal(out[17].registration.hold_until, null);
  const r = out[0].retreat;
  assert.equal(r.price_cents, 140000);
  assert.ok(r.full_at);
  const full = db.mails.filter((m) => m.topic === `full:${r.id}`);
  assert.deepEqual(full.map((m) => m.to_email).sort(), ["i0@example.com", "i1@example.com", "paul@example.com"]);
  assert.match(full[0].subject, /^17 participants for 8–11 April/);
  assert.match(full[0].body, /\{site\}\/in\?t=.*next=%2Fdashboard/);
  assert.doesNotMatch(full[0].body, /price/);
  const held = db.mails.find((m) => m.to_email === "guest0@example.com")!;
  assert.match(held.subject, /^Pay within 24 hours: your place 8–11 April/);
  assert.match(held.body, /Your place is €1,400\. Pay within 24 hours, by Tuesday 2 March, 11:00 \(Polish time\)/);
  assert.match(held.body, /\{site\}\/in\?t=/);
  assert.match(held.body, /not refunded/);
  assert.equal(db.mails.filter((m) => m.topic.startsWith("signup:")).length, 19);
  assert.match(db.mails.find((m) => m.to_email === "guest18@example.com")!.body, /When a place frees up, you get an e-mail and can pay/);
  assert.equal(V.weekendView(db, THU).state, "full");
  assert.equal(ids.length, 2);
  // asking again keeps the place and writes nothing
  const mails = db.mails.length;
  assert.equal(signUp(db, out[3].registration.user_id).is_new, false);
  assert.equal(db.mails.length, mails);
});

test("a held place can be paid at once; a weekend is taken on once full, the first instructor leads", () => {
  const { db, ids } = house(["A One", "B Two"]);
  const first = signUp(db, guest(db, 0));
  assert.equal(R.canPay(db, first.registration, TODAY), true);
  assert.throws(() => R.leadWeekend(db, ids[0], first.retreat.id, TODAY, NOW), /once all 17 places/);
  const out = [first, ...Array.from({ length: 17 }, (_, n) => signUp(db, guest(db, n + 1)))];
  const mails = db.mails.length;
  R.leadWeekend(db, ids[0], first.retreat.id, TODAY, NOW);
  assert.throws(() => R.leadWeekend(db, ids[1], first.retreat.id, TODAY, NOW), /already leads/);
  assert.equal(db.mails.length, mails); // the participants have their e-mail to pay already
  const w = V.weekendView(db, THU);
  assert.equal(w.state, "led");
  assert.equal(w.lead!.display_name, "A One");
  assert.equal(R.canPay(db, out[17].registration, TODAY), false); // waiting
  assert.equal(R.canPay(db, out[0].registration, THU), false); // begun
});

test("a place at no price: nothing to pay, nothing held", () => {
  const { db } = house();
  R.setPrice(db, 0, NOW);
  const out = fill(db, 2);
  assert.ok(out.every((o) => o.registration.paid_status === "waived" && o.registration.hold_until === null));
  assert.equal(R.canPay(db, out[0].registration, TODAY), false);
});

test("the price: €1,400 at first; the admin changes it for every weekend ahead", () => {
  const { db } = house();
  assert.equal(db.settings.price_cents, 140000);
  const r = fill(db, 1)[0].retreat;
  R.setPrice(db, 99000, NOW);
  assert.equal(r.price_cents, 99000);
  assert.equal(V.weekendView(db, "2027-04-15").price_cents, 99000);
  assert.throws(() => R.setPrice(db, 12.5, NOW), /price/);
});

test("the team: the lead and two more, then it is complete", () => {
  const { db, ids } = house(["A One", "B Two", "C Three", "D Four"]);
  const r = fill(db, 17)[0].retreat;
  R.joinWeekend(db, ids[1], r.id, TODAY, NOW);
  R.leadWeekend(db, ids[1], r.id, TODAY, NOW); // a team member takes the lead: no longer counted twice
  assert.equal(db.team.length, 0);
  R.joinWeekend(db, ids[0], r.id, TODAY, NOW);
  R.joinWeekend(db, ids[0], r.id, TODAY, NOW);
  R.joinWeekend(db, ids[2], r.id, TODAY, NOW);
  assert.throws(() => R.joinWeekend(db, ids[3], r.id, TODAY, NOW), /complete: 3 instructors/);
  const w = V.weekendView(db, THU);
  assert.deepEqual([w.lead!.display_name, ...w.team.map((t) => t.display_name)], ["B Two", "A One", "C Three"]);
  assert.equal(w.team_open, 0);
  R.leaveWeekend(db, ids[2], r.id, TODAY);
  assert.equal(V.weekendView(db, THU).team_open, 1);
});

test("not paid within 24 hours: the place goes on to the first person waiting, who has 24 hours", () => {
  const { db } = house();
  const out = fill(db, 18);
  for (const o of out.slice(1, 17)) R.markRegistrationPaid(db, o.registration.id, `cs_${o.registration.id}`, NOW);
  assert.equal(R.holdsDue(db, "2027-03-02T09:59:00.000Z"), false);
  assert.equal(R.sweepHolds(db, "2027-03-02T09:59:00.000Z"), 0);
  const later = "2027-03-02T10:00:01.000Z";
  assert.equal(R.holdsDue(db, later), true);
  assert.equal(R.sweepHolds(db, later), 1);
  assert.equal(out[0].registration.status, "cancelled");
  assert.equal(out[17].registration.status, "confirmed");
  assert.equal(out[17].registration.hold_until, "2027-03-03T10:00:01.000Z");
  assert.match(db.mails.find((m) => m.topic.startsWith(`expired:${out[0].registration.id}`))!.body, /gone to the next person/);
  assert.match(db.mails.find((m) => m.topic.startsWith(`promoted:${out[17].registration.id}`))!.body, /Pay within 24 hours/);
  assert.equal(R.holdsDue(db, later), false);
  // the paid ones stay
  assert.ok(out.slice(1, 17).every((o) => o.registration.status === "confirmed"));
});

test("before the house takes payments, the 24 hours do not run; once it does, each hold starts with a fresh mail", () => {
  const { db } = house();
  const [a] = fill(db, 1);
  const g = a.registration;
  const signupMail = db.mails.find((m) => m.topic.startsWith(`signup:${g.id}`))!;
  R.pauseHolds(db);
  assert.equal(g.hold_until, null);
  assert.equal(signupMail.error, R.NOT_SENT, "the mail with a deadline does not go out");
  assert.equal(R.claimMails(db, NOW).filter((m) => m.to_email === g.email).length, 0);
  // days later, payments open: the hold starts now, with a mail that has the right time
  const open = "2027-03-05T08:00:00.000Z";
  assert.equal(R.sweepHolds(db, open), 1);
  assert.equal(g.status, "confirmed");
  assert.equal(g.hold_until, "2027-03-06T08:00:00.000Z");
  const holdMail = db.mails.find((m) => m.topic.startsWith(`hold:${g.id}`))!;
  assert.match(holdMail.body, /Pay within 24 hours, by Saturday 6 March, 09:00 \(Polish time\)/);
  assert.deepEqual(R.claimMails(db, open).filter((m) => m.to_email === g.email).map((m) => m.id), [holdMail.id]);
});

test("a freed place goes to the first person waiting; a paid place is not cancelled, only moved", () => {
  const { db } = house();
  const out = fill(db, 19);
  const moved = R.cancelRegistration(db, out[4].registration.id, { id: out[4].registration.user_id, admin: false }, NOW);
  assert.deepEqual(moved, [out[17].registration.id]);
  assert.equal(R.waitlistPosition(db, out[18].registration.id), 1);
  assert.equal(R.canPay(db, out[17].registration, TODAY), true);
  assert.throws(() => R.cancelRegistration(db, out[5].registration.id, { id: out[6].registration.user_id, admin: false }, NOW), /not found/);
  R.markRegistrationPaid(db, out[5].registration.id, "cs_5", NOW);
  assert.throws(() => R.cancelRegistration(db, out[5].registration.id, { id: out[5].registration.user_id, admin: false }, NOW), /cannot be cancelled/);
  R.cancelRegistration(db, out[5].registration.id, { id: "admin", admin: true }, NOW); // the house can, and refunds
  assert.equal(out[5].registration.status, "cancelled");
});

test("cannot come: a paid place moves to a weekend with a free place, the payment with it", () => {
  const { db } = house();
  const out = fill(db, 18);
  const g = out[0].registration;
  assert.throws(() => R.moveRegistration(db, g.user_id, g.id, "2027-04-15", TODAY, NOW), /Only a paid place/);
  R.markRegistrationPaid(db, g.id, "cs_0", NOW);
  assert.throws(() => R.moveRegistration(db, g.user_id, g.id, THU, TODAY, NOW), /your weekend already/);
  fill(db, 17, "2027-04-22");
  assert.throws(() => R.moveRegistration(db, g.user_id, g.id, "2027-04-22", TODAY, NOW), /full/);
  const to = R.moveRegistration(db, g.user_id, g.id, "2027-04-15", TODAY, NOW);
  assert.equal(g.retreat_id, to.id);
  assert.equal(g.paid_status, "paid");
  assert.equal(out[17].registration.status, "confirmed"); // the place left behind went on
  assert.match(db.mails.find((m) => m.topic.startsWith(`moved:${g.id}`))!.body, /Your payment goes with it/);
  assert.throws(() => R.moveRegistration(db, out[1].registration.user_id, g.id, "2027-04-29", TODAY, NOW), /not found/);
});

test("paid once, even a moment after the hold; the checkout keeps the place held", () => {
  const { db, ids } = house();
  const out = fill(db, 17);
  const r = out[0].retreat;
  const g = out[0].registration;
  R.attachRegistrationSession(db, g.id, "cs_1", "2027-03-02T10:30:00.000Z", NOW);
  assert.equal(g.hold_until, "2027-03-02T10:30:00.000Z");
  assert.ok(R.markRegistrationPaid(db, g.id, "cs_1", NOW));
  assert.equal(R.markRegistrationPaid(db, g.id, "cs_1", NOW), null);
  assert.equal(g.hold_until, null);
  assert.equal(db.mails.filter((m) => m.topic === `paid:${g.id}`).length, 1);
  assert.equal(R.canPay(db, g, TODAY), false);
  // a lead can be freed: payments stay
  R.leadWeekend(db, ids[0], r.id, TODAY, NOW);
  R.releaseLead(db, r.id, NOW);
  assert.equal(g.paid_status, "paid");
  // paid after the place had gone on: the person keeps a place all the same
  const h = out[1].registration;
  R.sweepHolds(db, "2027-03-03T10:00:00.000Z");
  assert.equal(h.status, "cancelled");
  R.markRegistrationPaid(db, h.id, "cs_2", "2027-03-03T10:01:00.000Z");
  assert.equal(h.status, "confirmed");
});

test("a yoga teacher never leads alone: only Wim Hof Method instructors hear a weekend is full; the yoga teacher joins once one leads", () => {
  const { db, admin, ids } = house(["A One", "B Two"]);
  const y = R.submitApplication(db, application({ full_name: "Yoga Teacher", email: "yoga@example.com", whm_certified: false, yoga_teacher: true }), { passwordHash: "hy" }, NOW);
  assert.equal(y.application!.yoga_teacher, true);
  const yoga = R.approveApplication(db, y.application!.id, admin.id, NOW).userId;
  assert.equal(R.leadsWeekends(R.instructorOf(db, yoga)!), false);
  assert.equal(R.leadsWeekends(R.instructorOf(db, ids[0])!), true);
  const r = fill(db, 17)[0].retreat;
  const full = db.mails.filter((m) => m.topic === `full:${r.id}`).map((m) => m.to_email).sort();
  assert.deepEqual(full, ["i0@example.com", "i1@example.com", "paul@example.com"]);
  assert.throws(() => R.leadWeekend(db, yoga, r.id, TODAY, NOW), /A Wim Hof Method instructor leads every weekend/);
  assert.throws(() => R.joinWeekend(db, yoga, r.id, TODAY, NOW), /A Wim Hof Method instructor leads every weekend/);
  assert.equal(V.instructorWeekends(db, yoga, TODAY).toJoin.length, 0);
  R.leadWeekend(db, ids[0], r.id, TODAY, NOW);
  const led = db.mails.filter((m) => m.topic.startsWith(`led:${r.id}`));
  assert.deepEqual(led.map((m) => m.to_email), ["yoga@example.com"]);
  assert.match(led[0].subject, /^A One leads 8–11 April: join the team/);
  assert.match(led[0].body, /\{site\}\/in\?t=.*next=%2Fdashboard/);
  assert.equal(V.instructorWeekends(db, yoga, TODAY).toJoin.length, 1);
  R.joinWeekend(db, yoga, r.id, TODAY, NOW);
  const w = V.weekendView(db, THU);
  assert.deepEqual([w.lead!.display_name, ...w.team.map((t) => t.display_name)], ["A One", "Yoga Teacher"]);
  assert.equal(V.instructorWeekends(db, yoga, TODAY).mine[0].role, "team");
});

test("the admin frees a lead: the instructors hear of the weekend again", () => {
  const { db, ids } = house();
  const r = fill(db, 17)[0].retreat;
  R.leadWeekend(db, ids[0], r.id, TODAY, NOW);
  const later = "2027-03-01T11:00:00.000Z";
  R.releaseLead(db, r.id, later);
  assert.equal(r.instructor_id, null);
  assert.equal(V.weekendView(db, THU).state, "full");
  assert.equal(db.mails.filter((m) => m.topic === `full:${r.id}:${later}`).length, 2);
  R.leadWeekend(db, ids[0], r.id, TODAY, later);
  assert.equal(V.weekendView(db, THU).state, "led");
});

test("a cancelled weekend ends every sign-up and tells everyone; it can open again", () => {
  const { db, ids } = house(["A One", "B Two"]);
  const out = fill(db, 18);
  const r = out[0].retreat;
  R.leadWeekend(db, ids[0], r.id, TODAY, NOW);
  R.joinWeekend(db, ids[1], r.id, TODAY, NOW);
  R.markRegistrationPaid(db, out[0].registration.id, "cs_1", NOW);
  R.cancelRetreat(db, r.id, NOW);
  assert.ok(out.every((o) => o.registration.status === "cancelled"));
  const told = db.mails.filter((m) => m.topic.startsWith(`cancelled:${r.id}`));
  assert.equal(told.length, 20);
  assert.match(told.find((m) => m.to_email === out[0].registration.email)!.body, /refunds you in full/);
  assert.match(told.find((m) => m.to_email === out[1].registration.email)!.body, /not paid anything/);
  assert.equal(V.weekendView(db, THU).state, "cancelled");
  assert.throws(() => signUp(db, guest(db, 99)), /does not take place/);
  R.reopenRetreat(db, r.id, NOW);
  assert.equal(signUp(db, guest(db, 100)).status, "confirmed");
});

test("sign-in links: for the account, signed, ended by a new password", async () => {
  const S = await import("../src/lib/session.ts");
  const { db } = house();
  const id = guest(db, 1);
  const link = R.signInLink(db, id, NOW);
  const token = decodeURIComponent(/t=([^&]+)/.exec(link)![1]);
  const u = R.userById(db, id)!;
  const at = Date.parse(NOW);
  assert.equal(S.verifyLink(db.secret, token, u.password, at), true);
  assert.equal(S.verifySession(db.secret, token, u.password, at), false); // a link is not a login cookie
  assert.equal(S.verifyLink(db.secret, token, "other-hash-xxxxxxxxxxxxxxxxxxxxxx", at), false);
  assert.equal(S.verifyLink(db.secret, token, u.password, at + 8 * 86400_000), false);
  assert.equal(R.mailSignInLink(db, "nobody@example.com", NOW), false);
  assert.equal(R.mailSignInLink(db, "GUEST1@example.com", NOW), true);
  assert.match(db.mails.at(-1)!.body, /\{site\}\/in\?t=/);
});

test("fewer beds: weekends nobody leads yet get fewer places; more beds move people up", () => {
  const { db } = house();
  const out = fill(db, 18);
  R.setBeds(db, 27, NOW);
  assert.equal(out[0].retreat.capacity, 19);
  assert.equal(out[17].registration.status, "confirmed");
  R.setBeds(db, 20, NOW);
  assert.equal(V.weekendView(db, THU).places, 12);
  assert.equal(V.weekendView(db, "2027-04-15").places, 12);
  assert.throws(() => R.setBeds(db, 8, NOW), /between 9 and 200/);
});

test("days with sign-ups cannot be blocked", () => {
  const { db, admin } = house();
  signUp(db, guest(db, 1));
  assert.throws(() => R.blockDays(db, "2027-04-10", "2027-04-10", "", admin.id, NOW), /signed up/);
  R.blockDays(db, "2027-04-12", "2027-04-14", "Repairs", admin.id, NOW);
});

test("the outbox: one mail per topic and address; a mail is never claimed twice; a failed one waits", () => {
  const db = R.emptyDb(NOW);
  const mail = { to: "A@Example.com", subject: "S", body: "B", topic: "t1" };
  assert.ok(R.queueMail(db, mail, NOW));
  assert.equal(R.queueMail(db, mail, NOW), null);
  R.queueMail(db, { ...mail, topic: "t2" }, NOW);
  assert.equal(db.mails[0].to_email, "a@example.com");
  assert.match(db.mails[0].body, /^B\n\nWim Hof Center · Śnieżka, Poland\nA house of the Wim Hof Foundation\n$/);
  const claimed = R.claimMails(db, NOW);
  assert.equal(claimed.length, 2);
  assert.equal(R.claimMails(db, NOW).length, 0);
  R.mailSent(db, claimed[0].id, NOW);
  R.mailFailed(db, claimed[1].id, "421 busy");
  assert.equal(R.claimMails(db, "2027-03-01T10:05:00.000Z").length, 0);
  assert.equal(R.claimMails(db, "2027-03-01T10:11:00.000Z").length, 1);
  // sent mails go after four months
  R.queueMail(db, { ...mail, topic: "t3" }, "2027-08-01T10:00:00.000Z");
  assert.deepEqual(db.mails.map((m) => m.topic), ["t2", "t3"]);
});

test("a message from the contact page: checked, kept for the admin, who hears of it by e-mail", () => {
  const { db, admin } = house();
  assert.throws(() => R.addMessage(db, { full_name: "A", email: "a@example.com", message: "Hello there" }, NOW), /your name/);
  assert.throws(() => R.addMessage(db, { full_name: "Ann Lee", email: "not-an-address", message: "Hello there" }, NOW), /valid e-mail/);
  assert.throws(() => R.addMessage(db, { full_name: "Ann Lee", email: "ann@example.com", message: "Hi" }, NOW), /a few words/);
  assert.throws(() => R.addMessage(db, { full_name: "Ann Lee", email: "ann@example.com", message: "x".repeat(3001) }, NOW), /3000/);
  const m = R.addMessage(db, { full_name: " Ann Lee ", email: " Ann@Example.com ", message: "  Is there a weekend in March?  " }, NOW);
  assert.deepEqual([m.full_name, m.email, m.message, m.status], ["Ann Lee", "ann@example.com", "Is there a weekend in March?", "new"]);
  const mail = db.mails.find((x) => x.topic === `message:${m.id}`)!;
  assert.equal(mail.to_email, admin.email);
  assert.equal(mail.subject, "Message from Ann Lee");
  assert.ok(mail.body.includes("ann@example.com") && mail.body.includes("Is there a weekend in March?") && mail.body.includes("/in?t="));
  R.markMessage(db, m.id, "answered");
  assert.equal(db.messages[0].status, "answered");
  // advertising: deleted for good, with the e-mail about it that has not gone out yet; others stay
  const ad = R.addMessage(db, { full_name: "Seo Seller", email: "seo@example.com", message: "We grow your traffic." }, NOW);
  assert.ok(db.mails.some((x) => x.topic === `message:${ad.id}`));
  R.deleteMessage(db, ad.id);
  assert.deepEqual(db.messages.map((x) => x.id), [m.id]);
  assert.ok(!db.mails.some((x) => x.topic === `message:${ad.id}`));
  assert.ok(db.mails.some((x) => x.topic === `message:${m.id}`));
  R.deleteMessage(db, "no-such-id");
  assert.equal(db.messages.length, 1);
});

test("the day turns at midnight in Poland: winter UTC+1, summer UTC+2", () => {
  assert.equal(houseDay("2026-12-09T22:59:00Z"), "2026-12-09");
  assert.equal(houseDay("2026-12-09T23:00:00Z"), "2026-12-10");
  assert.equal(houseDay("2027-07-14T21:59:00Z"), "2027-07-14");
  assert.equal(houseDay("2027-07-14T22:00:00Z"), "2027-07-15");
});

test("waves: only the next weekends take applications; booked ones do not count; a weekend with people stays open", () => {
  const { db, admin } = house();
  signUp(db, guest(db, 1), "2027-04-08"); // before any limit
  assert.throws(() => R.setOpenWeekends(db, 0, NOW), /between 1 and 52/);
  assert.throws(() => R.setOpenWeekends(db, 1.5, NOW), /between 1 and 52/);
  R.setOpenWeekends(db, 2, NOW);
  const soon = (d: string, today = TODAY) => V.weekendView(db, d, today).soon;
  assert.deepEqual(["2027-03-04", "2027-03-11", "2027-03-18", "2027-04-08"].map((d) => soon(d)), [false, false, true, false]);
  assert.throws(() => signUp(db, guest(db, 2), "2027-03-18"), /opens for applications soon/);
  R.blockDays(db, "2027-03-11", "2027-03-14", "Family", admin.id, NOW);
  assert.deepEqual([soon("2027-03-18"), soon("2027-03-25")], [false, true]);
  assert.equal(signUp(db, guest(db, 3), "2027-03-18").status, "confirmed");
  // a week later the next one opens by itself
  assert.equal(soon("2027-03-25", "2027-03-05"), false);
  assert.equal(V.weekends(db, TODAY, 6).filter((w) => w.soon).length, 2);
  R.setOpenWeekends(db, null, NOW);
  assert.equal(V.weekends(db, TODAY, 6).some((w) => w.soon), false);
});

test("the public list of weekends: open, full, led, booked; no names of participants", () => {
  const { db, admin, ids } = house();
  fill(db, 17);
  R.leadWeekend(db, ids[0], db.retreats[0].id, TODAY, NOW);
  signUp(db, guest(db, 50), "2027-04-22");
  R.blockDays(db, "2027-04-29", "2027-05-02", "Family", admin.id, NOW);
  const list = V.weekends(db, TODAY, 9);
  assert.equal(list[0].starts_on, "2027-03-04");
  const at = (d: string) => list.find((w) => w.starts_on === d)!;
  assert.deepEqual([at(THU).state, at("2027-04-15").state, at("2027-04-22").state, at("2027-04-29").state], ["led", "open", "open", "booked"]);
  assert.equal(at("2027-04-22").left, 16);
  assert.equal(JSON.stringify(list).includes("guest"), false);
  assert.equal(JSON.stringify(list).includes("Family"), false);
  assert.equal(V.weekends(db, THU, 1)[0].starts_on, "2027-04-15"); // on the Thursday itself, that weekend has begun
});

test("the dashboard: full weekends to take on, teams to join, own weekends with their participants", () => {
  const { db, ids } = house(["A One", "B Two", "C Three"]);
  const a = fill(db, 17)[0].retreat;
  const b = fill(db, 17, "2027-04-15")[0].retreat;
  R.leadWeekend(db, ids[0], b.id, TODAY, NOW);
  const two = V.instructorWeekends(db, ids[1], TODAY);
  assert.deepEqual(two.toLead.map((w) => w.starts_on), [a.starts_on]);
  assert.deepEqual(two.toJoin.map((w) => w.starts_on), [b.starts_on]);
  assert.equal(two.toLead[0].participants.length, 0); // names only for the weekend's team
  R.joinWeekend(db, ids[1], b.id, TODAY, NOW);
  const after = V.instructorWeekends(db, ids[1], TODAY);
  assert.deepEqual(after.toJoin, []);
  assert.equal(after.mine[0].role, "team");
  assert.equal(after.mine[0].participants.length, 17);
  assert.equal(V.instructorWeekends(db, ids[0], TODAY).mine[0].role, "lead");
});

// ───────────── help build the center

test("removal on request: places go to the next person, everything about them goes; paid places, instructors and admins stay", () => {
  const { db, admin, ids } = house(["A One"]);
  const out = Array.from({ length: 18 }, (_, n) => signUp(db, guest(db, n)));
  const gone = out[0].registration.user_id;
  R.addMessage(db, { full_name: "Guest Person", email: "Guest0@example.com", message: "A question for you" }, NOW);
  R.addIdea(db, { full_name: "Guest Person", email: "guest0@example.com", idea: "A sauna", link: null }, NOW);
  R.reservePlaque(db, { spot: "entrance", full_name: "Guest Person", email: "guest0@example.com", inscription: "For Lena", note: null }, NOW, 35);
  const app = R.submitApplication(db, application({ full_name: "Guest Person", email: "guest0@example.com" }), { userId: gone }, NOW).application!;
  assert.ok(db.mails.some((m) => m.to_email === "paul@example.com" && m.body.includes("guest0@example.com")));

  const res = R.forgetPerson(db, gone, NOW);
  assert.deepEqual(res, { email: "guest0@example.com", kept: 1 });
  assert.equal(db.users.some((u) => u.id === gone), false);
  assert.equal(db.registrations.some((g) => g.user_id === gone), false);
  assert.equal(db.applications.some((a) => a.id === app.id), false);
  assert.equal(db.messages.length + db.ideas.length, 0);
  assert.equal(db.mails.some((m) => m.to_email === "guest0@example.com" || m.body.includes("guest0@example.com")), false);
  assert.equal(db.plaques.length, 1); // kept for the books
  const next = db.registrations.find((g) => g.id === out[17].registration.id)!;
  assert.equal(next.status, "confirmed");
  assert.ok(db.mails.some((m) => m.to_email === "guest17@example.com" && m.topic.startsWith("promoted:")));
  assert.throws(() => R.forgetPerson(db, gone, NOW), /not found/);

  R.markRegistrationPaid(db, out[1].registration.id, "cs_1", NOW);
  assert.throws(() => R.forgetPerson(db, out[1].registration.user_id, NOW), /has paid for 8–11 April.*stays on record/);
  assert.throws(() => R.forgetPerson(db, ids[0], NOW), /not instructors or admins/);
  assert.throws(() => R.forgetPerson(db, admin.id, NOW), /not instructors or admins/);
});

test("plaque places: held while paying, free again when the checkout runs out, paid once", () => {
  const db = R.emptyDb(NOW);
  R.updateSpot(db, "entrance", 1, 100000);
  const input = { spot: "entrance", full_name: "A B", email: "a@example.com", inscription: "For Lena", note: null };
  const first = R.reservePlaque(db, input, NOW, 35);
  assert.equal(first.outcome, "held");
  assert.equal(R.reservePlaque(db, input, NOW, 35).outcome, "full");
  assert.equal(R.reservePlaque(db, { ...input, spot: "roof" }, NOW).outcome, "unknown");

  const later = "2027-03-01T10:40:00.000Z";
  assert.equal(V.plaquePlaces(db, Date.parse(later)).find((s) => s.key === "entrance")!.places_left, 1);
  const second = R.reservePlaque(db, input, later, 35);
  assert.equal(second.outcome, "held");

  assert.ok(R.markPlaquePaid(db, first.plaque!.id, "cs_1", 100000, later)); // a late payment still counts
  assert.equal(R.markPlaquePaid(db, first.plaque!.id, "cs_1", 100000, later), null);
  assert.deepEqual(V.plaqueWall(db), []);
  R.updatePlaque(db, first.plaque!.id, "approved", "  For   Lena ", later);
  assert.deepEqual(V.plaqueWall(db), [{ spot_label: "The entrance", inscription: "For Lena" }]);
  assert.throws(() => R.updatePlaque(db, second.plaque!.id, "approved", "x", later), /never paid/);
});

test("plaque places: only the walls of the entrance; a house set up with the door and the stairs keeps their plaques but offers them no more", () => {
  const db = R.emptyDb(NOW);
  assert.deepEqual(V.plaquePlaces(db, Date.parse(NOW)).map((s) => s.key), ["entrance"]);
  // a house from before: the door and the stairs still in its data, one plaque already on the door
  db.spots.push({ key: "door", label: "The door", description: "On the door itself.", places: 8, price_cents: 100000, sort: 2 });
  db.spots.push({ key: "stairs", label: "The stairs", description: "Along the stairs.", places: 24, price_cents: 100000, sort: 3 });
  db.plaques.push({ ...R.reservePlaque(db, { spot: "entrance", full_name: "A B", email: "a@example.com", inscription: "Old", note: null }, NOW).plaque!, spot: "door", status: "approved" });
  assert.deepEqual(V.plaquePlaces(db, Date.parse(NOW)).map((s) => s.key), ["entrance"]);
  for (const spot of ["door", "stairs"]) assert.equal(R.reservePlaque(db, { spot, full_name: "C D", email: "c@example.com", inscription: "New", note: null }, NOW).outcome, "unknown");
  assert.deepEqual(V.plaqueWall(db), [{ spot_label: "The door", inscription: "Old" }]);
});

test("stays: whole weeks from the day of arrival, across the end of a month and a year", () => {
  assert.equal(R.stayEnd("2027-04-15", 1), "2027-04-22");
  assert.equal(R.stayEnd("2027-02-25", 1), "2027-03-04");
  assert.equal(R.stayEnd("2028-02-26", 1), "2028-03-04"); // a leap year
  assert.equal(R.stayEnd("2027-12-29", 1), "2028-01-05");
  assert.equal(R.stayEnd("2027-03-02", 12), "2027-05-25");
  assert.deepEqual(R.stayArrivals(NOW), { first: "2027-03-02", last: "2028-02-29" });
  assert.equal(R.stayWhen("2027-04-01", 2), "from Thursday 1 April 2027 to Thursday 15 April 2027 (2 weeks)");
  assert.equal(R.stayWhen("2027-04-01", 1), "from Thursday 1 April 2027 to Thursday 8 April 2027 (1 week)");
});

test("stays: €1,000 a week, held while paying, never more than five guests on any night", () => {
  const { db, admin } = house();
  assert.equal(R.stayBeds(), 5);
  const at = (n: number, start = "2027-04-01", weeks = 1) =>
    R.holdStay(db, { full_name: `Guest ${n}`, email: `stay${n}@example.com`, starts_on: start, weeks }, NOW, 35);

  assert.throws(() => at(0, "2027-03-01"), /the day you arrive/); // today is too soon
  assert.throws(() => at(0, "2028-03-01"), /the day you arrive/); // more than a year ahead
  assert.throws(() => at(0, "2027-04-31"), /the day you arrive/);
  assert.throws(() => at(0, "2027-04-01", 0), /how long you stay/);
  assert.throws(() => at(0, "2027-04-01", 13), /how long you stay/);
  assert.throws(() => R.holdStay(db, { full_name: "X", email: "x@example.com", starts_on: "2027-04-01", weeks: 1 }, NOW), /your name/);

  const two = at(0, "2027-04-01", 2);
  assert.equal(two.outcome, "held");
  assert.equal(two.stay!.ends_on, "2027-04-15");
  assert.equal(two.stay!.weeks, 2);
  assert.equal(two.stay!.amount_cents, 200000);
  for (let n = 1; n < 5; n++) assert.equal(at(n, "2027-04-10").outcome, "held");
  // five in the house from 10 to 15 April: full on those nights, not before or after
  assert.equal(at(5, "2027-04-12").outcome, "full");
  assert.equal(at(5, "2027-04-05").outcome, "full"); // its week runs into the full nights
  assert.equal(at(5, "2027-04-15").outcome, "held"); // the day the first guest leaves is free again
  assert.equal(at(6, "2027-04-03").outcome, "held"); // leaves on 10 April, the day the four come

  // a checkout that runs out frees its bed; a late payment still counts
  const later = "2027-03-01T10:40:00.000Z";
  assert.equal(R.holdStay(db, { full_name: "Late Guest", email: "late@example.com", starts_on: "2027-04-20", weeks: 1 }, later).outcome, "held");
  R.releaseStay(db, two.stay!.id, later);
  assert.equal(db.stays.find((x) => x.id === two.stay!.id)!.status, "expired");
  assert.ok(R.markStayPaid(db, two.stay!.id, "cs_stay", 200000, later));
  assert.equal(R.markStayPaid(db, two.stay!.id, "cs_stay", 200000, later), null); // once
  const mails = db.mails.filter((m) => m.topic.endsWith(two.stay!.id));
  assert.equal(mails.length, 2);
  assert.ok(mails.some((m) => m.to_email === "stay0@example.com" && /^Booked: /.test(m.subject) && m.body.includes("from Thursday 1 April 2027 to Thursday 15 April 2027 (2 weeks)")));
  assert.ok(mails.some((m) => m.to_email === admin.email && m.body.includes("stay0@example.com") && m.body.includes("€2,000")));
});

test("support is recorded once per checkout", () => {
  const db = R.emptyDb(NOW);
  const c = { stripe_session_id: "cs_9", amount_cents: 5000, currency: "eur", email: null, full_name: null };
  assert.ok(R.addContribution(db, c, NOW));
  assert.equal(R.addContribution(db, c, NOW), null);
  assert.equal(db.contributions.length, 1);
});

// ───────────── what the public sees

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

test("a mail that waited in the outbox goes out with a sign-in link that works from then", () => {
  const db = R.emptyDb();
  const u = R.createUser(db, { email: "late@example.com", password: "h-late-password-hash-000000" }, NOW);
  const other = R.createUser(db, { email: "other@example.com", password: "h-other-password-hash-00000" }, NOW);
  R.queueMail(db, { to: u.email, subject: "Yours", body: `Open: ${R.signInLink(db, u.id, NOW)}`, topic: "t1" }, NOW);
  // a link to someone else's account is never signed again
  R.queueMail(db, { to: u.email, subject: "Not yours", body: `Open: ${R.signInLink(db, other.id, NOW)}`, topic: "t2" }, NOW);
  const later = "2027-03-20T10:00:00.000Z"; // 19 days on: the first links ran out after 7
  const laterMs = Date.parse(later);
  const token = (body: string) => /\/in\?t=([^\s&]+)/.exec(body)![1];
  const [mine, theirs] = R.claimMails(db, later);
  assert.equal(verifyLink(db.secret, token(mine.body), u.password, laterMs), true);
  assert.equal(verifyLink(db.secret, token(mine.body), u.password, laterMs + 6 * 86_400_000), true);
  assert.equal(verifyLink(db.secret, token(theirs.body), other.password, laterMs), false);
  // the stored mail is unchanged; each try signs anew
  assert.equal(verifyLink(db.secret, token(db.mails[0].body), u.password, laterMs), false);
});

test("a place held by mail keeps its 24 hours until the mail has gone out", () => {
  const { db } = house();
  const [a] = fill(db, 1);
  const g = a.registration;
  R.pauseHolds(db);
  const open = "2027-03-05T08:00:00.000Z";
  R.sweepHolds(db, open);
  const holdMail = db.mails.find((m) => m.topic.startsWith(`hold:${g.id}`))!;
  // the mailbox fails for two days: the place stays held
  holdMail.tries = R.MAX_TRIES;
  R.mailFailed(db, holdMail.id, "535 bad login");
  const twoDays = "2027-03-07T08:00:00.000Z";
  assert.equal(R.holdsDue(db, twoDays), false);
  assert.equal(R.sweepHolds(db, twoDays), 0);
  assert.equal(g.status, "confirmed");
  // the admin sends it by hand: from then, 24 hours
  R.sentByHand(db, holdMail.id, twoDays);
  assert.equal(g.hold_until, "2027-03-08T08:00:00.000Z");
  assert.equal(R.sweepHolds(db, "2027-03-08T07:59:00.000Z"), 0);
  assert.equal(R.sweepHolds(db, "2027-03-08T08:00:01.000Z"), 1);
  assert.equal(g.status, "cancelled");
});

test("who moved up has 24 hours from the mail that says so; who signed up on the site sees the time there", () => {
  const { db } = house();
  const out = fill(db, 18);
  for (const o of out.slice(1, 17)) R.markRegistrationPaid(db, o.registration.id, `cs_${o.registration.id}`, NOW);
  // the first did not pay: the place goes on (the sign-up deadline needs no mail)
  assert.equal(R.sweepHolds(db, "2027-03-02T10:00:01.000Z"), 1);
  const up = out[17].registration;
  assert.equal(up.status, "confirmed");
  // the mail goes out an hour later: the 24 hours start then
  const promoted = db.mails.find((m) => m.topic.startsWith(`promoted:${up.id}`))!;
  R.mailSent(db, promoted.id, "2027-03-02T11:00:00.000Z");
  assert.equal(up.hold_until, "2027-03-03T11:00:00.000Z");
  assert.equal(R.sweepHolds(db, "2027-03-03T10:30:00.000Z"), 0);
  assert.equal(up.status, "confirmed");
});

test("a mail is due when new, or once its pause after a failed try is over", () => {
  const db = R.emptyDb();
  assert.equal(R.mailsDue(db, NOW), false);
  const m = R.queueMail(db, { to: "a@example.com", subject: "Hi", body: "Text", topic: "t" }, NOW)!;
  assert.equal(R.mailsDue(db, NOW), true);
  R.claimMails(db, NOW);
  R.mailFailed(db, m.id, "421 try later");
  assert.equal(R.mailsDue(db, NOW), false);
  assert.equal(R.mailsDue(db, "2027-03-01T10:10:00.000Z"), true);
  R.mailSent(db, m.id, "2027-03-01T10:10:00.000Z");
  assert.equal(R.mailsDue(db, "2027-03-02T10:00:00.000Z"), false);
});

test("a mail held back before payments opened is not sent again by a retry", () => {
  const { db } = house();
  const [a] = fill(db, 1);
  R.pauseHolds(db);
  const held = db.mails.find((m) => m.topic.startsWith(`signup:${a.registration.id}`))!;
  assert.equal(held.error, R.NOT_SENT);
  R.retryMail(db, held.id);
  assert.equal(held.error, R.NOT_SENT);
  assert.equal(R.claimMails(db, NOW).some((m) => m.id === held.id), false);
});

// ───────────── the admin's morning mail

test("morning mail: who signed up, paid or cancelled since the last one; nothing new, no mail; once a day", () => {
  const { db } = house(["A One"]);
  const digests = () => db.mails.filter((m) => m.to_email === "paul@example.com" && m.topic.startsWith("digest:"));
  // before anything happened: no mail
  assert.equal(R.morningDigest(db, "2027-03-01T09:00:00.000Z"), 0);

  const g = signUp(db, guest(db, 1), "2027-04-08", TODAY, { full_name: "Lena Berg" });
  const max = signUp(db, guest(db, 2), "2027-04-08", TODAY, { full_name: "Max Weiss" });
  fill(db, 16, "2027-04-08"); // 15 more places, then one on the waiting list
  R.markRegistrationPaid(db, g.registration.id, "cs_lena", "2027-03-01T12:00:00.000Z");
  assert.equal(R.morningDigest(db, "2027-03-02T04:17:00.000Z"), 1);
  const first = digests()[0];
  assert.match(first.subject, /^The house: 18 new sign-ups, 1 paid$/);
  assert.match(first.body, /- Lena Berg, 8–11 April: has a place/);
  assert.match(first.body, /on the waiting list/);
  assert.match(first.body, /- 8–11 April: 17 of 17 places, 1 paid, 1 waiting, no lead yet/);
  assert.match(first.body, /Also: 1 instructor application\./);
  assert.match(first.body, /\/in\?t=.*next=%2Fadmin/);

  // the same day again: no second mail; the next day with nothing new: none either
  assert.equal(R.morningDigest(db, "2027-03-02T09:00:00.000Z"), 0);
  assert.equal(R.morningDigest(db, "2027-03-03T04:17:00.000Z"), 0);

  // a removal on request takes them out of the morning mails too
  R.addMessage(db, { full_name: "Ola", email: "ola@example.com", message: "A question for you" }, "2027-03-03T10:00:00.000Z");
  assert.equal(R.morningDigest(db, "2027-03-04T04:17:00.000Z"), 1);
  assert.match(digests()[1].subject, /^The house: news since yesterday$/);
  assert.match(digests()[1].body, /Since the last morning mail:\n\nAlso: 1 message\./);
  R.forgetPerson(db, max.registration.user_id, "2027-03-04T05:00:00.000Z");
  assert.equal(digests().length, 1, "the mail that named Max Weiss is gone");
  assert.match(digests()[0].body, /Also: 1 message/);
});

test("the admin adds someone who asked by message: a place or the waiting list, the same e-mails, one account per address", () => {
  const { db } = house(["A One"]);
  const out = R.addPerson(db, { thursday: "2027-04-08", full_name: "  Ola   Nowicka ", email: "Ola@Example.com " }, "none$x", TODAY, NOW);
  assert.equal(out.status, "confirmed");
  assert.equal(out.registration.full_name, "Ola Nowicka");
  const ola = db.users.find((u) => u.email === "ola@example.com")!;
  assert.equal(ola.password, "none$x");
  assert.ok(db.mails.some((m) => m.to_email === "ola@example.com" && m.topic.startsWith("signup:")));

  // again: nothing doubles
  const again = R.addPerson(db, { thursday: "2027-04-08", full_name: "Ola Nowicka", email: "ola@example.com" }, "none$y", TODAY, NOW);
  assert.equal(again.is_new, false);
  assert.equal(db.users.filter((u) => u.email === "ola@example.com").length, 1);

  // a known address, another weekend: the same account
  R.addPerson(db, { thursday: "2027-04-15", full_name: "Ola Nowicka", email: "ola@example.com" }, "none$z", TODAY, NOW);
  assert.equal(db.registrations.filter((g) => g.user_id === ola.id).length, 2);

  // a full weekend: the waiting list
  fill(db, 16);
  const late = R.addPerson(db, { thursday: "2027-04-08", full_name: "Late Person", email: "late@example.com" }, "none$w", TODAY, NOW);
  assert.equal(late.status, "waitlisted");
  assert.equal(late.waitlist_position, 1);

  assert.throws(() => R.addPerson(db, { thursday: "2027-04-08", full_name: "X", email: "x@example.com" }, "h", TODAY, NOW), /full name/);
  assert.throws(() => R.addPerson(db, { thursday: "2027-04-08", full_name: "Xa Yb", email: "not-an-address" }, "h", TODAY, NOW), /valid e-mail/);
});

test("arrival note: a week before, everyone with a place gets it once; later places get it too; no note, no mail", () => {
  const { db } = house(["A One"]);
  const out = fill(db, 18, "2027-04-08"); // 17 places, one waiting
  const arrivals = () => db.mails.filter((m) => m.topic.startsWith("arrival:"));
  // no note: nothing
  assert.equal(R.arrivalMails(db, "2027-04-01T04:17:00.000Z"), 0);
  R.setArrivalNote(db, "  Ul. Przykładowa 1, Karpacz.\r\nArrive on Thursday from 15:00.  ", NOW);
  assert.equal(db.settings.arrival_note, "Ul. Przykładowa 1, Karpacz.\nArrive on Thursday from 15:00.");
  // eight days before: not yet
  assert.equal(R.arrivalMails(db, "2027-03-31T04:17:00.000Z"), 0);
  // seven days before: everyone with a place, not the one waiting
  assert.equal(R.arrivalMails(db, "2027-04-01T04:17:00.000Z"), 17);
  assert.match(arrivals()[0].subject, /^Your weekend 8–11 April: arriving at the Wim Hof Center$/);
  assert.match(arrivals()[0].body, /For your arrival:\n\nUl\. Przykładowa 1, Karpacz\.\nArrive on Thursday from 15:00\.\n\nYour weekends: .*\/in\?t=/);
  assert.equal(arrivals().some((m) => m.to_email === out[17].registration.email), false);
  // the next day: nobody twice
  assert.equal(R.arrivalMails(db, "2027-04-02T04:17:00.000Z"), 0);
  // a place frees up: the one waiting moves up and gets it with the next run
  R.cancelRegistration(db, out[0].registration.id, { id: out[0].registration.user_id, admin: false }, "2027-04-02T09:00:00.000Z");
  assert.equal(R.arrivalMails(db, "2027-04-03T04:17:00.000Z"), 1);
  assert.ok(arrivals().some((m) => m.to_email === out[17].registration.email));
  // after the weekend has begun: nothing more
  assert.equal(R.arrivalMails(db, "2027-04-09T04:17:00.000Z"), 0);
  assert.throws(() => R.setArrivalNote(db, "x".repeat(3001), NOW), /3,000 characters/);
  R.setArrivalNote(db, "   ", NOW);
  assert.equal(db.settings.arrival_note, null);
});

test("the day after: everyone who had a place gets the admin's note once; not before, not weeks later, not without a note", () => {
  const { db } = house(["A One"]);
  const out = fill(db, 18, "2027-04-08"); // 17 places, one waiting; the weekend ends on Sunday 11 April
  const afters = () => db.mails.filter((m) => m.topic.startsWith("after:"));
  assert.equal(R.afterMails(db, "2027-04-12T04:17:00.000Z"), 0); // no note
  R.setAfterNote(db, "Thank you for coming. How was it? Reply with a few words.", NOW);
  assert.equal(R.afterMails(db, "2027-04-11T04:17:00.000Z"), 0); // Sunday: still there
  assert.equal(R.afterMails(db, "2027-04-12T04:17:00.000Z"), 17); // Monday
  assert.match(afters()[0].subject, /^Your weekend 8–11 April at the Wim Hof Center$/);
  assert.match(afters()[0].body, /^Hello Guest,\n\nThank you for coming\. How was it\? Reply with a few words\./);
  assert.equal(afters().some((m) => m.to_email === out[17].registration.email), false, "not the one still waiting");
  assert.equal(R.afterMails(db, "2027-04-13T04:17:00.000Z"), 0); // nobody twice
  db.mails = db.mails.filter((m) => !m.topic.startsWith("after:"));
  assert.equal(R.afterMails(db, "2027-04-19T04:17:00.000Z"), 0); // more than a week later: no more
  R.setAfterNote(db, "", NOW);
  assert.equal(db.settings.after_note, null);
});

test("the day of the video call: everyone invited who still waits gets a reminder with the time and the link, once", () => {
  const db = R.emptyDb(NOW);
  const admin = R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  const anna = R.submitApplication(db, application(), { passwordHash: "h" }, NOW).application!;
  const jan = R.submitApplication(db, application({ full_name: "Jan Kowal", email: "jan@example.com" }), { passwordHash: "h" }, NOW).application!;
  R.setCall(db, "2027-03-11T19:00", "https://meet.example.com/whc", NOW);
  assert.equal(R.inviteToCall(db, NOW), 2);
  // invited after the invitations went out: not reminded of a call nobody asked them to
  R.submitApplication(db, application({ full_name: "Ola Lis", email: "ola@example.com" }), { passwordHash: "h" }, NOW);
  R.rejectApplication(db, jan.id, admin.id, NOW);

  assert.equal(R.callReminders(db, "2027-03-10T04:17:00.000Z"), 0, "the day before: nothing");
  const morning = "2027-03-11T04:17:00.000Z";
  assert.equal(R.callReminders(db, morning), 1, "on the day: Anna (Jan was decided, Ola not invited)");
  const mail = db.mails.find((m) => m.topic === `call-today:${anna.id}:2027-03-11T18:00:00.000Z`)!;
  assert.equal(mail.to_email, "anna@example.com");
  assert.equal(mail.subject, "Today at 19:00 (Polish time): our video call · Wim Hof Center");
  assert.match(mail.body, /Hello Anna,/);
  assert.match(mail.body, /https:\/\/meet\.example\.com\/whc/);
  assert.equal(R.callReminders(db, "2027-03-11T09:00:00.000Z"), 0, "once");
  assert.equal(R.callReminders(db, "2027-03-11T19:00:00.000Z"), 0, "after the call: none");
});

test("a full weekend still without an instructor: everyone who can lead hears of it again 21 and 7 days before, once each", () => {
  const { db, ids } = house(["A One", "B Two"]);
  fill(db, 17);
  const r = db.retreats.find((x) => x.starts_on === "2027-04-08")!;
  assert.ok(r.full_at && !r.instructor_id);
  const at = (day: string) => `${day}T04:17:00.000Z`;
  assert.equal(R.leadReminders(db, at("2027-03-17")), 0, "22 days before: nothing");
  assert.equal(R.leadReminders(db, at("2027-03-18")), 3, "21 days before: both instructors and the admin");
  const mail = db.mails.find((m) => m.topic === `lead-again:${r.id}:21` && m.to_email === "i0@example.com")!;
  assert.equal(mail.subject, "Still no instructor for 8–11 April: 17 participants are coming");
  assert.match(mail.body, /is full and starts in 21 days\. It still has no instructor\./);
  assert.match(mail.body, /next=%2Fdashboard/);
  assert.equal(R.leadReminders(db, at("2027-03-25")), 0, "once");
  assert.equal(R.leadReminders(db, at("2027-04-01")), 3, "7 days before: again");
  assert.equal(R.leadReminders(db, at("2027-04-02")), 0, "and once");

  // a weekend with its instructor: never
  fill(db, 17, "2027-04-15");
  const led = db.retreats.find((x) => x.starts_on === "2027-04-15")!;
  R.leadWeekend(db, ids[0], led.id, TODAY, NOW);
  assert.equal(R.leadReminders(db, at("2027-04-08")), 0, "led: no reminder");

  // full only a few days before: the first mail is enough for three days
  const late = house(["C Three"]);
  const lateFull = "2027-03-23T09:00:00.000Z";
  Array.from({ length: 17 }, (_, n) => R.signUp(late.db, R.createUser(late.db, { email: `g${n}@example.com`, password: "h" }, NOW).id, "2027-03-25", { full_name: "Guest Person" }, "2027-03-23", lateFull));
  assert.ok(late.db.retreats.find((x) => x.starts_on === "2027-03-25")!.full_at, "it filled two days before");
  assert.equal(R.leadReminders(late.db, at("2027-03-24")), 0, "the day after it filled: not again yet");
});

test("rather a sure place: the waitlist mail names the next weekend with a free place", () => {
  const { db } = house();
  fill(db, 17);
  fill(db, 17, "2027-04-15");
  assert.equal(R.nextFreeWeekend(db, THU, TODAY), "2027-04-22", "the next one is full too: the one after");
  const waiting = signUp(db, guest(db, 200));
  assert.equal(waiting.status, "waitlisted");
  const mail = db.mails.find((m) => m.topic === `signup:${waiting.registration.id}:${waiting.registration.created_at}`)!;
  assert.match(mail.body, /Rather a sure place\? The weekend of .*22.*April 2027 has places: \{site\}\/retreats\/weekend-2027-04-22/);
  // asked from a later weekend: the one after it
  assert.equal(R.nextFreeWeekend(db, "2027-04-22", TODAY), "2027-04-29");
});
