/**
 * End-to-end: apply to teach → approval → weekend calendar → apply with name and e-mail → the weekend
 * fills → every instructor gets an e-mail → one leads it → pay within 24 hours → ask for a place → move → admin.
 * Needs: a seeded local database (DATABASE_URL=postgres://… npm run seed; files in STORE_DIR=.data-e2e),
 * node e2e/stripe-mock.cjs, node e2e/smtp-sink.cjs, the app on :3000 with the settings in .env.local
 * (README, Tests), Playwright.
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

let step = 0;
function ok(label) {
  console.log(`ok ${++step}  ${label}`);
}
function assert(cond, label) {
  if (!cond) throw new Error(`FAIL: ${label}`);
  ok(label);
}

const MOCK = process.env.STRIPE_MOCK_URL ?? "http://127.0.0.1:12111";
const SINK = process.env.SMTP_SINK_URL ?? "http://127.0.0.1:2526";

function day(offset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
const plus = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** the Thursdays the seed uses: weeks after the first Thursday from tomorrow */
const firstThursday = (() => {
  const t = day(1);
  return plus(t, (4 - new Date(`${t}T00:00:00Z`).getUTCDay() + 7) % 7);
})();
const thursday = (weeks) => plus(firstThursday, weeks * 7);
const sunday = (t) => plus(t, 3);
const [T1, T3, T5, T7, T9, T11, T13] = [1, 3, 5, 7, 9, 11, 13].map(thursday);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORTM = MONTHS.map((m) => m.slice(0, 3));
const dm = (iso) => [Number(iso.slice(8)), Number(iso.slice(5, 7)) - 1];
/** as the pages write it: "8 – 11 April" or "29 Apr – 2 May" */
function formatWeekend(t) {
  const [a, am] = dm(t);
  const [b, bm] = dm(sunday(t));
  return am === bm ? `${a} – ${b} ${MONTHS[bm]}` : `${a} ${SHORTM[am]} – ${b} ${SHORTM[bm]}`;
}
/** as the mails write it: "8–11 April" or "29 April – 2 May" */
function short(t) {
  const [a, am] = dm(t);
  const [b, bm] = dm(sunday(t));
  return am === bm ? `${a}–${b} ${MONTHS[bm]}` : `${a} ${MONTHS[am]} – ${b} ${MONTHS[bm]}`;
}

