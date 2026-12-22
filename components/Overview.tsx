"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { type PartOutline, lessonStatus, partDone } from "@/lib/status";

export function Overview({ base, parts, evalMinutes }: { base: string; parts: PartOutline[]; evalMinutes: number }) {
  const p = useProgress();
  const next = p && parts.find((x) => { const d = partDone(p, x); return d.done < d.of; });
  const status = p && lessonStatus(p);
  const review = p ? parts.flatMap((x) => x.steps.filter((s) => s.quiz && p.steps[s.key]?.done && !p.steps[s.key].ok).map((s) => ({ ...s, part: x }))) : [];
  return (
    <>
      <div className="panel">
        <p><b>{status?.name ?? "…"}</b></p>
        <p>{status?.next}</p>
        <Link className="button primary" href={next ? `${base}/${next.slug}` : `${base}/evaluation`}>
          {!p || status?.name === "Not started" ? "Start Section 1" : next ? `Continue: ${next.title}` : "Go to the evaluation"}
        </Link>
      </div>
      <h2>What you will do</h2>
      <ol className="parts">
        {parts.map((x) => {
          const d = p && partDone(p, x);
          return (
            <li key={x.slug}>
              <Link href={`${base}/${x.slug}`}>{x.title}</Link>
              <p>{x.summary}</p>
              <small>{x.minutes} min{d ? `, ${d.done} of ${d.of} done` : ""}</small>
            </li>
          );
        })}
        <li><Link href={`${base}/evaluation`}>Evaluation</Link><p>An unseen build, a broken assistant, two explanations and five questions, without help.</p><small>{evalMinutes} min</small></li>
      </ol>
      {review.length > 0 && <>
        <h2>Worth another look</h2>
        <p>You missed these the first time.</p>
        <ul>{review.map((r) => <li key={r.key}><Link href={`${base}/${r.part.slug}#${r.key}`}>{r.label}</Link></li>)}</ul>
      </>}
    </>
  );
}
