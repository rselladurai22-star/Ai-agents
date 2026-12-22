/**
 * How an evaluation is scored. The rules are in docs/PLAN.md, "Lesson evaluation".
 * No browser or server code here. See tests/scoring.test.ts.
 */
import type { Choice, EvalScore, TestResult } from "./types.ts";

export type EvalPart = "build" | "debug" | "explain" | "quiz";
export const WEIGHTS: Record<EvalPart, number> = { build: 0.4, debug: 0.25, explain: 0.2, quiz: 0.15 };
export const PASS_TOTAL = 80, PASS_PART = 60;
/** The rest of the debugging part is for the fix. */
const CAUSE = 0.3;
const PRIVACY = "test_access";

type Test = Pick<TestResult, "name" | "label" | "ok">;
export type Graded = Omit<EvalScore, "explain" | "total" | "passed">;
const share = (list: { ok: boolean }[]) => (list.length ? list.filter((x) => x.ok).length / list.length : 0);

/** Everything the site can mark by itself. */
export function grade(x: { lesson: number; version: string; at: number; build: Test[]; debug: Test[]; cause: Choice; picked?: number; quiz: Choice[]; answers: Record<number, number> }): Graded {
  const tests = [...x.build, ...x.debug], cause = x.picked === x.cause.answer;
  const right = x.quiz.map((q, i) => ({ ok: x.answers[i] === q.answer, skill: q.skill ?? "", topic: q.topic ?? "" }));
  return {
    lesson: x.lesson, version: x.version, at: x.at, build: share(x.build), debug: share(x.debug) * (1 - CAUSE) + (cause ? CAUSE : 0), quiz: share(right),
    access: tests.every((t) => t.ok || !t.name.startsWith(PRIVACY)), failed: tests.filter((t) => !t.ok).map((t) => t.label), cause,
    missed: right.filter((q) => !q.ok && q.skill && q.topic).map(({ skill, topic }) => ({ skill, topic })),
  };
}
/** Adds the learner's own marks. An explanation that was left blank gets none. */
export function finish(g: Graded, explanations: { written: boolean; ticks: number; of: number }[]): EvalScore {
  const explain = explanations.length ? explanations.reduce((sum, e) => sum + (e.written ? Math.min(e.ticks, e.of) / e.of : 0), 0) / explanations.length : 0;
  const parts: Record<EvalPart, number> = { build: g.build, debug: g.debug, explain, quiz: g.quiz };
  const total = (Object.keys(WEIGHTS) as EvalPart[]).reduce((sum, k) => sum + parts[k] * WEIGHTS[k], 0);
  // Rounded first, so 80% on screen is always 80% for the rule.
  const percent = (n: number) => Math.round(n * 100);
  return { ...g, explain, total: Math.min(1, total), passed: percent(total) >= PASS_TOTAL && Object.values(parts).every((n) => percent(n) >= PASS_PART) && g.access };
}
