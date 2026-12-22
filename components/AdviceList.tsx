"use client";
import Link from "next/link";
import { type Advice, advise } from "@/lib/adapt";
import { getSkills, record, useProgress, useToday } from "@/lib/progress";
import type { LessonOutline } from "@/lib/status";

export function AdviceList({ items }: { items: Advice[] }) {
  return (
    <ul className="advice">{items.map((a, i) => (
      <li key={a.id}>
        <h3>{a.title}</h3>
        <p>{a.reason}</p>
        <div className="actions">
          <Link className={`button ${i === 0 ? "primary" : ""}`} href={a.href}>{a.action}</Link>
          <button className="quiet" onClick={() => record({ type: "skip", key: a.id })}>Not now</button>
        </div>
      </li>
    ))}</ul>
  );
}

/** Suggestions for one lesson, or for one of its skills. Nothing is shown when nothing went wrong. */
export function LessonAdvice({ lesson, skill, title }: { lesson: LessonOutline; skill?: string; title: string }) {
  const p = useProgress(), today = useToday();
  if (!p) return null;
  const items = advise(p, getSkills(), [lesson], today)
    .filter((a) => !skill || a.skill === `${lesson.number}:${skill}`)
    // On a section's own page, a task further up needs no link back to itself.
    .filter((a) => !skill || a.kind !== "code").slice(0, 3);
  return items.length ? <section className="panel" aria-live="polite"><h2>{title}</h2><AdviceList items={items} /></section> : null;
}
