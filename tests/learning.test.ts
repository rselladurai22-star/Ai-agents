import assert from "node:assert/strict";
import { test } from "node:test";
import { type LearningEvent, type NewEvent, type SkillOutline, addDays, dayOf, daysBetween, evidence, nextItem, planReviews, replay, skillStatus } from "../lib/learning.ts";

const items = [
  ...["r1", "r2", "r3", "r4", "r5", "r6"].map((id) => ({ id, level: "recall" as const })),
  ...["d1", "d2", "d3"].map((id) => ({ id, level: "diagnose" as const })),
  ...["c1", "c2"].map((id) => ({ id, level: "code" as const })),
  ...["g1", "g2", "g3"].map((id) => ({ id, level: "design" as const })),
];
const skill = (id: string): SkillOutline => ({ id, name: id, lesson: 1, projects: ["1:project-b", "1:project-c"], section: [`${id}-q`, `${id}-c`], items,
  steps: [{ key: `${id}-q`, dimension: "understanding", kind: "quiz", title: "", href: "" }, { key: `${id}-c`, dimension: "implementation", kind: "code", title: "", href: "" }],
  extra: { href: "", understandHref: "", needs: [], again: [], understand: [] } });
const START = "2027-03-01";

/** A pretend learner who opens the site on chosen days. */
class Learner {
  events: LearningEvent[] = [];
  skills: SkillOutline[];
  constructor(...ids: string[]) { this.skills = ids.map(skill); }
  add(day: string, e: NewEvent) { this.events.push({ id: String(this.events.length), at: this.events.length, day, ...e }); }
  get state() { return replay(this.events, this.skills); }
  finishSection(id: string, day = START) { this.add(day, { type: "answer", key: `${id}-q`, ok: true }); this.add(day, { type: "check", key: `${id}-c`, ok: true }); }
  /** Does the whole review that is due, and returns the items used. */
  review(id: string, day: string, how: "right" | "wrong" | "reminded" = "right") {
    const used: string[] = [];
    const before = this.state.reviews[id].results.length;
    while (this.state.reviews[id].results.length === before) {
      const item = nextItem(this.state.reviews[id], items)!;
      if (how === "reminded") this.add(day, { type: "review-help", skill: id, item: item.id });
      this.add(day, { type: "review", skill: id, item: item.id, ok: how !== "wrong" });
      used.push(item.id);
      assert.ok(used.length < 5, "the review never finishes");
    }
    return used;
  }
  due(id: string) { return this.state.reviews[id]?.due; }
}

test("calendar days ignore clock changes and month ends", () => {
  assert.equal(addDays("2027-03-27", 3), "2027-03-30");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(daysBetween("2027-10-30", "2027-11-02"), 3);
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
});

test("reviews start only when the whole section is finished", () => {
  const l = new Learner("a");
  l.add(START, { type: "answer", key: "a-q", ok: false });
  assert.equal(l.due("a"), undefined);
  l.add(START, { type: "check", key: "a-c", ok: false });
  assert.equal(l.due("a"), undefined);
  l.add("2027-03-04", { type: "check", key: "a-c", ok: true });
  assert.equal(l.due("a"), "2027-03-05");
});

test("a learner who is always right is reviewed after 1, 3, 7, 14 and 30 days", () => {
  const l = new Learner("a");
  l.finishSection("a");
  const gaps = [], used = [];
  let day = START;
  for (let i = 0; i < 6; i++) { const due = l.due("a"); gaps.push(daysBetween(day, due)); day = due; used.push(...l.review("a", day)); }
  assert.deepEqual(gaps, [1, 3, 7, 14, 30, 30]);
  const first = used.slice(0, 9);
  assert.equal(new Set(first).size, 9, "every review up to day 30 uses new situations");
  assert.deepEqual(first, ["r1", "r2", "r3", "r4", "d1", "d2", "c1", "g1", "g2"]);
});

test("a late review counts from the day it was done", () => {
  const l = new Learner("a");
  l.finishSection("a");
  l.review("a", "2027-03-06");
  assert.equal(l.due("a"), "2027-03-09");
});

test("needing a reminder repeats the same gap", () => {
  const l = new Learner("a");
  l.finishSection("a");
  l.review("a", "2027-03-02");
  l.review("a", "2027-03-05", "reminded");
  assert.equal(l.due("a"), "2027-03-08");
  assert.equal(l.state.reviews.a.results.at(-1)!.outcome, "helped");
});

test("a wrong answer brings the skill back the next day, with new questions", () => {
  const l = new Learner("a");
  l.finishSection("a");
  const seen = [...l.review("a", "2027-03-02"), ...l.review("a", "2027-03-05")];
  l.review("a", "2027-03-12", "wrong");
  assert.equal(l.due("a"), "2027-03-13");
  assert.equal(skillStatus(l.state, l.skills[0], "2027-03-12"), "Needs review");
  const again = l.review("a", "2027-03-13");
  assert.ok(again.every((i) => !seen.includes(i)), "unseen questions are used first");
  assert.notEqual(skillStatus(l.state, l.skills[0], "2027-03-13"), "Needs review");
});

