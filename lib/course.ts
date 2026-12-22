import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { parse } from "yaml";
import type { Choice, Code, Explain, Lesson, Part, Step } from "./types";

// Course files are written and reviewed by us, so their HTML is trusted.
const root = join(process.cwd(), "content");
const yaml = (path: string) => parse(readFileSync(join(root, path), "utf8"));
const block = (s: string) =>
  (marked.parse(s, { async: false }) as string)
    .replaceAll("<table>", '<div class="scroll" tabindex="0"><table>').replaceAll("</table>", "</table></div>");
const inline = (s: string) => marked.parseInline(s, { async: false }) as string;

export type Stage = { title: string; lessons: string[] };
export const getStages = (): Stage[] => yaml("course.yaml");

export function getLesson(number: number): Lesson | null {
  const dir = `lessons/${String(number).padStart(2, "0")}`;
  if (!existsSync(join(root, dir, "lesson.yaml"))) return null;

  const code = (c: any): Code => {
    const file = (n: string) => readFileSync(join(root, dir, "exercises", c.id, `${n}.py`), "utf8");
    return {
      id: c.id, title: c.title, body: block(c.body), starter: file("starter"), solution: file("solution"), tests: file("tests"),
      support: (c.support ?? []).map((name: string) => ({ name: `${name}.py`, source: readFileSync(join(root, "support", `${name}.py`), "utf8") })),
      hints: (c.hints ?? []).map(inline), stuck: c.stuck && block(c.stuck), optional: !!c.optional, help: c.help !== false,
    };
  };
  const choice = (c: any): Choice => ({ body: block(c.body), options: c.options.map(inline), answer: c.answer, why: c.why && block(c.why) });
  const explain = (c: any): Explain => ({ body: block(c.body), model: block(c.model), rubric: c.rubric.map(inline) });

  const info = yaml(`${dir}/lesson.yaml`);
  const parts: Part[] = info.parts.map((slug: string) => {
    const raw = yaml(`${dir}/${slug}.yaml`);
    const steps: Step[] = raw.steps.map((s: any, i: number) => {
      const base = { phase: s.phase, title: s.title, key: s.id ?? `${slug}-${i}` };
      if (s.kind === "read") return { ...base, kind: "read", body: block(s.body) };
      if (s.kind === "code") return { ...base, kind: "code", ...code(s) };
      if (s.kind === "explain") return { ...base, kind: "explain", ...explain(s) };
      return { ...base, kind: s.kind, ...choice(s) };
    });
    return { slug, title: raw.title, label: raw.label, minutes: raw.minutes, summary: raw.summary, steps };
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
