/**
 * End-to-end: the database goes down while people sign up. Nobody is lost: a weekend application,
 * an instructor application and a message are kept in the file store, each person reads that we have
 * it, and once the database is back the daily run enters them with their e-mails; or the admin, with
 * one click.
 * Needs what e2e/flow.cjs needs (a freshly seeded local database, the mail sink, the app on :3000),
 * and the right to stop and start that database:
 *   node e2e/outage.cjs      (PG_STOP / PG_START override "pg_ctlcluster 16 main stop|start")
 */
const { chromium, devices } = require("playwright");
const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SINK = process.env.SMTP_SINK_URL ?? "http://127.0.0.1:2526";
const PG_STOP = process.env.PG_STOP ?? "pg_ctlcluster 16 main stop";
const PG_START = process.env.PG_START ?? "pg_ctlcluster 16 main start";
const env = fs.readFileSync(path.resolve(__dirname, "../.env.local"), "utf8");
const setting = (key) => process.env[key] ?? (env.match(new RegExp(`^${key}=(.+)$`, "m")) ?? [])[1];
const KEPT = path.resolve(__dirname, "..", setting("STORE_DIR") ?? ".data-e2e", "backups");
const stamp = Date.now().toString(36);

let step = 0;
function assert(cond, label) {
  if (!cond) throw new Error(`FAIL: ${label}`);
  console.log(`ok ${++step}  ${label}`);
}

const plus = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const tomorrow = plus(new Date().toISOString().slice(0, 10), 1);
/** a Thursday far enough ahead to be open in the seed */
const THURSDAY = plus(plus(tomorrow, (4 - new Date(`${tomorrow}T00:00:00Z`).getUTCDay() + 7) % 7), 15 * 7);

const kept = () => (fs.existsSync(KEPT) ? fs.readdirSync(KEPT).filter((n) => n.startsWith("inbox-")) : []);

async function sql(text, values = []) {
  const { Client } = require("pg");
  const c = new Client({ connectionString: setting("DATABASE_URL") });
  await c.connect();
  try {
    return (await c.query(text, values)).rows;
  } finally {
    await c.end();
  }
}

async function until(check, label, tries = 80) {
  for (let i = 0; i < tries; i++) {
    if (await check().catch(() => false)) return assert(true, label);
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`FAIL: ${label}`);
}

const mails = async () => (await (await fetch(`${SINK}/messages`)).json());

