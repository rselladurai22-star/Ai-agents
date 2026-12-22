// The evaluation's pass rules, from "Lesson evaluation" in docs/PLAN.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Graded, WEIGHTS, finish, grade } from "../lib/scoring.ts";
import { validEvent } from "../lib/valid.ts";

const results = (ok: number, of: number, name = "test_x") => Array.from({ length: of }, (_, i) => ({ name: `${name}${i}`, label: `${name} ${i}`, ok: i < ok }));
const choice = (answer: number, topic: string) => ({ body: "", options: ["a", "b", "c"], answer, skill: "1:tools", topic });
const quiz = [0, 1, 2, 0, 1].map((a, i) => choice(a, `topic ${i}`));
const all = { 0: 0, 1: 1, 2: 2, 3: 0, 4: 1 };
const marked = (change = {}) => grade({ lesson: 1, version: "A", at: 1, build: results(4, 4), debug: results(4, 4), cause: choice(1, ""), picked: 1, quiz, answers: all, ...change });
const graded = (change: Partial<Graded>): Graded => ({ ...marked(), ...change });
const full = [{ written: true, ticks: 4, of: 4 }, { written: true, ticks: 3, of: 3 }];
const explain = (share: number) => [{ written: true, ticks: share * 100, of: 100 }];

test("everything right is 100%", () => {
  const s = finish(marked(), full);
  assert.deepEqual([s.build, s.debug, s.explain, s.quiz, Math.round(s.total * 100), s.passed], [1, 1, 1, 1, 100, true]);
  assert.ok(validEvent({ id: "x", at: 1, day: "2027-03-01", type: "eval", score: s }), "the result can be stored");
});

test("the weights are 40, 25, 20 and 15", () => {
  assert.deepEqual(WEIGHTS, { build: 0.4, debug: 0.25, explain: 0.2, quiz: 0.15 });
  const none = { build: 0, debug: 0, quiz: 0 };
  const only = (g: Partial<Graded>, e = 0) => Math.round(finish(graded({ ...none, ...g }), explain(e)).total * 100);
  assert.deepEqual([only({ build: 1 }), only({ debug: 1 }), only({}, 1), only({ quiz: 1 })], [40, 25, 20, 15]);
});

test("80% overall passes and 79% does not", () => {
  // Only the build changes: 0.4 x + 0.6
  assert.equal(finish(graded({ build: 0.6, debug: 0.84, quiz: 1 }), explain(1)).passed, true, "0.24 + 0.21 + 0.2 + 0.15 = 0.80");
  const s = finish(graded({ build: 0.6, debug: 0.8, quiz: 1 }), explain(1));
  assert.deepEqual([Math.round(s.total * 100), s.passed], [79, false]);
});

test("one part below 60% fails, however good the rest is", () => {
  for (const part of ["build", "debug", "quiz"] as const) {
    assert.equal(finish(graded({ [part]: 0.6 }), explain(1)).passed, true, `${part} at 60%`);
    assert.equal(finish(graded({ [part]: 0.59 }), explain(1)).passed, false, `${part} at 59%`);
  }
  assert.equal(finish(marked(), explain(0.6)).passed, true);
  assert.equal(finish(marked(), explain(0.59)).passed, false);
});

test("a failed privacy test fails the evaluation", () => {
  const leak = marked({ build: [...results(20, 20), { name: "test_access_other", label: "Keeps bookings private", ok: false }] });
  assert.equal(leak.access, false);
  const s = finish(leak, full);
  assert.ok(s.total > 0.95);
  assert.equal(s.passed, false);
});

test("the cause is 30% of the debugging part, and a wrong one is reported", () => {
  const s = marked({ picked: 0 });
  assert.deepEqual([Math.round(s.debug * 100), s.cause], [70, false]);
  assert.equal(marked({ picked: undefined }).cause, false);
  assert.equal(Math.round(marked({ debug: results(0, 4) }).debug * 100), 30);
});

test("missed questions are named by topic", () => {
  const s = marked({ answers: { ...all, 1: 0, 4: undefined } });
  assert.deepEqual(s.missed, [{ skill: "1:tools", topic: "topic 1" }, { skill: "1:tools", topic: "topic 4" }]);
  assert.equal(s.quiz, 0.6);
});

test("a blank explanation scores nothing, whatever is ticked", () => {
  assert.equal(finish(marked(), [{ written: false, ticks: 4, of: 4 }, full[1]]).explain, 0.5);
});
