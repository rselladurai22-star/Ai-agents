"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { when } from "@/lib/dates";
import { type SkillOutline, hasNewQuestions, nextItem, planReviews } from "@/lib/learning";
import { getProgress, record, useProgress, useToday } from "@/lib/progress";
import type { SkillContent } from "@/lib/types";
import { CodeStep } from "./CodeStep";
import { Html } from "./Html";
import { Options } from "./Steps";

type Question = { skill: string; item: string; due: string };

export function ReviewSession({ skills, content }: { skills: SkillOutline[]; content: SkillContent[] }) {
  const p = useProgress(), today = useToday();
  const [everything] = useState(() => typeof location !== "undefined" && location.search === "?all");
  // The question stays on screen after it is answered, although the schedule has moved on.
  const [answered, setAnswered] = useState<Question & { ok: boolean; picked?: number }>();
  const [picked, setPicked] = useState<number>();
  const finishedItems = useRef(new Set<string>());
  if (!p) return <p className="note">Loading…</p>;

  const plan = planReviews(p, skills, today, p.minutes);
  const due = everything ? [...plan.now, ...plan.later] : plan.now;
  const finished = skills.flatMap((k) => (p.reviews[k.id]?.results ?? []).filter((r) => r.day === today).map((r) => ({ skill: k, ...r })));

  // Mixing skills is harder than doing one at a time, and it lasts longer.
  const last = answered?.skill ?? p.lastReviewed;
  const next = due.find((d) => d.skill.id !== last) ?? due[0];
  const upNext = next && nextItem(next.review, next.skill.items);
  const question: Question | undefined = answered ?? (upNext && { skill: next.skill.id, item: upNext.id, due: next.review.due });

  if (!question) return (
    <>
      <h1>{finished.length ? "Reviews done for today" : "Nothing to review right now"}</h1>
      {finished.length > 0
        ? <div className="scroll" tabIndex={0}><table>
            <thead><tr><th>Skill</th><th>Result</th><th>Comes back</th></tr></thead>
            <tbody>{finished.map((r, i) => (
              <tr key={i}><td>{r.skill.name}</td><td>{{ passed: "Remembered", helped: "Remembered with a reminder", failed: "Missed" }[r.outcome]}</td><td>{when(r.next, today)}</td></tr>
            ))}</tbody>
          </table></div>
        : <p>Reviews start the day after you finish a section.</p>}
      <p><Link className="button primary" href="/today">Back to Today</Link></p>
    </>
  );

  const skill = content.find((c) => c.id === question.skill)!;
  const outline = skills.find((k) => k.id === question.skill)!;
  const item = skill.items.find((i) => i.id === question.item)!;
  const id = `${question.skill}/${question.item}`;
  const reminded = !!p.helpAsked[id];
  const left = due.reduce((n, d) => n + d.minutes, 0);

  function answer(ok: boolean, choice?: number) {
    // A check may still be running when someone gives up. The first answer counts.
    const once = `${id}@${question!.due}`;
    if (finishedItems.current.has(once)) return;
    finishedItems.current.add(once);
    // Two tabs can show the same question. The schedule ignores the second answer.
    record({ type: "review", skill: question!.skill, item: question!.item, ok });
    setAnswered({ ...question!, ok, picked: choice });
  }
  function carryOn() {
    setAnswered(undefined);
    setPicked(undefined);
    window.scrollTo(0, 0);
  }
  const result = answered && getProgress().reviews[question.skill];
  const closed = result?.round.length === 0 ? result.results.at(-1) : undefined;

  return (
    <>
      <h1>{skill.name}</h1>
      <p className="note">{answered ? "" : `About ${left} minutes of review left. `}You haven’t seen this situation in the lesson.</p>
      {!answered && (
        <div className="help remind">
          {reminded ? <Html html={skill.reminder} /> : <button className="quiet" onClick={() => record({ type: "review-help", skill: question.skill, item: question.item })}>Remind me (counts as help)</button>}
        </div>
      )}
      {item.kind === "choice" ? (
        <div className="step" key={id}>
          <Options item={item} picked={answered ? answered.picked : picked} onPick={setPicked} reveal={!!answered} disabled={!!answered} />
          {!answered && <div className="actions">
            <button className="primary" disabled={picked === undefined} onClick={() => answer(picked === item.answer, picked)}>Check my answer</button>
            <button className="quiet" onClick={() => answer(false)}>I don’t know</button>
          </div>}
        </div>
      ) : <>
        <CodeStep key={id} code={item} review={{ due: question.due, done: !!answered, onResult: answer }} />
        {!answered && <p><button className="quiet" onClick={() => { if (confirm("Show the solution? This review will count as missed and come back tomorrow.")) answer(false); }}>I can’t solve this. Show the solution</button></p>}
      </>}
      <div aria-live="polite">
        {answered && (
          <div className="panel">
            <p><b className={answered.ok ? "good" : "bad"}>{answered.ok ? "Correct." : "Not this time."}</b></p>
            {item.kind === "choice" && <Html html={item.why ?? ""} />}
            {!answered.ok && <><Html html={skill.reminder} /><p><Link href={outline.extra.href}>See it explained another way</Link>, or <Link href={skill.href}>go back to the section</Link>.</p></>}
            {closed && <p>{closed.outcome === "passed" ? "That is this skill done." : closed.outcome === "helped" ? "You used a reminder, so the gap stays the same." : `One miss brings the whole skill back soon${hasNewQuestions(result!, outline.items) ? ", with new questions" : ""}.`} It comes back {when(closed.next, today)}.</p>}
            <button className="primary" onClick={carryOn}>{due.length ? "Next question" : "Finish"}</button>
          </div>
        )}
      </div>
    </>
  );
}
