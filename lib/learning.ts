/**
 * The learning rules: what counts as evidence, when a skill is reviewed and
 * what its status is. Everything is calculated from a list of events that is
 * only ever added to, so the rules can change and be replayed over old data.
 *
 * No browser or server code here. See tests/learning.test.ts.
 */
import type { Dimension, EvalScore, StepRecord, StuckReason } from "./types.ts";

// ---------- events ----------

type What =
  /** A question answered, or an explanation marked. */
  | { type: "answer"; key: string; ok: boolean; picked?: number; ticks?: number[] }
  /** Tests run against a coding task. */
  | { type: "check"; key: string; ok: boolean; passed?: string[] }
  | { type: "hint"; key: string }
  | { type: "solution"; key: string }
  /** The learner started from the partly written version. */
  | { type: "guided"; key: string }
  /** The learner is doing a task again, alone, after finishing it with help. */
  | { type: "retry"; key: string }
  | { type: "stuck"; key: string; why: StuckReason }
  /** "Not now" on a suggestion. */
  | { type: "skip"; key: string }
  | { type: "eval"; score: EvalScore }
  /** The learner asked for a reminder during a review. */
  | { type: "review-help"; skill: string; item: string }
  | { type: "review"; skill: string; item: string; ok: boolean };
/** day is the learner's own calendar day, so replaying in another time zone gives the same schedule. */
export type LearningEvent = { id: string; at: number; day: string } & What;
export type NewEvent = What;

// ---------- calendar days ----------

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 86_400_000).toISOString().slice(0, 10);
/** Whole days from a to b. */
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86_400_000);

// ---------- review schedule ----------

export type Level = "recall" | "diagnose" | "code" | "design";
export type ReviewItem = { id: string; level: Level };
/** Each review asks for something harder than the last, always in a new situation. */
export const STAGES: { days: number; slots: Level[] }[] = [
  { days: 1, slots: ["recall", "recall"] },
  { days: 3, slots: ["recall", "recall"] },
  { days: 7, slots: ["diagnose", "diagnose"] },
  { days: 14, slots: ["code"] },
  { days: 30, slots: ["design", "design"] },
];
const RETENTION_DAYS = 14;
/** After this long a question counts as new again. Otherwise a few misses would use them all up. */
const FORGOTTEN_DAYS = 60;
const isNew = (r: SkillReview, item: string, day: string) => !r.seen[item] || daysBetween(r.seen[item].day, day) >= FORGOTTEN_DAYS;
const MINUTES: Record<Level, number> = { recall: 2, diagnose: 3, code: 12, design: 3 };

export type SkillStep = {
  key: string; dimension: Dimension; optional?: boolean;
  kind: "quiz" | "explain" | "code"; title: string; href: string;
  /** There is a partly written version to start from. */
  guided?: boolean;
  /** Points available for an explanation. */
  points?: number;
};
/** Practice that is offered only when it is needed. */
export type SkillExtra = { href: string; understandHref: string; needs: string[]; again: string[]; understand: string[] };
/** What the rules need to know about a skill. Built from the course content. */
export type SkillOutline = {
  id: string; name: string; lesson: number;
  /** The section that teaches it. */
  href: string;
  /** The lesson's independent projects. Any one of them counts. */
  projects: string[];
  /** Finishing these steps starts the reviews. */
  section: string[];
  steps: SkillStep[];
  items: ReviewItem[];
  extra: SkillExtra;
};
export type ReviewResult = { day: string; outcome: "passed" | "helped" | "failed"; gap: number; minutes: number; next: string; order: number };
export type SkillReview = {
  stage: number;
  /** The day the current wait began. */
  since: string;
  due: string;
  /** Items answered so far in the review that is under way. */
  round: { item: string; ok: boolean; helped: boolean; fresh: boolean }[];
  /** When each question was last seen. */
  seen: Record<string, { order: number; day: string }>;
  results: ReviewResult[];
  retained: boolean;
  longest: number;
};
export type Learning = { steps: Record<string, StepRecord>; evals: EvalScore[]; reviews: Record<string, SkillReview>; helpAsked: Record<string, boolean>; skipped: Record<string, string>;
  /** When each step was last worked on, and each lesson's evaluation last finished. */
  stepAt: Record<string, number>; evalAt: Record<number, number> };

