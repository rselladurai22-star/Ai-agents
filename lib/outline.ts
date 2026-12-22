import type { PartOutline } from "./status";
import type { Lesson } from "./types";

/** The small part of a lesson that navigation and progress need. */
export const outline = (lesson: Lesson): PartOutline[] =>
  lesson.parts.map(({ steps, ...p }) => ({
    slug: p.slug, title: p.title, label: p.label, minutes: p.minutes, summary: p.summary,
    steps: steps.map((s) => ({
      key: s.key, quiz: s.kind === "quiz", counts: s.kind !== "read" && !(s.kind === "code" && s.optional),
      label: s.kind === "quiz" ? s.body.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim() : s.title ?? "",
    })),
  }));
