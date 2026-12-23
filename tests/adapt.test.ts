// One test, or more, for each row of "When something goes wrong" in docs/PLAN.md.
// They use the real Lesson 1, so they also check that its content fits the rules.
import assert from "node:assert/strict";
import { test } from "node:test";
import { advise, canRetry, codeHelp, nextMilestone, projectIdea, weakestOf } from "../lib/adapt.ts";
import { type LearningEvent, type NewEvent, replay } from "../lib/learning.ts";
import { getOutlines, getSkills } from "../lib/course.ts";
import { nextPart, partDone } from "../lib/status.ts";
import type { EvalScore } from "../lib/types.ts";

const skills = getSkills(), lessons = getOutlines();
const D1 = "2027-03-01", D2 = "2027-03-02";
class Learner {
  events: LearningEvent[] = [];
  add(e: NewEvent, day = D1) { this.events.push({ id: String(this.events.length), at: this.events.length, day, ...e }); return this; }
  get state() { return replay(this.events, skills); }
  advice(day = D1) { return advise(this.state, skills, lessons, day); }
  /** Finishes a section with everything right, except for what is listed. */
  section(id: string, except: Record<string, NewEvent[]> = {}) {
    const k = skills.find((s) => s.id === id)!;
    for (const key of k.section) {
      if (except[key]) { except[key].forEach((e) => this.add(e)); continue; }
      const s = k.steps.find((x) => x.key === key);
      if (s?.kind === "code") this.add({ type: "check", key, ok: true });
      else this.add({ type: "answer", key, ok: true, ...(s?.kind === "explain" ? { ticks: Array.from({ length: s.points! }, (_, i) => i) } : { picked: 0 }) });
    }
    return this;
  }
}
const wrong = (key: string): NewEvent[] => [{ type: "answer", key, ok: false, picked: 2 }];
const badExplanation = (key: string): NewEvent[] => [{ type: "answer", key, ok: false, ticks: [] }];
const fails = (key: string, n: number): NewEvent[] => Array.from({ length: n }, () => ({ type: "check", key, ok: false }) as const);
const extra = (id: string) => skills.find((s) => s.id === id)!.extra;

test("nothing went wrong: no advice", () => {
  assert.deepEqual(new Learner().advice(), []);
  assert.deepEqual(new Learner().section("1:limits").section("1:tools").advice(D2), []);
});

test("explanation wrong: a different explanation, a simpler example and a new check", () => {
  const l = new Learner().section("1:tools", { "1:2-describe-4": wrong("1:2-describe-4") });
  const [a] = l.advice();
  assert.deepEqual([a.kind, a.skill, a.href], ["explain", "1:tools", "/lessons/1/extra-tools"]);
  assert.match(a.reason, /missed a question/);
  for (const key of extra("1:tools").again) l.add({ type: "answer", key, ok: true });
  assert.deepEqual(l.advice(), [], "the new questions settle it");
});

test("a failed review also leads to the different explanation", () => {
  const l = new Learner().section("1:tools");
  for (const item of ["tools-1", "tools-2"]) l.add({ type: "review", skill: "1:tools", item, ok: false }, D2);
  assert.equal(l.advice(D2)[0].kind, "explain");
});

test("explanation right, code failing: a partly written start, then alone from the starter", () => {
  const key = "1:s2-build";
  const l = new Learner().section("1:tools", { [key]: fails(key, 1) });
  assert.equal(codeHelp(l.state, key), false, "one failure is normal");
  l.add({ type: "check", key, ok: false });
  assert.equal(codeHelp(l.state, key), true);
  assert.deepEqual([l.advice()[0].kind, l.advice()[0].href], ["code", "/lessons/1/2-describe#s2-build"]);
  l.add({ type: "guided", key }).add({ type: "check", key, ok: true });
  assert.ok(l.state.steps[key].done && !l.state.steps[key].ok, "passing with help is not independent");
  assert.deepEqual(l.advice(), [], "not again on the same day");
  assert.equal(l.advice(D2)[0].kind, "alone");
  l.add({ type: "retry", key }, D2);
  assert.ok(!canRetry(l.state, key, D2));
  l.add({ type: "check", key, ok: true }, D2);
  assert.equal(l.state.steps[key].ok, true, "now it counts");
  assert.deepEqual(l.advice("2027-03-03"), []);
});

test("using a hint in the second try keeps it as helped", () => {
  const key = "1:s2-build";
  const l = new Learner().add({ type: "hint", key }).add({ type: "check", key, ok: true }).add({ type: "retry", key }, D2).add({ type: "hint", key }, D2).add({ type: "check", key, ok: true }, D2);
  assert.ok(!l.state.steps[key].ok);
  assert.equal(canRetry(l.state, key, "2027-03-03"), true);
});

test("wrong answers and failing code: the explanation comes first", () => {
  const l = new Learner().section("1:tools", { "1:2-describe-4": wrong("1:2-describe-4"), "1:s2-build": fails("1:s2-build", 3) });
  assert.equal(l.advice()[0].kind, "explain");
});