export function replay(events: LearningEvent[], skills: SkillOutline[]): Learning {
  const s: Learning = { steps: {}, evals: [], reviews: {}, helpAsked: {}, skipped: {}, stepAt: {}, evalAt: {} };
  const bySkill = new Map(skills.map((k) => [k.id, k]));
  const begin = (id: string, day: string, due = addDays(day, STAGES[0].days)) => {
    s.reviews[id] ??= { stage: 0, since: day, due, round: [], seen: {}, results: [], retained: false, longest: 0 };
  };

  events.forEach((e, order) => {
    const step = (key: string, change: (r: StepRecord) => StepRecord) => { s.steps[key] = { ...change(s.steps[key] ?? {}), day: e.day, order }; s.stepAt[key] = e.at; };
    switch (e.type) {
      case "answer":
        // The first answer to a question counts. Marks on an explanation can be corrected.
        step(e.key, (r) => (r.done && e.ticks === undefined ? r : { ...r, done: true, ok: e.ok, picked: e.picked, ticks: e.ticks }));
        break;
      case "check":
        step(e.key, (r) => e.ok
          ? { ...r, passed: e.passed, attempts: r.attempts ?? 0, done: true, ok: r.ok || !r.helped, retry: false }
          : { ...r, passed: e.passed, attempts: (r.attempts ?? 0) + 1 });
        break;
      case "hint": step(e.key, (r) => ({ ...r, hints: (r.hints ?? 0) + 1, helped: true })); break;
      case "solution": step(e.key, (r) => ({ ...r, helped: true, solution: true })); break;
      case "guided": step(e.key, (r) => ({ ...r, helped: true, guided: true })); break;
      case "retry": step(e.key, (r) => ({ ...r, retry: true, helped: false, guided: false, hints: 0, attempts: 0, stuck: undefined, passed: undefined })); break;
      // Small steps are help. Swapping or waiting is not.
      case "stuck": step(e.key, (r) => ({ ...r, helped: r.helped || e.why === "steps", stuck: { why: e.why, day: e.day } })); break;
      case "skip": s.skipped[e.key] = e.day; break;
      case "eval":
        s.evals.push(e.score);
        s.evalAt[e.score.lesson] = e.at;
        // Passing the evaluation shows the skills, even if sections were skipped.
        if (e.score.passed) for (const k of skills) if (k.lesson === e.score.lesson) begin(k.id, e.day);
        break;
      case "review-help": s.helpAsked[`${e.skill}/${e.item}`] = true; break;
      case "review": review(e, order); break;
    }
    if (e.type === "answer" || e.type === "check")
      for (const k of skills)
        if (!s.reviews[k.id] && k.section.length && k.section.includes(e.key) && k.section.every((key) => s.steps[key]?.done)) begin(k.id, e.day);
  });
  return s;

  function review(e: LearningEvent & { type: "review" }, order: number) {
    if (!bySkill.has(e.skill)) return;
    begin(e.skill, e.day, e.day);
    const r = s.reviews[e.skill];
    const fresh = isNew(r, e.item, e.day);
    r.seen[e.item] = { order, day: e.day };
    const asked = `${e.skill}/${e.item}`;
    const helped = !!s.helpAsked[asked];
    delete s.helpAsked[asked];
    // Not due, or already answered in this review: the same review was also done on another device.
    if (e.day < r.due || r.round.some((x) => x.item === e.item)) return;
    r.round.push({ item: e.item, ok: e.ok, helped, fresh });
    const plan = STAGES[r.stage];
    if (r.round.length < plan.slots.length) return;

    const failed = r.round.some((x) => !x.ok);
    const withHelp = r.round.some((x) => x.helped);
    const gap = daysBetween(r.since, e.day);
    if (failed) { r.stage = 0; r.retained = false; }
    else if (!withHelp) {
      r.longest = Math.max(r.longest, gap);
      // Retained needs an unseen problem, solved alone, after a real delay.
      if (gap >= RETENTION_DAYS && r.stage >= 3 && r.round.every((x) => x.fresh)) r.retained = true;
      r.stage = Math.min(r.stage + 1, STAGES.length - 1);
    }
    r.since = e.day;
    r.due = addDays(e.day, STAGES[r.stage].days);
    r.results.push({ day: e.day, outcome: failed ? "failed" : withHelp ? "helped" : "passed", gap, minutes: length(plan.slots), next: r.due, order });
    r.round = [];
  }
}

/** The next item for a review: never seen if possible, otherwise the one seen longest ago. */
export function nextItem(r: SkillReview, items: ReviewItem[]): ReviewItem | undefined {
  const level = STAGES[r.stage].slots[r.round.length];
  const choices = items.filter((i) => i.level === level && !r.round.some((x) => x.item === i.id));
  return choices.find((i) => !(i.id in r.seen)) ?? choices.sort((a, b) => r.seen[a.id].order - r.seen[b.id].order)[0];
}
/** Will the next review bring only questions that were never seen? */
export const hasNewQuestions = (r: SkillReview, items: ReviewItem[]) => {
  const { slots } = STAGES[r.stage];
  return items.filter((i) => i.level === slots[0] && !(i.id in r.seen)).length >= slots.length;
};

