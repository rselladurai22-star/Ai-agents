import type { LessonOutline, PartOutline } from "./status.ts";
import type { Lesson } from "./types.ts";

const standIn = (lesson: Lesson, key: string) => lesson.parts.flatMap((p) => p.steps).find((s) => s.kind === "code" && s.replaces === key)?.key;
const partOutlines = (lesson: Lesson): PartOutline[] =>
  lesson.parts.map(({ steps, ...p }) => ({
    slug: p.slug, title: p.title, label: p.label, minutes: p.minutes, summary: p.summary,
    steps: steps.map((s) => ({
      key: s.key, anchor: s.anchor, orKey: standIn(lesson, s.key), quiz: s.kind === "quiz", counts: s.kind !== "read" && s.kind !== "try" && !(s.kind === "code" && s.optional),
      label: s.kind === "quiz" || !s.title ? s.body.replace(/<pre[^>]*>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim() : s.title,
    })),
  }));

/** The small part of a lesson that navigation and progress need. */
export const lessonOutline = (l: Lesson): LessonOutline => ({
  number: l.number, title: l.title, parts: partOutlines(l), evalMinutes: l.evaluation.minutes, practise: l.evaluation.practise,
  practiseIn: Object.fromEntries(l.evaluation.versions.flatMap((v) => (v.practise ? [[v.id, v.practise]] : []))),
  projects: l.parts.flatMap((p) => p.steps).filter((s) => s.dimension === "transfer").map((s) => s.key),
});
