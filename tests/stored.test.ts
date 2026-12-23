// What the browser keeps: damaged data, two tabs at once, and finding what the database refuses.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { LearningEvent } from "../lib/learning.ts";
import { type Stored, EMPTY, adopt, asideCount, batchSize, clean, fingerprint, have, madeAgain, answerDraft, examDraft, leftOut, savedAt, examKey, examStage, merge, nextBatch, openExams, readExam, receive, resultId, retryAside, sameWork, sendAll, sent, setAside, submission } from "../lib/stored.ts";
import { isDay, validEvent, wellFormed } from "../lib/valid.ts";

const event = (id: string, at = 1): LearningEvent => ({ id, at, day: "2027-03-01", type: "check", key: "1:s1-build", ok: true });
const attempt = (id: string) => ({ id, at: 1, key: "1:s1-build", kind: "check" as const, code: "x", result: {} });
const owner = { id: "o1", name: "ada", guest: false };
const add = (s: Stored, id: string, at = 1): Stored => ({ ...s, events: [...s.events, event(id, at)], unsent: [...s.unsent, id] });
const draft = (s: Stored, key: string, text: string, at: number): Stored => ({ ...s, drafts: { ...s.drafts, [key]: { text, at } }, unsentDrafts: [...new Set([...s.unsentDrafts, key])] });

test("only days that exist are accepted", () => {
  assert.deepEqual(["2027-02-28", "2028-02-29", "2027-12-31"].map(isDay), [true, true, true]);
  assert.deepEqual(["2027-02-29", "2027-02-31", "2027-13-01", "2027-00-10", "9999-12-31", "today", 5, null].map(isDay), Array(8).fill(false));
});

test("events that would break a page are refused", () => {
  const score = { lesson: 1, version: "A", at: 1, build: 1, debug: 1, explain: 1, quiz: 1, total: 1, access: true, passed: true, failed: [] };
  assert.ok(validEvent({ ...event("a"), type: "eval", score }));
  for (const bad of [{ ticks: 3 }, { passed: "x" }, { passed: [1] }, { picked: "a" }, { day: "2027-02-31" }, { type: "eval", score: { ...score, total: "1" } }, { type: "eval", score: { ...score, missed: [null] } }, { type: "eval", score: {} }])
    assert.equal(validEvent({ ...event("a"), ...bad }), false, JSON.stringify(bad));
});

test("half of a character pair is replaced, and everything else is kept", () => {
  assert.deepEqual(wellFormed({ a: ["ok 😀", "bad \ud800"], "k\udc00": 1, n: null }), { a: ["ok 😀", "bad \ufffd"], "k\ufffd": 1, n: null });
});

test("damaged data is dropped and the rest is kept", () => {
  for (const nothing of [null, 5, "x", [], { events: 5, drafts: "x", unsent: {}, owner: 3 }]) assert.deepEqual(clean(nothing), EMPTY);
  const s = clean({ events: [event("a"), null, { ...event("b"), day: "2027-99-99" }], unsent: ["a", "b", "gone"], drafts: { ok: { text: "x", at: 1 }, bad: 5, worse: { text: 7, at: 1 } }, unsentDrafts: ["ok", "bad"], cursor: "7", owner });
  assert.deepEqual([s.events.map((e) => e.id), s.unsent, Object.keys(s.drafts), s.unsentDrafts, s.cursor, s.owner], [["a"], ["a"], ["ok"], ["ok"], 0, owner]);
});

test("a damaged evaluation is ignored", () => {
  const exam = { lesson: 1, version: "A", startedAt: 1, quiz: {}, explain: {} };
  assert.deepEqual(readExam(JSON.stringify(exam)), exam);
  for (const bad of ["{", "5", "null", undefined, JSON.stringify({ ...exam, quiz: null }), JSON.stringify({ ...exam, submitted: true }), JSON.stringify({ ...exam, explain: { 0: 5 } }), JSON.stringify({ ...exam, ticks: { 0: 1 } })])
    assert.equal(readExam(bad), null);
});

test("two tabs that write at the same moment both keep everything", () => {
  const start = add({ ...EMPTY, owner }, "a");
  const one = draft(add(start, "b", 2), "k", "from tab one", 10), two = draft(add(start, "c", 3), "k", "from tab two", 11);
  const x = merge(one, two), y = merge(two, one);
  assert.ok(sameWork(x, y), "both tabs reach the same result");
  assert.deepEqual([x.events.map((e) => e.id), x.unsent, x.drafts.k.text, x.unsentDrafts], [["a", "b", "c"], ["a", "b", "c"], "from tab two", ["k"]]);
  assert.ok(sameWork(merge(x, y), x), "and then stay there");
});

