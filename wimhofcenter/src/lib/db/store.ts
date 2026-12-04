/**
 * The house's own storage. No database server: JSON documents and files in a private store.
 *
 * - On Vercel: the private Vercel Blob store connected to the project (BLOB_READ_WRITE_TOKEN or OIDC).
 * - Locally and in tests: a folder (STORE_DIR, e.g. ".data").
 *
 * Every write is a compare-and-swap on the document's ETag: read, change, write only if nobody
 * wrote in between, else read again and repeat. That is what keeps the last bed or the last
 * place on the house from going to two people at once.
 */
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile, copyFile as fsCopyFile } from "node:fs/promises";
import path from "node:path";

export type StoredFile = { body: ReadableStream<Uint8Array> | Uint8Array; contentType: string; size: number | null };

export interface Driver {
  kind: "blob" | "folder";
  /** The document and its version, or null if it does not exist yet. */
  read(name: string): Promise<{ text: string; etag: string } | null>;
  /** Writes only if the document is still at `etag` (null: only if it does not exist). False on a conflict. */
  write(name: string, text: string, etag: string | null): Promise<boolean>;
  /** A copy kept apart from the live document (daily backups). */
  keep(name: string, text: string, days: number): Promise<void>;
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
  const etagOf = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);

  async function lock(file: string): Promise<() => Promise<void>> {
    const lockDir = `${file}.lock`;
    await mkdir(path.dirname(file), { recursive: true });
    for (let i = 0; i < 400; i++) {
      try {
        await mkdir(lockDir);
        return () => rm(lockDir, { recursive: true, force: true });
      } catch {
        // a lock left by a crashed process is gone after 10 seconds
        const info = await stat(lockDir).catch(() => null);
        if (info && Date.now() - info.mtimeMs > 10_000) await rm(lockDir, { recursive: true, force: true });
        await new Promise((r) => setTimeout(r, 5));
      }
    }
    throw new Error("store busy");
  }

  return {
    kind: "folder",
    async read(name) {
      const text = await readFile(abs(docPath(name)), "utf8").catch(() => null);
      return text === null ? null : { text, etag: etagOf(text) };
    },
    async write(name, text, etag) {
      const file = abs(docPath(name));
      const unlock = await lock(file);
      try {
        const current = await readFile(file, "utf8").catch(() => null);
        const currentEtag = current === null ? null : etagOf(current);
        if (currentEtag !== etag) return false;
        const tmp = `${file}.${randomBytes(4).toString("hex")}.tmp`;
        await writeFile(tmp, text);
        await rename(tmp, file);
        return true;
      } finally {
        await unlock();
      }
    },
    async keep(name, text) {
      const file = abs(`backups/${name}.json`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, text);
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
      const result = await get(docPath(name), { access: "private", useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return { text: await text(result.stream), etag: result.blob.etag };
    },
    async write(name, body, etag) {
      const { put, BlobPreconditionFailedError } = await sdk();
      try {
        await put(docPath(name), body, {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          cacheControlMaxAge: 60,
          ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
        });
        return true;
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) return false;
        // creating a document someone else has just created: a conflict, read again
        if (!etag && (await this.read(name))) return false;
        throw error;
      }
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

// ───────────── documents

export class StoreBusyError extends Error {
  constructor() {
    super("The house is busy. Please try again.");
  }
}

/** Reads a document; `init` when it does not exist yet. */
export async function readDoc<D>(name: string, init: () => D): Promise<D> {
  const d = getDriver();
  if (!d) return init();
  const current = await d.read(name);
  return current ? (JSON.parse(current.text) as D) : init();
}

/**
 * Changes a document atomically. `change` gets the latest version and edits it in place; it may
 * run more than once (when someone wrote in between), so it must only touch the document.
 * Throwing inside `change` stores nothing.
 */
export async function transactDoc<D, T>(
  name: string,
  init: () => D,
  change: (doc: D) => T | Promise<T>,
  onWritten?: (text: string) => void,
): Promise<T> {
  const d = getDriver();
  if (!d) throw new Error("The store is not set up.");
  for (let attempt = 0; attempt < 12; attempt++) {
    const current = await d.read(name);
    const before = current?.text ?? null;
    const doc = current ? (JSON.parse(current.text) as D) : init();
    const result = await change(doc);
    const after = JSON.stringify(doc);
    if (after === before) return result; // nothing changed
    if (await d.write(name, after, current?.etag ?? null)) {
      onWritten?.(after);
      return result;
    }
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new StoreBusyError();
}