const length = (slots: Level[]) => slots.reduce((sum, l) => sum + MINUTES[l], 0);
const reviewMinutes = (r: SkillReview) => length(STAGES[r.stage].slots.slice(r.round.length));
const overdue = (r: SkillReview, today: string) => daysBetween(r.due, today);

export type DueReview = { skill: SkillOutline; review: SkillReview; minutes: number; reason: string };
/**
 * Due reviews, most urgent first. `now` fits in a quarter of the session, less
 * the time already spent on reviews today. `later` waits.
 */
export function planReviews(l: Learning, skills: SkillOutline[], today: string, sessionMinutes: number): { now: DueReview[]; later: DueReview[]; doneToday: number } {
  const due = skills
    .filter((k) => l.reviews[k.id] && l.reviews[k.id].due <= today)
    .map((skill): DueReview => { const review = l.reviews[skill.id]; return { skill, review, minutes: reviewMinutes(review), reason: why(review, today) }; })
    // Being two days late matters more after a one-day gap than after a month.
    .sort((a, b) => overdue(b.review, today) / STAGES[b.review.stage].days - overdue(a.review, today) / STAGES[a.review.stage].days || a.review.due.localeCompare(b.review.due));
  const doneToday = Object.values(l.reviews).flatMap((r) => r.results).filter((r) => r.day === today).length;
  let left = sessionMinutes / 4 - Object.values(l.reviews).reduce((sum, r) => sum + spent(r, today), 0);
  let n = 0;
  while (n < due.length && (due[n].minutes <= left || due[n].review.round.length > 0 || (n === 0 && doneToday === 0))) left -= due[n++].minutes;
  return { now: due.slice(0, n), later: due.slice(n), doneToday };
}
/** Review time already used, including reviews that are half finished. */
const spent = (r: SkillReview, today: string) => length(STAGES[r.stage].slots.slice(0, r.round.length)) + r.results.filter((x) => x.day === today).reduce((sum, x) => sum + x.minutes, 0);
function why(r: SkillReview, today: string) {
  const last = r.results.at(-1);
  const gap = daysBetween(r.since, today);
  const ago = gap === 1 ? "yesterday" : `${gap} days ago`;
  if (r.round.length) return "You are part of the way through this one.";
  if (!last) return `You finished this ${ago}.`;
  if (last.outcome === "failed") return `You missed this ${ago}, so it has come back quickly.`;
  if (last.outcome === "helped") return `You needed a reminder ${ago}, so the gap has not grown yet.`;
  return `You got this right ${ago}. This checks whether it lasted.`;
}

// ---------- status ----------

export type SkillStatus = "Not started" | "Learning" | "Practising" | "Demonstrated" | "Retained" | "Needs review";
/** Project B, or its replacement C, built without help. */
export const builtAlone = (l: Pick<Learning, "steps">, projects: string[]) => projects.some((key) => l.steps[key]?.ok);
export const passedEvaluation = (l: Pick<Learning, "evals">, lesson: number) => l.evals.some((e) => e.passed && e.lesson === lesson);

export function skillStatus(l: Learning, skill: SkillOutline, today: string): SkillStatus {
  const r = l.reviews[skill.id];
  const late = r && overdue(r, today) > Math.max(3, STAGES[r.stage].days);
  if (r && (late || r.results.at(-1)?.outcome === "failed")) return "Needs review";
  if (builtAlone(l, skill.projects) && passedEvaluation(l, skill.lesson)) return r?.retained ? "Retained" : "Demonstrated";
  const touched = skill.steps.filter((s) => l.steps[s.key]);
  if (!touched.length) return "Not started";
  // Finishing a task shows practice, even with help. A wrong answer to a question doesn't.
  return touched.some((s) => l.steps[s.key].done && s.dimension !== "understanding" && (s.kind === "code" || l.steps[s.key].ok)) ? "Practising" : "Learning";
}
/** How many of a skill's steps were done without help, for each kind of evidence. */
export function evidence(l: Learning, skill: SkillOutline, dimension: Dimension) {
  const steps = skill.steps.filter((s) => s.dimension === dimension && (!s.optional || l.steps[s.key]?.ok));
  return { alone: steps.filter((s) => l.steps[s.key]?.ok).length, of: steps.length };
}