test("what one tab has sent is not sent again by the other", () => {
  const start = { ...draft(add({ ...EMPTY, owner }, "a"), "k", "x", 5), unsentAttempts: [attempt("t")] };
  const done = sent(start, nextBatch(start));
  for (const m of [merge(start, done), merge(done, start)]) assert.deepEqual([m.unsent, m.unsentDrafts, m.unsentAttempts, m.events.length], [[], [], [], 1]);
  const later = add(start, "new", 9);
  assert.deepEqual(merge(done, later).unsent, ["new"]);
});

test("sending everything again wins over a tab that thinks it was sent", () => {
  const done = sent(add({ ...EMPTY, owner }, "a"), { events: ["a"], drafts: [], attempts: [] });
  const again = sendAll(done, owner);
  for (const m of [merge(done, again), merge(again, done)]) assert.deepEqual([m.unsent, m.cursor], [["a"], 0]);
});

test("after signing out, another tab can't bring the old work back", () => {
  const old = add({ ...EMPTY, owner }, "a"), out = { ...EMPTY, resets: 1 };
  assert.deepEqual(merge(old, out), out);
  assert.deepEqual(merge(out, old), out);
});

/** Sends like sync.ts does, to a server that refuses some things. */
function send(s: Stored, refuses: (id: string) => boolean) {
  let requests = 0, limit = Infinity;
  const stored: string[] = [];
  while (s.unsent.length + s.unsentDrafts.length + s.unsentAttempts.length) {
    assert.ok(++requests < 200, "it never ends");
    const b = nextBatch(s, limit), ids = [...b.events, ...b.drafts.map((d) => d.key), ...b.attempts.map((x) => x.id)];
    if (!ids.some(refuses)) { stored.push(...ids); s = sent(s, b); }
    else if (batchSize(b) > 1) limit = Math.ceil(batchSize(b) / 2);
    else { s = setAside(s, b); limit = Infinity; }
  }
  return { s, stored, requests };
}
test("one thing that is refused doesn't hold up the rest", () => {
  let s: Stored = { ...EMPTY, owner, unsentAttempts: [attempt("t1"), attempt("bad-attempt"), attempt("t2")] };
  for (let i = 0; i < 300; i++) s = add(s, i === 150 ? "bad-event" : `e${i}`, i);
  s = draft(draft(s, "good", "x", 1), "bad-draft", "x", 1);
  const { s: after, stored, requests } = send(s, (id) => id.startsWith("bad"));
  assert.equal(stored.length, 299 + 1 + 2);
  assert.deepEqual([after.aside.events, after.aside.drafts, after.aside.attempts.map((x) => x.id)], [["bad-event"], ["bad-draft"], ["bad-attempt"]]);
  assert.ok(requests < 60, `${requests} requests`);
  const again = retryAside(after);
  assert.equal(asideCount(again), 0);
  assert.deepEqual([again.unsent, again.unsentDrafts, again.unsentAttempts.length], [["bad-event"], ["bad-draft"], 1]);
  assert.deepEqual(clean(JSON.parse(JSON.stringify(after))).aside, after.aside, "it survives a reload");
});

test("only confirmed work counts as held by the database", () => {
  const s = draft(sent(add(add({ ...EMPTY, owner }, "a"), "b"), { events: ["a"], drafts: [], attempts: [] }), "k", "x", 5);
  assert.deepEqual(have(s), { events: fingerprint(["a"]), drafts: {}, changed: ["k"] });
  assert.deepEqual(have(sent(s, nextBatch(s))), { events: fingerprint(["b", "a"]), drafts: { k: 5 }, changed: [] });
  assert.equal(new Set([[], ["a"], ["b"], ["a", "b"], ["ab"], ["a", "a"]].map(fingerprint)).size, 6);
});

test("newer code here is not replaced by older code from the database", () => {
  const s = draft({ ...EMPTY, owner }, "k", "newer", 9), nothing = { events: [], drafts: [], attempts: [] };
  const got = (text: string, at: number) => receive(s, nothing, { lost: false, events: [], drafts: [{ key: "k", text, at }], cursor: 1 }).drafts.k.text;
  assert.deepEqual([got("older", 5), got("newest", 12)], ["newer", "newest"]);
});

