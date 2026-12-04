/**
 * End-to-end: help build the center. Idea → support through Stripe → a place on the house →
 * payment arrives (signed webhook) → the admin accepts the text → it appears on the house.
 * Needs: local Supabase (npm run db:reset), node e2e/stripe-mock.cjs, and the app on :3000 with
 *   MAIL_OUTBOX_DIR=.mail-outbox STRIPE_SECRET_KEY=sk_test_mock STRIPE_WEBHOOK_SECRET=whsec_test
 *   STRIPE_API_BASE=http://127.0.0.1:12111
 *   node e2e/build.cjs
 */
const { chromium, devices } = require("playwright");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MOCK = process.env.STRIPE_MOCK_URL ?? "http://127.0.0.1:12111";
const SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_test";
const OUTBOX = path.resolve(__dirname, "..", ".mail-outbox");
const SHOTS = path.resolve(__dirname, "screenshots");
const stamp = Date.now().toString(36);
const IDEA_FROM = `eve.${stamp}@example.com`;
const BUYER = `ada.${stamp}@example.com`;
const PAYER = `sam.${stamp}@example.com`;
const TEXT = `ADA & BO ${stamp.slice(-4).toUpperCase()}`;

let step = 0;
const ok = (label) => console.log(`ok ${++step}  ${label}`);
function assert(cond, label) {
  if (!cond) throw new Error(`FAIL: ${label}`);
  ok(label);
}

function mails(to, since) {
  if (!fs.existsSync(OUTBOX)) return [];
  return fs
    .readdirSync(OUTBOX)
    .filter((f) => Number(f.split("-")[0]) >= since)
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(OUTBOX, f), "utf8")))
    .filter((m) => m.to.includes(to));
}
async function waitMail(to, since, match = () => true) {
  for (let i = 0; i < 40; i++) {
    const found = mails(to, since).filter(match);
    if (found.length) return found[found.length - 1];
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no mail to ${to}`);
}

async function sessions() {
  return (await fetch(`${MOCK}/sessions`)).json();
}

/** What Stripe would send: the event, signed with the webhook secret. */
async function webhook(type, session, { secret = SECRET, t = Math.floor(Date.now() / 1000) } = {}) {
  const payload = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, type, data: { object: session } });
  const sig = crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  return fetch(`${BASE}/api/stripe/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Stripe-Signature": `t=${t},v1=${sig}` },
    body: payload,
  });
}

