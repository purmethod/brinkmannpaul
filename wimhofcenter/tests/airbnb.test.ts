/**
 * The weekend retreats on Airbnb (Paul, 15 Dec 2026: only Thursday to Sunday): Airbnb's calendar read
 * in, its bookings taking places like sign-ups, and the calendar the house gives Airbnb back.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/lib/db/rules.ts";
import * as V from "../src/lib/db/views.ts";
import { readCalendar } from "../src/lib/ical-read.ts";
import { icsCalendar } from "../src/lib/ics.ts";
import type { ApplicationInput } from "../src/lib/db/rules.ts";
import type { Db } from "../src/lib/db/types.ts";

const TODAY = "2027-03-01"; // a Monday
const NOW = "2027-03-01T10:00:00.000Z";
const LATER = "2027-03-01T11:00:00.000Z";
const THU = "2027-04-08";
const LINK = "https://www.airbnb.com/calendar/ical/1234567.ics?s=abcdef0123456789";

function application(over: Partial<ApplicationInput> = {}): ApplicationInput {
  return { full_name: "Anna Nowak", email: "anna@example.com", whm_certified: true, yoga_teacher: false, profile_url: "https://example.com/anna", referral_code: null, ...over };
}

/** A house of 17 places a weekend (25 beds), an admin and one instructor. */
function house() {
  const db = R.emptyDb(NOW);
  db.settings.beds = 25;
  const admin = R.setupAdmin(db, { email: "paul@example.com", password: "h", full_name: "Paul" }, NOW);
  const a = R.submitApplication(db, application(), { passwordHash: "h" }, NOW);
  R.approveApplication(db, a.application!.id, admin.id, NOW);
  return { db, admin };
}
const fill = (db: Db, n: number, thursday = THU) => {
  const start = db.users.length;
  return Array.from({ length: n }, (_, i) => {
    const id = R.createUser(db, { email: `guest${start + i}@example.com`, password: "h" }, NOW).id;
    return R.signUp(db, id, thursday, { full_name: "Guest Person", health: true, waiver: true }, TODAY, NOW);
  });
};
const booking = (uid: string, starts_on = THU, ends_on = R.weekendEnd(THU)) => ({ uid, starts_on, ends_on });
const mailsTo = (db: Db, to: string, subject: RegExp) => db.mails.filter((m) => m.to_email === to && subject.test(m.subject));

