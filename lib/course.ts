import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { parse } from "yaml";
import type { SkillOutline } from "./learning";
import { lessonOutline } from "./outline";
import type { LessonOutline } from "./status";
import type { Choice, Code, Dimension, Explain, Lesson, Part, SkillContent, Step } from "./types";

// Course files are written and reviewed by us, so their HTML is trusted.
const root = join(process.cwd(), "content");
const yaml = (path: string) => parse(readFileSync(join(root, path), "utf8"));
const block = (s: string) =>
  (marked.parse(s, { async: false }) as string)
    .replaceAll("<table>", '<div class="scroll" tabindex="0"><table>').replaceAll("</table>", "</table></div>");
const inline = (s: string) => marked.parseInline(s, { async: false }) as string;

export type Stage = { title: string; lessons: string[] };
export const getStages = (): Stage[] => yaml("course.yaml");

const folder = (number: number) => `lessons/${String(number).padStart(2, "0")}`;
/** Keys are stored with a learner's results for good, so they never depend on a step's position. */
const keyFor = (lesson: number, id: string) => `${lesson}:${id}`;

const readCode = (lesson: number, c: any): Code => {
  const file = (n: string) => readFileSync(join(root, folder(lesson), "exercises", c.id, `${n}.py`), "utf8");
  return {
    id: c.id, key: keyFor(lesson, c.id), title: c.title, body: block(c.body), starter: file("starter"), solution: file("solution"), tests: file("tests"),
    support: (c.support ?? []).map((name: string) => ({ name: `${name}.py`, source: readFileSync(join(root, "support", `${name}.py`), "utf8") })),
    hints: (c.hints ?? []).map(inline), stuck: c.stuck && block(c.stuck), optional: !!c.optional, help: c.help !== false,
  };
};
const choice = (c: any): Choice => ({ body: block(c.body), options: c.options.map(inline), answer: c.answer, why: c.why && block(c.why) });

function dimensionOf(step: any, part: any): Dimension | undefined {
  // Predictions are made before the topic is taught, so they are not evidence.
  if (step.kind === "read" || step.kind === "predict") return undefined;
  return step.dimension ?? part.dimension ?? (step.kind === "code" ? "implementation" : "understanding");
}

export function getLesson(number: number): Lesson | null {
  const dir = folder(number);
  if (!Number.isInteger(number) || !existsSync(join(root, dir, "lesson.yaml"))) return null;
  const code = (c: any) => readCode(number, c);
  const explain = (c: any): Explain => ({ body: block(c.body), model: block(c.model), rubric: c.rubric.map(inline) });

  const info = yaml(`${dir}/lesson.yaml`);
  const parts: Part[] = info.parts.map((slug: string) => {
    const raw = yaml(`${dir}/${slug}.yaml`);
    const steps: Step[] = raw.steps.map((s: any, i: number) => {
      if (!s.id && s.kind !== "read") throw new Error(`${dir}/${slug}.yaml: step ${i + 1} needs an id`);
      const anchor = s.id ?? `${slug}-${i}`;
      const base = { phase: s.phase, title: s.title, key: keyFor(number, anchor), anchor, skills: s.skills ?? (raw.skill ? [raw.skill] : []), dimension: dimensionOf(s, raw) };
      if (s.kind === "read") return { ...base, kind: "read", body: block(s.body) };
      if (s.kind === "code") return { ...base, kind: "code", ...code(s) };
      if (s.kind === "explain") return { ...base, kind: "explain", ...explain(s) };
      return { ...base, kind: s.kind, ...choice(s) };
    });
    return { slug, skill: raw.skill, title: raw.title, label: raw.label, minutes: raw.minutes, summary: raw.summary, steps };
  });
  const ev = yaml(`${dir}/evaluation.yaml`);
  return {
    number: info.number, title: info.title, outcome: info.outcome, skills: info.skills, parts,
    evaluation: {
      minutes: ev.minutes,
      versions: ev.versions.map((v: any) => ({
        id: v.id, build: code(v.build), debug: code(v.debug), cause: choice(v.cause), explain: v.explain.map(explain), quiz: v.quiz.map(choice),
      })),
    },
  };
}

export const getLessons = (): Lesson[] =>
  readdirSync(join(root, "lessons")).sort().map((d) => getLesson(Number(d))).filter((l) => l !== null);
export const getOutlines = (): LessonOutline[] => getLessons().map(lessonOutline);

/** Skills with their review questions, as shown on the review page. */
export const getReviewContent = (): SkillContent[] =>
  getLessons().flatMap((l) => yaml(`${folder(l.number)}/reviews.yaml`).map((k: any): SkillContent => ({
    id: keyFor(l.number, k.id), name: k.name, reminder: block(k.reminder), href: `/lessons/${l.number}/${k.part}`,
    items: k.items.map((i: any) => (i.level === "code" ? { kind: "code", ...readCode(l.number, i) } : { kind: "choice", id: i.id, ...choice(i) })),
  })));

/** What the learning rules need, without the text of the lessons. */
export const getSkills = (): SkillOutline[] =>
  getLessons().flatMap((l) => {
    const { parts, projects } = lessonOutline(l);
    return yaml(`${folder(l.number)}/reviews.yaml`).map((k: any): SkillOutline => ({
      id: keyFor(l.number, k.id), name: k.name, lesson: l.number, projects,
      section: parts.find((p) => p.slug === k.part)!.steps.filter((s) => s.counts).map((s) => s.key),
      steps: l.parts.flatMap((p) => p.steps).filter((s) => s.dimension && s.skills.includes(k.id))
        .map((s) => ({ key: s.key, dimension: s.dimension!, optional: s.kind === "code" && s.optional })),
      items: k.items.map((i: any) => ({ id: i.id, level: i.level })),
    }));
  });
