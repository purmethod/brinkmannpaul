/**
 * The file store (a folder here, the private Blob store on Vercel): files keep their type, paths stay inside.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { folderStore } from "../src/lib/db/store.ts";

test("files are kept with their type", async () => {
  const d = folderStore(await mkdtemp(path.join(tmpdir(), "whc-files-")));
  await d.putFile("media/u1/p.jpg", new Uint8Array([1, 2, 3]), "image/jpeg");
  await d.copyFile("media/u1/p.jpg", "media/u2/p.jpg");
  const f = (await d.getFile("media/u2/p.jpg"))!;
  assert.equal(f.contentType, "image/jpeg");
  assert.equal(f.size, 3);
  await d.deleteFile("media/u1/p.jpg");
  assert.equal(await d.getFile("media/u1/p.jpg"), null);
  await assert.rejects(d.putFile("../escape", new Uint8Array([1]), "text/plain"), /bad path/);
});

test("the earlier store's document can be read once, backups are kept apart", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "whc-files-"));
  const d = folderStore(dir);
  assert.equal(await d.read("db"), null);
  await mkdir(path.join(dir, "data"), { recursive: true });
  await writeFile(path.join(dir, "data/db.json"), '{"version":1}');
  assert.equal((await d.read("db"))!.text, '{"version":1}');
  await d.keep("db-2027-01-01", "{}", 30);
});