test("Airbnb's calendar file: bookings read as bookings, closed days do not, long lines are joined", () => {
  const text = [
    "BEGIN:VCALENDAR",
    "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN",
    "BEGIN:VEVENT",
    "DTEND;VALUE=DATE:20270411",
    "DTSTART;VALUE=DATE:20270408",
    "UID:1418fb94e984-f2b6c9b8d8c1e2b9@airbnb.com",
    "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/det",
    " ails/HMABCDEF12\\nPhone Number (Last 4 Digits): 1234",
    "SUMMARY:Reserved",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTEND;VALUE=DATE:20270420",
    "DTSTART;VALUE=DATE:20270418",
    "UID:7f2c-blocked@airbnb.com",
    "SUMMARY:Airbnb (Not available)",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20270501T140000Z",
    "UID:one-day@airbnb.com",
    "SUMMARY:Reserved",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  assert.deepEqual(readCalendar(text), [
    { uid: "1418fb94e984-f2b6c9b8d8c1e2b9@airbnb.com", starts_on: "2027-04-08", ends_on: "2027-04-11", booking: true },
    { uid: "7f2c-blocked@airbnb.com", starts_on: "2027-04-18", ends_on: "2027-04-20", booking: false },
    { uid: "one-day@airbnb.com", starts_on: "2027-05-01", ends_on: "2027-05-02", booking: true },
  ]);
});

test("only Airbnb's own calendar links are read", () => {
  for (const ok of [LINK, "https://www.airbnb.de/calendar/ical/99.ics?s=x", "https://www.airbnb.co.uk/calendar/ical/99.ics", "https://airbnb.com/calendar/ical/1.ics"]) {
    assert.equal(R.airbnbLinkOk(ok), true, ok);
  }
  for (const no of [
    "http://www.airbnb.com/calendar/ical/1.ics",
    "https://www.airbnb.com/rooms/1",
    "https://www.airbnb.com.evil.example/calendar/ical/1.ics",
    "https://evil.example/calendar/ical/1.ics?www.airbnb.com",
    "https://user@www.airbnb.com/calendar/ical/1.ics",
    "https://www.airbnb.com:8443/calendar/ical/1.ics",
    "not a link",
  ]) {
    assert.equal(R.airbnbLinkOk(no), false, no);
  }
  // the local test's stand-in, only when it is named
  assert.equal(R.airbnbLinkOk("http://127.0.0.1:12111/calendar/ical/bed.ics", "http://127.0.0.1:12111"), true);
  assert.equal(R.airbnbLinkOk("http://127.0.0.1:12111/calendar/ical/bed.ics"), false);
});

test("a listing: a name, Airbnb's link, 1 to 12 places per booking, each link once", () => {
  const { db } = house();
  assert.throws(() => R.addAirbnbCalendar(db, { label: "", url: LINK, places: 1 }, NOW), /short name/);
  assert.throws(() => R.addAirbnbCalendar(db, { label: "Bed", url: "https://example.com/cal.ics", places: 1 }, NOW), /export link from Airbnb/);
  assert.throws(() => R.addAirbnbCalendar(db, { label: "Bed", url: LINK, places: 0 }, NOW), /1 to 12/);
  const cal = R.addAirbnbCalendar(db, { label: " Bed 1 ", url: LINK, places: 1 }, NOW);
  assert.equal(cal.label, "Bed 1");
  assert.match(cal.token, /^[A-Za-z0-9_-]{24}$/);
  assert.throws(() => R.addAirbnbCalendar(db, { label: "Again", url: LINK, places: 1 }, NOW), /here already/);
  assert.equal(R.airbnbDue(db, NOW), true);
  R.applyAirbnbCalendar(db, cal.id, [], NOW);
  assert.equal(R.airbnbDue(db, "2027-03-01T10:10:00.000Z"), false);
  assert.equal(R.airbnbDue(db, "2027-03-01T10:16:00.000Z"), true);
});

test("an Airbnb booking takes its places on the weekend, like a sign-up; the admin hears of it once", () => {
  const { db } = house();
  const cal = R.addAirbnbCalendar(db, { label: "Double room", url: LINK, places: 2 }, NOW);
  const out = R.applyAirbnbCalendar(db, cal.id, [booking("a@airbnb.com")], NOW);
  assert.deepEqual(out, { added: 1, removed: 0, over: [] });
  // the weekend is made, as with a first sign-up
  const r = R.weekendOf(db, THU)!;
  assert.equal(r.status, "approved");
  assert.equal(R.seatsTaken(db, r.id), 2);
  const w = V.weekendView(db, THU, TODAY);
  assert.deepEqual([w.taken, w.airbnb, w.left, w.state], [2, 2, 15, "open"]);
  const mail = mailsTo(db, "paul@example.com", /^Airbnb booking/);
  assert.equal(mail.length, 1);
  assert.match(mail[0].body, /Double room on Airbnb is booked from Thursday 8 April 2027 to Sunday 11 April 2027: 2 places/);
  assert.match(mail[0].body, /2 of 17 places taken/);
  // read again: nothing new
  assert.deepEqual(R.applyAirbnbCalendar(db, cal.id, [booking("a@airbnb.com")], LATER), { added: 0, removed: 0, over: [] });
  assert.equal(mailsTo(db, "paul@example.com", /^Airbnb booking/).length, 1);
  // cancelled on Airbnb: the places are free again
  assert.deepEqual(R.applyAirbnbCalendar(db, cal.id, [], LATER), { added: 0, removed: 1, over: [] });
  assert.equal(R.seatsTaken(db, r.id), 0);
});

test("Airbnb fills the last place: the instructors hear; a cancellation moves the next person up", () => {
  const { db } = house();
  const cal = R.addAirbnbCalendar(db, { label: "Bed 1", url: LINK, places: 1 }, NOW);
  fill(db, 16);
  R.applyAirbnbCalendar(db, cal.id, [booking("a@airbnb.com")], NOW);
  const r = R.weekendOf(db, THU)!;
  assert.equal(R.seatsTaken(db, r.id), 17);
  assert.ok(r.full_at, "the weekend is full");
  assert.equal(mailsTo(db, "anna@example.com", /17 participants for/).length, 1);
  // the next one on the site waits
  const [late] = fill(db, 1);
  assert.equal(late.status, "waitlisted");
  // Airbnb cancels: the place goes to the one waiting
  R.applyAirbnbCalendar(db, cal.id, [], LATER);
  assert.equal(db.registrations.find((g) => g.id === late.registration.id)!.status, "confirmed");
});

test("a booking on a full or a closed weekend: the admin hears at once", () => {
  const { db, admin } = house();
  const cal = R.addAirbnbCalendar(db, { label: "Bed 1", url: LINK, places: 1 }, NOW);
  fill(db, 17);
  R.blockDays(db, "2027-04-15", R.weekendEnd("2027-04-15"), "private group", admin.id, NOW);
  const out = R.applyAirbnbCalendar(db, cal.id, [booking("a@airbnb.com"), booking("b@airbnb.com", "2027-04-15", "2027-04-18")], NOW);
  assert.deepEqual(out.over, [THU, "2027-04-15"]);
  assert.equal(R.weekendOf(db, "2027-04-15"), null, "no weekend is made on a booked one");
  assert.equal(mailsTo(db, "paul@example.com", /^Too many people for/).length, 2);
  // and no days can be closed over an Airbnb booking
  R.applyAirbnbCalendar(db, cal.id, [booking("c@airbnb.com", "2027-04-22", "2027-04-25")], LATER);
  assert.throws(() => R.blockDays(db, "2027-04-22", "2027-04-25", "", admin.id, NOW), /Cancel it on Airbnb first/);
  // a weekend without anyone can still be closed
  R.blockDays(db, "2027-04-29", "2027-05-02", "", admin.id, NOW);
});

test("removing a listing frees its places", () => {
  const { db } = house();
  const cal = R.addAirbnbCalendar(db, { label: "Bed 1", url: LINK, places: 1 }, NOW);
  fill(db, 16);
  R.applyAirbnbCalendar(db, cal.id, [booking("a@airbnb.com")], NOW);
  const [late] = fill(db, 1);
  assert.equal(late.status, "waitlisted");
  R.removeAirbnbCalendar(db, cal.id, LATER);
  assert.equal(db.airbnb_calendars.length + db.airbnb_bookings.length, 0);
  assert.equal(db.registrations.find((g) => g.id === late.registration.id)!.status, "confirmed");
});

test("the calendar Airbnb gets: only Thursday, Friday and Saturday nights of a weekend with room are open", () => {
  const { db, admin } = house();
  const cal = R.addAirbnbCalendar(db, { label: "Bed 1", url: LINK, places: 1 }, NOW);
  const closed = (days = 60) => R.airbnbClosed(db, cal.id, TODAY, days);
  // Monday 1 March: closed up to Thursday; then Sunday to Wednesday, week after week
  assert.deepEqual(closed().slice(0, 3), [
    { from: "2027-03-01", to: "2027-03-04" },
    { from: "2027-03-07", to: "2027-03-11" },
    { from: "2027-03-14", to: "2027-03-18" },
  ]);
  // a full weekend is closed from Sunday to Sunday's Wednesday
  fill(db, 17);
  assert.ok(closed().some((c) => c.from === "2027-04-04" && c.to === "2027-04-15"));
  // the listing's own booking stays open, never a clash on Airbnb
  db.registrations.find((g) => g.status === "confirmed")!.status = "cancelled";
  R.applyAirbnbCalendar(db, cal.id, [booking("a@airbnb.com")], NOW);
  assert.ok(!closed().some((c) => c.from <= THU && THU < c.to), "its own nights are open");
  // a booked weekend is closed
  R.blockDays(db, "2027-04-15", R.weekendEnd("2027-04-15"), "", admin.id, NOW);
  assert.ok(closed().some((c) => c.from <= "2027-04-15" && "2027-04-17" < c.to));
  // the run that reaches the end goes up to the day after the last
  assert.equal(closed(60).at(-1)!.to <= R.addDays(TODAY, 61), true);
});

test("a listing that takes more places than are left: that weekend is closed for it, open for a smaller one", () => {
  const { db } = house();
  const room = R.addAirbnbCalendar(db, { label: "Room for 3", url: LINK, places: 3 }, NOW);
  const bed = R.addAirbnbCalendar(db, { label: "Bed", url: `${LINK}x`, places: 1 }, NOW);
  fill(db, 15);
  const thursdayOpen = (id: string) => !R.airbnbClosed(db, id, TODAY, 60).some((c) => c.from <= THU && THU < c.to);
  assert.equal(thursdayOpen(room.id), false);
  assert.equal(thursdayOpen(bed.id), true);
});

test("weekends that open later stay closed on Airbnb too", () => {
  const { db } = house();
  const cal = R.addAirbnbCalendar(db, { label: "Bed", url: LINK, places: 1 }, NOW);
  R.setOpenWeekends(db, 2, NOW);
  const open = (t: string) => !R.airbnbClosed(db, cal.id, TODAY, 60).some((c) => c.from <= t && t < c.to);
  assert.equal(open("2027-03-04"), true);
  assert.equal(open("2027-03-11"), true);
  assert.equal(open("2027-03-18"), false);
});

test("the house's calendar file holds one closed run per event", () => {
  const text = icsCalendar(
    [
      { uid: "2027-03-01-abc@wimhofcenter.com", title: "Not available", days: { from: "2027-03-01", until: "2027-03-04" } },
      { uid: "2027-03-07-abc@wimhofcenter.com", title: "Not available", days: { from: "2027-03-07", until: "2027-03-11" } },
    ],
    NOW,
  );
  assert.equal(text.match(/BEGIN:VEVENT/g)?.length, 2);
  assert.match(text, /DTSTART;VALUE=DATE:20270307\r\nDTEND;VALUE=DATE:20270311/);
  assert.deepEqual(
    readCalendar(text).map((e) => [e.starts_on, e.ends_on]),
    [
      ["2027-03-01", "2027-03-04"],
      ["2027-03-07", "2027-03-11"],
    ],
  );
});
