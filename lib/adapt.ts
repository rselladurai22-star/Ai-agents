/**
 * Chooses what a learner should do about something that went wrong. These are
 * plain rules, so the site can always say why it suggests something. They follow
 * the "When something goes wrong" table in docs/PLAN.md.
 *
 * No browser or server code here. See tests/adapt.test.ts.
 */
import { type Learning, type SkillOutline, type SkillStep, addDays, builtAlone, daysBetween, passedEvaluation } from "./learning.ts";
import type { LessonOutline } from "./status.ts";

export type Advice = {
  id: string;
  kind: "earlier-skill" | "project" | "explain" | "understand" | "code" | "alone";
  /** Empty for advice about a whole lesson. */
  skill: string;
  title: string; reason: string; action: string; href: string;
};
const PRIORITY: Advice["kind"][] = ["earlier-skill", "project", "explain", "understand", "code", "alone"];
const CHECKS_BEFORE_HELP = 2, SKIP_DAYS = 3;

const finished = (l: Learning, keys: string[]) => keys.every((k) => l.steps[k]?.done);
const lastOrder = (l: Learning, keys: string[]) => Math.max(-1, ...keys.map((k) => l.steps[k]?.order ?? -1));
/** Less than half of the points in a strong answer. */
const weak = (l: Learning, s: SkillStep) => { const r = l.steps[s.key]; return !!r?.done && !r.ok && (r.ticks?.length ?? 0) * 2 < (s.points ?? 1); };
const wrong = (l: Learning, s: SkillStep) => { const r = l.steps[s.key]; return !!r?.done && !r.ok; };
const main = (skill: SkillOutline, kind: SkillStep["kind"]) => skill.steps.filter((s) => s.kind === kind && !s.optional);

/** From 0 to 1: how much of what was tried went right without help. */
export function strength(l: Learning, skill: SkillOutline) {
  const tried = skill.steps.filter((s) => l.steps[s.key]?.done);
  return tried.length ? tried.filter((s) => l.steps[s.key].ok).length / tried.length : 0;
}

/** Where in the events a skill was missed for the second time, or -1. */
function missedTwice(l: Learning, skill: SkillOutline) {
  const again = skill.extra.again.filter((k) => l.steps[k]?.done && !l.steps[k].ok);
  const results = l.reviews[skill.id]?.results ?? [];
  const reviews = results.length > 1 && results.slice(-2).every((r) => r.outcome === "failed") ? results.at(-1)!.order : -1;
  return Math.max(lastOrder(l, again), reviews);
}

function earlierSkills(skill: SkillOutline, all: SkillOutline[]): SkillOutline[] {
  const found = new Set<SkillOutline>();
  const visit = (k: SkillOutline) => { for (const id of k.extra.needs) { const n = all.find((x) => x.id === id); if (n && !found.has(n)) { found.add(n); visit(n); } } };
  visit(skill);
  return [...found];
}

function forSkill(l: Learning, skill: SkillOutline, all: SkillOutline[], today: string): Advice | null {
  const { extra, name } = skill;
  const make = (kind: Advice["kind"], a: Omit<Advice, "id" | "kind" | "skill">, about = skill.id): Advice => ({ id: `${kind}/${about}`, kind, skill: skill.id, ...a });
  const missedQuestions = main(skill, "quiz").filter((s) => wrong(l, s));
  const weakAnswers = main(skill, "explain").filter((s) => weak(l, s));
  const lastReview = l.reviews[skill.id]?.results.at(-1);

  // Missed twice: something it is built on may be the real problem.
  const at = missedTwice(l, skill);
  if (at >= 0) {
    const earlier = earlierSkills(skill, all);
    // Going back once is enough. After that, reviews show whether it helped.
    if (!earlier.some((k) => finished(l, k.extra.again) && lastOrder(l, k.extra.again) > at)) {
      const weakest = earlier.filter((k) => !finished(l, k.extra.again)).sort((a, b) => strength(l, a) - strength(l, b))[0];
      if (weakest) return make("earlier-skill", {
        title: `Go back to “${weakest.name}”`, action: "Go back a step", href: weakest.extra.href,
        reason: `You have missed “${name}” twice. It builds on this skill, which is the weakest one underneath it.`,
      });
    }
  }
  if (!finished(l, extra.again) && (missedQuestions.length || lastReview?.outcome === "failed" || (weakAnswers.length && !codeWorks(l, skill))))
    return make("explain", {
      title: `See “${name}” explained another way`, action: "Show me", href: extra.href,
      reason: missedQuestions.length ? `You missed ${missedQuestions.length === 1 ? "a question" : `${missedQuestions.length} questions`} about this. Here is a simpler example, then two new questions.`
        : lastReview?.outcome === "failed" ? "You missed this in your last review. Here is a simpler example, then two new questions."
        : "Your explanation left out most of the main points. Here is a simpler example, then two new questions.",
    });
  if (!finished(l, extra.understand) && weakAnswers.length && codeWorks(l, skill))
    return make("understand", {
      title: `Read and change the code for “${name}”`, action: "Try it", href: extra.understandHref,
      reason: "Your code passes, but your explanation left out most of the main points. Predict what some code does, then change it.",
    });
  const failing = main(skill, "code").find((s) => s.dimension !== "transfer" && codeHelp(l, s.key));
  if (failing) return make("code", {
    title: `Finish “${failing.title}”`, action: "Carry on", href: failing.href,
    reason: "You understand the idea, but the code isn’t passing yet. You can start from a partly written version.",
  }, failing.key);
  const helped = main(skill, "code").find((s) => { const r = l.steps[s.key]; return s.dimension !== "transfer" && r?.done && !r.ok && canRetry(l, s.key, today); });
  if (helped) return make("alone", {
    title: `Do “${helped.title}” again, without help`, action: "Do it alone", href: helped.href,
    reason: `You finished it with help ${daysBetween(l.steps[helped.key].day!, today) === 1 ? "yesterday" : "a while ago"}. Now see if you can do it from the starter code.`,
  }, helped.key);
  return null;
}
/** At least one of the skill's own coding tasks passes. */
const codeWorks = (l: Learning, skill: SkillOutline) => main(skill, "code").some((s) => skill.section.includes(s.key) && l.steps[s.key]?.done);