test("one wrong answer out of two fails the review", () => {
  const l = new Learner("a");
  l.finishSection("a");
  l.add("2027-03-02", { type: "review", skill: "a", item: "r1", ok: true });
  l.add("2027-03-02", { type: "review", skill: "a", item: "r2", ok: false });
  assert.equal(l.state.reviews.a.results[0].outcome, "failed");
});

test("when every question has been seen, the oldest comes back first", () => {
  const l = new Learner("a");
  l.finishSection("a");
  let day = START;
  const used: string[] = [];
  for (let i = 0; i < 4; i++) { day = l.due("a"); used.push(...l.review("a", day, "wrong")); }
  assert.deepEqual(used, ["r1", "r2", "r3", "r4", "r5", "r6", "r1", "r2"]);
});

test("the same review done on two devices moves the schedule once", () => {
  const l = new Learner("a");
  l.finishSection("a");
  for (const item of ["r1", "r1", "r2", "r2"]) l.add("2027-03-02", { type: "review", skill: "a", item, ok: true });
  assert.equal(l.state.reviews.a.results.length, 1);
  assert.equal(l.due("a"), "2027-03-05");
});

test("Demonstrated needs a project alone and the evaluation; Retained needs an unseen problem after 14 days", () => {
  const l = new Learner("a");
  const status = (day: string) => skillStatus(l.state, l.skills[0], day);
  assert.equal(status(START), "Not started");
  l.add(START, { type: "answer", key: "a-q", ok: true });
  assert.equal(status(START), "Learning");
  l.add(START, { type: "check", key: "a-c", ok: true });
  assert.equal(status(START), "Practising");
  l.add(START, { type: "check", key: "1:project-b", ok: true });
  l.add(START, { type: "eval", score: { lesson: 1, version: "A", at: 0, build: 1, debug: 1, explain: 1, quiz: 1, access: true, total: 1, passed: true, failed: [] } });
  assert.equal(status(START), "Demonstrated");
  for (let i = 0; i < 3; i++) l.review("a", l.due("a"));
  assert.equal(status(l.due("a")), "Demonstrated", "a 7-day gap is not enough");
  const day = l.due("a");
  l.review("a", day);
  assert.equal(status(day), "Retained");
  assert.equal(status(addDays(l.due("a"), 30)), "Retained");
  assert.equal(status(addDays(l.due("a"), 31)), "Needs review", "evidence goes stale when a review is left too long");
});

test("a project passed with help does not demonstrate a skill", () => {
  const l = new Learner("a");
  l.add(START, { type: "solution", key: "1:project-b" });
  l.add(START, { type: "check", key: "1:project-b", ok: true });
  assert.equal(l.state.steps["1:project-b"].done, true);
  assert.ok(!l.state.steps["1:project-b"].ok);
});

test("passing the evaluation starts reviews for every skill, even skipped ones", () => {
  const l = new Learner("a", "b");
  l.add(START, { type: "eval", score: { lesson: 1, version: "A", at: 0, build: 1, debug: 1, explain: 1, quiz: 1, access: true, total: 1, passed: true, failed: [] } });
  assert.equal(l.due("a"), "2027-03-02");
  assert.equal(l.due("b"), "2027-03-02");
});

test("today's reviews fit in a quarter of the session, and the most urgent come first", () => {
  const l = new Learner("a", "b", "c", "d", "e");
  for (const s of l.skills) l.finishSection(s.id);
  l.review("a", "2027-03-02");                       // next due 5 March
  const today = "2027-03-05";
  const plan = planReviews(l.state, l.skills, today, 60);
  assert.equal(plan.now.length + plan.later.length, 5);
  assert.ok(plan.now.reduce((t, r) => t + r.minutes, 0) <= 15);
  assert.equal(plan.later.at(-1)!.skill.id, "a", "a is only just due, the others are three days late");
  for (const r of plan.now) l.review(r.skill.id, today);
  assert.equal(planReviews(l.state, l.skills, today, 60).now.length, 0, "enough for today");
  assert.ok(planReviews(l.state, l.skills, today, 240).now.length > 0, "a longer session has room for more");
});

test("at least one review is offered, however short the session", () => {
  const l = new Learner("a", "b");
  l.finishSection("a"); l.finishSection("b");
  assert.equal(planReviews(l.state, l.skills, "2027-03-02", 5).now.length, 1);
});

test("evidence counts only what was done without help", () => {
  const l = new Learner("a");
  l.add(START, { type: "hint", key: "a-c" });
  l.add(START, { type: "check", key: "a-c", ok: true });
  l.add(START, { type: "answer", key: "a-q", ok: false });
  l.add(START, { type: "answer", key: "a-q", ok: true });
  assert.deepEqual(evidence(l.state, l.skills[0], "implementation"), { alone: 0, of: 1 });
  assert.deepEqual(evidence(l.state, l.skills[0], "understanding"), { alone: 0, of: 1 }, "the first answer counts");
});
