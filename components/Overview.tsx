"use client";
import Link from "next/link";
import { GoOn } from "./GoOn";
import { Meter, Stop } from "./icons";
import { useProgress } from "@/lib/progress";
import { passedEvaluation } from "@/lib/learning";
import { type LessonOutline, lessonStatus, nextPart, partDone } from "@/lib/status";

export function Overview({ base, lesson, after }: { /** The lessons after this one that are ready. */ after: LessonOutline[]; base: string; lesson: LessonOutline }) {
  const p = useProgress();
  const { parts, evalMinutes } = lesson;
  const next = p && nextPart(p, lesson);
  const finished = p && !next && passedEvaluation(p, lesson.number);
  const status = p && lessonStatus(p, lesson);
  const review = p ? parts.flatMap((x) => x.steps.filter((s) => s.quiz && p.steps[s.key]?.done && !p.steps[s.key].ok).map((s) => ({ ...s, part: x }))) : [];
  const all = p && parts.map((x) => partDone(p, x)).reduce((a, b) => ({ done: a.done + b.done, of: a.of + b.of }));
  return (
    <>
      <div className="panel">
        <p><b>{status?.name ?? "…"}</b></p>
        <p>{status?.next}</p>
        {all && all.done > 0 && <div className="so-far"><Meter {...all} /><p className="note">{all.done} of {all.of} steps done</p></div>}
        {finished ? <GoOn after={after} /> : <Link className="button primary" href={!p ? `${base}/${parts[0].slug}` : next ? `${base}/${next.slug}` : `${base}/evaluation`}>
          {!p || status?.name === "Not started" ? "Start Section 1" : next ? `Continue: ${next.title}` : "Go to the evaluation"}
        </Link>}
      </div>
      <h2>What you will do</h2>
      <ol className="parts">
        {parts.map((x) => {
          const d = p && partDone(p, x);
          return (
            <li key={x.slug} className={d && d.done >= d.of ? "done" : d?.done ? "begun" : ""}>
              <Stop done={!!d && d.done >= d.of} />
              {x.label.startsWith("Section") && <small>{x.label}</small>}
              <Link href={`${base}/${x.slug}`}>{x.title}</Link>
              <p>{x.summary}</p>
              <small>{x.minutes} min{d ? `, ${d.done} of ${d.of} done` : ""}</small>
            </li>
          );
        })}
        <li className={p && passedEvaluation(p, lesson.number) ? "done" : ""}><Stop done={!!p && passedEvaluation(p, lesson.number)} /><Link href={`${base}/evaluation`}>Evaluation</Link><p>An unseen build, a broken program to fix, two explanations and five questions, without help.</p><small>{evalMinutes} min</small></li>
      </ol>
      {review.length > 0 && <>
        <h2>Worth another look</h2>
        <p>You missed these the first time.</p>
        <ul>{review.map((r) => <li key={r.key}><Link href={`${base}/${r.part.slug}#${r.anchor}`}>{r.label}</Link></li>)}</ul>
      </>}
    </>
  );
}