test("code passes, cannot explain it: prediction questions and a small change", () => {
  const l = new Learner().section("1:round-trip", { "1:3-round-trip-7": badExplanation("1:3-round-trip-7") });
  const [a] = l.advice();
  assert.deepEqual([a.kind, a.href], ["understand", "/lessons/1/extra-round-trip#read-round-trip-1"]);
  for (const key of extra("1:round-trip").understand) l.add(key.includes(":x-") ? { type: "check", key, ok: true } : { type: "answer", key, ok: true });
  assert.deepEqual(l.advice(), []);
});

test("an explanation with half of the points is good enough", () => {
  const l = new Learner().section("1:round-trip", { "1:3-round-trip-7": [{ type: "answer", key: "1:3-round-trip-7", ok: false, ticks: [0, 1] }] });
  assert.deepEqual(l.advice(), []);
});

test("project unfinished: ask why, then small steps, another project, or later", () => {
  const B = "1:project-b", C = "1:project-c";
  const start = () => new Learner().add({ type: "check", key: B, ok: false });
  assert.deepEqual(start().advice(), [], "still working on it today");
  assert.match(start().advice(D2)[0].reason, /what is in the way/);

  const steps = start().add({ type: "stuck", key: B, why: "steps" });
  assert.match(steps.advice()[0].reason, /small steps/);
  assert.equal(steps.state.steps[B].helped, true);

  const later = start().add({ type: "stuck", key: B, why: "time" });
  assert.deepEqual(later.advice(), [], "left alone until tomorrow");
  assert.match(later.advice(D2)[0].reason, /put this off/);

  const swap = start().add({ type: "stuck", key: B, why: "swap" });
  assert.equal(swap.advice()[0].href, "/lessons/1/projects#project-c");
  swap.add({ type: "check", key: C, ok: true });
  assert.deepEqual(swap.advice(D2), [], "the replacement counts");
});

test("a stuck project suggests an idea that it uses, also when another skill is weaker", () => {
  for (const project of ["101:project-a", "101:project-b", "101:project-c"]) {
    const used = skills.filter((k) => k.steps.some((s) => s.key === project)), other = skills.find((k) => k.lesson === 101 && !used.includes(k))!;
    const l = new Learner(), here = skills.filter((k) => k.lesson === 101);
    for (const k of here) l.section(k.id, k === other ? Object.fromEntries(k.section.map((key) => [key, wrong(key)])) : {});
    assert.equal(weakestOf(l.state, here), other);
    assert.ok(used.includes(projectIdea(l.state, skills, project).idea), project);
    assert.equal(projectIdea(new Learner().state, skills, project).idea, used[0]);
  }
});
test("a replacement project also completes that part of the lesson", () => {
  const l = new Learner(), part = lessons.find((l) => l.number === 1)!.parts.find((p) => p.slug === "projects")!;
  for (const s of part.steps.filter((x) => x.counts && x.key !== "1:project-b")) l.add({ type: "answer", key: s.key, ok: true });
  assert.equal(partDone(l.state, part).done, partDone(l.state, part).of - 1);
  l.add({ type: "check", key: "1:project-c", ok: true });
  assert.equal(partDone(l.state, part).done, partDone(l.state, part).of);
  assert.equal(nextPart(l.state, lessons.find((l) => l.number === 1)!)!.slug, "1-cannot-know");
});

test("a project built with help: build the other one alone", () => {
  const l = new Learner().add({ type: "stuck", key: "1:project-b", why: "steps" }).add({ type: "check", key: "1:project-b", ok: true });
  assert.deepEqual([l.advice()[0].kind, l.advice()[0].href], ["alone", "/lessons/1/projects#project-c"]);
});

test("same skill missed twice: back to the weakest skill underneath it, once", () => {
  const l = new Learner().section("1:limits").section("1:tools", { "1:s2-build": [{ type: "hint", key: "1:s2-build" }, { type: "check", key: "1:s2-build", ok: true }] })
    .section("1:round-trip", { "1:3-round-trip-4": wrong("1:3-round-trip-4") });
  const [first, second] = extra("1:round-trip").again;
  l.add({ type: "answer", key: first, ok: false }).add({ type: "answer", key: second, ok: true });
  const [a] = l.advice();
  assert.deepEqual([a.kind, a.skill, a.href], ["earlier-skill", "1:round-trip", "/lessons/1/extra-tools"], "tools was done with a hint, limits was perfect");
  for (const key of extra("1:tools").again) l.add({ type: "answer", key, ok: true });
  assert.ok(!l.advice().some((x) => x.kind === "earlier-skill"), "going back once is enough");
});

test("two failed reviews in a row also count as missing it twice", () => {
  const l = new Learner().section("1:limits").section("1:tools");
  for (const [item, day] of [["tools-1", D2], ["tools-2", D2], ["tools-3", "2027-03-03"], ["tools-4", "2027-03-03"]]) l.add({ type: "review", skill: "1:tools", item, ok: false }, day);
  assert.deepEqual([l.advice("2027-03-03")[0].kind, l.advice("2027-03-03")[0].href], ["earlier-skill", "/lessons/1/extra-limits"]);
});

