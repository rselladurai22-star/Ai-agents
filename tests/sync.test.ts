// Uses a temporary built-in database, or the empty one in TEST_DATABASE_URL.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "course-"));
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;
const { accountFor, checkPassword, createAccount, endSession, startSession } = await import("../lib/server/auth.ts");
const { sync } = await import("../lib/server/sync.ts");
const { db } = await import("../lib/server/db.ts");

const event = (id: string, extra = {}) => ({ id, at: 1, day: "2027-03-01", type: "check", key: "1:s1-build", ok: true, ...extra });
const newUser = async (name: string) => (await createAccount(name, "correct horse"))!;

test("accounts: names are unique, and passwords are checked and not stored", async () => {
  const user = await newUser("ada");
  assert.equal(await createAccount("ada", "another password"), null);
  assert.deepEqual(await checkPassword("ada", "correct horse"), user);
  assert.equal(await checkPassword("ada", "wrong password"), "wrong");
  assert.equal(await checkPassword("nobody", "correct horse"), "wrong");
  const [row] = await (await db()).query("select password from users where name = 'ada'");
  assert.ok(!row.password.includes("correct horse"));
});

test("ten wrong passwords lock the name for a while, even for the right one", async () => {
  await newUser("grace");
  for (let i = 0; i < 10; i++) assert.equal(await checkPassword("grace", "bad guess " + i), "wrong");
  assert.equal(await checkPassword("grace", "correct horse"), "wait");
});

test("sessions end when signed out, and the token itself is not stored", async () => {
  const user = await newUser("linus");
  const { token } = await startSession(user);
  assert.deepEqual(await accountFor(token), user);
  assert.equal(await accountFor(token + "x"), null);
  const rows = await (await db()).query("select token_hash from sessions");
  assert.ok(rows.every((r) => r.token_hash !== token));
  await endSession(token);
  assert.equal(await accountFor(token), null);
});

test("two devices end up with the same events, once each", async () => {
  const { id } = await newUser("barbara");
  const a = await sync(id, { events: [event("e1"), event("e2")], cursor: 0 });
  assert.equal((await sync(id, { events: [event("e1")], cursor: a.cursor })).events.length, 0, "sending twice stores once");
  const b = await sync(id, { events: [event("e3")], cursor: 0 });
  assert.deepEqual(b.events.map((e: any) => e.id), ["e1", "e2", "e3"]);
  assert.deepEqual((await sync(id, { cursor: a.cursor })).events.map((e: any) => e.id), ["e3"]);
});

test("an event can't be rewritten", async () => {
  const { id } = await newUser("donald");
  await sync(id, { events: [event("e1", { ok: false })] });
  await sync(id, { events: [event("e1", { ok: true })] });
  assert.equal((await sync(id, { cursor: 0 })).events[0].ok, false);
});

test("the newest draft wins, whichever order they arrive in", async () => {
  const { id } = await newUser("margaret");
  await sync(id, { drafts: [{ key: "k", text: "new", at: 20 }] });
  await sync(id, { drafts: [{ key: "k", text: "old", at: 10 }] });
  assert.deepEqual((await sync(id, { cursor: 0 })).drafts, [{ key: "k", text: "new", at: 20 }]);
  await sync(id, { drafts: [{ key: "k", text: null, at: 30 }] });
  assert.equal((await sync(id, { cursor: 0 })).drafts[0].text, null, "a reset is synced too");
});

test("one learner never receives another's work", async () => {
  const [a, b] = [await newUser("alan"), await newUser("edsger")];
  await sync(a.id, { events: [event("same-id")], drafts: [{ key: "k", text: "private", at: 1 }] });
  assert.deepEqual(await sync(b.id, { cursor: 0 }), { events: [], drafts: [], cursor: 0 });
  assert.equal((await sync(b.id, { events: [event("same-id")] })).events.length, 1);
});

test("deleting an account removes everything", async () => {
  const { id } = await newUser("tony");
  await sync(id, { events: [event("e1")], drafts: [{ key: "k", text: "x", at: 1 }] });
  const { query } = await db();
  await query("delete from users where id = $1", [id]);
  for (const table of ["events", "drafts"]) assert.equal((await query(`select 1 from ${table} where user_id = $1`, [id])).length, 0);
});

test("bad data is refused", async () => {
  const { id } = await newUser("dennis");
  for (const bad of [
    { events: "x" }, { events: [event("e", { day: "today" })] }, { events: [event("e", { type: "admin" })] }, { events: [event("e", { ok: "yes" })] },
    { events: [event("e", { key: "a\0b" })] }, { events: [null] }, { events: Array(501).fill(event("e")) }, { cursor: "1; drop table users" },
    { drafts: [{ key: "k", text: "x".repeat(100_001), at: 1 }] }, { events: [{ ...event("e"), type: "eval" }] },
  ]) await assert.rejects(sync(id, bad as any), { status: 400 });
});

test.after(async () => { setTimeout(() => process.exit(), 100).unref(); });
