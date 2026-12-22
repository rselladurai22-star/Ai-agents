import type { Progress } from "./progress";

export type PartOutline = { slug: string; title: string; label: string; minutes: number; summary: string; steps: { key: string; counts: boolean; quiz: boolean; label: string }[] };

export const partDone = (p: Progress, part: PartOutline) => {
  const required = part.steps.filter((s) => s.counts);
  return { done: required.filter((s) => p.steps[s.key]?.done).length, of: required.length };
};
const independent = (p: Progress) => !!(p.steps["project-b"]?.ok || p.steps["project-c"]?.ok);
const evaluated = (p: Progress) => p.evals.some((e) => e.passed);

/** The rules from section 5 of docs/PLAN.md. "Retained" needs a delayed review, which is not built yet. */
export function lessonStatus(p: Progress): { name: string; next: string } {
  if (independent(p) && evaluated(p)) return { name: "Demonstrated", next: "You built it alone and passed the evaluation without help." };
  if (!Object.keys(p.steps).length && !p.evals.length) return { name: "Not started", next: "Start with Section 1." };
  const missing = [!independent(p) && "Project B or C passed without help", !evaluated(p) && "the lesson evaluation"].filter(Boolean).join(" and ");
  return { name: Object.values(p.steps).some((s) => s.done && s.attempts !== undefined) ? "Practising" : "Learning", next: `To demonstrate this lesson you still need ${missing}.` };
}