test("signing in keeps the same person's work, and never mixes it with another's", () => {
  const work = add({ ...EMPTY, owner }, "a"), guest = { ...work, owner: { id: "g", name: "guest:1", guest: true } };
  const by = (s: Stored, account: { id: string; name: string }, create: boolean, keep: boolean) => { const n = adopt(s, account, { create, keep }); return [n.owner!.id, n.unsent.join()]; };
  const sentWork = sent(work, nextBatch(work));
  assert.deepEqual(by(sentWork, owner, false, false), ["o1", ""], "the same account");
  assert.deepEqual(by(sentWork, { id: "o2", name: "ada" }, false, true), ["o2", "a"], "made again on another device, and they want their work in it");
  assert.deepEqual(by(sentWork, { id: "o2", name: "ada" }, false, false), ["o2", ""], "made again, and they don't");
  assert.deepEqual([madeAgain(work, { id: "o2", name: "ada" }), madeAgain(work, owner), madeAgain(work, { id: "o3", name: "bob" }), madeAgain(guest, { id: "o2", name: "guest:1" })], [true, false, false, false]);
  assert.deepEqual(by(sentWork, { id: "o2", name: "ada" }, true, true), ["o2", "a"], "made again here");
  assert.deepEqual(by(work, { id: "o3", name: "bob" }, false, true), ["o3", ""], "somebody else");
  assert.deepEqual(by(work, { id: "o3", name: "bob" }, true, false), ["o3", ""], "somebody else, with a new account");
  const bobs = adopt(work, { id: "o3", name: "bob" }, { create: false, keep: false });
  for (const m of [merge(bobs, work), merge(work, bobs)]) assert.deepEqual([m.owner!.id, m.events.length], ["o3", 0], "another open tab can't bring the old work back");
  assert.deepEqual(by(guest, owner, false, true), ["o1", "a"], "a guest who keeps their work");
  assert.deepEqual(by(guest, owner, false, false), ["o1", ""], "a guest who doesn't");
});

test("what the database already has is not sent to it again", () => {
  const s = add(add({ ...EMPTY, owner }, "a"), "b", 2);
  const next = receive(s, { events: [], drafts: [], attempts: [] }, { lost: false, events: [event("a"), event("c", 3)], drafts: [], cursor: 7 });
  assert.deepEqual([next.unsent, next.events.map((e) => e.id), next.cursor], [["b"], ["a", "b", "c"], 7]);
});

test("two devices can't overwrite each other's evaluation", () => {
  const start = (lesson: number, startedAt: number, note: string) => ({ key: examKey({ lesson, startedAt }), text: JSON.stringify({ lesson, version: "A", startedAt, quiz: {}, explain: { 0: note } }), at: startedAt });
  const a = start(1, 100, "first"), b = start(1, 200, "second"), c = start(0, 300, "foundation");
  const s = receive(draft({ ...EMPTY, owner }, a.key, a.text, a.at), { events: [], drafts: [], attempts: [] }, { lost: false, events: [], drafts: [b, c], cursor: 1 });
  const texts = Object.fromEntries(Object.entries(s.drafts).map(([k, d]) => [k, d.text!]));
  assert.deepEqual(openExams(texts).map((e) => e.explain[0]), ["first", "second", "foundation"]);
  assert.equal(new Set([a, b, c].map((e) => examDraft(e.key, "1:eval-a-build"))).size, 3);
});

test("an evaluation from before each had its own place can still be finished", () => {
  const old = JSON.stringify({ lesson: 1, version: "A", startedAt: 5, quiz: {}, explain: {} });
  assert.deepEqual(openExams({ $exam: old, "$exam:1:9": "{", "exam:1:x": "code" }).map((e) => e.key), ["$exam"]);
  assert.equal(examDraft("$exam", "1:eval-a-build"), "exam:1:eval-a-build");
});

const texts = (s: Stored) => Object.fromEntries(Object.entries(s.drafts).flatMap(([k, d]) => (d.text === null ? [] : [[k, d.text]])));
const times = (s: Stored) => Object.fromEntries(Object.entries(s.drafts).map(([k, d]) => [k, d.at]));

