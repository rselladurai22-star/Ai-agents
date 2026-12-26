// Writes what every page needs to know about all the lessons, once, so that browsers load it once and keep it:
//   lib/generated/   the skills, and the lessons without their text, as code that pages import
//   public/reviews/  the review questions, one file for each skill, loaded when a question is due
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { getOutlines, getReviewContent, getSkills } from "../lib/course.ts";

const fresh = (dir: string) => { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); };
/** A browser reads a long text with JSON.parse faster than the same data as code. */
const data = (value: unknown) => `JSON.parse(${JSON.stringify(JSON.stringify(value))})`;

fresh("lib/generated");
writeFileSync("lib/generated/skills.ts", `// Written by scripts/build-index.ts\nimport type { SkillOutline } from "../learning.ts";\nexport const SKILLS: SkillOutline[] = ${data(getSkills())};\n`);
const lessons = getOutlines().map((l) => ({ ...l, parts: l.parts.map((p) => ({ ...p, steps: p.steps.map((s) => ({ ...s, label: p.slug === "projects" ? s.label : "" })) })) }));
writeFileSync("lib/generated/lessons.ts", `// Written by scripts/build-index.ts\nimport type { LessonOutline } from "../status.ts";\n/** Every lesson that is ready. Of the steps, only projects have their labels here. */\nexport const LESSONS: LessonOutline[] = ${data(lessons)};\n`);

fresh("public/reviews");
for (const skill of getReviewContent()) writeFileSync(`public/reviews/${skill.id.replace(":", "-")}.json`, JSON.stringify(skill));
