/**
 * The house's data in Postgres (Neon on Vercel, any Postgres locally).
 *
 * Real tables with types, keys and checks, all in their own schema `whc`, so the database can be
 * shared without touching anything else in it. The house rules stay plain TypeScript
 * (`rules.ts`): a change takes the house's write lock, loads the data, applies the rule and writes
 * back only the rows that changed, in one transaction. One change at a time: the last bed and the
 * last place on the house cannot go to two people.
 *
 * DATABASE_URL (set by the Neon integration) or POSTGRES_URL. The tables are made on first use.
 */
import { createHash } from "node:crypto";
import pg from "pg";
import type { PoolClient } from "pg";
import { emptyDb } from "./rules.ts";
import type { Db } from "./types.ts";

const { Pool } = pg;

// ───────────── tables

type ColType = "uuid" | "text" | "int" | "bool" | "date" | "ts";
type Col = { name: string; type: ColType; sql: string };
type Table = { key: TableKey; pk: string; pkType: "uuid" | "text"; cols: Col[] };
type TableKey = Exclude<keyof Db, "version" | "secret" | "settings">;

const SQL: Record<ColType, string> = { uuid: "uuid", text: "text", int: "integer", bool: "boolean", date: "date", ts: "timestamptz" };
const LATER = "DEFERRABLE INITIALLY DEFERRED";
const oneOf = (...values: string[]) => `CHECK (%s IN (${values.map((v) => `'${v}'`).join(", ")}))`;

/** "name type extra" → a column; `%s` in extra is the column's name. */
function cols(spec: string): Col[] {
  return spec
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, type, ...rest] = line.split(/\s+/);
      const extra = rest.join(" ").replaceAll("%s", `"${name}"`);
      return { name, type: type as ColType, sql: `"${name}" ${SQL[type as ColType]}${extra ? ` ${extra}` : ""}` };
    });
}

const INSTRUCTOR_STATUS = oneOf("pending", "approved", "rejected");

