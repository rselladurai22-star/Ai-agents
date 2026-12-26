import { type Learning, builtAlone, passedEvaluation } from "./learning.ts";
import type { Practise } from "./types.ts";

export type PartOutline = { slug: string; title: string; label: string; minutes: number; summary: string; steps: { key: string; anchor: string; counts: boolean; quiz: boolean; label: string; orKey?: string }[] };
export type LessonOutline = { number: number; title: string; parts: PartOutline[]; projects: string[]; evalMinutes: number; practise: Practise; practiseIn: Record<string, Partial<Practise>> };

export const partDone = (p: Pick<Learning, "steps">, part: PartOutline) => {
  const required = part.steps.filter((s) => s.counts);
  // A project also counts as done when the one that can stand in for it is.
  return { done: required.filter((s) => p.steps[s.key]?.done || (s.orKey && p.steps[s.orKey]?.done)).length, of: required.length };
};
/**
 * Numbers are saved with a learner's results, so none of them ever changes. Lessons that were added in front got free ones:
 * 0 for the short tour of language models, and 101 onwards for the foundation track, F1 onwards.
 */
const TRACK = 100;
export const lessonName = (number: number) => (number > TRACK ? `F${number - TRACK}` : number === 0 ? "Short tour" : `Lesson ${number}`);
/** The name inside a sentence. */
export const lessonNamed = (number: number) => (number === 0 ? "the short tour" : lessonName(number));
export const goOnTo = (number: number) => `Go on to ${lessonNamed(number)}`;
/** Where a lesson stands in the course: the foundation track, the short tour, then Lesson 1 onwards. */
const place = (number: number) => (number > TRACK ? number - 1000 : number);
export const courseOrder = (a: number, b: number) => place(a) - place(b);
/** The first part with work left in it. */
export const nextPart = (p: Pick<Learning, "steps">, lesson: LessonOutline) => lesson.parts.find((x) => { const d = partDone(p, x); return d.done < d.of; });

type Work = Pick<Learning, "steps" | "evals"> & Partial<Pick<Learning, "stepAt" | "evalAt">> & {
  /** When each piece of unfinished code was last changed. */ draftAt?: Record<string, number>; /** Evaluations that are still open. */ exams?: { lesson: number; changedAt: number }[] };
/** When a lesson was last worked on, or -1 if it is untouched. */
export function lastWork(p: Work, lesson: LessonOutline): number {
  const keys = lesson.parts.flatMap((x) => x.steps.map((s) => s.key));
  return Math.max(-1,
    ...keys.filter((k) => p.steps[k]).map((k) => p.stepAt?.[k] ?? 0),
    ...keys.map((k) => p.draftAt?.[k] ?? -1),
    ...(p.evals.some((e) => e.lesson === lesson.number) ? [p.evalAt?.[lesson.number] ?? 0] : []),
    ...(p.exams ?? []).filter((e) => e.lesson === lesson.number).map((e) => e.changedAt));
}
/**
 * The lesson to carry on with: the unfinished one that was worked on last, or else the next one that is new.
 * The foundation lessons are for people who are new to AI. Whoever began with a later lesson isn't sent back to them,
 * and whoever began the track doesn't need the tour.
 */
export function currentLesson(p: Work, lessons: LessonOutline[]): LessonOutline | undefined {
  const open = lessons.filter((l) => nextPart(p, l) || !passedEvaluation(p, l.number));
  const started = open.filter((l) => lastWork(p, l) >= 0).sort((a, b) => lastWork(p, b) - lastWork(p, a));
  const laterBegun = (l: LessonOutline) => lessons.some((x) => courseOrder(x.number, l.number) > 0 && lastWork(p, x) >= 0);
  return started[0] ?? open.find((l) => place(l.number) > 0 || (!laterBegun(l) && !(l.number === 0 && onTrack(p, lessons))));
}
/** The first lesson after this one that still has work in it. The tour is the foundation track in short, so nobody goes from one to the other. */
export const nextUnfinished = (p: Pick<Learning, "steps" | "evals">, lessons: LessonOutline[], after: number) =>
  lessons.find((l) => courseOrder(l.number, after) > 0 && !(after > TRACK && l.number === 0) && (nextPart(p, l) || !passedEvaluation(p, l.number)));
const onTrack = (p: Work, lessons: LessonOutline[]) => lessons.some((x) => x.number > TRACK && lastWork(p, x) >= 0);
/** A lesson that isn't suggested, because later ones were begun first, and that nobody has opened yet. */
export const skipped = (p: Work, lessons: LessonOutline[]) => lessons.find((l) => !(l.number === 0 && onTrack(p, lessons)) && lastWork(p, l) < 0 && !passedEvaluation(p, l.number));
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
