// Uses a temporary built-in database, or the empty one in TEST_DATABASE_URL.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "course-"));
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;
const { accountFor, checkPassword, createAccount, createGuest, forgetFailures, hashPassword, nameGuest, endSession, problemWith, cleanName, startSession } = await import("../lib/server/auth.ts");
const { attemptsAt, everything, moveWork, sync } = await import("../lib/server/sync.ts");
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

test("guessing in parallel gets no more tries than guessing one by one", async () => {
  await newUser("hedy");
  const answers = await Promise.all(Array.from({ length: 18 }, (_, i) => checkPassword("hedy", `bad guess ${i}`)));
  assert.equal(answers.filter((a) => a === "wrong").length, 10);
  assert.equal(await checkPassword("hedy", "correct horse"), "wait");
  await forgetFailures("hedy");
  assert.equal((await checkPassword("hedy", "correct horse") as any).name, "hedy", "a reset lifts the lock");
});

test("a burst of sign-ins is turned away instead of holding up the site", async () => {
  const results = await Promise.allSettled(Array.from({ length: 60 }, () => hashPassword("a long password")));
  const refused = results.filter((r) => r.status === "rejected");
  assert.deepEqual([refused.length, refused[0].status === "rejected" && refused[0].reason.status], [38, 503], "2 at once and 20 waiting");
  assert.ok(await hashPassword("a long password"), "and it works again afterwards");
});