const TABLES: Table[] = [
  {
    key: "users", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      email text NOT NULL UNIQUE ${LATER}
      full_name text
      phone text
      role text NOT NULL ${oneOf("admin", "instructor", "participant")}
      password text NOT NULL
      created_at ts NOT NULL
      updated_at ts NOT NULL
      newsletter_at ts`),
  },
  {
    key: "instructors", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY REFERENCES whc.users(id) ${LATER}
      slug text NOT NULL UNIQUE ${LATER}
      display_name text NOT NULL
      country text
      cert_level int NOT NULL
      years_experience int
      sessions_led int
      headline text
      bio text
      photo_path text
      instagram text
      website text
      video_url text
      yoga_teacher bool NOT NULL
      status text NOT NULL ${INSTRUCTOR_STATUS}
      approved_at ts
      created_at ts NOT NULL
      updated_at ts NOT NULL`),
  },
  {
    key: "applications", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      user_id uuid REFERENCES whc.users(id) ${LATER}
      full_name text NOT NULL
      email text NOT NULL
      country text NOT NULL
      cert_level int NOT NULL
      certificate_path text NOT NULL
      years_experience int NOT NULL
      sessions_led int NOT NULL
      video_url text NOT NULL
      motivation text NOT NULL
      referral_code text
      phone text
      website text
      instagram text
      bio text
      photo_path text
      whm_certified bool NOT NULL
      whm_retired bool NOT NULL
      yoga_teacher bool NOT NULL
      profile_url text
      status text NOT NULL ${INSTRUCTOR_STATUS}
      reviewed_by uuid
      reviewed_at ts
      instructor_id uuid
      invited_to ts
      created_at ts NOT NULL`),
  },
  {
    key: "codes", pk: "code", pkType: "text",
    cols: cols(`
      code text PRIMARY KEY
      instructor_id uuid NOT NULL REFERENCES whc.instructors(id) ${LATER}
      used_by_application uuid
      used_at ts
      created_at ts NOT NULL`),
  },
  {
    key: "blocks", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      starts_on date NOT NULL
      ends_on date NOT NULL
      note text
      created_by uuid
      created_at ts NOT NULL`),
  },
  {
    key: "retreats", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      instructor_id uuid REFERENCES whc.instructors(id) ${LATER}
      slug text NOT NULL UNIQUE ${LATER}
      title text NOT NULL
      starts_on date NOT NULL
      duration_days int NOT NULL
      ends_on date NOT NULL
      capacity int NOT NULL
      price_cents int NOT NULL
      currency text NOT NULL
      summary text
      description text NOT NULL
      program text
      cover_path text
      status text NOT NULL ${oneOf("draft", "pending", "approved", "rejected", "cancelled")}
      review_note text
      submitted_at ts
      approved_at ts
      full_at ts
      led_at ts
      created_at ts NOT NULL
      updated_at ts NOT NULL`),
  },
  {
    key: "team", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      retreat_id uuid NOT NULL REFERENCES whc.retreats(id) ${LATER}
      instructor_id uuid NOT NULL REFERENCES whc.instructors(id) ${LATER}
      created_at ts NOT NULL`),
  },
  {
    key: "registrations", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      retreat_id uuid NOT NULL REFERENCES whc.retreats(id) ${LATER}
      user_id uuid NOT NULL REFERENCES whc.users(id) ${LATER}
      full_name text NOT NULL
      email text NOT NULL
      phone text NOT NULL
      health_confirmed bool NOT NULL
      waiver_accepted bool NOT NULL
      status text NOT NULL ${oneOf("confirmed", "waitlisted", "cancelled")}
      paid_status text NOT NULL ${oneOf("unpaid", "pending", "paid", "refunded", "waived")}
      hold_until ts
      stripe_session_id text
      paid_at ts
      confirmed_at ts
      cancelled_at ts
      created_at ts NOT NULL
      updated_at ts NOT NULL`),
  },
  {
    key: "ideas", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      full_name text NOT NULL
      email text NOT NULL
      idea text NOT NULL
      link text
      status text NOT NULL ${oneOf("new", "read", "archived")}
      created_at ts NOT NULL`),
  },
  {
    key: "messages", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      full_name text NOT NULL
      email text NOT NULL
      message text NOT NULL
      status text NOT NULL ${oneOf("new", "answered", "archived")}
      created_at ts NOT NULL`),
  },
  {
    key: "spots", pk: "key", pkType: "text",
    cols: cols(`
      key text PRIMARY KEY
      label text NOT NULL
      description text NOT NULL
      places int NOT NULL
      price_cents int NOT NULL
      sort int NOT NULL`),
  },
  {
    key: "plaques", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      spot text NOT NULL REFERENCES whc.spots(key) ${LATER}
      full_name text NOT NULL
      email text NOT NULL
      inscription text NOT NULL
      note text
      status text NOT NULL ${oneOf("held", "paid", "approved", "installed", "expired", "cancelled")}
      held_until ts
      amount_cents int NOT NULL
      currency text NOT NULL
      stripe_session_id text
      paid_at ts
      created_at ts NOT NULL
      updated_at ts NOT NULL`),
  },
  {
    key: "contributions", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      stripe_session_id text NOT NULL UNIQUE ${LATER}
      amount_cents int NOT NULL
      currency text NOT NULL
      email text
      full_name text
      created_at ts NOT NULL`),
  },
  {
    key: "stays", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      full_name text NOT NULL
      email text NOT NULL
      starts_on date NOT NULL
      ends_on date NOT NULL
      weeks int NOT NULL
      status text NOT NULL ${oneOf("held", "paid", "expired", "cancelled")}
      held_until ts
      amount_cents int NOT NULL
      currency text NOT NULL
      stripe_session_id text
      paid_at ts
      created_at ts NOT NULL
      updated_at ts NOT NULL`),
  },
  {
    key: "airbnb_calendars", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      label text NOT NULL
      url text NOT NULL
      places int NOT NULL CHECK (%s BETWEEN 1 AND 50)
      token text NOT NULL UNIQUE ${LATER}
      synced_at ts
      tried_at ts
      error text
      created_at ts NOT NULL`),
  },
  {
    key: "airbnb_bookings", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      calendar_id uuid NOT NULL REFERENCES whc.airbnb_calendars(id) ${LATER}
      uid text NOT NULL
      starts_on date NOT NULL
      ends_on date NOT NULL
      created_at ts NOT NULL`),
  },
  {
    key: "mails", pk: "id", pkType: "uuid",
    cols: cols(`
      id uuid PRIMARY KEY
      to_email text NOT NULL
      subject text NOT NULL
      body text NOT NULL
      topic text NOT NULL
      created_at ts NOT NULL
      sent_at ts
      tries int NOT NULL
      next_try_at ts
      error text`),
  },
];