/** Is it time to offer the partly written version of this task? */
export const codeHelp = (l: Learning, key: string) => { const r = l.steps[key]; return !!r && !r.guided && (!r.done || !!r.retry) && (r.attempts ?? 0) >= CHECKS_BEFORE_HELP; };
/** Repeating a task on the same day shows only short-term memory. */
export const canRetry = (l: Learning, key: string, today: string) => { const r = l.steps[key]; return !!r?.done && !r.ok && r.day! < today; };

function forProject(l: Learning, lesson: LessonOutline, today: string): Advice | null {
  if (builtAlone(l, lesson.projects)) return null;
  const find = (key: string) => { for (const part of lesson.parts) { const s = part.steps.find((x) => x.key === key); if (s) return { ...s, href: `/lessons/${lesson.number}/${part.slug}#${s.anchor}` }; } throw new Error(key); };
  const make = (key: string, title: (name: string) => string, reason: string, action: string, kind: Advice["kind"] = "project"): Advice => {
    const p = find(key);
    return { id: `${kind}/${key}`, kind, skill: "", title: title(`“${p.label}”`), reason, action, href: p.href };
  };
  const open = lesson.projects.filter((k) => !l.steps[k]?.done), done = lesson.projects.filter((k) => l.steps[k]?.done);
  const touched = open.filter((k) => l.steps[k]).sort((a, b) => l.steps[b].order! - l.steps[a].order!)[0];
  if (touched) {
    const { stuck, day, attempts } = l.steps[touched];
    const other = open.find((k) => k !== touched && !l.steps[k]);
    if (stuck?.why === "swap" && other) return make(other, (n) => `Build ${n} instead`, "It asks for the same skills and the same requirements, in a different business.", "Open the project");
    if (stuck?.why === "time") return stuck.day < today ? make(touched, (n) => `Carry on with ${n}`, "You put this off until you had more time. Your code is where you left it.", "Carry on") : null;
    if (stuck?.why === "steps") return make(touched, (n) => `Carry on with ${n}`, "You are building it in small steps. The next one is marked.", "Next step");
    if (day! < today || (attempts ?? 0) > CHECKS_BEFORE_HELP) return make(touched, (n) => `Finish ${n}`, "You started this and it isn’t passing yet. Tell us what is in the way, and choose how to go on.", "Open the project");
    return null;
  }
  // Built with help: the other project shows whether they can do it alone.
  if (done.length && open.length) return make(open[0], (n) => `Build ${n} without help`, "You built the other project with help. This one has the same requirements in a different business.", "Open the project", "alone");
  const again = done.find((k) => canRetry(l, k, today));
  return again ? make(again, (n) => `Build ${n} again, without help`, "You finished it with help. Building it alone is what shows the skill.", "Open the project", "alone") : null;
}

/** After a failed evaluation, go to the weakest skill that has practice left. */
function forEvaluation(l: Learning, lesson: LessonOutline, skills: SkillOutline[]): Advice | null {
  if (!l.evals.some((e) => e.lesson === lesson.number) || passedEvaluation(l, lesson.number)) return null;
  const k = skills.filter((s) => s.lesson === lesson.number && !finished(l, s.extra.again)).sort((a, b) => strength(l, a) - strength(l, b))[0];
  return k ? {
    id: `explain/${k.id}`, kind: "explain", skill: k.id, title: `Practise “${k.name}” before you retake the evaluation`, action: "Show me", href: k.extra.href,
    reason: "You haven’t passed yet, and this is your weakest skill in the lesson.",
  } : null;
}

/** Everything worth doing before new work, most useful first. At most one thing for each skill. */
export function advise(l: Learning, skills: SkillOutline[], lessons: LessonOutline[], today: string): Advice[] {
  const list = [...lessons.map((x) => forProject(l, x, today)), ...skills.map((k) => forSkill(l, k, skills, today))].filter((a) => a !== null);
  if (!list.some((a) => a.kind === "earlier-skill" || a.kind === "explain"))
    list.push(...lessons.map((x) => forEvaluation(l, x, skills)).filter((a) => a !== null));
  return list
    .filter((a) => !l.skipped[a.id] || addDays(l.skipped[a.id], SKIP_DAYS) <= today)
    .filter((a, i, all) => all.findIndex((b) => b.href === a.href) === i)
    .sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind));
}

/** Which small step of a project comes next, from the latest test results. */
export const nextMilestone = (milestones: { tests: string[] }[], passed: string[]) => {
  const i = milestones.findIndex((m) => !m.tests.every((t) => passed.includes(t)));
  return i < 0 ? milestones.length : i;
};