test("two devices that answer the same evaluation keep each other's answers", () => {
  const e = { lesson: 1, startedAt: 100 }, begun = draft({ ...EMPTY, owner }, examKey(e), JSON.stringify({ ...e, version: "A", quiz: {}, explain: {} }), 100);
  const laptop = draft(draft(begun, answerDraft(e, "explain/0"), "laptop", 101), answerDraft(e, "explain/0"), "laptop, longer", 110);
  const phone = [["explain/1", "phone"], ["quiz/0", "2"], ["cause", "1"], ["ticks/1/50", "[0,2]"]].reduce((s, [place, text], i) => draft(s, answerDraft(e, place as "cause"), text, 102 + i), begun);
  const got = { lost: false, events: [], cursor: 1, drafts: Object.entries(phone.drafts).map(([key, d]) => ({ key, ...d })) };
  const both = receive(laptop, { events: [], drafts: [], attempts: [] }, got), [exam] = openExams(texts(both), times(both));
  assert.deepEqual([exam.explain, exam.quiz, exam.cause, exam.ticks, exam.changedAt], [{ 0: "laptop, longer", 1: "phone" }, { 0: 2 }, 1, {}, 110]);
  assert.deepEqual(openExams(texts(both), {}, new Set([resultId(e)])), [], "a finished evaluation never comes back");
});

test("answers saved inside an evaluation, as before, are still there and can be changed", () => {
  const e = { lesson: 1, startedAt: 5 }, old = JSON.stringify({ ...e, version: "A", quiz: { 0: 1 }, explain: { 0: "old", 1: "kept" }, cause: 2 });
  for (const key of ["$exam", examKey(e)]) {
    const [exam] = openExams({ [key]: old, [answerDraft(e, "explain/0")]: "new", [answerDraft(e, "quiz/1")]: "damaged" });
    assert.deepEqual([exam.explain, exam.quiz, exam.cause], [{ 0: "new", 1: "kept" }, { 0: 1 }, 2]);
  }
});

test("of two results for one evaluation, every device keeps the one in the database", () => {
  const score = (total: number) => ({ lesson: 1, version: "A", at: 1, build: 1, debug: 1, explain: 1, quiz: 1, total, access: true, passed: true, failed: [] });
  const result = (total: number): LearningEvent => ({ id: "eval-1-5", at: 1, day: "2027-03-01", type: "eval", score: score(total) });
  const s = receive({ ...EMPTY, owner, events: [result(0.8)], unsent: ["eval-1-5"] }, { events: ["eval-1-5"], drafts: [], attempts: [] }, { lost: false, events: [result(0.9)], drafts: [], cursor: 1 });
  assert.deepEqual(s.events, [result(0.9)]);
  const mine = { ...EMPTY, owner, events: [result(0.8)], unsent: ["eval-1-5"] };
  assert.deepEqual([merge(mine, s).events, merge(s, mine).events], [[result(0.9)], [result(0.9)]], "two tabs agree as well");
  const refused = setAside(mine, { events: ["eval-1-5"], drafts: [], attempts: [] });
  assert.deepEqual([merge(refused, s).events, merge(s, refused).events], [[result(0.9)], [result(0.9)]], "a result that was refused doesn't count either");
});

test("an evaluation of the very first format and newer ones keep their own code", () => {
  const old = { lesson: 1, startedAt: 5 }, text = (e: object) => JSON.stringify({ ...e, version: "A", quiz: {}, explain: {} });
  const newer = [{ lesson: 1, startedAt: 9 }, { lesson: 0, startedAt: 9 }].flatMap((e): [string, string][] => [[examKey(e), text(e)], [answerDraft(e, "explain/0"), "mine"], [examDraft(examKey(e), `${e.lesson}:eval-a-build`), "code"]]);
  const drafts = Object.fromEntries([["$exam", text(old)], ["exam:1:eval-a-build", "old code"], [answerDraft(old, "cause"), "1"], ...newer]);
  const exams = openExams(drafts, { "exam:1:eval-a-build": 50, [examDraft(examKey({ lesson: 1, startedAt: 9 }), "1:eval-a-build")]: 60 });
  assert.deepEqual(exams.map((e) => [e.key, e.changedAt]), [["$exam", 50], ["$exam:0:9", 9], ["$exam:1:9", 60]]);
});

