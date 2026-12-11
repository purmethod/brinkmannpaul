/**
 * The house's files: certificates, portraits, covers, and the daily copy of the data.
 * The data itself lives in Postgres (`pg.ts`).
 *
 * - On Vercel: the private Vercel Blob store connected to the project (BLOB_READ_WRITE_TOKEN or OIDC).
 * - Locally and in tests: a folder (STORE_DIR, e.g. ".data").
 */
import { mkdir, readdir, readFile, rm, writeFile, copyFile as fsCopyFile } from "node:fs/promises";
import path from "node:path";

export type StoredFile = { body: ReadableStream<Uint8Array> | Uint8Array; contentType: string; size: number | null };

export interface Driver {
  kind: "blob" | "folder";
  /** A document of the earlier store (data/<name>.json), or null. Read once, to move it into Postgres. */
  read(name: string): Promise<{ text: string } | null>;
  /** A copy kept apart from the live data (daily backups, sign-ups kept through an outage). */
  keep(name: string, text: string, days: number): Promise<void>;
  /** The names of kept copies that start with `prefix`. */
  listKept(prefix: string): Promise<string[]>;
  readKept(name: string): Promise<string | null>;
  dropKept(name: string): Promise<void>;
  putFile(filePath: string, body: Uint8Array, contentType: string): Promise<void>;
  getFile(filePath: string): Promise<StoredFile | null>;
  copyFile(from: string, to: string): Promise<void>;
  deleteFile(filePath: string): Promise<void>;
}

const docPath = (name: string) => `data/${name}.json`;
const safe = (p: string) => {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,300}$/.test(p) || p.includes("..")) throw new Error(`bad path: ${p}`);
  return p;
};

// ───────────── folder (local, tests)

function folderDriver(dir: string): Driver {
  const abs = (p: string) => path.join(dir, safe(p));
  return {
    kind: "folder",
    async read(name) {
      const text = await readFile(abs(docPath(name)), "utf8").catch(() => null);
      return text === null ? null : { text };
    },
    async keep(name, text) {
      const file = abs(`backups/${name}.json`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, text);
    },
    async listKept(prefix) {
      const names = await readdir(path.join(dir, "backups")).catch(() => [] as string[]);
      return names.filter((n) => n.startsWith(prefix) && n.endsWith(".json")).map((n) => n.slice(0, -5)).sort();
    },
    async readKept(name) {
      return readFile(abs(`backups/${name}.json`), "utf8").catch(() => null);
    },
    async dropKept(name) {
      await rm(abs(`backups/${name}.json`), { force: true });
    },
    async putFile(filePath, body, contentType) {
      const file = abs(`files/${filePath}`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body);
      await writeFile(`${file}.type`, contentType);
    },
    async getFile(filePath) {
      const file = abs(`files/${filePath}`);
      const body = await readFile(file).catch(() => null);
      if (!body) return null;
      const contentType = (await readFile(`${file}.type`, "utf8").catch(() => "")) || "application/octet-stream";
      return { body: new Uint8Array(body), contentType, size: body.length };
    },
    async copyFile(from, to) {
      const src = abs(`files/${from}`);
      const dst = abs(`files/${to}`);
      await mkdir(path.dirname(dst), { recursive: true });
      await fsCopyFile(src, dst);
      await fsCopyFile(`${src}.type`, `${dst}.type`).catch(() => undefined);
    },
    async deleteFile(filePath) {
      const file = abs(`files/${filePath}`);
      await rm(file, { force: true });
      await rm(`${file}.type`, { force: true });
    },
  };
}

// ───────────── Vercel Blob (production)

function blobDriver(): Driver {
  const sdk = () => import("@vercel/blob");

  async function text(stream: ReadableStream<Uint8Array>): Promise<string> {
    return new Response(stream).text();
  }

  return {
    kind: "blob",
    async read(name) {
      const { get } = await sdk();
      const result = await get(docPath(name), { access: "private", useCache: false }).catch(() => null);
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return { text: await text(result.stream) };
    },
    async keep(name, body, days) {
      const { put } = await sdk();
      await put(`backups/${name}.json`, body, {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
        ttlDays: days,
      });
    },
    async listKept(prefix) {
      const { list } = await sdk();
      const names: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix: `backups/${safe(prefix)}`, limit: 1000, cursor });
        for (const b of page.blobs) if (b.pathname.endsWith(".json")) names.push(b.pathname.slice("backups/".length, -5));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return names.sort();
    },
    async readKept(name) {
      const { get } = await sdk();
      const result = await get(`backups/${safe(name)}.json`, { access: "private", useCache: false }).catch(() => null);
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return text(result.stream);
    },
    async dropKept(name) {
      const { del } = await sdk();
      await del(`backups/${safe(name)}.json`);
    },
    async putFile(filePath, body, contentType) {
      const { put } = await sdk();
      await put(`files/${safe(filePath)}`, Buffer.from(body), {
        access: "private",
        contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
      });
    },
    async getFile(filePath) {
      const { get } = await sdk();
      const result = await get(`files/${safe(filePath)}`, { access: "private" });
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return { body: result.stream, contentType: result.blob.contentType ?? "application/octet-stream", size: result.blob.size ?? null };
    },
    async copyFile(from, to) {
      const { copy } = await sdk();
      await copy(`files/${safe(from)}`, `files/${safe(to)}`, { access: "private", addRandomSuffix: false, allowOverwrite: true });
    },
    async deleteFile(filePath) {
      const { del } = await sdk();
      await del(`files/${safe(filePath)}`).catch(() => undefined);
    },
  };
}

// ───────────── which store

let driver: Driver | null | undefined;

/** The store this deployment uses, or null when none is set up (public pages still show). */
export function getDriver(): Driver | null {
  if (driver !== undefined) return driver;
  // a folder on Vercel would vanish with the instance: there it is always the Blob store
  const dir = process.env.VERCEL ? undefined : process.env.STORE_DIR;
  if (dir) driver = folderDriver(path.resolve(dir));
  else if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) driver = blobDriver();
  else driver = null;
  return driver;
}

/** For tests: use this store. */
export function setDriver(d: Driver | null) {
  driver = d;
}

export function folderStore(dir: string): Driver {
  return folderDriver(path.resolve(dir));
}
