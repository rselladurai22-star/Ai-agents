import { type Learning, builtAlone, passedEvaluation } from "./learning.ts";
import type { Practise } from "./types.ts";

export type PartOutline = { slug: string; title: string; label: string; minutes: number; summary: string; steps: { key: string; anchor: string; counts: boolean; quiz: boolean; label: string; orKey?: string }[] };
export type LessonOutline = { number: number; title: string; parts: PartOutline[]; projects: string[]; evalMinutes: number; practise: Practise; practiseIn: Record<string, Partial<Practise>> };

export const partDone = (p: Pick<Learning, "steps">, part: PartOutline) => {
  const required = part.steps.filter((s) => s.counts);
  // A project also counts as done when the one that can stand in for it is.
  return { done: required.filter((s) => p.steps[s.key]?.done || (s.orKey && p.steps[s.orKey]?.done)).length, of: required.length };
};
/** The lesson that comes before Lesson 1 is number 0, so that no number and no saved work had to change. */
export const lessonName = (number: number) => (number === 0 ? "Foundation" : `Lesson ${number}`);
/** The first part with work left in it. */
export const nextPart = (p: Pick<Learning, "steps">, lesson: LessonOutline) => lesson.parts.find((x) => { const d = partDone(p, x); return d.done < d.of; });

type Work = Pick<Learning, "steps" | "evals"> & Partial<Pick<Learning, "stepAt" | "evalAt">> & {
  /** When each piece of unfinished code was last changed. */ draftAt?: Record<string, number>; /** Evaluations that are still open. */ exams?: { lesson: number; startedAt: number }[] };
/** When a lesson was last worked on, or -1 if it is untouched. */
export function lastWork(p: Work, lesson: LessonOutline): number {
  const keys = lesson.parts.flatMap((x) => x.steps.map((s) => s.key));
  return Math.max(-1,
    ...keys.filter((k) => p.steps[k]).map((k) => p.stepAt?.[k] ?? 0),
    ...keys.map((k) => p.draftAt?.[k] ?? -1),
    ...(p.evals.some((e) => e.lesson === lesson.number) ? [p.evalAt?.[lesson.number] ?? 0] : []),
    ...(p.exams ?? []).filter((e) => e.lesson === lesson.number).map((e) => e.startedAt));
}
/**
 * The lesson to carry on with: the unfinished one that was worked on last, or else the next one that is new.
 * The foundation lesson is for people who are new to AI. Whoever began with a later lesson isn't sent back to it.
 */
export function currentLesson(p: Work, lessons: LessonOutline[]): LessonOutline | undefined {
  const open = lessons.filter((l) => nextPart(p, l) || !passedEvaluation(p, l.number));
  const started = open.filter((l) => lastWork(p, l) >= 0).sort((a, b) => lastWork(p, b) - lastWork(p, a));
  const skipFoundation = lessons.some((l) => l.number > 0 && lastWork(p, l) >= 0);
  return started[0] ?? open.find((l) => l.number > 0 || !skipFoundation);
}
/** The skills to practise after an evaluation. A version can test other skills than the rest do. */
export const practiseAfter = (lesson: Pick<LessonOutline, "practise" | "practiseIn">, version: string): Practise => ({ ...lesson.practise, ...lesson.practiseIn[version] });

/** The rules from section 5 of docs/PLAN.md. */
export function lessonStatus(p: Work, lesson: LessonOutline): { name: string; next: string } {
  const alone = builtAlone(p, lesson.projects), evaluated = passedEvaluation(p, lesson.number);
  if (alone && evaluated) return { name: "Demonstrated", next: "You built it alone and passed the evaluation without help. Reviews now check that it lasts." };
  const steps = lesson.parts.flatMap((x) => x.steps).map((s) => p.steps[s.key]).filter(Boolean);
  if (lastWork(p, lesson) < 0) return { name: "Not started", next: "Start with Section 1." };
  const missing = [!alone && "Project B or C passed without help", !evaluated && "the lesson evaluation"].filter(Boolean).join(" and ");
  return { name: steps.some((s) => s.done && s.attempts !== undefined) ? "Practising" : "Learning", next: `To demonstrate this lesson you still need ${missing}.` };
}