/** Waits until the mail sink holds at least `count` mails that match; returns them. */
async function waitMail(match, label, count = 1) {
  for (let i = 0; i < 80; i++) {
    const found = (await (await fetch(`${SINK}/messages`)).json()).filter(match);
    if (found.length >= count) {
      ok(label);
      return found;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`FAIL: ${label} (no such mail)`);
}

async function signIn(context, email, password, next = "/account") {
  const page = await context.newPage();
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`);
  const form = await passwordForm(page, email);
  await form.locator('input[name="password"]').fill(password);
  await form.locator('button[type="submit"]:not([name="via"])').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  return page;
}

/** the account's one door: the e-mail first; a known address with a password then asks for it */
async function passwordForm(page, email) {
  await page.locator('main input[name="email"]').fill(email);
  await page.locator("main form").getByRole("button", { name: "Continue" }).click();
  await page.locator('main input[name="password"]').waitFor();
  return page.locator("main form").filter({ has: page.locator('input[name="password"]') });
}

/** a sign-in link from a mail body */
const linkIn = (body) => (body.match(/https?:\/\/\S+\/in\?t=\S+/) ?? [])[0];

/** straight into the local test database (expire a hold without waiting 24 hours) */
/** Places taken on the weekend that starts on this Thursday. */
async function taken(thursday) {
  const rows = await sql(
    "SELECT count(*)::int AS n FROM whc.registrations g JOIN whc.retreats r ON r.id = g.retreat_id WHERE r.starts_on = $1 AND g.status = 'confirmed'",
    [thursday],
  );
  return rows[0].n;
}

async function sql(text, values = []) {
  const { Client } = require("pg");
  const url =
    process.env.DATABASE_URL ??
    (fs.readFileSync(path.resolve(__dirname, "../.env.local"), "utf8").match(/^DATABASE_URL=(.+)$/m) ?? [])[1];
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    return (await c.query(text, values)).rows;
  } finally {
    await c.end();
  }
}

async function shot(page, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((e) => e.setAttribute("data-reveal", "shown")));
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

  // ── 1. apply to teach: name, e-mail, three questions; at least one must be ticked
  const applicant = await ctx({ ...devices["iPhone 15 Pro"] });
  let page = await applicant.newPage();
  watch(page);
  await page.goto(`${BASE}/apply`);
  assert((await page.locator("#apply form input:visible:not([name=\"whc_hp\"])").count()) === 6, "the form shows six things: name, e-mail, three ticks, Instagram");
  assert((await page.locator('label:has(input[name="instagram"]) .field-label').textContent()).trim() === "Instagram (optional)", "Instagram, optional, in plain sight");
  assert((await page.locator('input[name="whm_retired"]').count()) === 1 && (await page.locator('input[name="yoga_teacher"]').count()) === 1,
    "Wim Hof Method instructors, certified or retired, and yoga teachers may apply");
  const applyText = await page.locator("main").innerText();
  assert(!/No more searching|invitation code/i.test(applyText), "no lede under the title, and no invitation code to wonder about");
  assert(/every instructor of the house gets an e-mail\. The first to say yes leads the weekend/.test(applyText), "step 3: at 12, every instructor gets an e-mail; the first to say yes leads");
  assert(/Not everyone teaches here: only on recommendation or personally vetted\. We meet each new one in person or in a video call\./.test(applyText) && !/once a month|next on/i.test(applyText),
    "step 2: only on recommendation or personally vetted, met in person or in a video call; no date, no rhythm");
  const note = page.locator("#apply form .notice", { hasText: "As a yoga teacher" });
  assert((await note.count()) === 1 && /^Every weekend is led by a Wim Hof Method instructor\. As a yoga teacher, you teach in their team, never alone\.$/.test((await note.innerText()).trim()),
    "the note, plain: a Wim Hof Method instructor leads every weekend; a yoga teacher teaches in their team, never alone");
  const [noteY, buttonY] = await Promise.all([note.boundingBox(), page.locator('button:has-text("Apply to teach")').boundingBox()]);
  assert(noteY.y < buttonY.y, "the note sits before the button");
  await page.fill('input[name="full_name"]', "Ines Example");
  await page.fill('input[name="email"]', NEW_INSTRUCTOR);
  await page.click('button:has-text("Apply to teach")');
  await page.getByText("Tick what you are.").first().waitFor();
  assert(true, "neither ticked: it asks what you are");

  // certified or retired, never both; yoga teacher goes with either
  const ticked = () => page.evaluate(() => ["whm_certified", "whm_retired", "yoga_teacher"].map((n) => document.querySelector(`input[name="${n}"]`).checked));
  await page.check('input[name="whm_certified"]');
  await page.check('input[name="yoga_teacher"]');
  await page.check('input[name="whm_retired"]');
  assert(JSON.stringify(await ticked()) === "[false,true,true]", "ticking retired clears certified; yoga teacher stays");
  await page.check('input[name="whm_certified"]');
  assert(JSON.stringify(await ticked()) === "[true,false,true]", "ticking certified clears retired");
  await page.uncheck('input[name="yoga_teacher"]');

  // ── 2. a certified instructor with a profile link: received; the house meets every new instructor in a video call
  await page.check('input[name="whm_certified"]');
  await page.getByText("Add your profile link").click();
  await page.fill('input[name="profile_url"]', "instructors.example.com/ines");
  await page.fill('input[name="instagram"]', "ines example");
  await page.click('button:has-text("Apply to teach")');
  await page.getByText("That Instagram name looks wrong").first().waitFor();
  assert((await page.locator('input[name="instagram"]').inputValue()) === "ines example", "a wrong Instagram name is refused, and what was typed stays");
  // pasted as a link to the profile: the name is taken from it
  await page.fill('input[name="instagram"]', "https://www.instagram.com/ines.example/");
  await page.click('button:has-text("Apply to teach")');
  await page.getByText("Application received.").waitFor();
  await page.getByText("a video call in which you introduce yourself").first().waitFor();
  await shot(page, "01-apply-thanks");
  const applied = (await waitMail((m) => m.rcpt.includes(NEW_INSTRUCTOR) && m.subject === "We have your application · Wim Hof Center", "the applicant gets an e-mail: received, a video call comes next"))[0];
  assert(/introduce yourself/.test(applied.body), "it says a video call comes next, to introduce yourself");
  assert(linkIn(applied.body), "with a link that signs in");
  const toAdmin = (await waitMail((m) => m.rcpt.includes("admin@example.com") && m.subject === "Instructor application: Ines Example", "the admin gets an e-mail about it"))[0];
  assert(toAdmin.body.includes("https://instructors.example.com/ines") && toAdmin.body.includes("%2Fadmin%2Fapplications%2F"), "with the profile link and the link to decide");
  assert(toAdmin.body.includes("Instagram: https://instagram.com/ines.example"), "and the Instagram, as a link");
  await page.getByRole("link", { name: "Your account" }).click();
  await page.waitForURL(/\/me$/);
  await page.getByText("Your application to teach has arrived.").waitFor();
  assert(true, "the applicant is signed in on this device and sees it waiting");

  // ── 3. admin signs in with a password, opens the profile, approves with one click
  const adminCtx = await ctx();
  const wrong = await adminCtx.newPage();
  await wrong.goto(`${BASE}/login`);
  const wf = await passwordForm(wrong, "admin@example.com");
  assert((await wrong.getByText("Welcome back. This e-mail has an account: your password, please.").count()) === 1, "one door: the house knows the address and asks for its password");
  await wf.locator('input[name="password"]').fill("not-the-password");
  await wf.locator('button[type="submit"]:not([name="via"])').click();
  await wrong.getByText("E-mail or password is not right.").waitFor();
  assert(true, "a wrong password is refused");
  const admin = await signIn(adminCtx, "admin@example.com", "demo-password");
  watch(admin);
  await admin.waitForURL(/\/admin$/);
  assert(true, "admin signs in with e-mail and password and lands on /admin");
  await shot(admin, "02-admin-overview");
  await admin.goto(`${BASE}/admin/applications`);
  // the group video call: set once, then one click invites everyone who waits
  const callDay = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  await admin.fill('input[name="at"]', `${callDay}T19:00`);
  await admin.fill('input[name="link"]', "https://meet.example.com/whc-call");
  await admin.click('button:has-text("Save the call")');
  await admin.getByText("Saved. New applicants read the date right away.").waitFor();
  await admin.getByRole("button", { name: "Invite the 1 applicant who waits" }).click();
  await admin.getByText("Invited 1 applicant.").waitFor();
  const invitation = (await waitMail((m) => m.rcpt.includes(NEW_INSTRUCTOR) && /^Video call on .+, 19:00 \(Polish time\)/.test(m.subject), "the admin sets the call once and invites: Ines gets the date and the link"))[0];
  assert(invitation.body.includes("https://meet.example.com/whc-call"), "the invitation carries the link of the call");
  await page.reload();
  await page.getByRole("link", { name: "https://meet.example.com/whc-call" }).waitFor();
  assert(true, "her account shows the invitation with the link too");
  const callIcs = await page.request.get(`${BASE}/me/call.ics`);
  const callText = await callIcs.text();
  assert(callIcs.ok() && callIcs.headers()["content-type"].startsWith("text/calendar") && callText.includes("DTSTART:") && callText.includes("meet.example.com/whc-call"),
    "\"Add to calendar\" gives her the call with its time and link");
  await admin.reload();
  await admin.getByText("Everyone who waits is invited to this call.").waitFor();
  assert(true, "invited once: the button is gone until someone new waits");
  await admin.getByText("Ines Example").first().click();
  await admin.waitForURL(/\/admin\/applications\/[0-9a-f-]+$/);
  assert((await admin.getByRole("link", { name: "Open the profile ↗" }).getAttribute("href")) === "https://instructors.example.com/ines",
    "the admin opens the profile link to check it");
  assert((await admin.getByRole("link", { name: "@ines.example" }).getAttribute("href")) === "https://instagram.com/ines.example", "and her Instagram, one tap away");
  await shot(admin, "03-admin-application");
  await admin.click('button:has-text("Approve")');
  await admin.getByText("The welcome e-mail with the link to the dashboard has gone out.").waitFor();
  const welcome = (await waitMail((m) => m.rcpt.includes(NEW_INSTRUCTOR) && m.subject === "Welcome: you teach at the Wim Hof Center", "approved: Ines gets a welcome e-mail"))[0];

  // ── 4. the link in the welcome mail opens the profile; she fills it in, and it is public
  const insCtx = await ctx();
  const ins = await insCtx.newPage();
  watch(ins);
  await ins.goto(linkIn(welcome.body));
  await ins.waitForURL(/\/dashboard\/profile$/);
  assert(true, "the welcome link signs her in, straight to her profile, no password");
  await ins.fill('input[name="country"]', "Portugal");
  await ins.fill('textarea[name="bio"]', "Ines teaches on the Atlantic coast: breath at dawn, cold water at noon.");
  await ins.click('button:has-text("Save profile")');
  await ins.getByText("Saved. Your profile is live.").waitFor();
  const profile = await (await ctx()).newPage();
  await profile.goto(`${BASE}/instructors/ines-example`);
  await profile.getByText("Ines teaches on the Atlantic coast").waitFor();
  await profile.getByText("Wim Hof Method", { exact: true }).first().waitFor();
  assert(true, "her profile is public, with what she teaches");
  await ins.goto(`${BASE}/dashboard`);
  const codes = (await ins.locator("li .meta").allTextContents()).filter((t) => /^WH-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(t));
  assert(codes.length === 3, "her dashboard has 3 invitations to pass on");
  {
    const tell = ins.locator("div", { has: ins.getByRole("heading", { name: "Tell your people" }) }).last();
    const story = await tell.getByRole("link", { name: "Story" }).getAttribute("href");
    const r = await ins.request.get(`${BASE}${story}`);
    const b = await r.body();
    assert(r.ok() && `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` === "1080x1920", "with her profile public, she has a story to post that she teaches here");
    const qr = await ins.request.get(`${BASE}${await tell.getByRole("link", { name: "QR code" }).getAttribute("href")}`);
    assert(qr.ok() && qr.headers()["content-type"] === "image/svg+xml" && (await qr.text()).startsWith("<svg"), "and a QR code to her profile for a flyer at her own events");
  }
  await shot(ins, "04-dashboard");

  // ── 5. the home page is a honeycomb: its first cells lead to teaching and to a weekend; the calendar, the states, the menu on the phone
  const anon = await ctx();
  const pub = await anon.newPage();
  watch(pub);
  await pub.goto(`${BASE}/`);
  {
    const cells = pub.locator("main ul.comb > li.cell");
    assert((await cells.count()) >= 12, "the home page is a honeycomb of equal cells");
    const sameBeside = async () =>
      pub.evaluate(() => {
        const hexes = [...document.querySelectorAll("ul.comb > li.cell:not(.cell-tint) .hex[class*='tone-']")].map((h) => {
          const b = h.getBoundingClientRect();
          return { tone: [...h.classList].find((c) => c.startsWith("tone-")), x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
        });
        return hexes.some((a, i) => hexes.some((b, j) => j > i && a.tone === b.tone && Math.hypot(a.x - b.x, a.y - b.y) < a.w * 1.05));
      });
    const tonesHere = await pub.locator("main ul.comb .hex[class*='tone-']").evaluateAll((h) => new Set(h.map((x) => [...x.classList].find((c) => c.startsWith("tone-")))).size);
    assert(!(await sameBeside()) && tonesHere >= 5, "the colours are the comb's own, as at random: never the same two side by side");
    const order = (await cells.evaluateAll((li) => li.filter((l) => !l.querySelector("a[data-zoom]") && !l.classList.contains("cell-between")).slice(0, 5).map((l) => l.querySelector("a")?.getAttribute("href"))));
    assert(order.join(" ") === "/wim /retreats /live /house /foundation", "first About Wim Hof, then Choose your weekend, Live in Wim Hof's house (above the Viking), About the house, the foundation");
    {
      // Paul: the foundation in the empty comb right below Choose your weekend; the questions not at the start, but from the middle down to the account
      const at = await cells.evaluateAll((li) => {
        const r = (l) => +l.style.getPropertyValue("--r6");
        const own = li.filter((l) => !l.classList.contains("cell-between") && !l.classList.contains("cell-tint"));
        const f = own.find((l) => l.querySelector('a[href="/foundation"]'));
        // Paul: Choose your weekend, the foundation and Live in the house not straight down, but organic, on every screen
        const of = (href) => own.find((l) => l.querySelector(`a[href="${href}"]`));
        const [s, l] = [of("/retreats"), of("/live")];
        const zigzag = [2, 3, 4, 5, 6, 7].every((n) => {
          const p = (x) => [+x.style.getPropertyValue(`--c${n}`), +x.style.getPropertyValue(`--r${n}`)];
          const [[sc, sr], [fc, fr], [lc, lr]] = [p(s), p(f), p(l)];
          const below = Math.abs(fc - sc) === 1 && fr === sr + 1;
          return below && (fc - sc) * (lr - fr) !== (fr - sr) * (lc - fc);
        });
        return { zigzag, q: li.filter((l) => l.classList.contains("cell-between")).map(r), last: Math.max(...own.map(r)) };
      });
      assert(at.zigzag, "the foundation hangs beside and below Choose your weekend; with Live in the house never in a straight line, on every screen");
      assert(at.q.length === 6 && at.q.every((r) => r >= at.last / 2) && Math.max(...at.q) >= at.last - 3, "the questions from the middle of the page down to the account");
    }
    const tone = (href) => pub.locator(`main ul.comb > li.cell:not(.cell-between) a[href="${href}"] .hex`).first().getAttribute("class");
    assert(/tone-sun/.test(await tone("/retreats")) && /tone-cream/.test(await tone("/house")), "Choose your weekend in orange, About the house in cream");
    const toneOf = async (href) => (await tone(href)).match(/tone-\w+/)?.[0];
    assert((await toneOf("/wim")) && (await toneOf("/wim")) === (await toneOf("/microbiome")), "About Wim Hof in the colour of the microbiome");
    {
      // Paul's pictures scattered over the comb: never two in a row, never inside the four pillars
      const kinds = await cells.evaluateAll((li) => li.map((l) => (l.querySelector("a[data-zoom]") ? "photo" : l.querySelector("a")?.getAttribute("href") ?? "")));
      const shots = await pub.locator('main ul.comb a[data-zoom][href^="/media/house/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^\/media\/house\/|\.jpg$/g, "")));
      assert(shots.join(" ") === "carving table sun totem gaze profile", "six pictures of the house, scattered over the home page");
      const wims = await pub.locator('main ul.comb a[data-zoom][href^="/media/wim/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^\/media\/wim\/|\.jpg$/g, "")));
      assert(wims.join(" ") === "stance lotus summit frost block pose", "and six of Wim");
      assert(!kinds.some((k, i) => k === "photo" && kinds[i + 1] === "photo"), "never two pictures in a row");
      const named = await cells.evaluateAll((li) => li.filter((l) => !l.classList.contains("cell-between") && !l.classList.contains("cell-tint")).map((l) => l.querySelector("a[data-zoom]")?.getAttribute("href").replace(/^\/media\/(house|wim)\/|\.jpg$/g, "") ?? ""));
      const wood = ["carving", "table", "sun", "totem"].map((k) => named.indexOf(k));
      assert(kinds.indexOf("photo") <= 3 && wood.every((i) => i >= 0 && i < named.length * 0.45), "the pictures high up: one among the first hexes, the wood all before the middle");
      assert(named.slice(-2).every((k) => !k) && named.slice(-4).some((k) => k), "and all over the page, down to the last two hexes");
      const breath = kinds.indexOf("/science");
      assert(kinds.slice(breath, breath + 4).every((k) => k !== "photo"), "the four pillars stay one piece, no picture between them");
      assert(!(await pub.locator(".zoom-caption").innerText()).trim(), "no words with them");
    }
    {
      // the questions between the hexes: six, faintly coloured; each opens what research found, with its studies
      const qs = pub.locator("main ul.comb li.cell-between a[data-sheet]");
      assert((await qs.count()) === 6, "six questions between the hexes");
      await pub.locator('a[data-sheet="ask-low"]').click();
      await pub.locator("dialog#ask-low[open]").waitFor();
      const low = await pub.locator("dialog#ask-low").innerText();
      assert(/depression\?/i.test(low) && /goes past the mind/.test(low) && /with your doctor/.test(low), "Depression? opens Wim's words, the studies, and the line to the doctor");
      const srcs = await pub.locator("dialog#ask-low a[href^='https://']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      assert(srcs.length >= 9 && srcs.some((h) => /10\.1016\/j\.mhpa\.2025\.100723/.test(h ?? "")), "every finding with its source, the swimming trial among them");
      assert(/^Cold water raised dopamine in the blood by 250 percent\./m.test(low) && !/14\s?°C|an hour/i.test(low), "Paul: cold water, dopamine up 250 percent; never the hour, never 14 °C");
      await pub.keyboard.press("Escape");
      await pub.waitForFunction(() => !location.hash);
      await pub.locator('a[data-sheet="ask-testosterone"]').click();
      await pub.locator("dialog#ask-testosterone[open]").waitFor();
      assert(!/processed/i.test(await pub.locator("dialog#ask-testosterone").innerText()), "low testosterone: weight, fat, sleep and cold, no word on processed food");
      await pub.keyboard.press("Escape");
      await pub.waitForFunction(() => !location.hash);
      await pub.locator('a[data-sheet="ask-baby"]').click();
      await pub.locator("dialog#ask-baby[open]").waitFor();
      assert(!/pregnant/i.test(await pub.locator("dialog#ask-baby").innerText()), "Paul: trying for a baby without the line on pregnancy (it stays in the safety text and the health questions)");
      await pub.keyboard.press("Escape");
      await pub.waitForFunction(() => !location.hash);
      await pub.locator('a[data-sheet="ask-dating"]').click();
      await pub.locator("dialog#ask-dating[open]").waitFor();
      {
        const dating = await pub.locator("dialog#ask-dating").innerText();
        assert(/^What attracts a woman is presence\./m.test(dating) && /That is what the retreats for men only are for\./.test(dating) && /set boundaries/.test(dating)
          && !/Brinkmann|\bPaul\b|its host|height|leanness|70 percent|Sell et al|[\u2013\u2014]/i.test(dating) && !(await pub.locator("dialog#ask-dating .sheet-sources").count()),
          "Paul: dating is about presence; a boy becomes a man here; no one person's name, no study on height or leanness, no sources line, no dashes");
        const toMen = pub.locator("dialog#ask-dating .sheet-more a");
        assert((await toMen.getAttribute("href")) === "/men" && /Retreats for men only/.test(await toMen.innerText()), "the dating question leads to the retreats for men only");
      }
      await pub.keyboard.press("Escape");
      await pub.waitForFunction(() => !location.hash);
    }
    await pub.locator("main ul.comb > li.cell:not([data-open=\"wait\"])").first().waitFor();
    assert(true, "the cells open as they come into view");
    {
      // with motion: the pale comb behind grows too, hex by hex (this browser asks for reduced motion elsewhere)
      const moving = await (await ctx({ reducedMotion: "no-preference" })).newPage();
      await moving.goto(`${BASE}/`);
      await moving.locator(".comb-frame[data-grow] .comb-field .pale.on").first().waitFor();
      assert((await moving.locator(".comb-field .pale").count()) > 20, "the pale comb behind grows too, hex by hex");
      // Paul's film of Wim in the snow: in its hex, silent, over and over; opened large, it plays large
      const film = moving.locator('main ul.comb a[data-zoom][data-video="/media/video/splits.mp4"]');
      assert((await film.count()) === 1 && (await film.locator(".hex-video video").isVisible()), "the film plays in its hex on the home page");
      const tag = await film.locator(".hex-video").innerHTML();
      assert(["autoplay", "muted", "loop", "playsinline"].every((w) => new RegExp(`\\b${w}\\b`).test(tag)), "silent, inline, without end: in the page itself, so a phone plays it");
      // its file only once the page is there and the film is near; then it plays by itself
      await film.scrollIntoViewIfNeeded();
      await moving.waitForFunction(() => { const v = document.querySelector(".hex-video > video"); return v.src.endsWith("/media/video/splits.mp4") && !v.paused && v.currentTime > 0; });
      await film.click();
      await moving.locator("dialog.zoom[open] video.zoom-video:not([hidden])").waitFor();
      assert(/splits\.mp4$/.test(await moving.locator("dialog.zoom video.zoom-video").getAttribute("src")), "opened large, the film plays large");
      {
        // one soft look for all: every picture hex (the film in it too) and the picture opened large wear the same filter
        const looks = await moving.locator("main ul.comb .hex-photo").evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).filter))]);
        const big = await moving.locator("dialog.zoom video.zoom-video").evaluate((e) => getComputedStyle(e).filter);
        assert(looks.length === 1 && /contrast\(0\.88\)/.test(looks[0]) && big === looks[0], "one soft look on every picture and on the film, in the hex and opened large");
      }
      await moving.keyboard.press("Escape");
      await moving.locator("dialog.zoom[open]").waitFor({ state: "detached" }).catch(() => {});
      await moving.context().close();
    }
    const home = (await pub.locator("main").innerText()).toLowerCase();
    assert(!home.includes("€") && !(await pub.locator('main ul.comb a[href^="/retreats/"]').count()),
      "the home page sells nothing: no price, no dates, only the wish to come");
    assert((await pub.locator("main ul.comb a", { hasText: "Step into the magic waterfall" }).getAttribute("href")) === "/waterfall", "the magic waterfall has its page");
  }
  await pub.locator("main ul.comb a", { hasText: "Choose your weekend" }).first().click();
  await pub.waitForURL(`${BASE}/retreats`);
  await pub.locator("#weekends").getByRole("heading", { name: "Choose your weekend." }).waitFor();
  assert(true, "Choose your weekend leads straight to the weekend calendar");
  await pub.locator(`a[data-weekend="${T5}"][aria-label$=", 12 places"]`).first().waitFor();
  await pub.locator(`[data-weekend="${T7}"][aria-label$=", booked"]`).first().waitFor();
  // a full weekend reads as booked, and still opens: there you ask for a place
  await pub.locator(`a[data-weekend="${T3}"][aria-label$=", booked"]`).first().waitFor();
  await pub.locator(`a[data-weekend="${T1}"][aria-label$=", booked"]`).first().waitFor();
  const legend = (await pub.locator('#weekends [aria-label="Legend"] li').allTextContents()).map((t) => t.trim()).join("|");
  assert(legend === "Free|Booked", "the calendar knows two words only: free, booked");
  const sun = await pub.locator(`a[data-weekend="${T3}"]`).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const blocked = await pub.locator(`span[data-weekend="${T7}"]`).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  assert(sun === blocked && sun !== "rgba(0, 0, 0, 0)", `booked is one colour, full or blocked (${sun})`);
  assert(!(await pub.getByText(/waitlist|waiting list/i).count()), "no word of a waitlist on the calendar page");
  assert(!(await pub.getByText("Next weekends").count()) && !(await pub.getByText(/^Next ·/).count()), "no extra lists, no 'Next' line");
  await pub.getByRole("heading", { name: "How to get a place" }).waitFor();
  assert(true, "under the calendar: how to get a place, in three steps");
  await shot(pub, "05-retreats-weekends");

  const phone = await ctx(devices["iPhone 15 Pro"]);
  const ph = await phone.newPage();
  watch(ph);
  await ph.goto(`${BASE}/retreats`);
  {
    // at the end of a month no weekend is left in it: the calendar opens where the next one starts
    const now = firstThursday;
    const mon = (k) => { const d = new Date(Date.UTC(Number(now.slice(0, 4)), Number(now.slice(5, 7)) - 1 + k, 1)); return [MONTHS[d.getUTCMonth()], d.getUTCFullYear()]; };
    const shortOf = ([m, y]) => `${m.slice(0, 3)} ${y}`;
    const nav = ph.locator("#weekends .ms-auto button");
    const navText = async () => (await nav.allTextContents()).map((t) => t.replace("Show ", "")).join("|");
    assert((await navText()) === `${shortOf(mon(1))} →`, `on a phone the calendar starts with the month of the next weekend: one button, "${shortOf(mon(1))} →", none back`);
    await ph.getByRole("button", { name: `Show ${shortOf(mon(1))}` }).click();
    await ph.getByRole("button", { name: `Show ${shortOf(mon(0))}` }).waitFor();
    assert((await navText()) === `← ${shortOf(mon(0))}|${shortOf(mon(2))} →`, `one month on: "← ${shortOf(mon(0))}" and "${shortOf(mon(2))} →"`);
    await ph.getByRole("button", { name: `Show ${shortOf(mon(0))}` }).click();
    await ph.waitForFunction(() => document.querySelectorAll("#weekends .ms-auto button").length === 1);
    assert(true, "back at the first month, the back button is gone again");
    await ph.evaluate(() => window.scrollTo(0, 0));
    await ph.waitForTimeout(700);
  }
  const burger = ph.getByRole("button", { name: "Open menu" });
  await burger.click();
  await ph.getByRole("button", { name: "Close menu" }).waitFor();
  assert((await ph.locator("#menu").isVisible()) && (await ph.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded")) === "true",
    "phone: the three lines open the menu and become an X");
  await shot(ph, "06-menu-phone");
  assert((await ph.locator("#main").getAttribute("inert")) !== null && (await ph.locator("body > footer").getAttribute("inert")) !== null, "while it is open the page behind it rests");
  await ph.getByRole("button", { name: "Close menu" }).click();
  assert(!(await ph.locator("#menu").isVisible()), "the X closes the menu again");
  await burger.click();
  await ph.keyboard.press("Escape");
  await ph.locator("#menu").waitFor({ state: "hidden" });
  assert((await ph.evaluate(() => document.activeElement?.getAttribute("aria-controls"))) === "menu" && (await ph.locator("#main").getAttribute("inert")) === null,
    "so does Esc: the focus is back on the button, the page wakes");
  await ph.evaluate(() => window.scrollTo(0, 600));
  await ph.waitForTimeout(300);
  await ph.evaluate(() => window.scrollBy(0, -40));
  await burger.click();
  await ph.locator('#menu a[href="/retreats"]').first().click();
  await ph.locator("#menu").waitFor({ state: "hidden" });
  await ph.waitForFunction(() => window.scrollY === 0);
  assert(/\/retreats$/.test(ph.url()), "a tap on the page one is on closes the menu and goes to the top");
  await burger.click();
  await ph.locator('#menu a[href="/science"]').click();
  await ph.waitForURL(/\/science$/);
  await ph.goBack();
  await ph.waitForURL(/\/retreats$/);
  await ph.getByRole("heading", { level: 1 }).first().waitFor();
  assert(!(await ph.locator("#menu").isVisible()), "going back does not open the menu again");
  {
    // a page that is not there says so in its title too
    const lost = await ph.goto(`${BASE}/no-such-door`);
    assert(lost.status() === 404 && /^This door does not open/.test(await ph.title()), "404: the title says it as the page does");
    await ph.goto(`${BASE}/retreats`);
  }

  // ── 5b. the language: letters at the top, a cookie, the same page in German, and back
  {
    const de = await (await ctx()).newPage();
    watch(de);
    await de.goto(`${BASE}/retreats`);
    assert((await de.locator('header nav [data-letter]').allTextContents()).join("|") === "EN|DE|ES|FR|NL|PL|AR|RU", "the languages are letters at the top: EN DE ES FR NL PL AR RU");
    assert((await de.locator('header nav a[hreflang] [data-letter]').allTextContents()).join("|") === "EN|DE|ES|FR|NL|PL|AR|RU", "all eight languages are open: every letter is a link");
    assert((await de.locator('header nav [aria-disabled="true"]').count()) === 0, "no language is closed any more");
    await de.locator('header nav a[href^="/lang/de"]').first().click();
    await de.locator("#weekends").getByRole("heading", { name: "Wähle dein Wochenende." }).waitFor();
    assert((await de.locator("html").getAttribute("lang")) === "de", "DE: the same page in German, and the page says so");
    // a message from the server reads in German too
    await de.goto(`${BASE}/login`);
    await de.getByRole("heading", { name: "Dein Konto" }).waitFor();
    await de.locator('main input[name="email"]').fill("nobody@example.com");
    await de.locator("main form").getByRole("button", { name: "Weiter" }).click();
    await de.getByText("Bitte gib deinen Namen ein.").waitFor();
    // Arabic reads right to left
    await de.goto(`${BASE}/lang/ar?to=/retreats`);
    await de.locator("#weekends").getByRole("heading", { name: "اختر عطلة نهاية أسبوعك." }).waitFor();
    assert((await de.locator("html").getAttribute("dir")) === "rtl" && (await de.locator("html").getAttribute("lang")) === "ar", "AR: right to left");
    await de.goto(`${BASE}/lang/en?to=/retreats`);
    await de.locator("#weekends").getByRole("heading", { name: "Choose your weekend." }).waitFor();
    assert((await de.locator("html").getAttribute("lang")) === "en", "EN: and back to English");
    await de.context().close();
  }

  // ── 6. participant A applies from the calendar: name and e-mail, nothing else
  const weekendUrl = `${BASE}/retreats/weekend-${T5}`;
  async function signUp(email, name, { from = weekendUrl, device = devices["iPhone 15 Pro"] } = {}) {
    const c = await ctx(device);
    const p = await c.newPage();
    watch(p);
    await p.goto(from);
    await p.fill('#join input[name="full_name"]', name);
    await p.fill('#join input[name="email"]', email);
    await p.locator('#join button[type="submit"]').click();
    return { c, p };
  }

  await pub.locator(`a[data-weekend="${T5}"][aria-label]`).first().click();
  await pub.waitForURL(new RegExp(`/retreats/weekend-${T5}$`));
  await pub.getByText("12 places", { exact: true }).first().waitFor();
  assert(!(await pub.getByText(/places? free|places? left/).count()), "a tap on the weekend's band opens the weekend: 12 places, no count of what is left");
  await pub.getByRole("heading", { name: "Apply free" }).waitFor();
  assert(!(await pub.getByText(/Payment opens soon|Pay when payment opens|24 hours|costs nothing/i).count()), "the steps say only what to do: no 'opens soon', no 24 hours");
  await pub.getByText("You get an e-mail when a place is free, and you can pay €1,400.").first().waitFor();
  await pub.getByText("You get a confirmation e-mail.").first().waitFor();
  const steps = (await pub.locator("main ol").first().locator("li").allTextContents()).length;
  assert(steps === 3 && (await pub.getByText("There are no refunds. You move your place to another weekend.").count()) === 1,
    "three steps: apply free, pay when the e-mail comes, confirmed; under them, not a step: cannot come, no refunds");
  assert((await pub.locator("#join form input:not([type=hidden]):not([name=\"whc_hp\"])").count()) === 2, "applying asks for two things: name and e-mail");
  assert((await pub.locator("dd", { hasText: "€1,400" }).count()) === 1, "the weekend says what a place costs: €1,400");

  const a = await signUp(PART_A, "Anna Example");
  await a.p.getByText("You are registered for the weekend.").first().waitFor();
  await a.p.getByText("Your place is held.").first().waitFor();
  await a.p.locator("#join").getByRole("heading", { name: "Create your account" }).waitFor();
  assert(!(await a.p.locator('#join input[name="current"]').count()) && (await a.p.locator('#join input[name="next"][autocomplete="new-password"]').count()) === 1,
    "right after applying: the confirmation, then the next step, a password to make the account (no current one asked)");
  await shot(a.p, "07-applied-phone");
  const holdMail = (
    await waitMail((m) => m.rcpt.includes(PART_A) && m.subject === `Pay within 24 hours: your place ${short(T5)}`, "A gets the e-mail: pay within 24 hours")
  )[0];
  assert(holdMail.body.includes("Pay within 24 hours, by ") && holdMail.body.includes("(Polish time)") && linkIn(holdMail.body),
    "the mail says until when, in Polish time, with a link that signs in");
  await a.p.getByRole("button", { name: "Pay €1,400" }).first().waitFor();
  assert(true, "signed in right away: the weekend page offers to pay at once");
  assert((await pub.getByRole("button", { name: "Share this weekend" }).count()) === 1 && (await a.p.getByRole("button", { name: "Bring someone along" }).count()) === 1,
    "the weekend can be shared; once signed up, to bring someone along");
  await a.p.getByRole("link", { name: "Your weekends" }).first().click();
  await a.p.waitForURL(/\/me$/);
  await a.p.locator(".pill", { hasText: "To pay" }).first().waitFor();
  await a.p.getByText("Held for you until").first().waitFor();
  await a.p.getByRole("heading", { name: "A password, for any device" }).waitFor();
  assert(true, "who skips the step finds it again in Your weekends");
  assert(true, "a new address is signed in on this device and sees the held place in Your weekends");
  assert((await a.p.getByRole("button", { name: "Bring someone along" }).count()) >= 1, "Your weekends: bring someone along, from here too");
  const icsHref = await a.p.getByRole("link", { name: "Add to calendar" }).first().getAttribute("href");
  const ics = await (await fetch(`${BASE}${icsHref}`)).text();
  assert(ics.includes(`DTSTART;VALUE=DATE:${T5.replace(/-/g, "")}`) && ics.includes("SUMMARY:Wim Hof Center weekend"),
    "\"Add to calendar\" puts the weekend in the calendar, Thursday to Sunday");

  // the link in the mail opens Your weekends on any device, no password
  const mailDevice = await ctx();
  const md = await mailDevice.newPage();
  await md.goto(linkIn(holdMail.body));
  await md.waitForURL(/\/me$/);
  await md.locator(".pill", { hasText: "To pay" }).first().waitFor();
  assert(true, "the link in the mail signs A in on another device");
  const forged = await (await ctx()).newPage();
  await forged.goto(`${BASE}/in?t=${encodeURIComponent(new URL(linkIn(holdMail.body)).searchParams.get("t").slice(0, -4) + "AAAA")}`);
  await forged.waitForURL(/\/login\?link=old$/);
  await forged.getByText(/link is no longer valid|link has run out|link is old/i).first().waitFor();
  assert(true, "a forged link signs nobody in");

  // the same address again, on someone else's device: no second place, no sign-in there
  const again = await signUp(PART_A, "Anna Example", { device: {} });
  await again.p.getByText("You have already applied.").first().waitFor();
  await again.p.goto(`${BASE}/me`);
  assert(/\/login/.test(again.p.url()), "a known e-mail applies again: no double place, and that device is not signed in");

  // a bot fills every field, the hidden one too: nothing is stored, no mail goes out
  const bot = `bot.${stamp}@example.com`;
  const botPage = await (await ctx()).newPage();
  await botPage.goto(weekendUrl);
  await botPage.fill('#join input[name="full_name"]', "Robot Example");
  await botPage.fill('#join input[name="email"]', bot);
  await botPage.evaluate(() => { document.querySelector('#join input[name="whc_hp"]').value = "ACME"; });
  await botPage.locator('#join button[type="submit"]').click();
  await botPage.waitForTimeout(1500);
  const botRows = await sql("SELECT count(*)::int AS n FROM whc.users WHERE email = $1", [bot]);
  assert(botRows[0].n === 0, "a bot that fills the hidden field gets no account and no place");

  // ── 7. the weekend fills: 12 → every instructor gets an e-mail; the 13th waits
  const others = [];
  for (let i = 0; i < 4; i++) {
    const o = await signUp(`p${i}.${stamp}@example.com`, `Person ${i} Example`, { device: {} });
    await o.p.getByText("Your place is held.").first().waitFor();
    others.push(o);
  }
  assert(true, "four more apply: the weekend has its 12 participants");
  const leadMails = await waitMail(
    (m) => m.subject.startsWith(`12 participants for ${short(T5)}`),
    "the full weekend is mailed to every instructor of the house and the admin",
    5,
  );
  const told = new Set(leadMails.flatMap((m) => m.rcpt));
  assert(["lena@example.com", "tomasz@example.com", "maya@example.com", NEW_INSTRUCTOR, "admin@example.com"].every((e) => told.has(e)),
    "Lena, Tomasz, Maya, Ines and the admin each got it");
  assert(leadMails[0].body.includes("next=%2Fdashboard") && leadMails[0].body.includes("12 participants have their place"), "the mail says 12 participants and signs in to the dashboard");
  const b = await signUp(PART_B, "Bram Example");
  await b.p.getByText("We will write to you.").first().waitFor();
  await b.p.getByText("When a place frees up, you get an e-mail and can pay.").first().waitFor();
  assert(!(await b.p.getByText(/waitlist|Number 1/i).count()), "participant B asks for a place on the full weekend: no waitlist, no number, just the e-mail to come");
  const sure = b.p.getByRole("link", { name: /^Rather a sure place\? .* has places/ }).first();
  assert(/^\/retreats\/weekend-\d{4}-\d{2}-\d{2}$/.test(await sure.getAttribute("href")) && (await sure.getAttribute("href")) !== `/retreats/weekend-${T5}`,
    "and is offered the next weekend with places, rather than waiting");
  await waitMail((m) => m.rcpt.includes(PART_B) && /^We will write to you: /.test(m.subject) && m.body.includes("Rather a sure place?"), "the mail offers it too");

  // ── 8. Ines takes the weekend on: no price to set, the house has one
  await ins.goto(`${BASE}/dashboard`);
  const toLead = ins.locator("article", { hasText: formatWeekend(T5) });
  await toLead.waitFor();
  await shot(ins, "08-dashboard-to-lead");
  assert(!(await toLead.locator('input[name="price"]').count()), "the instructor sets no price");
  await toLead.getByRole("button", { name: "Lead this weekend" }).click();
  await ins.waitForURL(new RegExp(`/dashboard\\?led=${T5}#mine$`));
  await ins.getByText(`You lead ${formatWeekend(T5)}.`).waitFor();
  await ins.locator("section", { hasText: "Your weekends" }).locator(".pill", { hasText: "You lead" }).first().waitFor();
  assert(true, "Ines leads the full weekend and sees it in Your weekends");

  const tomCtx = await ctx();
  const tom = await signIn(tomCtx, "tomasz@example.com", "demo-password");
  watch(tom);
  await tom.goto(`${BASE}/dashboard`);
  assert(!(await tom.locator("section", { hasText: "Weekends to lead" }).locator("article", { hasText: formatWeekend(T5) }).count()),
    "taken on: the weekend is no longer offered to the others");
  const insMine = ins.locator("section", { hasText: "Your weekends" }).locator("article", { hasText: formatWeekend(T5) });
  await insMine.locator("summary").click();
  await insMine.getByText("Bram Example").waitFor();
  assert(true, "the lead sees the participants, the waiting one included");

  await pub.goto(weekendUrl);
  await pub.getByText("Your instructor").waitFor();
  await pub.getByText("Ines Example").first().waitFor();
  assert(true, "the public weekend page shows its instructor");

  // ── 9. A pays through Stripe: health and waiver are confirmed here, at paying
  await a.p.goto(`${BASE}/me`);
  const payA = a.p.getByRole("button", { name: "Pay €1,400" });
  await payA.click();
  assert(await a.p.locator('input[name="health"]:invalid').count(), "paying needs the health statement and the waiver first");
  await a.p.check('input[name="health"]');
  await a.p.check('input[name="waiver"]');
  await shot(a.p, "09-me-to-pay");
  await payA.click();
  await a.p.waitForURL(/\/me\?paid=1&session_id=cs_test_/);
  await a.p.getByText("The payment is not through yet.").waitFor();
  const sessionId = new URL(a.p.url()).searchParams.get("session_id");
  const session = (await (await fetch(`${MOCK}/sessions`)).json()).find((s) => s.id === sessionId);
  const [held] = await sql("SELECT hold_until FROM whc.registrations WHERE email = $1 AND status = 'confirmed'", [PART_A]);
  const expires = Number(session.params["expires_at"]) * 1000;
  assert(session.params["line_items[0][price_data][unit_amount]"] === "140000" && session.params["metadata[kind]"] === "weekend",
    "the checkout asks Stripe for €1,400, for this weekend place");
  assert(expires > Date.now() + 30 * 60000 && expires <= new Date(held.hold_until).getTime() + 1000,
    "the payment page closes when the hold ends, not later");
  await fetch(`${MOCK}/pay/${sessionId}`, { method: "POST" });
  await a.p.goto(`${BASE}/me?paid=1&session_id=${sessionId}`);
  await a.p.getByText("Thank you. Your place is paid").waitFor();
  await a.p.locator(".pill", { hasText: /^Paid$/ }).waitFor();
  assert(true, "paid: A sees it, recorded once");
  const receipt = (await waitMail((m) => m.rcpt.includes(PART_A) && /^Paid: /.test(m.subject), "and gets a receipt mail from the house"))[0];
  assert(receipt.body.includes("no refunds") || receipt.body.includes("not refunded"), "the receipt says: no refunds, move instead");
  assert(!(await a.p.getByRole("button", { name: "Cancel" }).count()), "a paid place has no Cancel button");

  // ── 10. someone cancels → B moves up, gets 24 hours; B lets them pass → the place goes on
  await others[0].p.goto(`${BASE}/me`);
  await others[0].p.getByRole("button", { name: "Cancel" }).click();
  await others[0].p.locator(".pill", { hasText: /^Cancelled$/ }).first().waitFor();
  await waitMail((m) => m.rcpt.includes(PART_B) && /^A place is free for you/.test(m.subject), "one cancels → B moves up and gets an e-mail");
  await b.p.goto(`${BASE}/me`);
  await b.p.getByRole("button", { name: "Pay €1,400" }).waitFor();
  await b.p.getByText("Held for you until").first().waitFor();
  assert(true, "B can pay the place now, held for 24 hours");

  await sql("UPDATE whc.registrations SET hold_until = now() - interval '1 minute' WHERE email = $1 AND status = 'confirmed'", [PART_B]);
  await b.p.goto(`${BASE}/me`);
  await b.p.locator(".pill", { hasText: /^Cancelled$/ }).first().waitFor();
  await waitMail((m) => m.rcpt.includes(PART_B) && /^Not paid in time: /.test(m.subject), "B does not pay in 24 hours: the place goes on, B hears of it");
  await pub.goto(weekendUrl);
  await pub.locator(".pill", { hasText: /^Free$/ }).first().waitFor();
  assert((await taken(T5)) === 11, "nobody waits any more: the place is free again, the weekend shows Free");

  // A cannot come: the paid place moves to another weekend
  await a.p.goto(`${BASE}/me`);
  await a.p.getByText("Cannot come? Move to another weekend").click();
  await a.p.locator('select[name="thursday"]').selectOption(T13);
  await a.p.getByRole("button", { name: "Move my place" }).click();
  await a.p.waitForURL(/\/me\?moved=1$/);
  await a.p.getByText("Your place has moved.").waitFor();
  await a.p.locator("article", { hasText: formatWeekend(T13) }).locator(".pill", { hasText: /^Paid$/ }).waitFor();
  await waitMail((m) => m.rcpt.includes(PART_A) && m.subject === `Moved: your place is now ${short(T13)}`, "A cannot come: the paid place moves to another weekend, with a mail");
  assert((await taken(T5)) === 10, "and frees the old place");

  // ── 11. admin: weekends, sign-ups, CSV, mail
  await admin.goto(`${BASE}/admin/registrations`);
  await admin.getByText("Bram Example").first().waitFor();
  const csv = await admin.evaluate(async () => (await fetch("/admin/export")).text());
  assert(csv.includes("Bram Example") && csv.includes(`weekend-${T5}`) && csv.split("\n")[0].includes("Payment"), "CSV export has the sign-ups with weekend and payment");
  await admin.goto(`${BASE}/admin/mail`);
  await admin.getByText(`12 participants for ${short(T5)}`).first().waitFor();
  assert((await admin.locator(".pill", { hasText: "Waiting" }).count()) === 0, "the outbox: every mail sent");
  await shot(admin, "10-admin-mail");

  await admin.goto(`${BASE}/admin/weekends`);
  {
    const story = admin.locator("section", { has: admin.getByRole("heading", { name: "For Instagram" }) }).getByRole("link", { name: "Story" }).first();
    const href = await story.getAttribute("href");
    const sizeOf = async (url) => {
      const r = await admin.request.get(`${BASE}${url}`);
      const b = await r.body();
      return r.ok() && r.headers()["content-type"] === "image/png" ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` : `HTTP ${r.status()}`;
    };
    assert((await sizeOf(href)) === "1080x1920" && (await sizeOf(href.replace("story", "post"))) === "1080x1350", "for Instagram: each weekend as a story and a post, ready to post");
    const og = await (await ctx()).request.get(`${BASE}/retreats/weekend-${T11}`);
    const ogUrl = /property="og:image" content="([^"]+)"/.exec(await og.text())[1].replace(/&amp;/g, "&");
    assert((await sizeOf(new URL(ogUrl).pathname + new URL(ogUrl).search)) === "1200x630", "a shared weekend link shows its own picture");
    const qr = await admin.request.get(`${BASE}${href.replace("story.png", "qr.svg")}`);
    const svg = await qr.text();
    assert(qr.ok() && qr.headers()["content-type"] === "image/svg+xml" && /^<svg [^>]*viewBox="0 0 (37|41|45|49)/.test(svg) && /filename="wim-hof-center-[a-z0-9-]+-qr\.svg"/.test(qr.headers()["content-disposition"]), "for print: each weekend as a QR code to its page");
    const all = await admin.getByRole("link", { name: "Write to everyone" }).first().getAttribute("href");
    const bcc = decodeURIComponent(/^mailto:\?bcc=([^&]+)&subject=/.exec(all)?.[1] ?? "").split(",");
    assert(bcc.length >= 1 && bcc.length <= 12 && bcc.every((e) => /@example\.com$/.test(e)) && /subject=Your%20weekend%20at%20the%20Wim%20Hof%20Center/.test(all), "one e-mail to everyone with a place, in BCC, from the admin's own mail app");
  }
  {
    // someone who asked by message: the admin enters them, they get the same e-mail as their own application
    const pia = `pia.${stamp}@example.com`;
    await admin.goto(`${BASE}/admin/registrations`);
    const add = admin.locator("section", { has: admin.getByRole("heading", { name: "Add someone" }) });
    await add.locator('select[name="thursday"]').selectOption(T13);
    await add.locator('input[name="full_name"]').fill("Pia Example");
    await add.locator('input[name="email"]').fill(pia);
    await add.getByRole("button", { name: "Add to the weekend" }).click();
    await add.getByText(/^Pia Example has a place for .*The e-mail with the next step is on its way\.$/).waitFor();
    assert(true, "the admin adds someone who asked by message, with name and e-mail");
    await waitMail((m) => m.rcpt.includes(pia) && /\/in\?t=/.test(m.body), "and they get the same e-mail as their own application, with a sign-in link");
    await admin.goto(`${BASE}/admin/weekends`);
  }
  await admin.locator('select[name="thursday"]').selectOption(T9);
  await admin.fill('input[name="note"]', "Private group");
  await admin.getByRole("button", { name: "Mark as booked" }).click();
  await admin.getByText(/is booked\.$/).first().waitFor();
  await pub.goto(`${BASE}/retreats/weekend-${T9}`);
  await pub.getByText("This weekend is booked.").first().waitFor();
  assert(!(await pub.getByText("Private group").count()), "the admin marks a weekend as booked; the public sees only Booked");

  await admin.goto(`${BASE}/admin/weekends`);
  await admin.locator("article", { hasText: formatWeekend(T3) }).getByRole("button", { name: "Cancel" }).click();
  await waitMail((m) => m.subject === `The weekend ${short(T3)} does not take place`, "a cancelled weekend: its participants hear of it", 14);
  await pub.goto(`${BASE}/retreats/weekend-${T3}`);
  await pub.getByText("This weekend does not take place.").first().waitFor();
  assert(true, "and it shows as not taking place");
  await shot(admin, "11-admin-weekends");

  await admin.fill('input[name="beds"]', "23");
  await admin.click('button:has-text("Save")');
  await admin.getByText("15 places for participants").first().waitFor();
  await pub.goto(`${BASE}/retreats/weekend-${T11}`);
  await pub.getByText("15 places", { exact: true }).first().waitFor();
  await admin.fill('input[name="beds"]', "20");
  await admin.click('button:has-text("Save")');
  await admin.getByText("12 places for participants").first().waitFor();
  assert(true, "beds: 23 beds give 15 places, 20 give 12 (five for stays of a week or longer, three for the instructors)");

  // waves: only the next two weekends take applications; the later ones say so; then all again
  await admin.fill('input[name="open"]', "2");
  await admin.locator("form", { has: admin.locator('input[name="open"]') }).getByRole("button", { name: "Save" }).click();
  await admin.getByText("The next 2 weekends take applications.").first().waitFor();
  await pub.goto(`${BASE}/retreats/weekend-${T11}`);
  await pub.getByText("This weekend opens soon.").first().waitFor();
  assert(!(await pub.getByRole("button", { name: "Apply free" }).count()), "waves: a later weekend opens soon, no form to apply");
  await pub.goto(`${BASE}/retreats/weekend-${T5}`);
  await pub.getByRole("button", { name: /^(Apply free|Ask for a place)$/ }).first().waitFor();
  assert(true, "a weekend with people in it stays open");
  await admin.fill('input[name="open"]', "");
  await admin.locator("form", { has: admin.locator('input[name="open"]') }).getByRole("button", { name: "Save" }).click();
  await admin.getByText("Every weekend ahead takes applications.").first().waitFor();
  await pub.goto(`${BASE}/retreats/weekend-${T11}`);
  await pub.getByRole("button", { name: "Apply free" }).first().waitFor();
  assert(true, "all weekends open again");

  // ── 11b. the contact page: a question reaches the admin, in the admin and by e-mail
  const asker = `dora.${stamp}@example.com`;
  const cp = await (await ctx(devices["iPhone 15 Pro"])).newPage();
  watch(cp);
  await pub.goto(`${BASE}/`);
  assert((await pub.locator('footer a[href="/contact"]').count()) === 1, "the footer's Contact opens the contact page");
  await cp.goto(`${BASE}/contact`);
  await cp.fill('input[name="full_name"]', "Dora Example");
  await cp.fill('input[name="email"]', asker.replace(/\.com$/, ".con"));
  await cp.fill('textarea[name="message"]', "Can I bring my sister to the same weekend?");
  await cp.getByRole("button", { name: "Send" }).click();
  await cp.getByText("If yours is right, just send again.").waitFor();
  assert(!(await cp.getByText("Thank you. Your message is with us.").count()), "a mistyped e-mail (.con) holds the form once and offers the right one");
  await cp.getByRole("button", { name: asker }).click();
  assert((await cp.inputValue('input[name="email"]')) === asker, "one tap takes the offered address");
  await cp.getByRole("button", { name: "Send" }).click();
  await cp.getByText("Thank you. Your message is with us.").waitFor();
  assert(true, "a question in three fields: name, e-mail, message");
  {
    const again = await cp.context().newPage();
    await again.goto(`${BASE}/contact`);
    await again.fill('input[name="full_name"]', "Dora Example");
    await again.fill('input[name="email"]', `dora.${stamp}@gmial.com`);
    await again.fill('textarea[name="message"]', "My address really is like this.");
    await again.getByRole("button", { name: "Send" }).click();
    await again.getByRole("button", { name: `dora.${stamp}@gmail.com` }).waitFor();
    await again.getByRole("button", { name: "Send" }).click();
    await again.getByText("Thank you. Your message is with us.").waitFor();
    assert(true, "sent again, the address goes as typed: a hint, never a block");
    await again.close();
  }
  await waitMail((m) => m.subject === "Message from Dora Example" && m.body.includes(asker), "the admin gets it by e-mail");
  await admin.goto(`${BASE}/admin/messages`);
  const msg = admin.locator("article", { hasText: "Can I bring my sister" });
  await msg.locator(".pill", { hasText: "New" }).waitFor();
  assert((await msg.locator(`a[href^="mailto:${asker}?subject="]`).count()) === 1, "and in the admin, with a prepared reply");
  await msg.getByRole("button", { name: "Mark answered" }).click();
  await admin.locator("article", { hasText: "Can I bring my sister" }).locator(".pill", { hasText: "Answered" }).waitFor();
  assert(true, "the admin marks it answered");
  {
    const ad = admin.locator("article", { hasText: "My address really is like this." });
    await ad.getByRole("button", { name: "Delete the message from Dora Example" }).click();
    await ad.waitFor({ state: "detached" });
    assert((await admin.locator("article", { hasText: "Can I bring my sister" }).count()) === 1, "one tap deletes a message for good; the others stay");
  }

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
  assert((await (await ctx()).request.get(`${BASE}/files/data/db.json`)).status() === 404, "the house's data is never served as a file");
  await pub.goto(`${BASE}/house`);
  assert((await pub.locator(".hex-title", { hasText: /^12 places$/ }).count()) === 1, "the house page says 12 places (not beds)");
  assert(!/\b(3|three) instructors\b/i.test(await pub.content()), "no count of instructors: the house shows its 12 places, not who else sleeps there");
  {
    // Paul's pictures of the house, between the hexes that open; one opens large, a hexagon all the way
    const shots = pub.locator('ul.comb a[data-zoom][href^="/media/house/"]');
    assert((await shots.count()) === 9, "nine pictures of the house in the comb");
    const keys = await pub.locator("ul.comb li.cell").evaluateAll((li) => li.map((l) => (l.querySelector("a[data-zoom]") ? "photo" : "hex")));
    assert(!keys.some((k, i) => k === "photo" && keys[i + 1] === "photo"), "never two pictures in a row: each sits between hexes that open");
    const order = await shots.evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^\/media\/house\/|\.jpg$/g, "")));
    assert(order.join(" ") === "profile sun carving totem ice room table garden lane", "the details first (wood, sun, ice), the building itself last");
    const room = pub.locator('a[data-zoom][href="/media/house/room.jpg"]');
    assert(/room-hex\.jpg/.test(await room.locator(".hex-photo img.hex-image").getAttribute("src")), "the hex shows the small picture, the link opens the large one");
    await room.scrollIntoViewIfNeeded();
    await room.click();
    await pub.locator("dialog.zoom[open]").waitFor();
    await pub.waitForFunction(() => { const i = document.querySelector(".zoom-picture"); return i.complete && i.naturalWidth > 0 && !i.getAnimations().length; });
    const big = await pub.locator("img.zoom-picture").evaluate((e) => ({ src: e.getAttribute("src"), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, clip: getComputedStyle(e).clipPath, done: e.complete && e.naturalWidth > 0 }));
    assert(new URL(big.src, BASE).pathname === "/media/house/room.jpg" && big.done, "it opens the large picture");
    assert(Math.abs(big.h / big.w - 0.866) < 0.01 && /^polygon\(26% 2%, 74% 2%, 98% 50%/.test(big.clip), "opened large it is still a hexagon, cut as the hex is");
    assert(!(await pub.locator(".zoom-caption").innerText()).trim() && !(await pub.locator(".zoom-caption").isVisible()), "no words under it: the picture alone");
    await pub.keyboard.press("Escape");
    await pub.locator("dialog.zoom").waitFor({ state: "hidden" });
    for (const k of ["lane", "table", "totem"]) {
      const exif = await (await (await ctx()).request.get(`${BASE}/media/house/${k}.jpg`)).body();
      assert(!exif.includes("Exif") && !exif.includes("GPS"), `the pictures carry no metadata: no place, no camera (${k})`);
    }
  }
  {
    // Paul's pictures of Wim, a few on every page that is a comb, each between hexes that open
    const want = { "/house": "stance summit", "/wim": "pose lotus frost block paper summit", "/science": "lotus block frost", "/instructors": "pose", "/microbiome": "frost", "/waterfall": "pose", "/foundation": "block frost" };
    for (const [path, names] of Object.entries(want)) {
      await pub.goto(`${BASE}${path}`);
      const got = await pub.locator('ul.comb a[data-zoom][href^="/media/wim/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^\/media\/wim\/|\.jpg$/g, "")));
      const kinds = await pub.locator("ul.comb li.cell").evaluateAll((li) => li.map((l) => (l.querySelector("a[data-zoom]") ? "photo" : "hex")));
      assert(got.join(" ") === names && !kinds.some((k, i) => k === "photo" && kinds[i + 1] === "photo"), `${path}: Wim (${names}), never two pictures in a row`);
    }
    const frost = pub.locator('a[data-zoom][href="/media/wim/frost.jpg"]');
    assert((await frost.getAttribute("aria-label")) === "A picture of Wim Hof" && /frost-hex\.jpg/.test(await frost.locator(".hex-photo img.hex-image").getAttribute("src")), "named for those who cannot see it; the hex shows the small one");
    const body = await (await (await ctx()).request.get(`${BASE}/media/wim/frost.jpg`)).body();
    assert(!body.includes("Exif") && !body.includes("GPS"), "the pictures of Wim carry no metadata either");
    for (const f of ["wim/stance.jpg", "wim/paper.jpg", "video/splits.jpg", "video/splits.mp4"]) {
      const b = await (await (await ctx()).request.get(`${BASE}/media/${f}`)).body();
      assert(b.length > 1000 && !["Exif", "GPS", "ISO6709", "com.apple", "iPhone"].some((w) => b.includes(w)), `no place, no camera in ${f}`);
    }
    // and the house's own on the pages beyond it
    const rooms = { "/live": "room garden lane", "/men": "carving ice totem", "/foundation": "totem", "/instructors": "table", "/microbiome": "table", "/waterfall": "ice lane" };
    for (const [path, names] of Object.entries(rooms)) {
      await pub.goto(`${BASE}${path}`);
      const got = await pub.locator('ul.comb a[data-zoom][href^="/media/house/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^\/media\/house\/|\.jpg$/g, "")));
      assert(got.join(" ") === names, `${path}: the house (${names})`);
    }
    await pub.goto(`${BASE}/house`);
  }
  {
    const waysTo = (sel) => pub.locator(sel).evaluateAll((as) => as.map((a) => `${a.closest("dialog").id} ${a.getAttribute("href")}`));
    const all = await waysTo('dialog.sheet .sheet-more a[href="/retreats"]');
    assert(["sceptic", "base", "study", "vice", "peak"].every((k) => all.includes(`${k} /retreats`)), "Paul: whoever reads about the house is one tap from a weekend, under every text");
  }
  await pub.locator('a[data-sheet="sceptic"]').click();
  await pub.locator("dialog#sceptic[open]").waitFor();
  assert(/#sceptic$/.test(pub.url()), "a story hex opens its text, and the address says which");
  await pub.keyboard.press("Escape");
  await pub.locator("dialog#sceptic").waitFor({ state: "hidden" });
  await pub.waitForFunction(() => !location.hash, null, { timeout: 5000 });
  assert(!/#/.test(pub.url()), "closing it takes the # away again");
  await pub.locator('a[data-sheet="peak"]').click();
  await pub.locator("dialog#peak[open]").waitFor();
  assert(/scottcarney\.com/.test((await pub.locator("dialog#peak a", { hasText: "Read Carney's story" }).getAttribute("href")) ?? ""),
    "Śnieżka opens the story of the climb from this house, not an encyclopedia");
  assert(!(await pub.locator('main a[href*="wikipedia.org"]').count()), "no Wikipedia anywhere on /house");
  await pub.keyboard.press("Escape");
  await pub.waitForFunction(() => !location.hash);
  await pub.locator('a[data-sheet="vice"]').click();
  await pub.locator("dialog#vice[open]").waitFor();
  assert(/youtube\.com/.test((await pub.locator("dialog#vice a", { hasText: "Watch the film" }).getAttribute("href")) ?? ""),
    "the VICE hex opens its teaser first; the film is one choice further");
  await pub.keyboard.press("Escape");
  await pub.waitForFunction(() => !location.hash);
  await pub.goto(`${BASE}/wim`);
  assert(!(await pub.locator('main ul.comb a[href^="http"]').count()), "no hex on /wim leaves the site: each opens its story first");
  await pub.locator('a[data-sheet="under-ice"]').click();
  await pub.locator("dialog#under-ice[open]").waitFor();
  assert(/outsideonline\.com/.test((await pub.locator("dialog#under-ice a", { hasText: "Read it at Outside" }).getAttribute("href")) ?? ""),
    "the story of a record ends with the best place to read it in full, not always the same encyclopedia");
  const reads = await pub.locator('dialog a.btn-ink[target="_blank"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  assert(reads.length >= 13 && new Set(reads).size === reads.length && !reads.some((h) => /wikipedia\.org/.test(h ?? "")),
    "every hex on /wim opens a different article, and none of them is Wikipedia");
  assert(!(await pub.locator('main a[href*="wikipedia.org"]').count()), "and the sources under the page are the articles, not Wikipedia");
  await pub.keyboard.press("Escape");
  await pub.waitForFunction(() => !location.hash);
  await pub.locator('a[data-sheet="everest"]').click();
  await pub.locator("dialog#everest[open]").waitFor();
  assert(/himalayan-database/.test((await pub.locator("dialog#everest a", { hasText: "Read it at" }).getAttribute("href")) ?? ""),
    "Everest is read where the climb is recorded");
  await pub.keyboard.press("Escape");
  await pub.waitForFunction(() => !location.hash);
  await pub.locator('a[data-sheet="film"]').click();
  await pub.locator("dialog#film[open]").waitFor();
  assert(/youtube\.com/.test((await pub.locator("dialog#film a", { hasText: "Watch the film" }).getAttribute("href")) ?? ""),
    "the film on /wim opens its teaser first; YouTube is one choice further");
  await pub.keyboard.press("Escape");
  await pub.waitForFunction(() => !location.hash);
  // known from: Joe Rogan, Rolling Stone, Netflix, BBC One, each opens its teaser, and from there where it ran
  assert((await pub.locator('a[data-sheet^="known-"]').count()) === 4, "/wim shows four more names Wim is known from");
  assert((await pub.locator('a[data-sheet^="known-"] svg.press-mark').count()) === 3, "Netflix, BBC and Rolling Stone with their own marks; Joe Rogan by name");
  for (const [k, host] of [["rogan", "open.spotify.com"], ["rolling-stone", "www.rollingstone.com"], ["netflix", "www.netflix.com"], ["bbc", "www.bbc.co.uk"]]) {
    await pub.locator(`a[data-sheet="known-${k}"]`).click();
    await pub.locator(`dialog#known-${k}[open]`).waitFor();
    const href = (await pub.locator(`dialog#known-${k} a.btn-ink`).getAttribute("href")) ?? "";
    assert(new URL(href).host === host, `known from ${k}: the teaser leads to where it ran (${host}), as known-from has to say where`);
    await pub.keyboard.press("Escape");
    await pub.waitForFunction(() => !location.hash);
  }
  {
    const ways = await pub.locator("dialog.sheet").evaluateAll((d) => d.map((x) => [x.id, x.querySelectorAll('.sheet-more a[href="/retreats"]').length]));
    const without = ways.filter(([, n]) => n !== 1).map(([id]) => id).sort().join(" ");
    assert(ways.length >= 17 && without === "grief safety", `every story of Wim's life has a quiet way to a weekend, but not the one where he loses his wife (${ways.length} texts, without: ${without})`);
  }
  await pub.goto(`${BASE}/science`);
  {
    const lastHex = await pub.locator("main ul.comb a").evaluateAll((as) => as.at(-1)?.getAttribute("href"));
    const button = await pub.locator('main a.btn[href="/retreats"]').count();
    assert(lastHex === "/retreats" && button === 1, "the studies end with the way to learn it: the last hex, and a button under the last study");
    const told = await pub.locator("main ol > li h2 + p").allInnerTexts();
    const jargon = told.flatMap((x) => x.match(/\bIL-\d+|endotoxin|peer.?review|\bCB1\b|\bPET\b|\bfMRI\b|\bEEG\b|glymphatic|cytokine|catecholamine|metabolom|\bASDAS\b|sympathetic nervous|randomi[sz]ed/gi) ?? []);
    assert(told.length >= 22 && !jargon.length, `every study is told without the words of a paper (${told.length} studies${jargon.length ? `, found: ${jargon.join(", ")}` : ""})`);
  }
  await pub.goto(`${BASE}/waterfall`);
  await pub.getByRole("heading", { level: 1, name: "The magic waterfall" }).waitFor();
  assert(!(await pub.locator('main a[href*="wikipedia.org"]').count()), "the magic waterfall has its own page, and its sources are not Wikipedia");
  assert((await pub.locator('a[data-sheet="vice"] svg.press-mark').count()) === 1, "known from VICE shows VICE's own mark here too, as on /house");
  assert((await pub.locator('dialog.sheet .sheet-more a[href="/retreats"]').evaluateAll((as) => as.map((a) => a.closest("dialog").id))).filter((id) => ["falls", "vice", "cold"].includes(id)).length === 3,
    "the waterfall's texts lead to a weekend too");
  await pub.goto(`${BASE}/`);
  assert((await pub.locator('ul.comb a[href="/microbiome"]', { hasText: "The fourth pillar" }).count()) === 1, "the comb grows: a fourth pillar on the home page");
  await pub.goto(`${BASE}/microbiome`);
  await pub.getByRole("heading", { level: 1, name: "Microbiome" }).waitFor();
  const pillarsShown = await pub.locator("ul.comb .hex-eyebrow").allInnerTexts();
  assert(["first", "second", "third", "fourth"].every((n) => pillarsShown.some((x) => x.toLowerCase().includes(`the ${n} pillar`))),
    "the microbiome page shows all four pillars in one comb");
  const studies = await pub.locator('dialog a.btn-ink[target="_blank"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  assert(studies.length >= 9 && new Set(studies).size === studies.length && studies.every((h) => /^https:\/\/doi\.org\//.test(h ?? "")),
    "every finding on the fourth pillar opens its own study, by its DOI");
  await pub.locator('a[data-sheet="mood"]').click();
  await pub.locator("dialog#mood[open]").waitFor();
  assert(/not a treatment/.test(await pub.locator("dialog#mood").innerText()), "gut and mood: research, not a promise of healing");
  {
    const sheetsHere = await pub.locator("dialog.sheet").evaluateAll((d) => d.map((x) => [x.id, x.querySelectorAll('.sheet-more a[href="/retreats"]').length]));
    assert(sheetsHere.length >= 9 && sheetsHere.every(([, n]) => n === 1), "every text on the fourth pillar has one way to a weekend");
    assert(!/gluten/i.test(await pub.content()), "nothing against the bread that is on the table");
    // the × stays at hand while a long text scrolls under it
    const phoneCtx = await ctx(devices["iPhone 15 Pro"]);
    const long = await phoneCtx.newPage();
    watch(long);
    await long.goto(`${BASE}/microbiome#mood`);
    const dlg = long.locator("dialog#mood[open]");
    await dlg.waitFor();
    const atTop = await dlg.locator(".sheet-close").evaluate((b) => b.getBoundingClientRect().top - b.closest("dialog").getBoundingClientRect().top);
    const moved = await dlg.evaluate((d) => { d.scrollTop = d.scrollHeight; return d.scrollTop; });
    const atEnd = await dlg.locator(".sheet-close").evaluate((b) => b.getBoundingClientRect().top - b.closest("dialog").getBoundingClientRect().top);
    assert(moved > 60 && Math.abs(atTop - atEnd) < 1.5 && Math.abs(atTop - 10) < 2.5, `a long text scrolls (${Math.round(moved)} px), its × stays in the corner (${atTop.toFixed(1)} and ${atEnd.toFixed(1)} px from the top)`);
    await dlg.locator(".sheet-close").click();
    await long.locator("dialog#mood").waitFor({ state: "hidden" });
    assert(true, "and closes it from there");
    await phoneCtx.close();
  }
  await pub.keyboard.press("Escape");
  await pub.waitForFunction(() => !location.hash);
  {
    // Paul: Men only, their own comb: from boy to man, the calm core, body, food, women, family, boundaries
    await pub.goto(`${BASE}/`);
    const menHex = pub.locator('ul.comb a[href="/men"]');
    assert((await menHex.count()) === 1 && /from boy to man/i.test(await menHex.innerText()) && /men only/i.test(await menHex.innerText()), "the home page has its Men only hex: from boy to man");
    await pub.goto(`${BASE}/men`);
    await pub.getByRole("heading", { level: 1, name: "Men only" }).waitFor();
    const ids = await pub.locator("dialog.sheet").evaluateAll((d) => d.map((x) => x.id));
    assert(["men", "boy", "core", "promise", "testosterone", "food", "women", "mission", "family", "boundaries"].every((k) => ids.includes(k)) && ids.length === 10, "Men only: ten sheets, each its own hex");
    const asks = await pub.locator("dialog.sheet .sheet-more a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.textContent.trim()]));
    assert(asks.length === ids.length && asks.every(([h, t]) => h === "/contact" && /^Ask for the next retreat/.test(t)), "every sheet asks for the next retreat");
    const all = (await pub.locator("dialog.sheet").allTextContents()).join(" ");
    assert(/rests in itself/.test(all) && /Here you learn what carries you for life/.test(all) && /the man is valued and the woman is loved/.test(all) && !/[\u2013\u2014]|its host/i.test(all),
      "Paul's words: calm at the core, what the reader learns here, a family where the man is valued and the woman is loved; no dashes");
    const papers = await pub.locator("dialog#testosterone .sheet-sources a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    assert(papers.length === 5 && papers.every((h) => /^https:\/\/doi\.org\//.test(h)), "testosterone: every number rests on its paper");
    assert(!/Brinkmann|\bPaul\b/.test(await pub.content()), "Paul: what is taught here is not one person: no name anywhere on the page, the instructors teach it");
    assert((await pub.locator('ul.comb a[href="/instructors"]').count()) === 1, "the hex where the name stood leads to the instructors");
  }
  {
    // Paul: live in Wim Hof's house, €1,000 a week, one week or longer: name, e-mail, from when to when, pay on Stripe
    await pub.goto(`${BASE}/`);
    const liveHex = pub.locator('ul.comb a[href="/live"]');
    assert((await liveHex.count()) === 1 && /one week or longer/i.test(await liveHex.innerText()) && /live in wim hof's house/i.test(await liveHex.innerText()), "the home page has its hex: one week or longer · live in Wim Hof's house");
    const above = await pub.evaluate(() => {
      const li = (sel) => document.querySelector(sel).closest("li").getBoundingClientRect();
      const a = li('ul.comb a[href="/live"]');
      const v = li('ul.comb a[href*="/media/house/carving"]');
      // above it and beside it in the comb: higher, and at most one column over
      return a.top < v.top && Math.abs(a.left - v.left) <= a.width;
    });
    assert(above, "Paul: the live hex sits above the first picture, the carved Viking");
    const toBook = pub.locator('ul.comb a[href="/live#spot"]');
    const bookTexts = (await toBook.allInnerTexts()).join(" | ");
    assert((await toBook.count()) === 2 && /need a time out\?/i.test(bookTexts) && /live in wim's house/i.test(bookTexts), "two more hexes further down, need a time out? and live in Wim's house, each straight to the booking");
    await toBook.first().click();
    await pub.waitForURL(/\/live#spot$/);
    await pub.locator("#spot form").waitFor();
    const inView = await pub.locator("#spot").evaluate((el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    assert(inView, "a tap lands on the booking form itself");
    await pub.goto(`${BASE}/live`);
    await pub.getByRole("heading", { level: 1, name: "Live in Wim Hof's house" }).waitFor();
    const ids = await pub.locator("dialog.sheet").evaluateAll((d) => d.map((x) => x.id));
    assert(["live", "week", "all", "give", "pause"].every((k) => ids.includes(k)), "Live in the house: five sheets, each its own hex");
    const all = (await pub.locator("dialog.sheet").allTextContents()).join(" ");
    assert(/For €1,000 you live in Wim Hof's house for a whole week\. One week is the minimum; longer is welcome\./.test(all) && !/month/i.test(all) && /the meditation room, the magic waterfall, Śnieżka/.test(all) && /By agreement beforehand/.test(all)
      && /the perfect place to switch off/.test(all) && /A temple to heal, to come down, to recharge\. To rebuild, to rewire, to come back to yourself\./.test(all)
      && /the birthplace of the Wim Hof Method\. Sleep in the same house Wim lived in\./.test(all) && /There are only 5 spots\./.test(all)
      && /thousands of people/.test(all) && !/[–—]/.test(all),
      "Paul's words: €1,000 a whole week (no month anywhere), five spots, everything to use, help by agreement, a temple to switch off, sleep where Wim lived; no dashes");
    const mores = await pub.locator("dialog.sheet .sheet-more a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    assert(mores.length === ids.length && mores.every((h) => h === "#spot"), "every sheet leads to the booking");
    await pub.locator('a[data-sheet="week"]').click();
    await pub.locator("dialog#week[open]").waitFor();
    await pub.locator("dialog#week .sheet-more a").click();
    await pub.locator("dialog#week").waitFor({ state: "hidden" });
    const atSpot = () => pub.waitForFunction(() => { const r = document.querySelector("#spot").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; });
    await atSpot();
    // the address has the #spot by now: the next tap leads there all the same
    await pub.evaluate(() => window.scrollTo(0, 0));
    await pub.locator('ul.comb a[href="#spot"]').first().click();
    await atSpot();
    assert(/\/live#spot$/.test(pub.url()), "Secure your spot leads to the form at every tap, not only at the first");
    await pub.locator('body > footer a[href="/house"]').click();
    await pub.waitForURL(/\/house$/);
    await pub.goBack();
    await pub.waitForURL(/\/live#spot$/);
    await pub.getByRole("heading", { level: 1, name: "Live in Wim Hof's house" }).waitFor();
    assert(true, "and back from another page this page is there again, not the other one under its address");
    const form = pub.locator("#spot form");
    const day = form.locator('input[name="starts_on"]');
    const iso = (d) => d.toISOString().slice(0, 10);
    const tomorrow = iso(new Date(Date.now() + 86400000));
    assert((await day.getAttribute("min")) <= tomorrow && (await form.locator('select[name="weeks"] option').count()) === 12 && /^\d{4}-\d{2}-01$/.test(await day.inputValue()),
      "the sheet closes on the way to the form: arrive any day from tomorrow (the first of next month to start with), one to twelve weeks");
    // from when to when, and the price, before paying
    const arrive = iso(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 2, 15)));
    await day.fill(arrive);
    const [ay, am] = arrive.split("-").map(Number);
    const leave = iso(new Date(Date.UTC(ay, am - 1, 29)));
    const longDay = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    assert((await form.locator('select[name="weeks"] option[value="2"]').innerText()) === `${longDay(leave)} (2 weeks)`,
      "departure is a day: two weeks after arrival, the bed is free again that day");
    await form.locator('select[name="weeks"]').selectOption("2");
    await form.locator("[data-stay-summary]").getByText(`From ${longDay(arrive)} to ${longDay(leave)} · €2,000`).waitFor();
    assert(await form.getByText("You pay safely on Stripe.").count(), "the form says from when to when and what it costs: two weeks, €2,000; paid on Stripe");
    const who = `lena.${stamp}@example.com`;
    await form.locator('input[name="full_name"]').fill("Lena Long");
    await form.locator('input[name="email"]').fill(who);
    await form.getByRole("button", { name: "Book and pay" }).click();
    await pub.waitForURL(/\/live\/thanks\?session_id=cs_test_/);
    await pub.getByRole("heading", { level: 1, name: "One moment." }).waitFor();
    const staySession = new URL(pub.url()).searchParams.get("session_id");
    const sent = (await (await fetch(`${MOCK}/sessions`)).json()).find((x) => x.id === staySession);
    const [held] = await sql("SELECT id, status, starts_on::text AS s, ends_on::text AS e, weeks, held_until FROM whc.stays WHERE email = $1", [who]);
    assert(sent.params["line_items[0][price_data][unit_amount]"] === "200000" && sent.params["metadata[kind]"] === "stay" && sent.params["metadata[stay_id]"] === held.id
      && sent.params.customer_email === who && /Live in Wim Hof's house · 2 weeks/.test(sent.params["line_items[0][price_data][product_data][name]"]),
      "Book and pay goes straight to Stripe: €2,000 for two weeks, for this stay");
    assert(held.status === "held" && held.s === arrive && held.e === leave && held.weeks === 2 && new Date(held.held_until) > new Date(),
      "the bed is held while the guest pays");
    await fetch(`${MOCK}/pay/${staySession}`, { method: "POST" });
    await pub.goto(`${BASE}/live/thanks?session_id=${staySession}`);
    await pub.getByRole("heading", { level: 1, name: "The spot is yours." }).waitFor();
    assert(await pub.getByText(`From ${longDay(arrive)} to ${longDay(leave)}`).count(), "paid: the spot is theirs, from when to when");
    const [booked] = await sql("SELECT status FROM whc.stays WHERE email = $1", [who]);
    assert(booked.status === "paid", "the stay is booked once Stripe says paid");
    const mail = (await waitMail((x) => x.rcpt.includes(who) && /^Booked: Wim Hof's house from /.test(x.subject), "the guest gets a mail: booked and paid"))[0];
    assert(mail.body.includes("(2 weeks)"), "the mail says from when to when");
    await admin.goto(`${BASE}/admin/stays`);
    const row = admin.locator(`[data-stay="${who}"]`);
    await row.waitFor();
    assert(/Lena Long/.test(await row.innerText()) && /paid/i.test(await row.innerText()) && /€2,000/.test(await row.innerText()), "the admin sees the stay under Stays: who, from when to when, paid");
    await pub.goto(`${BASE}/live/thanks?session_id=cs_test_unknown_1234567`);
    await pub.waitForURL(`${BASE}/live`);
    assert(true, "a made-up return address leads back to /live");
  }

  // ── 13b. every retreat: what it holds and for whom; Airbnb sells Thursday to Sunday too
  {
    for (const path of ["/retreats", `/retreats/weekend-${T5}`]) {
      await pub.goto(`${BASE}${path}`);
      const inc = pub.locator("#included");
      await inc.waitFor();
      const rows = await inc.locator("li[data-row]").evaluateAll((els) => els.map((e) => e.getAttribute("data-row")));
      assert(rows.join(" ") === "house breath waterfall summit food men mixed women", `${path}: in every retreat the house, the breathing, the waterfall, the climb, the food; for men only, mixed, and women only soon`);
      const first = await pub.evaluate(() => {
        const how = [...document.querySelectorAll("main h2, main h3")].find((h) => /how to get a place|apply free/i.test(h.textContent));
        return Boolean(document.querySelector("#included").compareDocumentPosition(how) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      assert(first, `${path}: what you get comes before how to get it`);
      const qefyr = inc.locator('[data-row="food"] a');
      assert((await qefyr.getAttribute("href")) === "https://qefyr.com/" && (await qefyr.innerText()) === "QEFYR"
        && /homemade kefir, made with the qefyr method, and pure homemade sourdough bread/i.test(await inc.locator('[data-row="food"]').innerText()),
        `${path}: food included, homemade kefir with the QEFYR method (linked to qefyr.com) and pure homemade sourdough bread`);
      assert((await inc.locator('[data-row="waterfall"] a').getAttribute("href")) === "/waterfall" && (await inc.locator('[data-row="men"] a').getAttribute("href")) === "/men"
        && /coming soon, with a yoga teacher/i.test(await inc.locator('[data-row="women"]').innerText()), `${path}: the waterfall and men only lead to their pages; women only is coming, with a yoga teacher`);
    }
    const de = await (await ctx()).request.get(`${BASE}/retreats`, { headers: { cookie: "lang=de" } });
    const deHtml = await de.text();
    assert(/Das bekommst du/.test(deHtml) && /QEFYR<\/a>-Methode/.test(deHtml) && /Bald, mit einer Yoga-Lehrerin/.test(deHtml), "and in German: Das bekommst du, QEFYR-Methode, bald mit einer Yoga-Lehrerin");

    // Airbnb: a listing's calendar comes in, the house's goes back out
    const name = `bed-${stamp}.ics`;
    const airbnbLink = `${MOCK}/calendar/ical/${name}`;
    const icsDay = (d) => d.replace(/-/g, "");
    const airbnbCal = (events) =>
      ["BEGIN:VCALENDAR", "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN", ...events.flatMap(([uid, from, to]) => [
        "BEGIN:VEVENT", `DTEND;VALUE=DATE:${icsDay(to)}`, `DTSTART;VALUE=DATE:${icsDay(from)}`, `UID:${uid}`,
        "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/details/HMTEST\\nPhone Number (Last 4 Digits): 0000",
        "SUMMARY:Reserved", "END:VEVENT"]), "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20991201", "DTEND;VALUE=DATE:20991203", "UID:blocked@airbnb.com", "SUMMARY:Airbnb (Not available)", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    await fetch(airbnbLink, { method: "PUT", body: airbnbCal([[`r1-${stamp}@airbnb.com`, T13, sunday(T13)]]) });
    await admin.goto(`${BASE}/admin/airbnb`);
    const form = admin.locator("form", { has: admin.locator('input[name="url"]') });
    await form.locator('input[name="label"]').fill("Bed by the window");
    await form.locator('input[name="url"]').fill("https://example.com/calendar.ics");
    await form.getByRole("button", { name: "Add the listing" }).click();
    await form.getByText(/Paste the export link from Airbnb/).waitFor();
    assert(true, "only an Airbnb calendar link is taken");
    await form.locator('input[name="url"]').fill(airbnbLink);
    await form.getByRole("button", { name: "Add the listing" }).click();
    await form.getByText("Bed by the window is added and its Airbnb calendar is read. Now give Airbnb the house's link below.").waitFor();
    await admin.reload();
    const listing = admin.locator('[data-listing="Bed by the window"]');
    await listing.waitFor();
    const bookedText = await listing.locator('[data-bookings="Bed by the window"]').innerText();
    const [{ n: here }] = await sql("SELECT count(*)::int AS n FROM whc.registrations g JOIN whc.retreats r ON r.id = g.retreat_id WHERE r.starts_on = $1 AND g.status = 'confirmed'", [T13]);
    assert(new RegExp(`${here + 1} of \\d+ taken`).test(bookedText) && (await listing.locator('[data-read="ok"]').count()) === 1, "the admin sees the Airbnb booking with its weekend: its place counts with the sign-ups");
    const [row] = await sql("SELECT b.starts_on::text AS s, b.ends_on::text AS e, (SELECT count(*)::int FROM whc.retreats r WHERE r.starts_on = b.starts_on) AS made FROM whc.airbnb_bookings b");
    assert(row.s === T13 && row.e === sunday(T13) && row.made === 1, "the booking is kept with its days only, and its weekend is made, as with a first sign-up");
    const adminMail = (await waitMail((m) => m.rcpt.includes("admin@example.com") && /^Airbnb booking: /.test(m.subject), "the admin hears of the Airbnb booking"))[0];
    assert(/Bed by the window on Airbnb is booked from Thursday/.test(adminMail.body), "the mail says which listing and from when to when");

    // the house's calendar for Airbnb: every night closed but the free Thursday, Friday and Saturday nights
    const houseLink = await listing.locator("input[readonly]").inputValue();
    assert(/\/api\/airbnb\/[A-Za-z0-9_-]{24}\.ics$/.test(houseLink), "each listing has the house's own calendar link, to give to Airbnb");
    const feed = await (await ctx()).request.get(`${BASE}${new URL(houseLink).pathname}`);
    const body = await feed.text();
    assert(feed.status() === 200 && /text\/calendar/.test(feed.headers()["content-type"] ?? "") && body.startsWith("BEGIN:VCALENDAR"), "Airbnb can read it: a calendar file");
    const runs = [...body.matchAll(/DTSTART;VALUE=DATE:(\d{8})\r\nDTEND;VALUE=DATE:(\d{8})/g)].map((m) => [m[1], m[2]]);
    const closedOn = (d) => runs.some(([a, b]) => icsDay(d) >= a && icsDay(d) < b);
    assert(!closedOn(T13) && !closedOn(plus(T13, 1)) && !closedOn(plus(T13, 2)), "its own booking's nights stay open on Airbnb");
    assert(closedOn(plus(T13, 3)) && closedOn(plus(T13, 4)) && closedOn(plus(T13, 6)), "Sunday to Wednesday is closed, every week");
    assert(!closedOn(T11) && !closedOn(plus(T11, 2)), "a weekend with room is open, Thursday to Saturday");
    assert((await (await ctx()).request.get(`${BASE}/api/airbnb/not-a-real-token-abcdef.ics`)).status() === 404, "a made-up calendar link finds nothing");

    // cancelled on Airbnb: the place is free again
    await fetch(airbnbLink, { method: "PUT", body: airbnbCal([]) });
    await admin.getByRole("button", { name: "Read Airbnb now" }).click();
    await admin.getByText("Airbnb's calendars are read.").waitFor();
    await admin.reload();
    await admin.locator('[data-listing="Bed by the window"]').getByText("No booking ahead.").waitFor();
    assert((await sql("SELECT count(*)::int AS n FROM whc.airbnb_bookings"))[0].n === 0, "a booking cancelled on Airbnb frees its place here");
    await admin.locator('[data-listing="Bed by the window"]').getByRole("button", { name: "Remove" }).click();
    await admin.getByText("No listing yet.").waitFor();
    assert(true, "the admin can remove a listing");
  }

  // ── 14. invitation: a retired instructor with Ines' invitation link is in at once
  const invited = await ctx();
  page = await invited.newPage();
  watch(page);
  await page.goto(`${BASE}/apply?code=${codes[0].toLowerCase()}`);
  assert((await page.locator('input[name="referral_code"]').inputValue()) === codes[0], "the invitation link brings its code along");
  await page.fill('input[name="full_name"]', "Lio Invited");
  await page.fill('input[name="email"]', `lio.${stamp}@example.com`);
  await page.check('input[name="whm_retired"]');
  await page.click('button:has-text("Apply to teach")');
  await page.getByText("Welcome to the house.").waitFor();
  await page.getByRole("link", { name: "Your profile" }).click();
  await page.waitForURL(/\/dashboard\/profile$/);
  assert(true, "a retired instructor with an invitation is in at once, straight to the profile");
  await waitMail((m) => m.rcpt.includes("admin@example.com") && m.subject === "New instructor, invited: Lio Invited", "the admin hears of it");
  await ins.goto(`${BASE}/dashboard`);
  await ins.getByText("Used").first().waitFor();
  assert(true, "the code shows as used in Ines' dashboard");
  await pub.goto(`${BASE}/`);
  {
    const say = async (href) => (await pub.locator(`main ul.comb a[href="${href}"]`).first().innerText()).replace(/\s+/g, " ").trim().toLowerCase();
    assert((await say("/apply")) === "hand-selected instructors teach where the method was born", "on the home page: hand-selected instructors, teach where the method was born");
    assert((await say("/instructors")) === "led by instructors", "and once only: the instructors hex says led by instructors");
  }
  await pub.goto(`${BASE}/instructors`);
  assert(!(await pub.getByText("Lio Invited").count()), "without a profile text, Lio is not on the instructors page yet");
  assert((await pub.locator("h1").innerText()).trim().toLowerCase() === "hand-selected instructors", "the page is called hand-selected instructors");
  assert((await pub.content()).includes("Every instructor of the house is hand-selected and trusted. Not everyone can teach here: only on recommendation or personally vetted."),
    "its first lines: hand-selected, trusted, only on recommendation or personally vetted");
  assert(/Not everyone can teach here: only on recommendation or personally vetted\./.test(await pub.locator('meta[name="description"]').getAttribute("content")), "and so says its description");
  assert(!/being chosen/i.test(await pub.locator("main").innerText()), "no 'being chosen': the page shows the instructors themselves");
  {
    const persons = await pub.locator('ul.comb a[href^="/instructors/"], ul.comb a[data-sheet="soon"]').count();
    assert(persons >= 3, "each instructor is a hex of their own that opens their profile; places for them until there are three");
  }
  await page.goto(`${BASE}/dashboard`);
  await page.getByText("Your profile is not on the website yet.").waitFor();
  await page.getByRole("link", { name: "Complete your profile" }).click();
  await page.fill('textarea[name="bio"]', "Lio taught the method for years by the sea in Valencia, slow and with the breath.");
  await page.click('button:has-text("Save profile")');
  await page.getByText("Saved. Your profile is live.").waitFor();
  await pub.goto(`${BASE}/instructors`);
  await pub.getByText("Lio Invited").first().waitFor();
  assert(true, "the dashboard asks for it; with a few lines Lio is on the instructors page");

  // ── 14b. a yoga teacher with an invitation: never leads, joins the team of a weekend a Wim Hof Method instructor leads
  const yogaCtx = await ctx({ ...devices["iPhone 15 Pro"] });
  const yoga = await yogaCtx.newPage();
  watch(yoga);
  await yoga.goto(`${BASE}/apply?code=${codes[1]}`);
  await yoga.fill('input[name="full_name"]', "Yara Yoga");
  await yoga.fill('input[name="email"]', `yara.${stamp}@example.com`);
  await yoga.check('input[name="yoga_teacher"]');
  await yoga.click('button:has-text("Apply to teach")');
  await yoga.getByText("Welcome to the house.").waitFor();
  await yoga.goto(`${BASE}/dashboard`);
  await yoga.getByRole("heading", { name: "Weekends to join" }).waitFor();
  assert(!(await yoga.getByRole("heading", { name: "Weekends to lead" }).count()), "a yoga teacher is offered weekends to join, never to lead");
  const toJoin = yoga.locator("section", { hasText: "Weekends to join" }).locator("article", { hasText: formatWeekend(T5) });
  assert(/led by Ines Example/.test(await toJoin.innerText()), "the weekend Ines leads shows, with her name");
  await shot(yoga, "14b-dashboard-to-join");
  await toJoin.getByRole("button", { name: /^Join the team/ }).click();
  await yoga.waitForURL(new RegExp(`/dashboard\\?joined=${T5}#mine$`));
  await yoga.getByText(`You are in the team of ${formatWeekend(T5)}.`).waitFor();
  assert(true, "one click: Yara teaches in Ines' team");

  // ── 15a. a sign-in link from the admin, to send from the admin's own mail
  await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(PART_B)}`);
  await admin.getByRole("button", { name: "Sign-in link" }).click();
  const sendLink = admin.getByRole("link", { name: "Send the link ↗" });
  await sendLink.waitFor();
  const handLink = (await admin.locator("span.select-all").textContent()).trim();
  const mailto = decodeURIComponent((await sendLink.getAttribute("href")) ?? "");
  assert(mailto.startsWith(`mailto:${PART_B}?`) && mailto.includes(handLink), "the admin makes a sign-in link, written into a mail to the guest");
  const linkDevice = await ctx();
  const lp = await linkDevice.newPage();
  await lp.goto(handLink);
  await lp.waitForURL(/\/me$/);
  assert(true, "the link signs the guest in on another device");
  await linkDevice.close();

  // ── 15. passwords: the admin makes one for a guest, the guest changes it
  await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(PART_B)}`);
  await admin.getByRole("button", { name: "New password" }).click();
  const fresh = (await admin.locator("span.select-all").textContent()).trim();
  assert(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(fresh), "the admin makes a password for a guest");
  await b.p.goto(`${BASE}/me`);
  assert(/\/login/.test(b.p.url()), "the reset ends the guest's old login");
  const bp = await signIn(b.c, PART_B, fresh, "/me");
  await bp.waitForURL(/\/me$/);
  assert(true, "the guest signs in with the new password");
  await bp.fill('input[name="current"]', fresh);
  await bp.fill('input[name="next"]', "a-new-password-2");
  await bp.click('button:has-text("Change password")');
  await bp.getByText("Your new password is set.").waitFor();
  await bp.goto(`${BASE}/me`);
  assert(/\/me$/.test(bp.url()), "after changing the password this device stays signed in");
  const otherDevice = await ctx();
  const od = await otherDevice.newPage();
  await od.goto(`${BASE}/login`);
  const of = await passwordForm(od, PART_B);
  await of.locator('input[name="password"]').fill(fresh);
  await of.locator('button[type="submit"]:not([name="via"])').click();
  await od.getByText("E-mail or password is not right.").waitFor();
  assert(true, "the old password no longer works");
  const linkMail = await ctx();
  const lm = await linkMail.newPage();
  await lm.goto(`${BASE}/login`);
  await lm.locator('main input[name="email"]').fill(PART_A);
  await lm.locator("main form").getByRole("button", { name: "Continue" }).click();
  await lm.getByText(`Welcome back. The link to sign in is on its way to ${PART_A}. It works for 7 days.`).waitFor();
  assert(!(await lm.locator('main input[name="password"]').count()), "one door: a known address without a password gets its link, and is not signed in here");
  const sent = (await waitMail((m) => m.rcpt.includes(PART_A) && /^Your sign-in link/.test(m.subject), "E-mail me a link: the link comes by mail"))[0];
  await lm.goto(linkIn(sent.body));
  await lm.waitForURL(/\/me$/);
  assert(true, "and signs the guest in, no password");

  // a participant without a password sets one on the device she applied on, then signs in anywhere
  const carla = `carla.${stamp}@example.com`;
  const c1 = await signUp(carla, "Carla Example", { from: `${BASE}/retreats/weekend-${T11}` });
  await c1.p.getByText(/Your place is held|We will write to you/i).first().waitFor();
  await c1.p.locator('#join input[name="next"]').fill("carla-own-password");
  await c1.p.locator("#join").getByRole("button", { name: "Create account" }).click();
  await c1.p.getByText("Your account is ready.").waitFor();
  assert(true, "she makes her account right there, under the confirmation");
  await c1.p.reload();
  assert(!(await c1.p.locator("#join").getByRole("heading", { name: "Create your account" }).count()), "once it has a password, the step is gone");
  await c1.p.goto(`${BASE}/me`);
  await c1.p.locator('input[name="current"]').waitFor();
  const c2 = await signIn(await ctx(), carla, "carla-own-password", "/me");
  assert(/\/me$/.test(c2.url()), "with it she signs in on another device; the next change asks for it");

  // ── 15b. removal on request: the admin removes a guest; her login ends, she is listed no more
  await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(carla)}`);
  await admin.getByRole("button", { name: "Remove on request" }).click();
  await admin.getByText(`Removed ${carla}. Copies in the daily backups go after 30 days.`).waitFor();
  assert(true, "the admin removes a guest on request, after a confirm");
  await c2.goto(`${BASE}/me`);
  assert(/\/login/.test(c2.url()), "her login ends with the account");
  await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(carla)}`);
  assert(!(await admin.getByRole("button", { name: "Remove on request" }).count()), "and she is not listed any more");

  // ── 15c. one door (Paul): name, e-mail and the newsletter; a new address gets its account at once
  {
    const dora = `dora.${stamp}@example.com`;
    const dp = await (await ctx()).newPage();
    await dp.goto(`${BASE}/login`);
    assert(!(await dp.getByText(/Sign in with a password|On the device you applied on|set a password there/).count()), "one door: no password option, no sentence about devices");
    await dp.locator('main input[name="full_name"]').fill("Dora Example");
    await dp.locator('main input[name="email"]').fill(dora);
    await dp.locator('main input[name="newsletter"]').check();
    await dp.locator("main form").getByRole("button", { name: "Continue" }).click();
    await dp.waitForURL(/\/me$/);
    const [row] = await sql("SELECT full_name, role, newsletter_at FROM whc.users WHERE email = $1", [dora]);
    assert(row && row.full_name === "Dora Example" && row.role === "participant" && row.newsletter_at, "a new address: the account opens at once and this device is signed in; the newsletter tick is kept");
    assert(await dp.locator('input[name="newsletter"]').isChecked(), "her account shows the newsletter ticked");
    await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(dora)}`);
    await admin.locator("details summary", { hasText: "Newsletter" }).click();
    assert((await admin.getByLabel("Newsletter addresses").inputValue()).includes(dora), "the admin has every newsletter address, ready to copy");
    await dp.locator('input[name="newsletter"]').uncheck();
    await dp.locator('form:has(input[name="newsletter"])').getByRole("button", { name: "Save" }).click();
    let off = false;
    for (let i = 0; i < 40 && !off; i++) {
      off = !(await sql("SELECT newsletter_at FROM whc.users WHERE email = $1", [dora]))[0].newsletter_at;
      if (!off) await new Promise((r) => setTimeout(r, 250));
    }
    assert(off, "and she takes it back in her account, any time");
    const twice = await (await ctx()).newPage();
    await twice.goto(`${BASE}/login`);
    await twice.locator('main input[name="full_name"]').fill("Someone Else");
    await twice.locator('main input[name="email"]').fill(dora.toUpperCase());
    await twice.locator("main form").getByRole("button", { name: "Continue" }).click();
    await twice.getByText(`Welcome back. The link to sign in is on its way to ${dora}. It works for 7 days.`).waitFor();
    const [{ n }] = await sql("SELECT count(*)::int AS n FROM whc.users WHERE email = $1", [dora]);
    const [{ full_name: kept }] = await sql("SELECT full_name FROM whc.users WHERE email = $1", [dora]);
    assert(n === 1 && kept === "Dora Example" && /\/login/.test(twice.url()), "the same address again: recognised, no second account, no sign-in on the address alone");
  }
  await admin.goto(`${BASE}/admin/people?q=${encodeURIComponent(PART_A)}`);
  await admin.getByRole("button", { name: "Remove on request" }).click();
  await admin.getByText(/has paid for .*A paid place stays on record for the books, so the account stays\./).waitFor();
  assert(true, "a guest who has paid stays: the books need the place");

  // ── 16. the morning mail: the daily run writes the admin one summary of the day, and only one
  {
    // the note for arrival: written once, mailed a week before each weekend by the daily run
    await admin.goto(`${BASE}/admin/weekends`);
    const arrival = admin.locator("form", { has: admin.getByText("For arrival", { exact: true }) });
    await arrival.locator('textarea[name="note"]').fill("Ul. Przykładowa 1, Karpacz.\nArrive on Thursday from 15:00.");
    await arrival.getByRole("button", { name: "Save" }).click();
    await arrival.getByText("Saved. Everyone with a place gets it 7 days before their weekend.").waitFor();
    const after = admin.locator("form", { has: admin.getByText("The day after", { exact: true }) });
    await after.locator('textarea[name="note"]').fill("Thank you for coming. How was your weekend?");
    await after.getByRole("button", { name: "Save" }).click();
    await after.getByText("Saved. Everyone who had a place gets it the day after their weekend.").waitFor();
    await admin.reload();
    assert((await admin.locator('textarea[name="note"]').first().inputValue()).startsWith("Ul. Przykładowa 1") && (await admin.locator('textarea[name="note"]').nth(1).inputValue()).startsWith("Thank you for coming."), "the admin writes the notes for arrival and the day after once; they stay");
    await a.p.goto(`${BASE}/me`);
    await a.p.getByText("For your arrival").first().click();
    await a.p.getByText("Arrive on Thursday from 15:00.").first().waitFor();
    assert(true, "and whoever has a place reads it in their weekends, with or without the e-mail");
  }
  {
    const run = async () => (await (await ctx()).request.get(`${BASE}/api/cron`)).json();
    const first = await run();
    assert(typeof first.arrivals === "number", "the daily run writes the arrival notes");
    const digest = (await waitMail((m) => m.rcpt.includes("admin@example.com") && /^The house: \d+ new sign-ups/.test(m.subject), "the admin's morning mail"))[0];
    assert(first.digests === 1 && /New \(\d+\):/.test(digest.body) && (await run()).digests === 0, "the daily run mails the admin who signed up, once a day");
  }

  // ── 17. the first-admin setup at /admin is closed once there is an admin
  {
    const out = await (await ctx()).newPage();
    await out.goto(`${BASE}/admin`);
    await out.waitForURL(/\/login/);
    assert((await out.getByText("Set up the house").count()) === 0, "/admin asks a signed-out visitor to sign in: no setup once the house has its admin");
    for (const path of ["/admin/people", "/admin/registrations", "/admin/applications"]) {
      const r = await out.request.get(`${BASE}${path}`, { maxRedirects: 0 });
      assert(r.status() >= 300 && r.status() < 400 && /\/login/.test(r.headers().location ?? ""), `${path} sends a signed-out visitor to sign in`);
    }
  }
  assert((await (await ctx()).request.get(`${BASE}/setup`)).status() === 404, "there is no /setup: the setup lives at /admin");

  if (errors.length) throw new Error(`page errors: ${errors.join(" | ")}`);
  console.log(`\nall ${step} steps passed`);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
