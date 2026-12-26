import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { parse } from "yaml";
import type { SkillOutline, SkillStep } from "./learning.ts";
import { questionsIn, saltFor } from "./order.ts";
import { lessonOutline } from "./outline.ts";
import { type LessonOutline, courseOrder } from "./status.ts";
import type { Choice, Code, Demo, Dimension, Explain, Extra, Lesson, Part, Practise, SkillContent, Step } from "./types.ts";

// Course files are written and reviewed by us, so their HTML is trusted.
const root = join(process.cwd(), "content");
// Hundreds of pages are built from the same files, so each is read once. While someone is writing, it is read again.
const keep = process.env.NODE_ENV !== "development";
const once = <K, V>(make: (key: K) => V) => {
  const made = new Map<K, V>();
  return (key: K): V => { if (!keep || !made.has(key)) made.set(key, make(key)); return made.get(key)!; };
};
const yaml = once((path: string) => parse(readFileSync(join(root, path), "utf8")));
const block = (s: string) =>
  (marked.parse(s, { async: false }) as string)
    // Wide code scrolls sideways, so a keyboard has to be able to reach it.
    .replaceAll("<pre>", '<pre tabindex="0">').replaceAll("<table>", '<div class="scroll" tabindex="0"><table>').replaceAll("</table>", "</table></div>");
const inline = (s: string) => marked.parseInline(s, { async: false }) as string;

export type Stage = { title: string; lessons: { number: number; title: string }[] };
/** A stage that doesn't say where its numbers begin carries on from the one before. */
export const getStages = (): Stage[] => {
  let next = 0;
  return yaml("course.yaml").map((s: { title: string; first?: number; lessons: string[] }) => {
    next = s.first ?? next;
    return { title: s.title, lessons: s.lessons.map((title) => ({ number: next++, title })) };
  });
};

const folder = (number: number) => `lessons/${String(number).padStart(2, "0")}`;
/** Keys are stored with a learner's results for good, so they never depend on a step's position. */
const keyFor = (lesson: number, id: string) => `${lesson}:${id}`;

const readCode = (lesson: number, c: any): Code => {
  const file = (n: string) => readFileSync(join(root, folder(lesson), "exercises", c.id, `${n}.py`), "utf8");
  return {
    id: c.id, key: keyFor(lesson, c.id), title: c.title, body: block(c.body), starter: file("starter"), solution: file("solution"), tests: file("tests"),
    support: (c.support ?? []).map((name: string) => ({ name: `${name}.py`, source: readFileSync(join(root, "support", `${name}.py`), "utf8") })),
    guided: existsSync(join(root, folder(lesson), "exercises", c.id, "guided.py")) ? file("guided") : undefined,
    milestones: c.milestones?.map((m: any) => ({ title: m.title, body: inline(m.body), tests: m.tests })),
    replaces: c.replaces && keyFor(lesson, c.replaces),
    hints: (c.hints ?? []).map(inline), stuck: c.stuck && block(c.stuck), optional: !!c.optional, fillFirst: !!c.fillFirst,
  };
};
const choice = (c: any): Choice => ({ body: block(c.body), options: c.options.map(inline), answer: c.answer, why: c.why && block(c.why) });
/** Evaluation questions also say what they test. */
const examChoice = (lesson: number) => (c: any): Choice => ({ ...choice(c), skill: keyFor(lesson, c.skill), topic: c.topic });

function dimensionOf(step: any, part: any): Dimension | undefined {
  // Predictions are made before the topic is taught, so they are not evidence.
  if (step.kind === "read" || step.kind === "try" || step.kind === "predict") return undefined;
  return step.dimension ?? part.dimension ?? (step.kind === "code" ? "implementation" : "understanding");
}

/** The numbers of the lessons that are ready, in the order of the course. A folder without lesson.yaml is still being written. */
const readyLessons = () => readdirSync(join(root, "lessons")).filter((f) => existsSync(join(root, "lessons", f, "lesson.yaml"))).map(Number).sort(courseOrder);