const everySection = () => { const l = new Learner(); for (const k of skills) l.section(k.id); return l; };
const failed = (score: Partial<EvalScore>): NewEvent => ({ type: "eval", score: { lesson: 1, version: "A", at: 0, build: 1, debug: 1, explain: 1, quiz: 1, access: true, total: 0.7, passed: false, failed: [], ...score } });

test("failed evaluation: practise what was missed in it", () => {
  const cases: [string, Partial<EvalScore>, string, RegExp][] = [
    ["a privacy test", { access: false, build: 0.5 }, "1:failures", /private/],
    ["the lowest part", { build: 0.7, debug: 0.3 }, "1:tracing", /30% on “Diagnose”/],
    ["the build", { build: 0.4 }, "1:round-trip", /40% on “Build”/],
    ["only questions", { quiz: 0.6, missed: [{ skill: "1:tools", topic: "Who runs a tool" }] }, "1:tools", /Who runs a tool/],
  ];
  for (const [what, score, skill, reason] of cases) {
    const [a] = everySection().add(failed(score)).advice();
    assert.deepEqual([a.skill, a.href], [skill, extra(skill).href], what);
    assert.match(a.reason, reason);
    assert.match(a.title, /before you retake the evaluation/);
    assert.doesNotMatch(a.reason, /weakest/);
  }
});

test("failed evaluation: each version leads to the skill that it tested", () => {
  const advice = (version: string) => new Learner().add(failed({ lesson: 0, version, explain: 0 })).advice()[0]?.skill;
  assert.deepEqual([advice("A"), advice("B")], ["0:context", "0:prediction"]);
});

test("failed evaluation: when the extra practice is done, go back to the section", () => {
  const l = everySection().add(failed({ access: false }));
  for (const key of extra("1:failures").again) l.add({ type: "answer", key, ok: true });
  assert.equal(l.advice()[0].href, "/lessons/1/4-bad-data");
});

test("after a passed evaluation, a worse second try brings no advice about it", () => {
  const l = everySection().add(failed({ passed: true, total: 0.9 })).add(failed({ build: 0 }));
  assert.ok(!l.advice().some((a) => /evaluation/.test(a.title)));
});

test("a partly written version is promised only where there is one", () => {
  const codes = skills.flatMap((k) => k.steps.filter((s) => s.kind === "code" && s.dimension !== "transfer" && !s.optional && k.section.includes(s.key)).map((s) => ({ k, s })));
  assert.ok(codes.some((c) => c.s.guided) && codes.some((c) => !c.s.guided));
  for (const { k, s } of codes) {
    const a = new Learner().section(k.id, { [s.key]: fails(s.key, 2) }).advice().find((x) => x.kind === "code")!;
    assert.equal(/partly written/.test(a.reason), !!s.guided, s.key);
  }
});

test("a skill is called the weakest only when it is", () => {
  const l = new Learner().section("1:limits").section("1:tools");
  const two = skills.filter((k) => ["1:limits", "1:tools"].includes(k.id));
  assert.equal(weakestOf(l.state, two), undefined, "equally good");
  l.add({ type: "answer", key: "1:practice-2", ok: false, picked: 0 });
  assert.equal(weakestOf(l.state, two)?.id, "1:tools");
});

test("setup errors are not events, so they can't change a skill", () => {
  // The code runner throws a SetupError and nothing is recorded: the browser check covers that.
  // Here: a "retry" of a passed task must not take away what was shown before.
  const l = new Learner().add({ type: "check", key: "1:s1-build", ok: true }).add({ type: "retry", key: "1:s1-build" }, D2);
  assert.equal(l.state.steps["1:s1-build"].ok, true);
});

test("Not now hides a suggestion for three days", () => {
  const l = new Learner().section("1:tools", { "1:2-describe-4": wrong("1:2-describe-4") });
  l.add({ type: "skip", key: l.advice()[0].id });
  assert.deepEqual(l.advice("2027-03-03"), []);
  assert.equal(l.advice("2027-03-04").length, 1);
});

test("small steps follow the test results", () => {
  const steps = [{ tests: ["a"] }, { tests: ["b", "c"] }, { tests: ["d"] }];
  assert.equal(nextMilestone(steps, []), 0);
  assert.equal(nextMilestone(steps, ["a", "b", "d"]), 1);
  assert.equal(nextMilestone(steps, ["a", "b", "c", "d"]), 3);
});

test("one skill gets one suggestion, even when an evaluation and its code both went wrong", () => {
  const l = new Learner().section("1:tools", { "1:s2-build": fails("1:s2-build", 3) });
  for (const key of extra("1:tools").again) l.add({ type: "answer", key, ok: true });
  assert.deepEqual(l.advice().map((a) => a.skill), ["1:tools"]);
  l.add({ type: "eval", score: { lesson: 1, version: "A", at: 1, build: 1, debug: 1, explain: 1, quiz: 0.5, total: 0.9, access: true, passed: false, failed: [], missed: [{ skill: "1:tools", topic: "x" }] } });
  const about = l.advice().filter((a) => a.skill === "1:tools");
  assert.deepEqual(about.map((a) => a.id), ["evaluation/1:tools"]);
});