test("the first submission counts, its answers can't change, and marks for another one don't count", () => {
  const e = { lesson: 1, startedAt: 100 }, begun = draft({ ...EMPTY, owner }, examKey(e), JSON.stringify({ ...e, version: "A", quiz: {}, explain: {} }), 100);
  const submit = (s: Stored, at: number, said: string) => {
    const place = submission(e, at), result = { lesson: 1, version: "A", at, build: 1, debug: 1, quiz: 1, access: true, failed: [] };
    return draft(s, place.key, JSON.stringify({ ...e, version: "A", quiz: { 0: 1 }, explain: { 0: said }, submitted: true, result }), place.at);
  };
  const first = submit(begun, 200, "first"), late = draft(draft(submit(begun, 300, "second"), answerDraft(e, "explain/0"), "late", 310), answerDraft(e, "ticks/0/300"), "[1]", 320);
  const nothing = { events: [], drafts: [], attempts: [] }, send = (s: Stored) => ({ lost: false, events: [], cursor: 1, drafts: Object.entries(s.drafts).map(([key, d]) => ({ key, ...d })) });
  for (const s of [receive(first, nothing, send(late)), receive(late, nothing, send(first)), merge(first, late), merge(late, first)]) {
    const [exam] = openExams(texts(s), times(s));
    assert.deepEqual([exam.explain, exam.result?.at, exam.ticks, exam.changedAt], [{ 0: "first" }, 200, {}, 320]);
  }
});

test("marks and answers inside an older evaluation are read", () => {
  const e = { lesson: 1, startedAt: 5 }, result = { lesson: 1, version: "A", at: 6, build: 1, debug: 1, quiz: 1, access: true, failed: [] };
  const [exam] = openExams({ $exam: JSON.stringify({ ...e, version: "A", quiz: {}, explain: { 0: "x" }, ticks: { 0: [2] }, submitted: true, result }) });
  assert.deepEqual([exam.ticks, exam.submitted], [{ 0: [2] }, true]);
});

test("an evaluation is running, over, or waiting for marks", () => {
  const e = { lesson: 0, version: "A", startedAt: 1000, quiz: {}, explain: {} };
  assert.deepEqual([examStage(e, 60, 1000), examStage(e, 60, 1000 + 3_600_000), examStage({ ...e, submitted: true }, 60, 9e12)], ["running", "over", "marks"]);
});

test("the time of a submission changes when an evaluation was last changed", () => {
  const e = { lesson: 1, startedAt: 5 }, base = JSON.stringify({ ...e, version: "A", quiz: {}, explain: {} }), place = submission(e, 900);
  const result = { lesson: 1, version: "A", at: 900, build: 1, debug: 1, quiz: 1, access: true, failed: [] };
  const [exam] = openExams({ [examKey(e)]: base, [place.key]: JSON.stringify({ ...JSON.parse(base), submitted: true, result }), [answerDraft(e, "ticks/0/900")]: "[2]" }, { [place.key]: place.at });
  assert.deepEqual([exam.changedAt, exam.ticks], [900, { 0: [2] }]);
  assert.deepEqual([savedAt(place), savedAt({ key: answerDraft(e, "cause"), at: 7 })], [900, 7]);
});

test("what wasn't submitted is found, in both formats", () => {
  const e = { lesson: 1, startedAt: 5 }, base = { ...e, version: "A", quiz: { 0: 1, 1: 2 }, cause: 3, explain: { 0: "same" } };
  const result = { lesson: 1, version: "A", at: 9, build: 1, debug: 1, quiz: 1, access: true, failed: [] };
  for (const key of [examKey(e), "$exam"]) {
    const same = { [key]: JSON.stringify(base), [answerDraft(e, "explain/0")]: "same ", [answerDraft(e, "quiz/0")]: "1", [answerDraft(e, "cause")]: "3", [examDraft(key, "1:x")]: "code" };
    assert.deepEqual(leftOut(same, e), { explain: {}, code: {}, options: 0 }, "not submitted yet");
    const sentText = { [submission(e, 9).key]: JSON.stringify({ ...base, submitted: true, result, code: { "1:x": "code" } }) };
    assert.deepEqual(leftOut({ ...same, ...sentText }, e), { explain: {}, code: {}, options: 0 }, "nothing is missing");
    const more = { ...same, ...sentText, [answerDraft(e, "explain/1")]: "late", [answerDraft(e, "quiz/1")]: "0", [examDraft(key, "1:x")]: "more code" };
    assert.deepEqual(leftOut(more, e), { explain: { 1: "late" }, code: { "1:x": "more code" }, options: 1 });
    assert.deepEqual(leftOut(more, e, 9), leftOut(more, e), "the result is for this submission");
    assert.deepEqual(leftOut({ ...more, [answerDraft(e, "explain/0")]: "graded" }, e, 12), { explain: { 0: "same" }, code: { "1:x": "code" }, options: 1 }, "the result is for another one, so this one is left out");
    const blank = { ...more, ...{ [submission(e, 9).key]: JSON.stringify({ ...base, quiz: {}, cause: undefined, submitted: true, result, code: {} }) } };
    assert.equal(leftOut(blank, e, 12).options, 0, "nobody chose an option in the one that is left out");
  }
});
