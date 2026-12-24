"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { advise } from "@/lib/adapt";
import { when } from "@/lib/dates";
import { type DueReview, type SkillOutline, planReviews } from "@/lib/learning";
import { setMinutes, useProgress, useToday } from "@/lib/progress";
import { examStage } from "@/lib/stored";
import { type LessonOutline, currentLesson, lessonName, lessonNamed, nextPart, partDone, skipped } from "@/lib/status";
import { Meter } from "./icons";
import { AdviceList } from "./AdviceList";

const LENGTHS = [30, 60, 120];

export function Today({ skills, lessons }: { skills: SkillOutline[]; lessons: LessonOutline[] }) {
  const p = useProgress(), today = useToday();
  // The time of an open evaluation can run out while this page is shown.
  const [, tick] = useState(0), open = !!p?.exams.length;
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, [open]);
  if (!p) return <p className="note">Loading your plan…</p>;

  const { now, later, doneToday } = planReviews(p, skills, today, p.minutes);
  const reviewMinutes = now.reduce((sum, r) => sum + r.minutes, 0);
  const upcoming = skills.filter((k) => p.reviews[k.id]?.due > today).sort((a, b) => p.reviews[a.id].due.localeCompare(p.reviews[b.id].due));

  const lesson = currentLesson(p, lessons);
  const part = lesson && nextPart(p, lesson), unopened = lesson ? undefined : skipped(p, lessons);
  const done = part && partDone(p, part);
  const left = Math.max(0, p.minutes - reviewMinutes);

  const advice = advise(p, skills, lessons, today);
  const exam = p.exams.find((e) => lessons.some((l) => l.number === e.lesson)), stage = exam && examStage(exam, lessons.find((l) => l.number === exam.lesson)!.evalMinutes, Date.now());
  const busy = !!exam || now.length > 0 || advice.length > 0;

  return (
    <>
      <fieldset className="lengths">
        <legend>How long do you have?</legend>
        {LENGTHS.map((m) => (
          <label key={m}><input type="radio" name="length" checked={p.minutes === m} onChange={() => setMinutes(m)} />{m < 60 ? `${m} minutes` : m === 60 ? "1 hour" : `${m / 60} hours`}</label>
        ))}
      </fieldset>

      <div className="today"><div>
      {exam && (
        <section className="panel" id="exam">
          <h2>Your {lessonName(exam.lesson)} evaluation is {stage === "marks" ? "waiting for your marks" : stage === "over" ? "over" : "still open"}</h2>
          <p>{stage === "marks" ? "Mark your two explanations to see your result." : stage === "over" ? "Its time has run out. Open it to submit what you have and to see your result." : "Its clock is running. When time runs out, what you have so far is submitted."}</p>
          <Link className="button primary" href={`/lessons/${exam.lesson}/evaluation`}>Go to that evaluation</Link>
        </section>
      )}

      {now.length > 0 && (
        <section className="panel" id="reviews">
          <h2>Review first: about {reviewMinutes} minutes</h2>
          <ReviewList items={now} />
          <Link className={`button ${exam ? "" : "primary"}`} href="/review">{now.some((r) => r.review.round.length) ? "Continue your reviews" : "Start your reviews"}</Link>
          {later.length > 0 && <p className="note">{later.length} more can wait until another day. That leaves time for new work.</p>}
        </section>
      )}
      {now.length === 0 && (doneToday > 0 || later.length > 0) && (
        <section className="panel" id="reviews">
          <h2>Reviews are done for today</h2>
          {later.length > 0
            ? <p>{later.length} more {later.length === 1 ? "is" : "are"} due and can wait. <Link href="/review?all">Do {later.length === 1 ? "it" : "them"} now</Link> if you would rather.</p>
            : <p>Nothing else is due.</p>}
        </section>
      )}

      {advice.length > 0 && (
        <section className="panel" id="advice">
          <h2>Worth doing before new work</h2>
          <AdviceList items={advice.slice(0, 2)} />
        </section>
      )}

      <section className="panel" id="work">
        {part && done ? <>
          <h2>{`${now.length ? "Then " : ""}${done.done ? "carry on with" : "start"} “${part.title}”`.replace(/^./, (c) => c.toUpperCase())}</h2>
          <p>{part.summary}</p>
          <p className="note">{lessonName(lesson.number)}. {done.done ? `${done.done} of ${done.of} steps done.` : `${done.of} steps, about ${part.minutes} minutes in all.`}{now.length > 0 && ` You have about ${left} minutes for it today.`}</p>
          {done.done > 0 && <p><Meter {...done} /></p>}
          <Link className={`button ${busy ? "" : "primary"}`} href={`/lessons/${lesson.number}/${part.slug}`}>{done.done ? "Carry on" : "Start"}</Link>
        </> : lesson ? <>
          <h2>{now.length ? "Then " : ""}{p.evals.some((e) => e.lesson === lesson.number) ? (now.length ? "retake" : "Retake") : now.length ? "take" : "Take"} the {lessonName(lesson.number)} evaluation</h2>
          <p>You have done every part of this lesson. The evaluation takes {lesson.evalMinutes} minutes in one sitting.</p>
          <Link className={`button ${busy ? "" : "primary"}`} href={`/lessons/${lesson.number}/evaluation`}>Go to the evaluation</Link>
        </> : unopened ? <>
          <h2>You have finished everything that you began</h2>
          <p>{lessonNamed(unopened.number).replace(/^./, (c) => c.toUpperCase())}, “{unopened.title}”, is there as well. It is for people who are new to AI, so you don’t need it for later lessons. It is a good way to fill gaps.</p>
          <Link className="button" href={`/lessons/${unopened.number}`}>Look at {lessonNamed(unopened.number)}</Link>
        </> : <>
          <h2>You have finished every lesson that is ready</h2>
          <p>Reviews will keep coming back, further apart each time, to check that it lasts.</p>
        </>}
      </section>

      </div><aside>
      <h2>Coming up</h2>
      {upcoming.length > 0
        ? <ul className="plain">{upcoming.map((k) => <li key={k.id}><span>{k.name}</span><span className="note">{when(p.reviews[k.id].due, today)}</span></li>)}</ul>
        : <p>{now.length + later.length > 0 ? "Finish a review to see when it comes back." : "Finish a section, and its first review appears here for the next day. After that it returns after 3, 7, 14 and 30 days if you get it right."}</p>}
      </aside></div>
    </>
  );
}

function ReviewList({ items }: { items: DueReview[] }) {
  return <ul className="plain">{items.map((r) => <li key={r.skill.id}><span><b>{r.skill.name}</b><br />{r.reason}</span><span className="note">{r.minutes} min</span></li>)}</ul>;
}
