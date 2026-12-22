import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { db } from "./db.ts";

const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SESSION_DAYS = 90;
const MAX_FAILURES = 10; // for one name, in 15 minutes
export type Account = { id: string; name: string };

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password.normalize("NFKC"), salt, 32, COST, (e, key) => (e ? reject(e) : resolve(key))));
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}
async function matches(password: string, stored: string) {
  const [salt, key] = stored.split(":").map((x) => Buffer.from(x, "base64"));
  return timingSafeEqual(await derive(password, salt), key);
}
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export const cleanName = (name: unknown) => (typeof name === "string" ? name.normalize("NFKC").trim().toLowerCase() : "");
/** Returns what is wrong, or null. */
export function problemWith(name: string, password: unknown): string | null {
  if (!/^[\p{L}\p{N}._@+-]{3,60}$/u.test(name)) return "Choose a name of 3 to 60 letters, numbers, dots, dashes or underscores.";
  if (typeof password !== "string" || password.length < 10) return "Choose a password of at least 10 characters.";
  if (password.length > 200) return "That password is too long. Use 200 characters or fewer.";
  return null;
}

export async function createAccount(name: string, password: string): Promise<Account | null> {
  const { query } = await db();
  const [row] = await query("insert into users (name, password) values ($1, $2) on conflict (name) do nothing returning id, name", [name, await hashPassword(password)]);
  return (row as Account) ?? null;
}

let decoy: Promise<string> | undefined;
export async function checkPassword(name: string, password: string): Promise<Account | "wrong" | "wait"> {
  const { query } = await db();
  await query("delete from failed_sign_ins where at < now() - interval '15 minutes'");
  const [{ n }] = await query("select count(*)::int as n from failed_sign_ins where name = $1", [name]);
  if (n >= MAX_FAILURES) return "wait";
  const [user] = await query("select id, name, password from users where name = $1", [name]);
  // Do the same work for unknown names, so timing doesn't reveal who has an account.
  const good = await matches(password, user?.password ?? (await (decoy ??= hashPassword("no such account"))));
  if (user && good) {
    await query("delete from failed_sign_ins where name = $1", [name]);
    return { id: user.id, name: user.name };
  }
  await query("insert into failed_sign_ins (name) values ($1)", [name]);
  return "wrong";
}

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
  return (row as Account) ?? null;
}
