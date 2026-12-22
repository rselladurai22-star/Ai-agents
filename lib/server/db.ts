/**
 * Storage. With DATABASE_URL set it uses that Postgres server. Without it, it
 * runs Postgres inside this process and keeps the data in the .data folder, so
 * nothing has to be installed.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Row = Record<string, any>;
export type Query = (sql: string, params?: unknown[]) => Promise<Row[]>;
type Db = { query: Query; transaction: <T>(work: (query: Query) => Promise<T>) => Promise<T> };

const SCHEMA = [
  `create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    name text not null unique,
    password text not null,
    created_at timestamptz not null default now())`,
  `create table if not exists sessions (
    token_hash text primary key,
    user_id uuid not null references users on delete cascade,
    expires_at timestamptz not null)`,
  `create table if not exists failed_sign_ins (name text not null, at timestamptz not null default now())`,
  `create sequence if not exists change_seq`,
  // Only ever added to. Statuses and schedules are calculated from these rows.
  `create table if not exists events (
    user_id uuid not null references users on delete cascade,
    id text not null,
    data jsonb not null,
    seq bigint not null default nextval('change_seq'),
    primary key (user_id, id))`,
  `create index if not exists events_seq on events (user_id, seq)`,
  `create table if not exists drafts (
    user_id uuid not null references users on delete cascade,
    key text not null,
    text text,
    at bigint not null,
    seq bigint not null,
    primary key (user_id, key))`,
  // Every run and check, with the code as it was. Only ever added to.
  `create table if not exists attempts (
    user_id uuid not null references users on delete cascade,
    id text not null,
    at bigint not null,
    key text not null,
    kind text not null,
    code text not null,
    result jsonb not null,
    primary key (user_id, id))`,
  `create index if not exists attempts_key on attempts (user_id, key, at)`,
];

/** How long to wait for a database server before giving up, in milliseconds. */
export const WAIT = { connect: 5000, query: 10_000 };

async function open(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: WAIT.connect, query_timeout: WAIT.query });
    // Without a listener, a dropped idle connection would end the whole process.
    pool.on("error", (e) => console.error("Database connection lost:", e.message));
    const transaction: Db["transaction"] = async (work) => {
      const client = await pool.connect();
      let failed: Error | undefined;
      try {
        await client.query("begin");
        const result = await work(async (sql, params) => (await client.query(sql, params as any[])).rows);
        await client.query("commit");
        return result;
      } catch (e) {
        // A connection that can't even roll back is thrown away.
        await client.query("rollback").catch((x: Error) => { failed = x; });
        throw e;
      } finally { client.release(failed); }
    };
    await transaction(async (q) => {
      await q("select pg_advisory_xact_lock(724001)"); // two servers may start together
      for (const sql of SCHEMA) await q(sql);
    });
    return { query: async (sql, params) => (await pool.query(sql, params as any[])).rows, transaction };
  }

  const folder = process.env.DATA_DIR ?? join(process.cwd(), ".data");
  mkdirSync(folder, { recursive: true });
  claim(join(folder, "in-use"));
  const { PGlite } = await import("@electric-sql/pglite");
  const lite = new PGlite(join(folder, "db"));
  for (const sql of SCHEMA) await lite.exec(sql);
  return {
    query: async (sql, params) => (await lite.query<Row>(sql, params as any[])).rows,
    transaction: (work) => lite.transaction((tx) => work(async (sql, params) => (await tx.query<Row>(sql, params as any[])).rows)) as any,
  };
}

/** Two processes writing to the same folder would damage it. */
function claim(file: string) {
  let owner = 0;
  try { owner = Number(readFileSync(file, "utf8")); } catch { /* nobody has it */ }
  if (owner && owner !== process.pid) {
    let alive = true;
    try { process.kill(owner, 0); } catch (e) { alive = (e as NodeJS.ErrnoException).code === "EPERM"; }
    if (alive) throw new Error(`The data folder is in use by another copy of the site (process ${owner}). Stop that one first. If that process is not the site, delete ${file}.`);
  }
  writeFileSync(file, String(process.pid));
}

// Kept on globalThis, because development reloads replace this module.
const shared = globalThis as { courseDb?: Promise<Db> };
export function db(): Promise<Db> {
  return (shared.courseDb ??= open().catch((e) => { shared.courseDb = undefined; throw e; }));
}
