// Which lesson Today carries on with. The rules are in lib/status.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { getOutlines, getSkills, getStages } from "../lib/course.ts";
import { type LearningEvent, type NewEvent, replay } from "../lib/learning.ts";
import { courseOrder, currentLesson, lessonName, lessonStatus, nextUnfinished, practiseAfter, skipped } from "../lib/status.ts";
import type { EvalScore } from "../lib/types.ts";

// The rules are tried on three lessons, so that they can be checked by hand whatever else is ready.
const ready = getOutlines(), lessons = ready.filter((l) => [101, 0, 1].includes(l.number)), skills = getSkills();
const state = (...events: NewEvent[]) => replay(events.map((e, i): LearningEvent => ({ id: String(i), at: i, day: "2027-03-01", ...e })), skills);
const step = (key: string): NewEvent => ({ type: "answer", key, ok: true, picked: 0 });
const score = (lesson: number, passed: boolean): NewEvent => ({ type: "eval", score: { lesson, version: "A", at: 0, build: 1, debug: 1, explain: 1, quiz: 1, access: true, total: 1, passed, failed: [] } satisfies EvalScore });
const all = (lesson: number): NewEvent[] => [...lessons.find((l) => l.number === lesson)!.parts.flatMap((p) => p.steps.filter((s) => s.counts).map((s): NewEvent => ({ type: "check", key: s.key, ok: true }))), score(lesson, true)];
const current = (p: Parameters<typeof currentLesson>[0]) => currentLesson(p, lessons)?.number;

test("someone new begins with F1", () => assert.equal(current(state()), 101));
test("the order of the course: the foundation track, the short tour, then Lesson 1", () => {
  assert.deepEqual([1, 0, 102, 101, 2].sort(courseOrder), [101, 102, 0, 1, 2]);
  assert.deepEqual(lessons.map((l) => l.number), [101, 0, 1]);
  assert.deepEqual([101, 118, 0, 1].map(lessonName), ["F1", "F18", "Short tour", "Lesson 1"]);
});
test("the course list and the lesson folders agree", () => {
  const listed = getStages().flatMap((s) => s.lessons);
  assert.equal(new Set(listed.map((l) => l.number)).size, listed.length);
  for (const l of ready) assert.equal(listed.find((x) => x.number === l.number)?.title, l.title);
  assert.deepEqual(listed.map((l) => l.number), listed.map((l) => l.number).sort(courseOrder));
});
test("an unfinished lesson that was started comes first", () => {
  assert.equal(current(state(step("1:1-cannot-know-0"))), 1);
  assert.equal(current(state(step("0:s1-p"))), 0);
});
test("of two that were started, the one with the latest work", () => {
  assert.equal(current(state(step("0:s1-p"), step("1:1-cannot-know-0"))), 1);
  assert.equal(current(state(step("1:1-cannot-know-0"), step("0:s1-p"))), 0);
  assert.equal(current(state(step("0:s1-p"), step("1:1-cannot-know-0"), score(0, false))), 0);
});
test("the latest time counts, for a step, an evaluation and an open evaluation", () => {
  // A step that is done again later: both lessons have two pieces of work, and the last one decides.
  assert.equal(current(state(step("1:1-cannot-know-0"), step("0:s1-p"), { type: "check", key: "1:s1-build", ok: false }, { type: "hint", key: "0:s1-build" }, { type: "hint", key: "1:s1-build" })), 1);
  assert.equal(state(step("0:s1-p"), step("1:s1-build"), step("0:s1-p")).stepAt["0:s1-p"], 2);
  assert.equal(current(state(score(1, false), step("0:s1-p"), score(1, false))), 1);
  const later = state(step("0:s1-p"), step("1:1-cannot-know-0"));
  assert.equal(current({ ...later, exams: [{ lesson: 0, changedAt: 9 }] }), 0);
  assert.equal(current({ ...later, exams: [{ lesson: 0, changedAt: 0 }] }), 1);
});
test("code that was only typed or run counts by its time", () => {
  const both = state(step("1:1-cannot-know-0"), step("0:s1-p"));
  assert.equal(current(both), 0);
  assert.equal(current({ ...both, draftAt: { "1:s1-build": 9 } }), 1);
  assert.equal(current({ ...state(), draftAt: { "1:s1-build": 9, "0:s1-build": 10 } }), 0);
  assert.equal(current({ ...state(), draftAt: { "1:s1-build": 10, "0:s1-build": 9 } }), 1);
});
test("the tour is not for someone who works through the foundation track", () => {
  const f1 = lessons[0], f2 = { ...f1, number: 102, parts: f1.parts.map((p) => ({ ...p, steps: p.steps.map((s) => ({ ...s, key: s.key.replace("101:", "102:") })) })) }, both = [f1, f2, ...lessons.slice(1)];
  assert.equal(currentLesson(state(...all(101)), both)?.number, 102);
  assert.equal(nextUnfinished(state(...all(101)), both, 101)?.number, 102);
  assert.equal(nextUnfinished(state(...all(101)), both, 102)?.number, 1);
});
test("after a finished lesson, the next one", () => {
  assert.equal(current(state(...all(101))), 1);
  assert.equal(current(state(...all(0))), 1);
  assert.equal(current(state(...all(0), ...all(1))), undefined);
});
test("untouched foundation lessons aren't suggested to someone who began later", () => {
  assert.equal(current(state(...all(1))), undefined);
  assert.equal(current(state(step("0:s1-p"), ...all(1))), 0);
});
test("the button after a finished lesson leads to the next one with work left", () => {
  const next = (from: number, ...done: number[]) => nextUnfinished(state(...done.flatMap(all)), lessons, from)?.number;
  assert.deepEqual([next(101, 101), next(101, 0, 101), next(101, 0, 1, 101), next(0, 0), next(1, 1)], [1, 1, undefined, 1, undefined]);
});
test("a lesson that was skipped is named once everything else is finished", () => {
  const left = (...done: number[]) => skipped(state(...done.flatMap(all)), lessons)?.number;
  assert.deepEqual([left(1), left(0, 1), left(101, 1), left(101, 0, 1)], [101, 101, undefined, undefined]);
});
test("an evaluation, one that is open, or saved code is a start as well", () => {
  assert.equal(current(state(score(1, false))), 1);
  assert.equal(current({ ...state(), draftAt: { "1:s1-build": 5 } }), 1);
  assert.equal(current({ ...state(), exams: [{ lesson: 1, changedAt: 5 }] }), 1);
  const one = lessons.find((l) => l.number === 1)!;
  assert.equal(lessonStatus({ ...state(), draftAt: { "1:s1-build": 5 } }, one).name, "Learning");
  assert.equal(lessonStatus(state(), one).name, "Not started");
});
test("a version of the evaluation can lead to a skill of its own", () => {
  const zero = lessons.find((l) => l.number === 0)!;
  assert.equal(practiseAfter(zero, "A").explain, "0:context");
  assert.equal(practiseAfter(zero, "B").explain, "0:prediction");
  assert.equal(practiseAfter(zero, "B").debug, "0:sampling");
});