test("every name that can sign up can sign in, and impossible ones are just wrong", async () => {
  const name = cleanName("𝒜".repeat(2) + "𐐨".repeat(50));
  assert.equal(problemWith(name, "correct horse"), null);
  await newUser(name);
  assert.equal((await checkPassword(name, "correct horse") as any).name, name);
  for (const [n, p] of [["a\0b", "correct horse"], ["x".repeat(61), "correct horse"], ["ada", 5], ["ada", "x".repeat(201)]] as [string, any][]) assert.equal(await checkPassword(cleanName(n), p), "wrong");
  assert.ok(problemWith(cleanName("a\0bc"), "correct horse"));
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

test("requests for help and suggestions put off are saved", async () => {
  const { id } = await newUser("stucklearner");
  const list = [
    { type: "guided", key: "1:s2-build" }, { type: "retry", key: "1:s2-build" }, { type: "stuck", key: "1:project-b", why: "steps" },
    { type: "skip", key: "explain/1:tools" }, { type: "check", key: "1:project-b", ok: false, passed: ["test_greeting"] },
  ].map((e, i) => ({ id: `h${i}`, at: i, day: "2027-03-01", ...e }));
  await sync(id, { events: list as any });
  assert.deepEqual((await sync(id, { cursor: 0 })).events, list);
  await assert.rejects(sync(id, { events: [{ ...list[2], id: "x", why: "other" }] as any }), { status: 400 });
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
  assert.deepEqual(await sync(b.id, { cursor: 0 }), { lost: false, events: [], drafts: [], cursor: 0 });
  assert.equal((await sync(b.id, { events: [event("same-id")] })).events.length, 1);
});

const attempt = (id: string, extra = {}) => ({ id, at: 5, key: "1:s1-build", kind: "check", code: "print(1)", result: { passed: false }, ...extra });

test("every attempt is kept, with its code", async () => {
  const { id } = await newUser("radia");
  await sync(id, { attempts: [attempt("a1"), attempt("a2", { at: 6, code: "print('\0')", result: { output: "\0x" } })] });
  await sync(id, { attempts: [attempt("a1", { code: "changed" })] });
  const kept = await attemptsAt(id, "1:s1-build");
  assert.deepEqual(kept.map((a) => [a.id, a.code]), [["a2", "print('')"], ["a1", "print(1)"]]);
  assert.equal((await everything(id)).attempts.length, 2);
});

test("half of a character pair doesn't stop anything from being saved", async () => {
  const { id } = await newUser("odd");
  await sync(id, { events: [event("e1", { passed: ["\ud800"] })], drafts: [{ key: "k", text: "print('\udc00')", at: 1 }], attempts: [attempt("a1", { code: "x\ud800", result: { output: "\ud83d" } })] });
  const all = (await everything(id)) as any;
  assert.deepEqual([all.results.length, all.drafts[0].text, all.attempts[0].code, all.attempts[0].result], [1, "print('\ufffd')", "x\ufffd", { output: "\ufffd" }]);
});

test("a database restored from an older copy is noticed", async () => {
  const { id } = await newUser("restored");
  await sync(id, { events: [event("e1"), event("e2")], drafts: [{ key: "k", text: "x", at: 5 }] });
  const now = { events: 2, drafts: { k: 5 } };
  assert.equal((await sync(id, { have: now })).lost, false);
  assert.equal((await sync(id, { have: { events: 1, drafts: { k: 4 } } })).lost, false, "another device may have added more");
  assert.equal((await sync(id, { events: [event("e4")], have: { events: 3, drafts: {} } })).lost, true, "new work sent in the same request doesn't hide it");
  assert.equal((await sync(id, { have: { events: 0, drafts: { k: 6 } } })).lost, true, "an older draft");
  assert.equal((await sync(id, { have: { events: 0, drafts: { gone: 1 } } })).lost, true, "a missing draft");
});

test("a guest's work is kept when they choose a name", async () => {
  const guest = await createGuest();
  assert.equal(guest.guest, true);
  await sync(guest.id, { events: [event("e1")] });
  assert.equal(await checkPassword(guest.name, "none"), "wrong", "nobody can sign in as a guest");
  await newUser("taken");
  assert.equal(await nameGuest(guest, "taken", "correct horse"), null);
  const named = (await nameGuest(guest, "frances", "correct horse"))!;
  assert.deepEqual(named, { id: guest.id, name: "frances", guest: false });
  assert.deepEqual(await checkPassword("frances", "correct horse"), named);
  assert.equal(await nameGuest(guest, "hijack", "correct horse"), null, "only a guest can be named");
});

test("a guest's work joins an account they already have, and reaches its other devices", async () => {
  const [guest, user] = [await createGuest(), await newUser("katherine")];
  const { cursor } = await sync(user.id, { events: [event("mine")], drafts: [{ key: "k", text: "newer", at: 9 }] });
  await sync(guest.id, { events: [event("guest")], drafts: [{ key: "k", text: "older", at: 3 }], attempts: [attempt("a1")] });
  await moveWork(guest.id, user.id);
  const news = await sync(user.id, { cursor });
  assert.deepEqual([news.events.map((e: any) => e.id), news.drafts], [["guest"], []]);
  assert.equal((await attemptsAt(user.id, "1:s1-build")).length, 1);
});

test("deleting an account removes everything", async () => {
  const { id } = await newUser("tony");
  await sync(id, { events: [event("e1")], drafts: [{ key: "k", text: "x", at: 1 }], attempts: [attempt("a1")] });
  const { query } = await db();
  await query("delete from users where id = $1", [id]);
  for (const table of ["events", "drafts", "attempts"]) assert.equal((await query(`select 1 from ${table} where user_id = $1`, [id])).length, 0);
});

test("bad data is refused", async () => {
  const { id } = await newUser("dennis");
  for (const bad of [
    { events: "x" }, { events: [event("e", { day: "2027-02-31" })] }, { events: [event("e", { ticks: 5 })] }, { events: [event("e", { passed: [1] })] }, { events: [event("e", { day: "today" })] }, { events: [event("e", { type: "admin" })] }, { events: [event("e", { ok: "yes" })] },
    { events: [event("e", { key: "a\0b" })] }, { events: [null] }, { events: Array(501).fill(event("e")) }, { cursor: "1; drop table users" },
    { drafts: [{ key: "k", text: "x".repeat(100_001), at: 1 }] }, { events: [{ ...event("e"), type: "eval" }] }, { attempts: [attempt("a", { kind: "x" })] }, { attempts: [attempt("a", { code: "x".repeat(100_001) })] },
  ]) await assert.rejects(sync(id, bad as any), { status: 400 });
});

test.after(async () => { setTimeout(() => process.exit(), 100).unref(); });