function stopDb() {
  execSync(PG_STOP, { stdio: "ignore" });
}
async function startDb() {
  execSync(PG_START, { stdio: "ignore" });
  await until(() => sql("SELECT 1").then(() => true), "the database is back");
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = async (opts = {}) => {
    const p = await (await browser.newContext(opts)).newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    return p;
  };
  const before = kept().length;

  // the admin signs in while all is well
  const admin = await page();
  await admin.goto(`${BASE}/login?next=/admin`);
  await admin.getByText("Sign in with a password").click();
  await admin.locator("details form input[name=email]").fill("admin@example.com");
  await admin.locator("details form input[name=password]").fill("demo-password");
  await admin.locator("details form button[type=submit]").click();
  await admin.waitForURL((u) => u.pathname.startsWith("/admin"));
  assert(!(await admin.getByText("Kept during an outage").count()), "nothing kept: the admin sees no such notice");

  // three people have the pages open
  const guest = await page(devices["iPhone 15 Pro"]);
  await guest.goto(`${BASE}/retreats/weekend-${THURSDAY}`);
  await guest.getByRole("button", { name: "Apply free" }).first().waitFor();
  const teacher = await page();
  await teacher.goto(`${BASE}/apply`);
  const asker = await page(devices["iPhone 15 Pro"]);
  await asker.goto(`${BASE}/contact`);

  // ── the database goes down
  stopDb();
  try {
    const G = `gina.${stamp}@example.com`;
    await guest.fill('input[name="full_name"]', "Gina Outage");
    await guest.fill('input[name="email"]', G);
    await guest.getByRole("button", { name: "Apply free" }).first().click();
    await guest.getByText("We have your application.").waitFor({ timeout: 40_000 });
    assert(await guest.getByText(G).count(), "weekend: the person reads that we have it, and where the e-mail goes");

    await teacher.fill('input[name="full_name"]', "Theo Outage");
    await teacher.fill('input[name="email"]', `theo.${stamp}@example.com`);
    await teacher.check('input[name="whm_certified"]');
    await teacher.getByText("Add your profile link or an invitation code").click();
    await teacher.fill('input[name="profile_url"]', "instructors.example.com/theo");
    await teacher.click('button:has-text("Apply to teach")');
    await teacher.getByText("Our system is catching its breath").waitFor({ timeout: 40_000 });
    assert(true, "instructor: application received, the e-mail comes later");

    await asker.fill('input[name="full_name"]', "Olga Outage");
    await asker.fill('input[name="email"]', `olga.${stamp}@example.com`);
    await asker.fill('textarea[name="message"]', "Is there a sauna?");
    await asker.getByRole("button", { name: "Send" }).click();
    await asker.getByText("Thank you. Your message is with us.").waitFor({ timeout: 40_000 });
    assert(true, "contact: the message is with us");

    assert(kept().length === before + 3, "all three are kept in the file store");
    const one = JSON.parse(fs.readFileSync(path.join(KEPT, kept().sort().at(-3)), "utf8"));
    assert(one.kind === "weekend" && one.fields.thursday === THURSDAY && one.fields.email === G, "with what was asked: the weekend, the name, the e-mail");
  } finally {
    await startDb();
  }

  // ── the daily run enters them, through the same rules, with the same e-mails
  const run = await (await fetch(`${BASE}/api/cron`, { headers: setting("CRON_SECRET") ? { authorization: `Bearer ${setting("CRON_SECRET")}` } : {} })).json();
  assert(run.ok && run.rescued === 3, `the daily run enters them (${JSON.stringify(run)})`);
  assert(kept().length === before, "and the file store is empty again");
  const [reg] = await sql(
    "SELECT g.status FROM whc.registrations g JOIN whc.retreats r ON r.id = g.retreat_id WHERE r.starts_on = $1 AND g.email = $2",
    [THURSDAY, `gina.${stamp}@example.com`],
  );
  assert(reg && reg.status === "confirmed", "Gina has her place on that weekend");
  assert((await sql("SELECT 1 FROM whc.applications WHERE email = $1", [`theo.${stamp}@example.com`])).length === 1, "Theo's application waits for the admin");
  assert((await sql("SELECT 1 FROM whc.messages WHERE email = $1", [`olga.${stamp}@example.com`])).length === 1, "Olga's message is in the admin");
  await until(
    async () => (await mails()).some((m) => m.rcpt.includes(`gina.${stamp}@example.com`)),
    "Gina gets the e-mail about her place",
  );
  await until(async () => (await mails()).some((m) => m.subject === "Instructor application: Theo Outage"), "the admin hears of Theo");

  // ── a second outage: the admin enters it with one click
  const late = await page(devices["iPhone 15 Pro"]);
  await late.goto(`${BASE}/contact`);
  stopDb();
  try {
    await late.fill('input[name="full_name"]', "Paula Outage");
    await late.fill('input[name="email"]', `paula.${stamp}@example.com`);
    await late.fill('textarea[name="message"]', "Can I come earlier?");
    await late.getByRole("button", { name: "Send" }).click();
    await late.getByText("Thank you. Your message is with us.").waitFor({ timeout: 40_000 });
  } finally {
    await startDb();
  }
  await admin.goto(`${BASE}/admin`);
  const notice = admin.locator("section", { hasText: "Kept during an outage" });
  await notice.waitFor();
  assert(await notice.getByText("Paula Outage").count(), "the admin sees what waits, by name");
  await notice.getByRole("button", { name: "Enter them now" }).click();
  await until(async () => !(await admin.getByText("Kept during an outage").count()), "one click enters it; the notice is gone");
  assert((await sql("SELECT 1 FROM whc.messages WHERE email = $1", [`paula.${stamp}@example.com`])).length === 1, "Paula's message is in the admin");
  assert(kept().length === before, "nothing waits any more");

  assert(errors.length === 0, `no script errors in the pages${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  await browser.close();
  console.log(`\nall ${step} steps passed`);
})().catch((error) => {
  console.error(error);
  try {
    execSync(PG_START, { stdio: "ignore" });
  } catch {}
  process.exit(1);
});