export const getLesson = once(readLesson);
function readLesson(number: number): Lesson | null {
  const dir = folder(number);
  if (!Number.isInteger(number) || !existsSync(join(root, dir, "lesson.yaml"))) return null;
  const code = (c: any) => readCode(number, c);
  const explain = (c: any): Explain => ({ body: block(c.body), model: block(c.model), rubric: c.rubric.map(inline) });

  const info = yaml(`${dir}/lesson.yaml`);
  const toStep = (s: any, i: number, slug: string, part: any): Step => {
    if (!s.id && s.kind !== "read" && s.kind !== "try") throw new Error(`${dir}/${slug}: step ${i + 1} needs an id`);
    const anchor = s.id ?? `${slug}-${i}`;
    const base = { phase: s.phase, after: s.after && keyFor(number, s.after), title: s.title, key: keyFor(number, anchor), anchor, skills: s.skills ?? (part.skill ? [part.skill] : []), dimension: dimensionOf(s, part) };
    if (s.kind === "read") return { ...base, kind: "read", body: block(s.body), deeper: !!s.deeper };
    if (s.kind === "try") return { ...base, kind: "try", body: block(s.body), demo: `${folder(number).split("/")[1]}/${s.demo}` as Demo };
    if (s.kind === "code") return { ...base, kind: "code", ...code(s) };
    if (s.kind === "explain") return { ...base, kind: "explain", ...explain(s) };
    return { ...base, kind: s.kind, ...choice(s) };
  };
  const parts: Part[] = info.parts.map((slug: string) => {
    const raw = yaml(`${dir}/${slug}.yaml`);
    return { slug, skill: raw.skill, title: raw.title, label: raw.label, minutes: raw.minutes, summary: raw.summary, steps: raw.steps.map((s: any, i: number) => toStep(s, i, slug, raw)) };
  });
  const names = new Map<string, any>(yaml(`${dir}/reviews.yaml`).map((k: any) => [k.id, k]));
  const extra: Extra[] = yaml(`${dir}/extra.yaml`).map((x: any): Extra => {
    const slug = `extra-${x.skill}`;
    const steps = (list: any[]) => list.map((s, i) => toStep(s, i, slug, x));
    return { skill: x.skill, name: names.get(x.skill).name, slug, partSlug: names.get(x.skill).part, needs: x.needs, again: steps(x.again), understand: steps(x.understand) };
  });
  const ev = yaml(`${dir}/evaluation.yaml`);
  const practise = (list: Record<string, string>): Partial<Practise> => Object.fromEntries(Object.entries(list).map(([part, skill]) => [part, keyFor(number, skill)]));
  const lesson: Lesson = {
    number: info.number, title: info.title, intro: info.intro, outcome: info.outcome, skills: info.skills, parts, extra,
    evaluation: {
      minutes: ev.minutes,
      practise: practise(ev.practise) as Practise,
      versions: ev.versions.map((v: any) => ({
        id: v.id, practise: v.practise && practise(v.practise), build: code(v.build), debug: code(v.debug), cause: choice(v.cause), explain: v.explain.map(explain), quiz: v.quiz.map(examChoice(number)),
      })),
    },
  };
  const salt = saltFor([lesson.parts, lesson.extra, lesson.evaluation, reviewItems(number)].map(questionsIn));
  if (salt) for (const q of questionsIn(lesson)) q.salt = salt;
  salts.set(number, salt);
  return lesson;
}
/** How the options of each lesson that was read are mixed. */
const salts = new Map<number, string | undefined>();
const reviewItems = (number: number): SkillContent["items"][] => yaml(`${folder(number)}/reviews.yaml`).map((k: any) =>
  k.items.map((i: any) => (i.level === "code" ? { kind: "code", ...readCode(number, i) } : { kind: "choice", id: i.id, ...choice(i), salt: salts.get(number) })));

export const getLessons = (): Lesson[] =>
  readyLessons().map(getLesson).filter((l) => l !== null);
export const getOutlines = (): LessonOutline[] => getLessons().map(lessonOutline);

/** Skills with their review questions, as shown on the review page. */
export const getReviewContent = (): SkillContent[] =>
  getLessons().flatMap((l) => { const items = reviewItems(l.number); return yaml(`${folder(l.number)}/reviews.yaml`).map((k: any, i: number): SkillContent => ({
    id: keyFor(l.number, k.id), name: k.name, reminder: block(k.reminder), href: `/lessons/${l.number}/${k.part}`,
    items: items[i],
  })); });

/** What the learning rules need, without the text of the lessons. */
export const getSkills = (): SkillOutline[] =>
  getLessons().flatMap((l) => {
    const { parts, projects } = lessonOutline(l);
    const base = `/lessons/${l.number}`;
    const about = (s: Step, href: string, optional: boolean): SkillStep => ({
      key: s.key, dimension: s.dimension!, optional, kind: s.kind === "code" || s.kind === "explain" ? s.kind : "quiz", title: s.title ?? "", href: `${href}#${s.anchor}`, guided: s.kind === "code" && !!s.guided,
      points: s.kind === "explain" ? s.rubric.length : undefined,
    });
    return yaml(`${folder(l.number)}/reviews.yaml`).map((k: any): SkillOutline => {
      const x = l.extra.find((e) => e.skill === k.id)!, href = `${base}/${x.slug}`;
      return {
        id: keyFor(l.number, k.id), name: k.name, lesson: l.number, projects, href: `${base}/${k.part}`,
        section: parts.find((p) => p.slug === k.part)!.steps.filter((s) => s.counts).map((s) => s.key),
        steps: [
          ...l.parts.flatMap((p) => p.steps.filter((s) => s.dimension && s.skills.includes(k.id)).map((s) => about(s, `${base}/${p.slug}`, s.kind === "code" && !!s.optional))),
          // Extra practice adds to what someone has shown, and never counts against them.
          ...[...x.again, ...x.understand].filter((s) => s.dimension).map((s) => about(s, href, true)),
        ],
        items: k.items.map((i: any) => ({ id: i.id, level: i.level })),
        extra: {
          href, understandHref: `${href}#${x.understand[0].anchor}`, needs: x.needs.map((n) => keyFor(l.number, n)),
          again: x.again.filter((s) => s.dimension).map((s) => s.key), understand: x.understand.map((s) => s.key),
        },
      };
    });
  });
