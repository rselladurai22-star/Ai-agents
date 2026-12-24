"use client";
import Link from "next/link";
import { when } from "@/lib/dates";
import { type SkillOutline, evidence, skillStatus } from "@/lib/learning";
import { useProgress, useToday } from "@/lib/progress";
import { Meter } from "./icons";
import { type LessonOutline, lessonName, lessonStatus } from "@/lib/status";

const KINDS = [["understanding", "Explain it"], ["implementation", "Build it"], ["debugging", "Debug it"], ["transfer", "Use it somewhere new"]] as const;

export function ProgressTable({ skills, lessons }: { skills: SkillOutline[]; lessons: LessonOutline[] }) {
  const p = useProgress(), today = useToday();
  if (!p) return <p className="note">Loading…</p>;
  return lessons.map((lesson) => {
    const status = lessonStatus(p, lesson);
    return (
      <section key={lesson.number}>
        <h2><Link href={`/lessons/${lesson.number}`}>{lessonName(lesson.number)}: {lesson.title}</Link></h2>
        <p><b>{status.name}.</b> {status.next}</p>
        <div className="scroll board" tabIndex={0}><table className="progress">
          <thead><tr><th>Skill</th><th>Status</th>{KINDS.map(([k, name]) => <th key={k}>{name}</th>)}<th>Remembered after</th><th>Next review</th><th>More practice</th></tr></thead>
          <tbody>{skills.filter((k) => k.lesson === lesson.number).map((k) => {
            const r = p.reviews[k.id], state = skillStatus(p, k, today);
            return (
              <tr key={k.id}>
                <th scope="row">{k.name}</th>
                <td data-l="Status"><span className={`state ${state.toLowerCase().replace(" ", "-")}`}>{state}</span></td>
                {KINDS.map(([kind, name]) => { const e = evidence(p, k, kind); return <td key={kind} data-l={name}>{e.of ? <>{e.alone} of {e.of}<Meter done={e.alone} of={e.of} /></> : "–"}</td>; })}
                <td data-l="Remembered after">{r?.longest ? `${r.longest} ${r.longest === 1 ? "day" : "days"}` : "–"}</td>
                <td data-l="Next review">{r ? (r.due <= today ? <Link href="/today">{r.due === today ? "Today" : "Overdue"}</Link> : when(r.due, today)) : "After you finish the section"}</td>
                <td data-l="More practice"><Link href={k.extra.href}>Extra practice<span className="sr"> for {k.name}</span></Link></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </section>
    );
  });
}
