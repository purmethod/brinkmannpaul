/**
 * End-to-end: application → approval → retreat → approval → registration → waitlist → promotion,
 * with the house's own accounts (e-mail and password) and no e-mail at all.
 * Needs: a seeded local database (DATABASE_URL=postgres://… npm run seed; files in STORE_DIR=.data-e2e), the app on :3000 with
 * the settings in .env.local (README, Tests), Playwright.
 *   node e2e/flow.cjs
 */
const { chromium, devices } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = path.resolve(__dirname, "screenshots");
const stamp = Date.now().toString(36);
const NEW_INSTRUCTOR = `ines.${stamp}@example.com`;
const PART_A = `anna.${stamp}@example.com`;
const PART_B = `bram.${stamp}@example.com`;
const PW = "breath-and-ice-1";

let step = 0;
function ok(label) {
  console.log(`ok ${++step}  ${label}`);
}
function assert(cond, label) {
  if (!cond) throw new Error(`FAIL: ${label}`);
  ok(label);
}

function day(offset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function signIn(context, email, password, next = "/account") {
  const page = await context.newPage();
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  return page;
}

async function shot(page, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((e) => e.setAttribute("data-shown", "")));
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}

(async () => {
  const browser = await chromium.launch();
  const ctx = (opts = {}) => browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...opts });
  const errors = [];
  const watch = (page) => {
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
  };

  // ── 1. application: Level 1 without invitation is declined, nothing stored
  const applicant = await ctx();
  let page = await applicant.newPage();
  watch(page);
  const cert = path.join(require("node:os").tmpdir(), `cert-${stamp}.pdf`);
  fs.writeFileSync(cert, "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

  // a tiny portrait (1×1 PNG)
  const portrait = {
    name: "ines.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBgIApD5fRAAAAABJRU5ErkJggg==", "base64"),
  };

  async function fillApplication(level, code = "") {
    await page.goto(`${BASE}/apply`);
    await page.fill('input[name="full_name"]', "Ines Example");
    await page.fill('input[name="email"]', NEW_INSTRUCTOR);
    await page.fill('input[name="password"]', PW);
    await page.fill('input[name="phone"]', "+351 912 345 678");
    await page.fill('input[name="country"]', "Portugal");
    await page.setInputFiles('input[name="photo"]', portrait);
    await page.fill('textarea[name="bio"]', "Ines teaches on the Atlantic coast: breath at dawn, cold water at noon.");
    await page.fill('input[name="instagram"]', "@ines.breath");
    await page.selectOption('select[name="cert_level"]', String(level));
    await page.fill('input[name="years"]', "5");
    await page.fill('input[name="sessions"]', "48");
    await page.setInputFiles('input[name="certificate"]', cert);
    await page.fill('input[name="video_url"]', "https://youtu.be/example");
    await page.fill('textarea[name="motivation"]', "I teach breath and cold on the Atlantic coast and would love to bring my groups to the house.");
    if (code) await page.fill('input[name="referral_code"]', code);
    await page.click('button:has-text("Send application")');
  }

  await fillApplication(1);
  await page.getByText("By invitation or Level 2+.").first().waitFor();
  assert(true, "Level 1 without invitation: friendly decline “By invitation or Level 2+.”");

  // ── 2. Level 2 application is accepted; the applicant's account is made with it
  await fillApplication(2);
  await page.getByText("Thank you.").waitFor();
  await page.getByRole("link", { name: /Your account/ }).click();
  await page.waitForURL(/\/me$/);
  await page.getByText("Your application to teach has arrived.").waitFor();
  assert(true, "Level 2 application stored; the applicant is signed in and sees it waiting");
  await shot(page, "01-apply-thanks");

  // ── 3. admin signs in with a password, approves → instructor + 3 codes
  const adminCtx = await ctx();
  const wrong = await adminCtx.newPage();
  await wrong.goto(`${BASE}/login`);
  await wrong.fill('input[name="email"]', "admin@example.com");
  await wrong.fill('input[name="password"]', "not-the-password");
  await wrong.click('button[type="submit"]');
  await wrong.getByText("E-mail or password is not right.").waitFor();
  assert(true, "a wrong password is refused");
  const admin = await signIn(adminCtx, "admin@example.com", "demo-password");
  watch(admin);
  await admin.waitForURL(/\/admin$/);
  assert(true, "admin signs in with e-mail and password and lands on /admin");
  await shot(admin, "02-admin-overview");
  await admin.goto(`${BASE}/admin/applications`);
  await admin.getByText("Ines Example").first().click();
  await admin.waitForURL(/\/admin\/applications\/[0-9a-f-]+$/);
  const certHref = await admin.getByRole("link", { name: /Open the certificate/ }).getAttribute("href");
  const portraitSrc = await admin.locator('img[alt^="Portrait of"]').getAttribute("src");
  assert((await admin.request.get(`${BASE}${certHref}`)).status() === 200, "the admin opens the certificate");
  assert((await (await ctx()).request.get(`${BASE}${certHref}`)).status() === 404, "the certificate is not public");
  assert((await (await ctx()).request.get(`${BASE}${portraitSrc}`)).status() === 404, "the portrait of an applicant is not public");
  await shot(admin, "03-admin-application");
  await admin.click('button:has-text("Approve")');
  await admin.getByText("Approved").first().waitFor();
  assert((await admin.getByRole("link", { name: "Write to Ines ↗" }).getAttribute("href")).startsWith(`mailto:${NEW_INSTRUCTOR}?subject=Welcome`),
    "after approval the admin has a prepared letter to the new instructor");

  // what the applicant wrote is now the public profile, portrait included
  const profileCtx = await ctx();
  const profile = await profileCtx.newPage();
  await profile.goto(`${BASE}/instructors/ines-example`);
  await profile.getByText("Ines teaches on the Atlantic coast").waitFor();
  assert((await profile.locator('img[src*="portrait"]').count()) > 0, "application data becomes the public profile (bio + portrait)");

  // ── 4. the new instructor signs in with the password chosen when applying
  const insCtx = await ctx();
  const ins = await signIn(insCtx, NEW_INSTRUCTOR, PW);
  watch(ins);
  await ins.waitForURL(/\/dashboard$/);
  const codes = (await ins.locator("li .meta").allTextContents()).filter((t) => /^WH-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(t));
  assert(codes.length === 3, "approved instructor lands in the dashboard and sees the 3 codes");
  await shot(ins, "04-dashboard");

  // ── 5. house calendar → choose 3 days → create retreat (1 place, to test the waitlist)
  await ins.goto(`${BASE}/dashboard/calendar`);
  await ins.click(`button[aria-label^="${day(60)},"]`);
  await ins.click(`button[aria-label^="${day(62)},"]`);
  await ins.getByText("3 days").waitFor();
  await shot(ins, "05-calendar-selection");
  await ins.click('a:has-text("Create retreat")');
  await ins.waitForURL(/retreats\/new/);
  assert((await ins.inputValue('input[name="starts_on"]')) === day(60), "calendar selection carries over into the new retreat");
  const title = `Atlantic Breath ${stamp}`;
  await ins.fill('input[name="title"]', title);
  await ins.getByText("The house sleeps 20.").waitFor();
  await ins.fill('input[name="capacity"]', "21");
  assert(await ins.locator('input[name="capacity"]:invalid').count(), "a retreat cannot take more participants than the 20 beds");
  await ins.fill('input[name="capacity"]', "1");
  await ins.fill('input[name="price"]', "490");
  await ins.fill('input[name="summary"]', "Three days of breath and cold in the house.");
  await ins.fill('textarea[name="description"]', "A small group, three days, one rhythm.");
  await ins.fill('textarea[name="program"]', "Day 1: Arrival\nDay 2: Ice\nDay 3: Closing");
  await ins.click('button:has-text("Submit for review")');
  await ins.waitForURL(/\/dashboard\/retreats\/[0-9a-f-]+\?saved=pending/);
  await ins.getByText("In review").first().waitFor();
  await admin.goto(`${BASE}/admin`);
  assert(Number(await admin.locator("a", { hasText: "Retreats in review" }).locator(".font-serif").textContent()) >= 1, "retreat submitted: in review, days held, counted on the admin overview");

  // not public yet
  const anon = await ctx();
  const pub = await anon.newPage();
  await pub.goto(`${BASE}/retreats`);
  assert(!(await pub.getByText(title).count()), "retreat is not public before approval");

  // ── 6. admin approves the retreat → public
  await admin.goto(`${BASE}/admin/retreats`);
  await shot(admin, "06-admin-review");
  await admin.locator("article", { hasText: title }).locator('button:has-text("Approve")').click();
  await admin.getByText("Nothing waits for your approval.").waitFor();
  await pub.goto(`${BASE}/retreats`);
  await pub.reload();
  await pub.getByText(title).waitFor();
  assert(true, "approved retreat appears publicly");
  assert((await (await ctx()).request.get(`${BASE}/files/data/db.json`)).status() === 404, "the house's data is never served as a file");
  // the public house calendar links the retreat's days
  await pub.getByRole("button", { name: "Show the whole year" }).click();
  await pub.locator(`a[aria-label^="${day(60)}: ${title} with Ines Example"]`).waitFor();
  assert(true, "public house calendar shows the retreat with its instructor on its days");
  await pub.getByRole("link", { name: `Book ${title}` }).click();
  await pub.waitForURL(/\/retreats\/atlantic-breath.*#join/);
  const retreatUrl = pub.url().replace(/#join$/, "");
  await shot(pub, "07-retreat-public");

  // ── 7. participant A books directly: the account is made with the booking
  async function book(email, name, phone) {
    const c = await ctx(devices["iPhone 15 Pro"]);
    const p = await c.newPage();
    watch(p);
    await p.goto(retreatUrl);
    await p.fill('input[name="full_name"]', name);
    await p.fill('input[name="email"]', email);
    await p.fill('input[name="password"]', PW);
    await p.fill('input[name="phone"]', phone);
    const submit = p.locator('#join button[type="submit"]');
    // the form refuses without the two confirmations
    await submit.click();
    assert(await p.locator('input[name="health"]:invalid').count(), "booking needs the health confirmation");
    await p.check('input[name="health"]');
    await p.check('input[name="waiver"]');
    await shot(p, `08-book-${name.split(" ")[0].toLowerCase()}`);
    await submit.click();
    return { c, p };
  }

  const a = await book(PART_A, "Anna Example", "+31 6 1234 5678");
  await a.p.getByText("Your place is held.").waitFor();
  assert(true, "participant A books without signing in first → place held, account made");
  await a.p.getByRole("link", { name: /Your retreats/ }).click();
  await a.p.waitForURL(/\/me$/);
  await a.p.getByText(title).first().waitFor();
  assert(true, "A is signed in and sees the booking");
  await ins.goto(`${BASE}/dashboard`);
  assert((await ins.locator("a", { hasText: title }).textContent()).includes("1/1"), "the instructor sees the place taken");

  // the same address again, not signed in: sign in first, then it is the same place
  const again = await ctx();
  const ap = await again.newPage();
  await ap.goto(retreatUrl);
  await ap.fill('input[name="full_name"]', "Anna Example");
  await ap.fill('input[name="email"]', PART_A);
  await ap.fill('input[name="password"]', "someone-else-1");
  await ap.fill('input[name="phone"]', "+31 6 1234 5678");
  await ap.check('input[name="health"]');
  await ap.check('input[name="waiver"]');
  await ap.click('#join button[type="submit"]');
  await ap.getByText("This e-mail already has an account. Please sign in to book.").waitFor();
  assert(true, "a known e-mail cannot book without its password");
  const ap2 = await signIn(again, PART_A, PW, new URL(retreatUrl).pathname);
  await ap2.getByText("Your place is held.").waitFor();
  assert(true, "signed in, A sees the place is already held: no double booking");

  // ── 8. participant B: the only place is taken → waitlist
  const b = await book(PART_B, "Bram Example", "+31 6 8765 4321");
  await b.p.getByText("You are on the waitlist.").waitFor();
  await b.p.getByText("Number 1 on the waitlist.").waitFor();
  assert(true, "participant B → waitlist (number 1)");
  await shot(b.p, "09-waitlist-mobile");

  // ── 9. the instructor sees exactly these participants
  await ins.goto(`${BASE}/dashboard`);
  await ins.click(`text=${title}`);
  await ins.getByText("Anna Example").waitFor();
  await ins.getByText("Bram Example").waitFor();
  assert(true, "instructor sees the participant list of the own retreat");
  await shot(ins, "10-instructor-participants");

  // ── 10. A cancels → B moves up automatically
  await a.p.goto(`${BASE}/me`);
  await a.p.click('button:has-text("Cancel")');
  await a.p.getByText("Cancelled").first().waitFor();
  await b.p.goto(`${BASE}/me`);
  await b.p.getByText("Confirmed").first().waitFor();
  assert(true, "A cancels → B promoted from the waitlist, sees it in the account");
  await shot(b.p, "11-me-mobile");

  // ── 11. admin: all registrations + CSV export
  await admin.goto(`${BASE}/admin/registrations`);
  await admin.getByText("Bram Example").first().waitFor();
  await shot(admin, "12-admin-registrations");
  const csv = await admin.evaluate(async () => (await fetch("/admin/export")).text());
  assert(csv.includes("Bram Example") && csv.includes(title) && csv.split("\n")[0].includes("Payment"), "CSV export contains registrations with payment status");

  // ── 12. access rules in the app
  await b.p.goto(`${BASE}/admin`);
  assert(/\/me$/.test(b.p.url()), "participant opening /admin ends up in /me");
  await b.p.goto(`${BASE}/dashboard`);
  assert(/\/me$/.test(b.p.url()), "participant opening /dashboard ends up in /me");
  await ins.goto(`${BASE}/admin`);
  assert(/\/dashboard$/.test(ins.url()), "instructor opening /admin ends up in /dashboard");
  const csvAsParticipant = await b.p.evaluate(async () => (await fetch("/admin/export")).status);
  assert(csvAsParticipant === 404, "CSV export refused for participants");
  await pub.goto(`${BASE}/dashboard`);
  assert(/\/login\?next=%2Fdashboard/.test(pub.url()), "signed-out visitor is sent to /login");

  // ── 13. now in the house, the house calendar, the beds
  await pub.goto(`${BASE}/retreats`);
  await pub.getByText("Now in the house").first().waitFor();
  await pub.getByRole("heading", { name: "Maya Lindqvist" }).waitFor();
  assert(true, "retreats page shows who is in the house now");
  await shot(pub, "13-retreats-now-calendar");
  await pub.goto(`${BASE}/house`);
  await pub.getByText("Beds").waitFor();
  assert((await pub.locator("dd", { hasText: /^20$/ }).count()) === 1, "the house page says 20 beds");

  await ins.goto(`${BASE}/dashboard/calendar`);
  await ins.click(`button[aria-label^="${day(80)},"]`);
  await ins.click(`button[aria-label^="${day(81)},"]`);
  await ins.click('button:has-text("Book the house")');
  await ins.getByText("The house is booked for you").waitFor();
  await pub.goto(`${BASE}/retreats`);
  await pub.reload();
  await pub.getByRole("button", { name: "Show the whole year" }).click();
  await pub.locator(`[aria-label="${day(80)}: taken"]`).waitFor();
  assert(true, "an instructor books the house by the day; the public calendar shows the days as taken, without a name");

  await admin.goto(`${BASE}/admin/calendar`);
  await admin.fill('input[name="beds"]', "18");
  await admin.click('button:has-text("Save")');
  await admin.getByText("The house sleeps 18.").waitFor();
  await ins.goto(`${BASE}/dashboard/retreats/new`);
  await ins.getByText("The house sleeps 18.").waitFor();
  await admin.fill('input[name="beds"]', "20");
  await admin.click('button:has-text("Save")');
  await admin.getByText("The house sleeps 20.").waitFor();
  assert(true, "the admin sets the number of beds; the retreat form follows");

  // ── 14. invitation: a Level 1 instructor with a code from the new instructor gets through
  const invited = await ctx();
  page = await invited.newPage();
  watch(page);
  await page.goto(`${BASE}/apply`);
  await page.fill('input[name="full_name"]', "Lio Invited");
  await page.fill('input[name="email"]', `lio.${stamp}@example.com`);
  await page.fill('input[name="password"]', PW);
  await page.fill('input[name="country"]', "Spain");
  await page.selectOption('select[name="cert_level"]', "1");
  await page.getByText("Level 1 instructors join by invitation").waitFor();
  await page.fill('input[name="years"]', "1");
  await page.fill('input[name="sessions"]', "6");
  await page.setInputFiles('input[name="certificate"]', cert);
  await page.fill('input[name="video_url"]', "https://vimeo.com/example");
  await page.fill('textarea[name="motivation"]', "Invited by Ines.");
  await page.fill('input[name="referral_code"]', codes[0].toLowerCase());
  await page.click('button:has-text("Send application")');
  await page.getByText("Thank you.").waitFor();
  await ins.goto(`${BASE}/dashboard`);
  await ins.getByText("Used").first().waitFor();
  assert(true, "Level 1 with a valid invitation is accepted; the code shows as used");

  // ── 15. passwords: change your own, the admin resets a forgotten one
  await b.p.goto(`${BASE}/me`);
  await b.p.fill('input[name="current"]', PW);
  await b.p.fill('input[name="next"]', "a-new-password-2");
  await b.p.click('button:has-text("Change password")');
  await b.p.getByText("Your new password is set.").waitFor();
  await b.p.goto(`${BASE}/me`);
  assert(/\/me$/.test(b.p.url()), "after changing the password this device stays signed in");
  const otherDevice = await ctx();
  const od = await otherDevice.newPage();
  await od.goto(`${BASE}/login`);
  await od.fill('input[name="email"]', PART_B);
  await od.fill('input[name="password"]', PW);
  await od.click('button[type="submit"]');
  await od.getByText("E-mail or password is not right.").waitFor();
  assert(true, "the old password no longer works");

  await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(PART_A)}`);
  await admin.getByRole("button", { name: "New password" }).click();
  const fresh = (await admin.locator("span.select-all").textContent()).trim();
  assert(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(fresh), "the admin makes a new password for a guest who forgot theirs");
  await a.p.goto(`${BASE}/me`);
  assert(/\/login/.test(a.p.url()), "the reset ends the guest's old login");
  const back = await signIn(await ctx(), PART_A, fresh);
  await back.waitForURL(/\/me$/);
  assert(true, "the guest signs in with the new password");

  // ── 16. the first-admin setup is closed once there is an admin
  assert((await (await ctx()).request.get(`${BASE}/setup`)).status() === 404, "/setup is gone once the house has its admin");

  if (errors.length) throw new Error(`page errors: ${errors.join(" | ")}`);
  console.log(`\nall ${step} steps passed`);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
