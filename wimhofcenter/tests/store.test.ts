/**
 * The store: compare-and-swap writes keep every change, even when many arrive at once.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { folderStore, readDoc, transactDoc, setDriver } from "../src/lib/db/store.ts";
import * as R from "../src/lib/db/rules.ts";
import type { Db } from "../src/lib/db/types.ts";

async function freshStore() {
  const dir = await mkdtemp(path.join(tmpdir(), "whc-store-"));
  const driver = folderStore(dir);
  setDriver(driver);
  return driver;
}

test("a write against an old version is refused", async () => {
  const d = await freshStore();
  assert.equal(await d.write("doc", "1", null), true);
  assert.equal(await d.write("doc", "x", null), false); // exists already
  const v1 = (await d.read("doc"))!;
  assert.equal(await d.write("doc", "2", v1.etag), true);
  assert.equal(await d.write("doc", "3", v1.etag), false); // someone wrote in between
  assert.equal((await d.read("doc"))!.text, "2");
});

test("forty changes at once: none is lost", async () => {
  await freshStore();
  await Promise.all(
    Array.from({ length: 40 }, () =>
      transactDoc("counter", () => ({ n: 0 }), async (doc: { n: number }) => {
        await new Promise((r) => setTimeout(r, Math.random() * 5));
        doc.n += 1;
      }),
    ),
  );
  assert.equal((await readDoc("counter", () => ({ n: -1 }))).n, 40);
});

test("the last seat goes to one person only", async () => {
  await freshStore();
  const NOW = "2027-03-01T10:00:00.000Z";
  // a house with one public retreat of 3 places
  const setup = await transactDoc("db", () => R.emptyDb(NOW), (db: Db) => {
    const admin = R.setupAdmin(db, { email: "p@example.com", password: "h", full_name: "P" }, NOW);
    const a = R.submitApplication(
      db,
      { full_name: "Anna", email: "a@example.com", country: "PL", cert_level: 2, certificate_path: "c", years_experience: 1, sessions_led: 1, video_url: "https://x.y/z", motivation: "m", referral_code: null, phone: null, website: null, instagram: null, bio: null, photo_path: null },
      { passwordHash: "h" },
      NOW,
    );
    const { userId } = R.approveApplication(db, a.application!.id, admin.id, NOW);
    const { retreat } = R.saveRetreat(db, userId, null, { title: "Ice", summary: null, description: "d", program: null }, { starts_on: "2027-04-01", duration_days: 2, capacity: 3, price_cents: 100 }, "pending", "2027-03-01", NOW);
    R.approveRetreat(db, retreat.id, NOW);
    const guests = Array.from({ length: 12 }, (_, i) => R.createUser(db, { email: `g${i}@example.com`, password: "h" }, NOW).id);
    return { retreatId: retreat.id, guests };
  });

  const results = await Promise.all(
    setup.guests.map((g) =>
      transactDoc("db", () => R.emptyDb(NOW), (db: Db) =>
        R.register(db, g, setup.retreatId, { full_name: "Guest Person", phone: "+48 600 000", health: true, waiver: true }, "2027-03-01", NOW).status,
      ),
    ),
  );
  assert.equal(results.filter((s) => s === "confirmed").length, 3);
  assert.equal(results.filter((s) => s === "waitlisted").length, 9);
  const db = await readDoc("db", () => R.emptyDb(NOW));
  assert.equal(R.seatsTaken(db, setup.retreatId), 3);
  assert.equal(db.registrations.length, 12);
});

test("a rule that says no stores nothing", async () => {
  await freshStore();
  await transactDoc("db", () => R.emptyDb(), () => undefined);
  await assert.rejects(
    transactDoc("db", () => R.emptyDb(), (db: Db) => {
      R.createUser(db, { email: "x@example.com", password: "h" }, "2027-01-01");
      throw new R.RuleError("no");
    }),
    /no/,
  );
  assert.equal((await readDoc("db", () => R.emptyDb())).users.length, 0);
});

test("files are kept with their type", async () => {
  const d = await freshStore();
  await d.putFile("media/u1/p.jpg", new Uint8Array([1, 2, 3]), "image/jpeg");
  await d.copyFile("media/u1/p.jpg", "media/u2/p.jpg");
  const f = (await d.getFile("media/u2/p.jpg"))!;
  assert.equal(f.contentType, "image/jpeg");
  assert.equal(f.size, 3);
  await assert.rejects(d.putFile("../escape", new Uint8Array([1]), "text/plain"), /bad path/);
});