async function signIn(context, email, next = "/account") {
  const page = await context.newPage();
  const since = Date.now();
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`);
  await page.fill('input[name="email"]', email);
  await page.click('button[type="submit"]');
  await page.getByText("Check your inbox").waitFor();
  const mail = await waitMail(email, since, (m) => m.subject === "Your sign-in link");
  await page.goto(mail.cta.url);
  return page;
}

async function shot(page, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((e) => e.setAttribute("data-shown", "")));
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}

const placesLeft = async (page, label) =>
  Number((await page.locator(".spot", { hasText: label }).locator(".meta").textContent()).match(/^(\d+) of/)?.[1] ?? -1);

(async () => {
  const browser = await chromium.launch();
  const ctx = (opts = {}) => browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...opts });
  const errors = [];
  const watch = (page) => page.on("pageerror", (e) => errors.push(e.message));

  // ── the way in: the home page has the third door
  const visitor = await ctx();
  let page = await visitor.newPage();
  watch(page);
  await page.goto(BASE);
  const hero = page.locator("section").first();
  assert((await hero.getByRole("link").allTextContents()).join("|") === "Join a Retreat|Apply to Teach|Help Build the Center",
    "the home page offers Join a Retreat, Apply to Teach and Help Build the Center");
  await hero.getByRole("link", { name: "Help Build the Center" }).click();
  await page.waitForURL(`${BASE}/build`);
  assert(await page.getByRole("heading", { level: 1, name: "Build it with us." }).isVisible(), "Help build the center opens");

  // ── 01 an idea
  let since = Date.now();
  await page.fill('textarea[name="idea"]', "Too short");
  await page.fill('#idea input[name="full_name"]', "Eve Idea");
  await page.fill('#idea input[name="email"]', IDEA_FROM);
  await page.getByRole("button", { name: "Send the idea" }).click();
  assert(await page.locator('textarea[name="idea"]:invalid').count() === 1, "an idea needs a few words");
  await page.fill('textarea[name="idea"]', "A sauna by the ice bath, and a quiet room for breathing at dawn.");
  await page.getByRole("button", { name: "Send the idea" }).click();
  await page.locator("#idea").getByText("Your idea is with us.").waitFor();
  ok("an idea is sent");
  const ideaMail = await waitMail("admin@example.com", since, (m) => m.subject.startsWith("An idea for the house"));
  assert(ideaMail.text.includes("A sauna by the ice bath"), "the admin gets the idea by e-mail");

  // ── 02 support through Stripe
  since = Date.now();
  let before = (await sessions()).length;
  await page.locator("#support label.chip", { hasText: /^€50$/ }).click();
  assert(await page.getByRole("button", { name: "Support with €50 →" }).isVisible(), "the button names the chosen amount");
  await page.locator("#support label.chip", { hasText: "Other" }).click();
  await page.fill('input[name="custom"]', "3");
  await page.getByRole("button", { name: /Support/ }).click();
  await page.getByText("Support starts at €5.").waitFor();
  ok("support starts at €5");
  await page.fill('input[name="custom"]', "75");
  await page.getByRole("button", { name: "Support with €75 →" }).click();
  await page.waitForURL(/\/build\/thanks\?for=support/);
  assert(await page.getByRole("heading", { name: "Thank you." }).isVisible(), "support goes through Stripe Checkout and back to a thank-you page");
  let all = await sessions();
  const supportSession = all[all.length - 1];
  assert(all.length === before + 1 && supportSession.params["line_items[0][price_data][unit_amount]"] === "7500"
    && supportSession.params["metadata[kind]"] === "support" && supportSession.params["line_items[0][price_data][currency]"] === "eur",
    "Stripe is asked for €75 in euros, marked as support");

  const paidSupport = { id: supportSession.id, amount_total: 7500, currency: "eur", payment_status: "paid", metadata: { kind: "support" },
    customer_details: { email: PAYER, name: "Sam Payer" } };
  assert((await webhook("checkout.session.completed", paidSupport, { secret: "whsec_wrong" })).status === 400, "a webhook with a wrong signature is refused");
  assert((await webhook("checkout.session.completed", paidSupport, { t: Math.floor(Date.now() / 1000) - 3600 })).status === 400, "an old webhook cannot be replayed");
  assert((await webhook("checkout.session.completed", paidSupport)).status === 200, "the paid support is accepted");
  await waitMail(PAYER, since, (m) => m.subject.startsWith("Thank you"));
  ok("the supporter gets a thank-you e-mail");
  await waitMail("admin@example.com", since, (m) => m.subject.startsWith("Support · €75"));
  ok("the admin hears about it");
  await webhook("checkout.session.completed", paidSupport);
  await new Promise((r) => setTimeout(r, 800));
  assert(mails(PAYER, since).length === 1, "the same payment told twice is recorded once");

  // ── 03 a place on the house
  page = await visitor.newPage();
  watch(page);
  await page.goto(`${BASE}/build#place`);
  const doorBefore = await placesLeft(page, "The door");
  assert(doorBefore === 8, `the door has eight places${doorBefore === 8 ? "" : ` (saw ${doorBefore})`}`);
  await page.locator(".spot", { hasText: "The door" }).click();
  await page.fill('input[name="inscription"]', TEXT.toLowerCase());
  assert((await page.locator(".plaque-text").textContent()) === TEXT.toLowerCase() && (await page.locator(".plaque-text").evaluate((e) => getComputedStyle(e).textTransform)) === "uppercase",
    "the wooden plaque shows the text as it is typed");
  await page.fill('#place input[name="full_name"]', "Ada Lovelace");
  await page.fill('#place input[name="email"]', BUYER);
  await page.getByRole("button", { name: "Secure my place · €1,000 →" }).click();
  // the browser asks for the confirmation first
  assert(await page.locator('input[name="review"]:invalid').count() === 1, "the buyer confirms the text is read first");
  await page.locator("#place label.check").click();
  since = Date.now();
  before = (await sessions()).length;
  await page.getByRole("button", { name: "Secure my place · €1,000 →" }).click();
  await page.waitForURL(/\/build\/thanks\?for=plaque/);
  assert(await page.getByRole("heading", { name: "Your place is yours." }).isVisible(), "the buyer pays on Stripe and comes back");
  all = await sessions();
  const placeSession = all[all.length - 1];
  const plaqueId = placeSession.params["metadata[plaque_id]"];
  const expires = Number(placeSession.params.expires_at) - Date.now() / 1000;
  assert(all.length === before + 1 && placeSession.params["line_items[0][price_data][unit_amount]"] === "100000" && plaqueId
    && placeSession.params.customer_email === BUYER && expires > 29 * 60 && expires < 32 * 60,
    "Stripe is asked for €1,000 for this plaque, closing after about 30 minutes");

  await page.goto(`${BASE}/build#place`);
  assert((await placesLeft(page, "The door")) === doorBefore - 1, "the place is held while the buyer pays");

  // a second buyer gives up: the checkout runs out and the place comes back
  await page.locator(".spot", { hasText: "The door" }).click();
  await page.fill('input[name="inscription"]', "Never paid");
  await page.fill('#place input[name="full_name"]', "Cy Later");
  await page.fill('#place input[name="email"]', `cy.${stamp}@example.com`);
  await page.locator("#place label.check").click();
  await page.getByRole("button", { name: /Secure my place/ }).click();
  await page.waitForURL(/\/build\/thanks\?for=plaque/);
  all = await sessions();
  const lapsed = all[all.length - 1];
  await page.goto(`${BASE}/build#place`);
  assert((await placesLeft(page, "The door")) === doorBefore - 2, "two places are held");
  assert((await webhook("checkout.session.expired", { id: lapsed.id, amount_total: 100000, currency: "eur", payment_status: "unpaid",
    metadata: { kind: "plaque", plaque_id: lapsed.params["metadata[plaque_id]"] } })).status === 200, "Stripe reports the unfinished checkout");
  await page.reload(); // the same URL with #place would only scroll
  assert((await placesLeft(page, "The door")) === doorBefore - 1, "the unfinished checkout gives its place back");

  // the payment for the first place arrives
  const paidPlace = { id: placeSession.id, amount_total: 100000, currency: "eur", payment_status: "paid", client_reference_id: plaqueId,
    metadata: { kind: "plaque", plaque_id: plaqueId }, customer_details: { email: BUYER, name: "Ada Lovelace" } };
  assert((await webhook("checkout.session.completed", paidPlace)).status === 200, "the payment for the place arrives");
  const buyerMail = await waitMail(BUYER, since, (m) => m.subject.startsWith("Your place on the house"));
  assert(buyerMail.text.includes(TEXT.toLowerCase()) && buyerMail.text.includes("the door"), "the buyer gets a confirmation with the text and the spot");
  await waitMail("admin@example.com", since, (m) => m.subject.startsWith("A place on the house · The door"));
  ok("the admin is told a text waits for review");

  // ── the admin reviews
  const adminCtx = await ctx();
  const admin = await signIn(adminCtx, "admin@example.com", "/admin/build");
  watch(admin);
  await admin.goto(`${BASE}/admin/build`);
  const row = admin.locator("article", { hasText: BUYER });
  assert(await row.getByText("To review", { exact: true }).isVisible(), "the paid place waits for review");
  since = Date.now();
  await row.locator('input[name="inscription"]').fill(TEXT);
  await row.locator('select[name="status"]').selectOption("approved");
  await row.getByRole("button", { name: "Save" }).click();
  await row.getByText("Saved.").waitFor();
  const accepted = await waitMail(BUYER, since, (m) => m.subject.startsWith("Your text is accepted"));
  assert(accepted.text.includes(TEXT), "accepting the text tells the buyer");
  await admin.goto(`${BASE}/admin/build`);
  assert(await admin.locator("article", { hasText: IDEA_FROM }).getByText("A sauna by the ice bath").isVisible()
    && await admin.locator("tr", { hasText: PAYER }).getByText("Sam Payer").isVisible(),
    "the admin sees the idea and the support");
  await shot(admin, "admin-build");

  // the spot is complete when the admin says so
  const spot = admin.locator("form", { has: admin.locator('input[name="key"][value="door"]') });
  await spot.locator('input[name="places"]').fill("1");
  await spot.getByRole("button", { name: "Save" }).click();
  await spot.getByText("Saved.").waitFor();

  page = await visitor.newPage();
  watch(page);
  await page.goto(`${BASE}/build#place`);
  assert(await page.locator(".spot", { hasText: "The door" }).getByText("Complete").isVisible()
    && await page.locator('input[name="spot"][value="door"]').isDisabled(), "a complete spot cannot be chosen");
  assert(await page.getByText("On the house", { exact: true }).isVisible() && await page.getByText(TEXT).isVisible(),
    "the accepted text appears on the page, without the buyer's name");
  assert(!(await page.content()).includes("Ada Lovelace") && !(await page.content()).includes(BUYER), "names and e-mails stay private");
  await shot(page, "build-desktop");

  // reset the spot for the next run
  await spot.locator('input[name="places"]').fill("8");
  await spot.getByRole("button", { name: "Save" }).click();
  await spot.getByText("Saved.").waitFor();

  // ── on a phone
  const phone = await browser.newContext({ ...devices["iPhone 15 Pro"], reducedMotion: "reduce" });
  page = await phone.newPage();
  watch(page);
  for (const p of ["/", "/build", "/build/thanks?for=plaque"]) {
    await page.goto(`${BASE}${p}`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!wide, `${p} fits the phone`);
  }
  await page.goto(`${BASE}/build`);
  await shot(page, "build-iphone");

  assert(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  await browser.close();
  console.log(`\nall ${step} steps passed`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
