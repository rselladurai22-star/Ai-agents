import { type Learning, builtAlone, passedEvaluation } from "./learning.ts";
import type { Practise } from "./types.ts";

export type PartOutline = { slug: string; title: string; label: string; minutes: number; summary: string; steps: { key: string; anchor: string; counts: boolean; quiz: boolean; label: string; orKey?: string }[] };
export type LessonOutline = { number: number; title: string; parts: PartOutline[]; projects: string[]; evalMinutes: number; practise: Practise };

export const partDone = (p: Pick<Learning, "steps">, part: PartOutline) => {
  const required = part.steps.filter((s) => s.counts);
  // A project also counts as done when the one that can stand in for it is.
  return { done: required.filter((s) => p.steps[s.key]?.done || (s.orKey && p.steps[s.orKey]?.done)).length, of: required.length };
};
/** The first part with work left in it. */
export const nextPart = (p: Pick<Learning, "steps">, lesson: LessonOutline) => lesson.parts.find((x) => { const d = partDone(p, x); return d.done < d.of; });

/** The rules from section 5 of docs/PLAN.md. */
export function lessonStatus(p: Pick<Learning, "steps" | "evals">, lesson: LessonOutline): { name: string; next: string } {
  const alone = builtAlone(p, lesson.projects), evaluated = passedEvaluation(p, lesson.number);
  if (alone && evaluated) return { name: "Demonstrated", next: "You built it alone and passed the evaluation without help. Reviews now check that it lasts." };
  const steps = lesson.parts.flatMap((x) => x.steps).map((s) => p.steps[s.key]).filter(Boolean);
  if (!steps.length && !p.evals.some((e) => e.lesson === lesson.number)) return { name: "Not started", next: "Start with Section 1." };
  const missing = [!alone && "Project B or C passed without help", !evaluated && "the lesson evaluation"].filter(Boolean).join(" and ");
  return { name: steps.some((s) => s.done && s.attempts !== undefined) ? "Practising" : "Learning", next: `To demonstrate this lesson you still need ${missing}.` };
}
