"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { passedEvaluation } from "@/lib/learning";
import { getProgress, getSkills, changeExam, record, saveAttempt, saveDrafts, saveExam, useProgress } from "@/lib/progress";
import { SetupError, runTests } from "@/lib/runner";
import { WEIGHTS, finish as total, grade } from "@/lib/scoring";
import { type OpenExam, examDraft, examKey } from "@/lib/stored";
import { syncNow, upToDate } from "@/lib/sync";
import type { Lesson, TestResult } from "@/lib/types";
import { type LessonOutline, lessonName, practiseAfter } from "@/lib/status";
import { CodeStep } from "./CodeStep";
import { LessonAdvice } from "./AdviceList";
import { Html } from "./Html";
import { Options, RubricMarks } from "./Steps";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const PARTS = [
  { key: "build", name: "Build" }, { key: "debug", name: "Diagnose" }, { key: "explain", name: "Explain" }, { key: "quiz", name: "Questions" },
] as const;

export function Evaluation({ lesson, outline, evaluation, base, nextLesson }: { /** The number of the lesson after this one, if it is ready. */ nextLesson?: number; lesson: number; outline: LessonOutline; evaluation: Lesson["evaluation"]; base: string }) {
  const p = useProgress();
  // Two can be open when they were started on two devices. Stay with the one on this page, and take the oldest first otherwise.
  const [shown, setShown] = useState("");
  const mine = p?.exams.filter((e) => e.lesson === lesson && evaluation.versions.some((v) => v.id === e.version)) ?? [];
  const exam: OpenExam | null = mine.find((e) => e.key === shown) ?? mine[0] ?? null;
  if (exam && exam.key !== shown) setShown(exam.key);
  const evals = p?.evals.filter((e) => e.lesson === lesson) ?? [];
  const version = evaluation.versions.find((v) => v.id === exam?.version);
  const other = p?.exams.find((e) => e.lesson !== lesson);
  const [starting, setStarting] = useState(false), [found, setFound] = useState("");
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [showCause, setShowCause] = useState(false);
  const submitting = useRef(false);
  const left = exam ? exam.startedAt + evaluation.minutes * 60_000 - now : 0;

  const submit = useCallback(async () => {
    const { exams, drafts } = getProgress(), exam = exams.find((e) => e.key === shown);
    const v = evaluation.versions.find((x) => x.id === exam?.version);
    if (!exam || exam.lesson !== lesson || !v || exam.submitted || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setProblem("");
    const run = async (c: typeof v.build) => {
      const code = drafts[examDraft(exam.key, c.key)] ?? c.starter;
      const keep = (tests: Pick<TestResult, "name" | "label" | "ok">[]) => {
        saveAttempt("check", c.key, code, { evaluation: true, passed: tests.every((t) => t.ok), tests: tests.map((t) => ({ name: t.label, ok: t.ok })) });
        return tests;
      };
      try { return keep(await runTests(code, c.tests)); }
      catch (e) {
        // An endless loop is a failed answer. Python failing to load is our problem, not theirs.
        if (e instanceof SetupError) throw e;
        return keep([{ name: "test_access", label: `${c.title}: ${(e as Error).message}`, ok: false }]);
      }
    };
    try {
      const build = await run(v.build);
      const debug = await run(v.debug);
      changeExam(exam.key, { submitted: true, result: grade({ lesson, version: v.id, at: Date.now(), build, debug, cause: v.cause, picked: exam.cause, quiz: v.quiz, answers: exam.quiz }) });
      window.scrollTo(0, 0);
    } catch (e) { setProblem((e as Error).message); }
    submitting.current = false;
    setBusy(false);
  }, [evaluation, lesson, shown]);

  const running = !!exam && !exam.submitted;
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [running]);
  const expired = running && now > 0 && left <= 0;
  useEffect(() => { if (expired) submit(); }, [expired, submit]);

  if (!p) return <p className="note">Loading…</p>;

  async function start() {
    // One evaluation at a time. Another tab or device may have started one since this page was drawn.
    const open = () => getProgress().exams.find((e) => e.lesson !== lesson || evaluation.versions.some((v) => v.id === e.version));
    setStarting(true);
    await syncNow();
    setStarting(false);
    const already = open();
    if (already) return already.lesson === lesson ? setFound(already.key) : undefined;
    if (!upToDate() && !confirm("The database can’t be reached, so this page can’t see whether an evaluation is open on another device. If one is, both are kept, and both clocks run. Start anyway?")) return;
    const last = evals.at(-1)?.version;
    const i = evaluation.versions.findIndex((v) => v.id === last);
    const v = evaluation.versions[(i + 1) % evaluation.versions.length];
    setShowCause(false);
    const startedAt = Date.now(), key = examKey({ lesson, startedAt });
    setShown(key);
    saveExam({ key, lesson, version: v.id, startedAt, quiz: {}, explain: {} });
    window.scrollTo(0, 0);
  }

  const ticks = exam?.ticks ?? {};
  function finish() {
    const r = exam!.result!;
    const written = version!.explain.map((_, i) => !!exam!.explain[i]?.trim());
    const unmarked = written.filter((w, i) => w && !ticks[i]?.length).length;
    if (unmarked && !confirm(`You haven’t ticked any points for ${unmarked === 1 ? "one explanation" : `${unmarked} explanations`} that you wrote. ${unmarked === 1 ? "It" : "They"} will score zero. Continue?`)) return;
    const score = total(r, version!.explain.map((e, i) => ({ written: written[i], ticks: (ticks[i] ?? []).length, of: e.rubric.length })));
    // The id stops one evaluation, open on two devices, from counting twice.
    record({ type: "eval", score }, `eval-${lesson}-${exam!.startedAt}`);
    saveAttempt("evaluation", `${lesson}:evaluation-${r.version}`, "", { answers: { cause: exam!.cause, quiz: exam!.quiz, explain: exam!.explain }, marks: ticks, score });
    // Finished: its place and its code are no longer needed. What was submitted is in the attempts.
    saveDrafts(Object.fromEntries([exam!.key, examDraft(exam!.key, version!.build.key), examDraft(exam!.key, version!.debug.key)].map((k) => [k, null])));
    window.scrollTo(0, 0);
  }

  // 1. Before starting, or looking at the last result
  if (!exam || !version) {
    const last = evals.at(-1);
    const passed = passedEvaluation(p, lesson), practise = practiseAfter(outline, last?.version ?? "");
    const skill = (id: string) => getSkills().find((k) => k.id === id);
    const link = (id: string) => { const k = skill(id); return k && <Link href={k.href}>{k.name}</Link>; };
    return (
      <>
        {last && (
          <section className="panel">
            <h2>{last.passed ? `Passed: ${pct(last.total)}` : passed ? "Passed" : `Not passed yet: ${pct(last.total)}`}</h2>
            {passed && !last.passed && <p>You passed this evaluation before, and that still counts. Your latest attempt scored {pct(last.total)}, which is not a pass.</p>}
            <div className="scroll" tabIndex={0}><table>
              <thead><tr><th>Part</th><th>Weight</th><th>Score</th><th>Practise next</th></tr></thead>
              <tbody>{PARTS.map((x) => (
                <tr key={x.key}><td>{x.name}</td><td>{pct(WEIGHTS[x.key])}</td><td>{pct(last[x.key])}</td>
                  <td>{Math.round(last[x.key] * 100) >= 80 ? "Nothing needed" : x.key === "quiz" ? (last.missed?.length ? "See the questions below" : <Link href={`${base}/practice`}>Practice set</Link>) : link(practise[x.key])}</td></tr>
              ))}</tbody>
            </table></div>
            {!last.access && practise.privacy && <p className="bad">A test that keeps one person’s data private failed. That has to pass, whatever the total. Practise it in {link(practise.privacy)}.</p>}
            {last.cause === false && <p>You didn’t name the right cause of the bug. That is 30% of “Diagnose”. The <Link href={`${base}/debug`}>debug lab</Link> has three more to find.</p>}
            {!!last.missed?.length && <><p>Questions you missed were about:</p><ul>{last.missed.map((m) => <li key={m.topic}>{m.topic}: {link(m.skill)}</li>)}</ul></>}
            {last.failed.length > 0 && <><p>Tests that failed:</p><ul>{last.failed.map((f, i) => <li key={i}>{f}</li>)}</ul></>}
            {passed && nextLesson !== undefined && <p><Link className="button primary" href={`/lessons/${nextLesson}`}>Go on to {lessonName(nextLesson)}</Link></p>}
          </section>
        )}
        {last && !passed && <LessonAdvice lesson={outline} title="Before you try again" />}
        <h2>{last ? "Take the other version" : "Before you start"}</h2>
        {other && <div className="panel">
          <p><b>The {lessonName(other.lesson)} evaluation is {other.submitted ? "waiting for your marks" : "still open"}.</b> Finish it first. Only one evaluation can be open at a time, so that no answers get lost.</p>
          <Link className="button primary" href={`/lessons/${other.lesson}/evaluation`}>Go to that evaluation</Link>
        </div>}
        <ul>
          <li>You have {evaluation.minutes} minutes. The clock keeps running if you leave the page, and your work is submitted when time runs out.</li>
          <li>There are no hints, and the tests stay hidden until you submit. You can run your code as often as you like.</li>
          <li>To pass you need 80% overall, and at least 60% in every part{outline.practise.privacy && ", with every privacy test passing"}.</li>
          <li>You mark the two explanations yourself against a list of points. Be strict: nobody else sees them.</li>
        </ul>
        <button className={passed || other ? "" : "primary"} disabled={!!other || starting} onClick={start}>{starting ? "Checking your other devices…" : last ? "Start the other version" : "Start the evaluation"}</button>
      </>
    );
  }

  const both = <>
    {found === exam.key && <p className="note">This evaluation was already open on another device, so you carry on with it here.</p>}
    {mine.length > 1 && <p className="status">You started this evaluation twice, on two devices. This one began at {new Date(exam.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. The other one is kept and comes next. Both clocks are running.</p>}
  </>;

  // 2. Submitted: the learner marks the explanations
  if (exam.submitted) return (
    <>
      {both}
      <h2>Mark your explanations</h2>
      <p>Your code and answers are graded. Mark these two to see your result.</p>
      {version.explain.map((e, i) => (
        <div className="step" key={i}>
          <Html html={e.body} />
          <blockquote>{exam.explain[i]?.trim() || "You left this blank, so it scores zero."}</blockquote>
          {exam.explain[i]?.trim() && <RubricMarks item={e} ticks={ticks[i] ?? []} onChange={(t) => changeExam(exam.key, { ticks: { ...ticks, [i]: t } })} />}
        </div>
      ))}
      <button className="primary" onClick={finish}>See my result</button>
    </>
  );

  // 3. In progress
  const minutes = Math.max(0, Math.floor(left / 60_000)), seconds = Math.max(0, Math.floor(left / 1000) % 60);
  const set = (change: Partial<typeof exam>) => changeExam(exam.key, change);
  const blank = version.quiz.length - Object.keys(exam.quiz).length + (exam.cause === undefined ? 1 : 0) + version.explain.filter((_, i) => !exam.explain[i]?.trim()).length;
  return (
    <>
      <p className="clock" role="timer">{now ? `${minutes}:${String(seconds).padStart(2, "0")} left` : "…"}</p>
      {both}
      <h2>Build (40%)</h2>
      <CodeStep key={`build ${exam.key}`} code={version.build} exam={exam.key} />
      <h2>Diagnose (25%)</h2>
      <CodeStep key={`debug ${exam.key}`} code={version.debug} exam={exam.key} />
      <div className="step">{showCause || exam.cause !== undefined
        ? <Options item={version.cause} picked={exam.cause} onPick={(cause) => set({ cause })} />
        : <><p>Name the cause as well. It is worth 30% of this part. The answers could give the bug away, so look for it first.</p><button onClick={() => setShowCause(true)}>I’ve looked. Show the possible causes</button></>}</div>
      <h2>Explain (20%)</h2>
      {version.explain.map((e, i) => (
        <div className="step" key={i}>
          <label htmlFor={`explain-${i}`}><Html html={e.body} /></label>
          <textarea id={`explain-${i}`} rows={5} value={exam.explain[i] ?? ""} onChange={(ev) => set({ explain: { ...exam.explain, [i]: ev.target.value } })} />
        </div>
      ))}
      <h2>Questions (15%)</h2>
      {version.quiz.map((q, i) => <div className="step" key={i}><Options item={q} picked={exam.quiz[i]} onPick={(n) => set({ quiz: { ...exam.quiz, [i]: n } })} /></div>)}
      <div aria-live="polite">
        {busy && <p className="note">Running the hidden tests…</p>}
        {problem && <p className="status bad">{problem} Your answers are saved. Submit again.</p>}
      </div>
      <button className="primary" disabled={busy} onClick={() => {
        if (confirm(blank ? `${blank} ${blank === 1 ? "question is" : "questions are"} still blank. Submit anyway?` : "Submit your evaluation? You can't change it afterwards.")) submit();
      }}>Submit</button>
    </>
  );
}
