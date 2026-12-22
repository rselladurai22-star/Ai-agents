import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { db } from "./db.ts";
import { Refused } from "./refused.ts";

const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SESSION_DAYS = 90;
const MAX_FAILURES = 10; // for one name, in 15 minutes
/** A guest is a learner who has not chosen a name yet. Their work is stored like anyone else's. */
export type Account = { id: string; name: string; guest: boolean };
const GUEST = "guest:"; // no chosen name can contain a colon
const toAccount = (row: { id: string; name: string }): Account => ({ id: row.id, name: row.name, guest: row.name.startsWith(GUEST) });

/** Hashing is slow on purpose, so only a few run at once. Otherwise a burst of sign-ins would hold up everybody else. */
const AT_ONCE = 2, MAX_WAITING = 20;
let hashing = 0;
const waiting: (() => void)[] = [];
async function turn<T>(work: () => Promise<T>): Promise<T> {
  if (hashing < AT_ONCE) hashing++;
  else {
    if (waiting.length >= MAX_WAITING) throw new Refused(503, "Many people are signing in right now. Try again in a few seconds.");
    // Whoever finishes hands over its place, so the count stays the same.
    await new Promise<void>((go) => waiting.push(go));
  }
  try { return await work(); }
  finally { const next = waiting.shift(); if (next) next(); else hashing--; }
}
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password.normalize("NFKC"), salt, 32, COST, (e, key) => (e ? reject(e) : resolve(key))));
async function hash(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}
export const hashPassword = (password: string) => turn(() => hash(password));
async function matches(password: string, stored: string) {
  const [salt, key] = stored.split(":").map((x) => Buffer.from(x, "base64"));
  return timingSafeEqual(await derive(password, salt), key);
}
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export const cleanName = (name: unknown) => (typeof name === "string" ? name.normalize("NFKC").trim().toLowerCase() : "");
/** The same rule for signing up and signing in, so nobody can choose a name that they can't use. */
const goodName = (name: string) => /^[\p{L}\p{N}._@+-]{3,60}$/u.test(name);
const MAX_PASSWORD = 200;
/** Returns what is wrong, or null. */
export function problemWith(name: string, password: unknown): string | null {
  if (!goodName(name)) return "Choose a name of 3 to 60 letters, numbers, dots, dashes or underscores.";
  if (typeof password !== "string" || password.length < 10) return "Choose a password of at least 10 characters.";
  if (password.length > MAX_PASSWORD) return "That password is too long. Use 200 characters or fewer.";
  return null;
}

export async function createAccount(name: string, password: string): Promise<Account | null> {
  const { query } = await db();
  const [row] = await query("insert into users (name, password) values ($1, $2) on conflict (name) do nothing returning id, name", [name, await hashPassword(password)]);
  return row ? toAccount(row as Account) : null;
}
export async function createGuest(): Promise<Account> {
  const [row] = await (await db()).query("insert into users (name, password) values ($1, 'none') returning id, name", [GUEST + randomUUID()]);
  return toAccount(row as Account);
}
/** Turns a guest into a named account, keeping all their work. Null if the name is taken. */
export async function nameGuest(guest: Account, name: string, password: string): Promise<Account | null> {
  const { query } = await db();
  const hash = await hashPassword(password);
  try {
    const [row] = await query("update users set name = $2, password = $3 where id = $1 and password = 'none' returning id, name", [guest.id, name, hash]);
    return row ? toAccount(row as Account) : null;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return null;
    throw e;
  }
}

let decoy: Promise<string> | undefined;
/** name must already be clean. A name or password that nobody could have chosen is simply wrong. */
export async function checkPassword(name: string, password: unknown): Promise<Account | "wrong" | "wait"> {
  if (!goodName(name) || typeof password !== "string" || password.length > MAX_PASSWORD) return "wrong";
  return turn(async () => {
    const { query, transaction } = await db();
    // Counted before the password is checked, and one at a time for each name. Otherwise many guesses at once would all see a low count.
    const allowed = await transaction(async (q) => {
      await q("select pg_advisory_xact_lock(724002, hashtext($1))", [name]);
      await q("delete from failed_sign_ins where at < now() - interval '15 minutes'");
      return (await q("insert into failed_sign_ins (name) select $1 where (select count(*) from failed_sign_ins where name = $1) < $2 returning name", [name, MAX_FAILURES])).length > 0;
    });
    if (!allowed) return "wait";
    const [user] = await query("select id, name, password from users where name = $1 and password <> 'none'", [name]);
    // Do the same work for unknown names, so timing doesn't reveal who has an account.
    const good = await matches(password, user?.password ?? (await (decoy ??= hash("no such account"))));
    if (!user || !good) return "wrong";
    await forgetFailures(name);
    return toAccount(user as Account);
  });
}
export const forgetFailures = async (name: string) => { await (await db()).query("delete from failed_sign_ins where name = $1", [name]); };

export async function startSession(account: Account) {
  const { query } = await db();
  const token = randomBytes(32).toString("base64url");
  await query("delete from sessions where expires_at < now()");
  await query(`insert into sessions values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [tokenHash(token), account.id]);
  return { token, maxAge: SESSION_DAYS * 86_400 };
}
export async function endSession(token: string) {
  await (await db()).query("delete from sessions where token_hash = $1", [tokenHash(token)]);
}
export async function accountFor(token: string | undefined): Promise<Account | null> {
  if (!token) return null;
  const [row] = await (await db()).query(
    "select u.id, u.name from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()", [tokenHash(token)]);
  return row ? toAccount(row as Account) : null;
}
/** Keeps someone who visits regularly signed in. */
export async function renewSession(token: string) {
  await (await db()).query(`update sessions set expires_at = now() + interval '${SESSION_DAYS} days' where token_hash = $1`, [tokenHash(token)]);
  return SESSION_DAYS * 86_400;
}