const q = (name: string) => `"${name}"`;
const tableName = (t: Table) => `whc.${q(t.key)}`;

/** The tables, made once; `seq` keeps every list in the order the rules left it. */
const SCHEMA = [
  "CREATE SCHEMA IF NOT EXISTS whc",
  `CREATE TABLE IF NOT EXISTS whc.house (
    id integer PRIMARY KEY CHECK (id = 1),
    secret text NOT NULL,
    beds integer NOT NULL CHECK (beds BETWEEN 1 AND 500),
    updated_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  ...TABLES.map((t) => `CREATE TABLE IF NOT EXISTS ${tableName(t)} (\n  ${[...t.cols.map((c) => c.sql), '"seq" bigint NOT NULL'].join(",\n  ")}\n)`),
  "CREATE TABLE IF NOT EXISTS whc.limits (hash text NOT NULL, at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS limits_hash_at ON whc.limits (hash, at)",
  "CREATE INDEX IF NOT EXISTS limits_at ON whc.limits (at)",
  // retreats became weekends (Thursday to Sunday): the lead comes later, the house no longer takes bookings
  "ALTER TABLE whc.retreats ALTER COLUMN instructor_id DROP NOT NULL",
  "ALTER TABLE whc.retreats ADD COLUMN IF NOT EXISTS full_at timestamptz",
  "ALTER TABLE whc.retreats ADD COLUMN IF NOT EXISTS led_at timestamptz",
  "ALTER TABLE whc.retreats DROP COLUMN IF EXISTS booking_id",
  "ALTER TABLE whc.registrations ADD COLUMN IF NOT EXISTS stripe_session_id text",
  "ALTER TABLE whc.registrations ADD COLUMN IF NOT EXISTS paid_at timestamptz",
  "DROP TABLE IF EXISTS whc.bookings",
  // a place is held 24 hours for payment; the house has one price per place
  "ALTER TABLE whc.registrations ADD COLUMN IF NOT EXISTS hold_until timestamptz",
  // the simple application: two questions and a link (every earlier applicant was a certified instructor)
  "ALTER TABLE whc.applications ADD COLUMN IF NOT EXISTS whm_certified boolean NOT NULL DEFAULT true",
  "ALTER TABLE whc.applications ADD COLUMN IF NOT EXISTS yoga_teacher boolean NOT NULL DEFAULT false",
  "ALTER TABLE whc.applications ADD COLUMN IF NOT EXISTS profile_url text",
  "ALTER TABLE whc.instructors ADD COLUMN IF NOT EXISTS yoga_teacher boolean NOT NULL DEFAULT false",
  // once, when the house gets its price: weekends opened before had none (the instructor set it)
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'whc' AND table_name = 'house' AND column_name = 'price_cents') THEN
      ALTER TABLE whc.house ADD COLUMN price_cents integer NOT NULL DEFAULT 149000;
      UPDATE whc.retreats SET price_cents = 149000 WHERE price_cents = 0 AND starts_on > current_date;
    END IF;
  END $$`,
  // weekends open in waves: only the next N (empty: all)
  "ALTER TABLE whc.house ADD COLUMN IF NOT EXISTS open_weekends integer",
  // which version of these tables the database has: a start with the same one changes nothing
  "CREATE TABLE IF NOT EXISTS whc.meta (key text PRIMARY KEY, value text NOT NULL)",
  // the monthly group video call with new instructors: when, where, and who was invited to it
  "ALTER TABLE whc.house ADD COLUMN IF NOT EXISTS call_at timestamptz",
  "ALTER TABLE whc.house ADD COLUMN IF NOT EXISTS call_link text",
  "ALTER TABLE whc.applications ADD COLUMN IF NOT EXISTS invited_to timestamptz",
  // every Wim Hof Method instructor may teach here: certified, or retired
  "ALTER TABLE whc.applications ADD COLUMN IF NOT EXISTS whm_retired boolean NOT NULL DEFAULT false",
  // the newsletter, once a month: when someone said yes (Paul, 14 Dec 2026)
  "ALTER TABLE whc.users ADD COLUMN IF NOT EXISTS newsletter_at timestamptz",
  // once: a place costs €1,400, not €1,490 (Paul, 13 Dec 2026), the house and every weekend ahead, as the
  // admin's price form would do; a price the admin sets later stays, as the mark below keeps this from running again
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM whc.meta WHERE key = 'price:140000') THEN
      UPDATE whc.house SET price_cents = 140000, updated_at = now() WHERE price_cents = 149000;
      UPDATE whc.retreats SET price_cents = 140000, updated_at = now()
        WHERE price_cents = 149000 AND status = 'approved' AND starts_on > current_date;
      INSERT INTO whc.meta (key, value) VALUES ('price:140000', now()::text);
    END IF;
  END $$`,
  // once: of the house's beds, five are for stays of a month or longer (Paul, 14 Dec 2026): weekends ahead
  // that had the beds less the team's now have five places fewer, never fewer than the people with a place
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM whc.meta WHERE key = 'places:stays-5') THEN
      UPDATE whc.retreats r
        SET capacity = GREATEST((SELECT h.beds FROM whc.house h WHERE h.id = 1) - 8, 1,
              (SELECT count(*) FROM whc.registrations g WHERE g.retreat_id = r.id AND g.status = 'confirmed')),
            updated_at = now()
        WHERE r.status = 'approved' AND r.starts_on > current_date
          AND r.capacity = (SELECT h.beds FROM whc.house h WHERE h.id = 1) - 3;
      INSERT INTO whc.meta (key, value) VALUES ('places:stays-5', now()::text);
    END IF;
  END $$`,
  // once: a stay is counted in weeks, €1,000 a week rather than a month (Paul, 15 Dec 2026); one booked
  // before keeps its days and its price, its length now said in whole weeks
  `DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'whc' AND table_name = 'stays' AND column_name = 'months') THEN
      ALTER TABLE whc.stays RENAME COLUMN months TO weeks;
      UPDATE whc.stays SET weeks = GREATEST(1, (ends_on - starts_on) / 7);
    END IF;
  END $$`,
  // once: Christmas (24–27 Dec 2026) and New Year (31 Dec – 3 Jan) are booked (Paul, 13 Dec 2026), as the
  // admin's block form would do it: only a weekend nobody has signed up for (a weekend with people on it
  // stays as it is, for the admin to decide); a house set up later has no such weekends to close
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM whc.meta WHERE key = 'booked:holidays-2026') THEN
      INSERT INTO whc.blocks (id, starts_on, ends_on, note, created_by, created_at, seq)
        SELECT gen_random_uuid(), w.s, w.e, w.note, NULL, now(), COALESCE((SELECT max(seq) FROM whc.blocks), 0) + w.n
        FROM (VALUES (1, DATE '2026-12-24', DATE '2026-12-27', 'Christmas'), (2, DATE '2026-12-31', DATE '2027-01-03', 'New Year'))
          AS w (n, s, e, note)
        WHERE EXISTS (SELECT 1 FROM whc.house)
          AND NOT EXISTS (SELECT 1 FROM whc.blocks b WHERE b.starts_on <= w.e AND b.ends_on >= w.s)
          AND NOT EXISTS (
            SELECT 1 FROM whc.retreats r JOIN whc.registrations g ON g.retreat_id = r.id
            WHERE r.status = 'approved' AND g.status <> 'cancelled' AND r.starts_on <= w.e AND r.ends_on >= w.s);
      INSERT INTO whc.meta (key, value) VALUES ('booked:holidays-2026', now()::text);
    END IF;
  END $$`,
].join(";\n");

/** The fingerprint of SCHEMA, kept in whc.meta once it has run. */
const SCHEMA_VERSION = createHash("sha256").update(SCHEMA).digest("hex").slice(0, 16);

/** Settings kept in whc.meta, beside the tables: one added later needs no new column, so no table is locked to add it. */
const NOTE_KEYS = ["arrival_note", "after_note"] as const;
type NoteKey = (typeof NOTE_KEYS)[number];

const LOAD = `SELECT json_build_object(
  'house', (SELECT row_to_json(h) FROM whc.house h WHERE id = 1),
  'notes', (SELECT json_object_agg(key, value) FROM whc.meta WHERE key IN (${NOTE_KEYS.map((k) => `'${k}'`).join(", ")})),
  ${TABLES.map((t) => `'${t.key}', COALESCE((SELECT json_agg(x ORDER BY x.seq) FROM ${tableName(t)} x), '[]'::json)`).join(",\n  ")}
) AS db`;

/** Keys for the house's locks (any two numbers no other app here uses). */
const WRITE_LOCK = 7_700_101;
const SCHEMA_LOCK = 7_700_100;

// ───────────── connection

export class BusyError extends Error {
  constructor() {
    super("The house is busy. Please try again.");
  }
}

type Config = { url: string; importFrom?: () => Promise<Db | null> };
let config: Config | null | undefined;
let pool: pg.Pool | null = null;
let ready: Promise<void> | null = null;

function envUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

/**
 * Neon's URLs say sslmode=require. node-postgres already checks the certificate for it, warns on every
 * start that pg v9 will stop doing so, and asks for verify-full. Say verify-full, so the check stays.
 */
function strictSsl(url: string) {
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}

/** Use this database (tests, scripts); `importFrom` gives the data for an empty database once. */
export async function configure(next: Config | null) {
  await closeDb();
  config = next;
}

/** Called by the app: where to take the data from when the tables are still empty. */
export function setImportSource(importFrom: () => Promise<Db | null>) {
  const current = currentConfig();
  if (current && !current.importFrom) current.importFrom = importFrom;
}

function currentConfig(): Config | null {
  if (config === undefined) config = envUrl() ? { url: envUrl() } : null;
  return config;
}

/** Is a database set up? Without one the public pages still show, empty. */
export function hasDatabase(): boolean {
  return currentConfig() !== null;
}

function getPool(): pg.Pool {
  const c = currentConfig();
  if (!c) throw new Error("No database is set up (DATABASE_URL).");
  if (!pool) {
    pool = new Pool({ connectionString: strictSsl(c.url), max: 4, idleTimeoutMillis: 15_000, connectionTimeoutMillis: 15_000 });
    pool.on("error", (error) => console.error("[db] idle connection", error.message));
  }
  return pool;
}

export async function closeDb() {
  const p = pool;
  pool = null;
  ready = null;
  if (p) await p.end().catch(() => undefined);
}

/**
 * A connection that dropped or was refused: Neon waking up, or one closed while the function slept.
 * SQLSTATE class 08 (connection), 57P01–57P03 (shut down, cannot connect now), or the socket itself.
 */
export function lostConnection(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown } | null;
  const code = typeof e?.code === "string" ? e.code : "";
  if (/^08|^57P0[123]$/.test(code)) return true;
  if (["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "EPIPE", "ENOTFOUND", "EAI_AGAIN"].includes(code)) return true;
  const message = typeof e?.message === "string" ? e.message : "";
  return /connection terminated|connection timeout|connection error|connection ended/i.test(message);
}

async function transactionOnce<T>(work: (client: PoolClient) => Promise<T>, state: { committing: boolean }): Promise<T> {
  const client = await getPool().connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    state.committing = true;
    await client.query("COMMIT");
    return result;
  } catch (error) {
    if (lostConnection(error)) broken = error as Error;
    else await client.query("ROLLBACK").catch((e: Error) => (broken = e));
    throw error;
  } finally {
    client.release(broken);
  }
}

/** One transaction. A connection lost before COMMIT changed nothing: that is tried once more, on a fresh one. */
async function inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const state = { committing: false };
    try {
      return await transactionOnce(work, state);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "55P03") throw new BusyError(); // waited too long for the lock
      // nothing was committed: a deadlock (the server chose this one to give way) is tried twice more
      if (!state.committing && code === "40P01" && attempt < 3) {
        console.warn("[db] deadlock, once more");
        await new Promise((resolve) => setTimeout(resolve, 40 * attempt + Math.random() * 60));
        continue;
      }
      if (attempt === 1 && !state.committing && lostConnection(error)) {
        console.warn("[db] connection lost, once more:", (error as Error).message);
        continue;
      }
      throw error;
    }
  }
}

/**
 * Has this version of the tables been set up? Each version keeps its own mark, so an instance still
 * running the version before (during a deploy) finds its mark too and changes nothing.
 */
async function schemaDone(db: Pick<PoolClient, "query">): Promise<boolean> {
  // asked so that a missing table is no error (an error would end the transaction it runs in)
  const { rows: exists } = await db.query("SELECT to_regclass('whc.meta') IS NOT NULL AS ok");
  if (!exists[0]?.ok) return false;
  const { rows } = await db.query("SELECT 1 FROM whc.meta WHERE key = $1 OR (key = 'schema' AND value = $2)", [
    `schema:${SCHEMA_VERSION}`,
    SCHEMA_VERSION,
  ]);
  return rows.length > 0;
}

/**
 * The tables, once per instance. Most starts find them as this version wants them and change nothing:
 * no lock is taken, so many instances starting at once never wait on each other or on a reader. Only
 * a new version runs SCHEMA, under a lock. An empty database gets the old store's data, or a fresh house.
 */
function ensureReady(): Promise<void> {
  ready ??= (async () => {
    if (await schemaDone(getPool())) return;
    await inTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock($1)", [SCHEMA_LOCK]);
      if (await schemaDone(client)) return; // another instance was first
      await client.query(SCHEMA);
      await fillEmptyHouse(client);
      await client.query(
        "INSERT INTO whc.meta (key, value) VALUES ($1, now()::text) ON CONFLICT (key) DO NOTHING",
        [`schema:${SCHEMA_VERSION}`],
      );
    });
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

async function fillEmptyHouse(client: PoolClient) {
  const { rowCount } = await client.query("SELECT 1 FROM whc.house WHERE id = 1");
  if (rowCount) return;
  const imported = (await currentConfig()?.importFrom?.()) ?? null;
  if (imported) console.info("[db] took over the data of the old store");
  if (imported) {
    // older documents knew no price and no holds
    imported.settings = { ...emptyDb().settings, ...imported.settings };
    for (const g of imported.registrations) g.hold_until ??= null;
    for (const a of imported.applications) {
      a.whm_certified ??= true;
      a.whm_retired ??= false;
      a.yoga_teacher ??= false;
      a.profile_url ??= null;
      a.invited_to ??= null;
    }
    imported.settings.call_at ??= null;
    imported.settings.call_link ??= null;
    imported.settings.arrival_note ??= null;
    imported.settings.after_note ??= null;
    for (const i of imported.instructors) i.yoga_teacher ??= false;
  }
  await writeChanges(client, emptySnapshot(), imported ?? emptyDb());
}

// ───────────── reading

type Snapshot = { house: string | null; notes: Record<NoteKey, string | null>; rows: Record<TableKey, Map<string, { json: string; seq: number }>>; maxSeq: Record<TableKey, number> };

function emptySnapshot(): Snapshot {
  const rows = {} as Snapshot["rows"];
  const maxSeq = {} as Snapshot["maxSeq"];
  for (const t of TABLES) {
    rows[t.key] = new Map();
    maxSeq[t.key] = 0;
  }
  return { house: null, notes: { arrival_note: null, after_note: null }, rows, maxSeq };
}

const houseJson = (db: Db) =>
  JSON.stringify([
    db.secret,
    db.settings.beds,
    db.settings.price_cents,
    db.settings.open_weekends,
    db.settings.call_at,
    db.settings.call_link,
    db.settings.updated_at,
  ]);

type Raw = {
  house: {
    secret: string;
    beds: number;
    price_cents?: number;
    open_weekends?: number | null;
    call_at?: string | null;
    call_link?: string | null;
    updated_at: string;
  } | null;
  notes?: Partial<Record<NoteKey, string>> | null;
} & Record<TableKey, Record<string, unknown>[]>;

/** Timestamps come back as the rules wrote them: ISO with milliseconds, in UTC. */
function fromRaw(raw: Raw): { db: Db; snap: Snapshot } {
  const snap = emptySnapshot();
  const base = emptyDb();
  const db: Db = {
    ...base,
    secret: raw.house?.secret ?? base.secret,
    settings: raw.house
      ? {
          beds: raw.house.beds,
          price_cents: raw.house.price_cents ?? base.settings.price_cents,
          open_weekends: raw.house.open_weekends ?? null,
          call_at: raw.house.call_at ? new Date(raw.house.call_at).toISOString() : null,
          call_link: raw.house.call_link ?? null,
          arrival_note: raw.notes?.arrival_note ?? null,
          after_note: raw.notes?.after_note ?? null,
          updated_at: new Date(raw.house.updated_at).toISOString(),
        }
      : { ...base.settings, arrival_note: raw.notes?.arrival_note ?? null, after_note: raw.notes?.after_note ?? null },
  };
  for (const t of TABLES) {
    const stamps = t.cols.filter((c) => c.type === "ts").map((c) => c.name);
    const list = (raw[t.key] ?? []).map((row) => {
      const seq = Number(row.seq);
      delete row.seq;
      for (const name of stamps) if (row[name] != null) row[name] = new Date(row[name] as string).toISOString();
      snap.rows[t.key].set(String(row[t.pk]), { json: JSON.stringify(row), seq });
      snap.maxSeq[t.key] = Math.max(snap.maxSeq[t.key], seq);
      return row;
    });
    (db as Record<TableKey, unknown>)[t.key] = list;
  }
  if (raw.house) snap.house = houseJson(db);
  for (const k of NOTE_KEYS) snap.notes[k] = db.settings[k];
  return { db, snap };
}

async function load(client: PoolClient | pg.Pool): Promise<{ db: Db; snap: Snapshot }> {
  const { rows } = await client.query<{ db: Raw }>(LOAD);
  return fromRaw(rows[0].db);
}

/** All of the house's data, as the rules and pages read it. */
export async function loadDb(): Promise<Db> {
  await ensureReady();
  try {
    return (await load(getPool())).db;
  } catch (error) {
    if (!lostConnection(error) && (error as { code?: string }).code !== "40P01") throw error;
    console.warn("[db] read failed, once more:", (error as Error).message);
    return (await load(getPool())).db;
  }
}

// ───────────── writing

/** Writes the rows that differ from the snapshot. True when anything was written. */
async function writeChanges(client: PoolClient, snap: Snapshot, db: Db): Promise<boolean> {
  let wrote = false;
  if (snap.house !== houseJson(db)) {
    await client.query(
      `INSERT INTO whc.house (id, secret, beds, price_cents, open_weekends, call_at, call_link, updated_at)
       VALUES (1, $1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET secret = EXCLUDED.secret, beds = EXCLUDED.beds, price_cents = EXCLUDED.price_cents,
         open_weekends = EXCLUDED.open_weekends, call_at = EXCLUDED.call_at, call_link = EXCLUDED.call_link,
         updated_at = EXCLUDED.updated_at`,
      [
        db.secret,
        db.settings.beds,
        db.settings.price_cents,
        db.settings.open_weekends,
        db.settings.call_at,
        db.settings.call_link,
        db.settings.updated_at,
      ],
    );
    wrote = true;
  }
  for (const k of NOTE_KEYS) {
    const value = db.settings[k];
    if (snap.notes[k] === value) continue;
    if (value === null) await client.query("DELETE FROM whc.meta WHERE key = $1", [k]);
    else await client.query("INSERT INTO whc.meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [k, value]);
    wrote = true;
  }

  for (const t of TABLES) {
    const before = snap.rows[t.key];
    const list = db[t.key] as unknown as Record<string, unknown>[];
    const seen = new Set<string>();
    const changed: Record<string, unknown>[] = [];
    // keep the list's order: a row keeps its place while the order holds, else it moves to the end
    let last = 0;
    let next = snap.maxSeq[t.key];
    for (const row of list) {
      const id = String(row[t.pk]);
      if (seen.has(id)) throw new Error(`[db] ${t.key}: ${id} twice`);
      seen.add(id);
      const old = before.get(id);
      const json = JSON.stringify(row);
      const seq = old && old.seq > last ? old.seq : ++next;
      last = seq;
      if (!old || old.json !== json || old.seq !== seq) changed.push({ ...row, seq });
    }
    const gone = [...before.keys()].filter((id) => !seen.has(id));

    if (gone.length) {
      await client.query(`DELETE FROM ${tableName(t)} WHERE ${q(t.pk)} = ANY($1::${t.pkType}[])`, [gone]);
      wrote = true;
    }
    if (changed.length) {
      const names = [...t.cols.map((c) => q(c.name)), q("seq")];
      const updates = names.filter((n) => n !== q(t.pk)).map((n) => `${n} = EXCLUDED.${n}`);
      await client.query(
        `INSERT INTO ${tableName(t)} (${names.join(", ")})
         SELECT ${names.join(", ")} FROM jsonb_populate_recordset(NULL::${tableName(t)}, $1::jsonb)
         ON CONFLICT (${q(t.pk)}) DO UPDATE SET ${updates.join(", ")}`,
        [JSON.stringify(changed)],
      );
      wrote = true;
    }
  }
  return wrote;
}

/**
 * Changes the house's data atomically, one change at a time. `change` gets the latest data and
 * edits it in place; throwing inside it (a RuleError) stores nothing and reaches the caller.
 * `onWritten` runs after the commit, when something was written.
 */
export async function transact<T>(change: (db: Db, now: string) => T, onWritten?: (db: Db) => void): Promise<T> {
  await ensureReady();
  let written: Db | null = null;
  const result = await inTransaction(async (client) => {
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query("SELECT pg_advisory_xact_lock($1)", [WRITE_LOCK]);
    const { db, snap } = await load(client);
    const out = change(db, new Date().toISOString());
    if (await writeChanges(client, snap, db)) written = db;
    return out;
  });
  if (written && onWritten) onWritten(written);
  return result;
}

// ───────────── settings the site keeps for itself (outside the document, never sent to a page)

export async function readSetting(key: string): Promise<string | null> {
  await ensureReady();
  const { rows } = await getPool().query<{ value: string }>("SELECT value FROM whc.meta WHERE key = $1", [key]);
  return rows[0]?.value ?? null;
}

export async function writeSetting(key: string, value: string): Promise<void> {
  if (key === "schema" || key.startsWith("schema:")) throw new Error("reserved");
  await ensureReady();
  await getPool().query(
    "INSERT INTO whc.meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, value],
  );
}

// ───────────── throttle

/** At most `limit` times in `minutes` for this hash. Older than a day is forgotten. */
export async function allow(hash: string, limit: number, minutes: number): Promise<boolean> {
  await ensureReady();
  const { rowCount } = await getPool().query(
    `WITH gone AS (DELETE FROM whc.limits WHERE at < now() - interval '1 day'),
          recent AS (SELECT count(*)::int AS n FROM whc.limits WHERE hash = $1 AND at > now() - make_interval(mins => $3::int))
     INSERT INTO whc.limits (hash) SELECT $1 FROM recent WHERE n < $2::int RETURNING 1`,
    [hash, limit, minutes],
  );
  return (rowCount ?? 0) > 0;
}
