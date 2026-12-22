"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getProgress, record, saveAttempt, saveDrafts, setExam, useProgress } from "@/lib/progress";
import { runTests } from "@/lib/runner";
import type { EvalScore, Lesson, TestResult } from "@/lib/types";
import type { LessonOutline } from "@/lib/status";
import { CodeStep } from "./CodeStep";
import { LessonAdvice } from "./AdviceList";
import { Html } from "./Html";
import { Options, RubricMarks } from "./Steps";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const WEIGHTS = { build: 0.4, debug: 0.25, explain: 0.2, quiz: 0.15 } as const;
const PARTS = [
  { key: "build", name: "Add a tool", practise: ["The round trip", "3-round-trip"] },
  { key: "debug", name: "Diagnose", practise: ["Debug lab", "debug"] },
  { key: "explain", name: "Explain", practise: ["The round trip", "3-round-trip"] },
  { key: "quiz", name: "Questions", practise: ["Practice set", "practice"] },
] as const;

export function Evaluation({ lesson, outline, evaluation, base }: { lesson: number; outline: LessonOutline; evaluation: Lesson["evaluation"]; base: string }) {
  const p = useProgress();
  const exam = p?.exam?.lesson === lesson ? p.exam : null;
  const evals = p?.evals.filter((e) => e.lesson === lesson) ?? [];
  const version = evaluation.versions.find((v) => v.id === exam?.version);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [ticks, setTicks] = useState<Record<number, number[]>>({});
  const submitting = useRef(false);
  const left = exam ? exam.startedAt + evaluation.minutes * 60_000 - now : 0;

  const submit = useCallback(async () => {
    const { exam, drafts } = getProgress();
    const v = evaluation.versions.find((x) => x.id === exam?.version);
    if (!exam || exam.lesson !== lesson || !v || exam.submitted || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setProblem("");
    const grade = async (c: typeof v.build) => {
      const code = drafts[`exam:${c.key}`] ?? c.starter;
      const keep = (tests: Pick<TestResult, "name" | "label" | "ok">[]) => {
        saveAttempt("check", c.key, code, { evaluation: true, passed: tests.every((t) => t.ok), tests: tests.map((t) => ({ name: t.label, ok: t.ok })) });
        return tests;
      };
      try { return keep(await runTests(code, c.tests)); }
      catch (e) {
        // An endless loop is a failed answer. Python failing to load is our problem, not theirs.
        if (!(e as Error).message.startsWith("Stopped")) throw e;
        return keep([{ name: "test_access", label: `${c.title}: ${(e as Error).message}`, ok: false }]);
      }
    };
    try {
      const build = await grade(v.build);
      const debug = await grade(v.debug);
      const share = (r: { ok: boolean }[]) => r.filter((x) => x.ok).length / r.length;
      const all = [...build, ...debug];
      setExam({ ...exam, submitted: true, result: {
        lesson, version: v.id, at: Date.now(), build: share(build),
        debug: share(debug) * 0.7 + (exam.cause === v.cause.answer ? 0.3 : 0),
        quiz: v.quiz.filter((q, i) => exam.quiz[i] === q.answer).length / v.quiz.length,
        access: all.every((t) => t.ok || !t.name.startsWith("test_access")),
        failed: all.filter((t) => !t.ok).map((t) => t.label),
      } });
      window.scrollTo(0, 0);
    } catch (e) { setProblem((e as Error).message); }
    submitting.current = false;
    setBusy(false);
  }, [evaluation, lesson]);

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

  function start() {
    const last = evals.at(-1)?.version;
    const i = evaluation.versions.findIndex((v) => v.id === last);
    const v = evaluation.versions[(i + 1) % evaluation.versions.length];
    setTicks({});
    saveDrafts(Object.fromEntries(Object.keys(getProgress().drafts).filter((k) => k.startsWith("exam:")).map((k) => [k, null])));
    setExam({ lesson, version: v.id, startedAt: Date.now(), quiz: {}, explain: {} });
    window.scrollTo(0, 0);
  }

  function finish() {
    const r = exam!.result!;
    const marks = version!.explain.map((e, i) => (exam!.explain[i]?.trim() ? (ticks[i] ?? []).length / e.rubric.length : 0));
    const explain = marks.reduce((a, b) => a + b, 0) / marks.length;
    const parts = { build: r.build, debug: r.debug, explain, quiz: r.quiz };
    const total = PARTS.reduce((sum, x) => sum + parts[x.key] * WEIGHTS[x.key], 0);
    // Rounded first, so 80% on screen is always 80% for the rule.
    const score: EvalScore = { ...r, explain, total, passed: Math.round(total * 100) >= 80 && Object.values(parts).every((x) => Math.round(x * 100) >= 60) && r.access };
    // The id stops one evaluation, open on two devices, from counting twice.
    record({ type: "eval", score }, `eval-${lesson}-${exam!.startedAt}`);
    saveAttempt("evaluation", `${lesson}:evaluation-${r.version}`, "", { answers: { cause: exam!.cause, quiz: exam!.quiz, explain: exam!.explain }, marks: ticks, score });
    setExam(null);
    window.scrollTo(0, 0);
  }

  // 1. Before starting, or looking at the last result
  if (!exam || !version) {
    const last = evals.at(-1);
    return (
      <>
        {last && (
          <section className="panel">
            <h2>{last.passed ? "Passed" : "Not passed yet"}: {pct(last.total)}</h2>
            <div className="scroll" tabIndex={0}><table>
              <thead><tr><th>Part</th><th>Weight</th><th>Score</th><th>Practise next</th></tr></thead>
              <tbody>{PARTS.map((x) => (
                <tr key={x.key}><td>{x.name}</td><td>{pct(WEIGHTS[x.key])}</td><td>{pct(last[x.key])}</td>
                  <td>{last[x.key] < 0.8 ? <Link href={`${base}/${x.practise[1]}`}>{x.practise[0]}</Link> : "Nothing needed"}</td></tr>
              ))}</tbody>
            </table></div>
            {!last.access && <p className="bad">A test that keeps one person’s data private failed. That has to pass, whatever the total.</p>}
            {last.failed.length > 0 && <><p>Tests that failed:</p><ul>{last.failed.map((f, i) => <li key={i}>{f}</li>)}</ul></>}
          </section>
        )}
        {last && !last.passed && <LessonAdvice lesson={outline} title="Before you try again" />}
        <h2>{last ? "Take the other version" : "Before you start"}</h2>
        <ul>
          <li>You have {evaluation.minutes} minutes. The clock keeps running if you leave the page, and your work is submitted when time runs out.</li>
          <li>There are no hints, and the tests stay hidden until you submit. You can run your code as often as you like.</li>
          <li>To pass you need 80% overall, at least 60% in every part, and every privacy test passing.</li>
          <li>You mark the two explanations yourself against a list of points. Be strict: nobody else sees them.</li>
        </ul>
        <button className="primary" onClick={start}>{last ? "Start the other version" : "Start the evaluation"}</button>
      </>
    );
  }

  // 2. Submitted: the learner marks the explanations
  if (exam.submitted) return (
    <>
      <h2>Mark your explanations</h2>
      <p>Your code and answers are graded. Mark these two to see your result.</p>
      {version.explain.map((e, i) => (
        <div className="step" key={i}>
          <Html html={e.body} />
          <blockquote>{exam.explain[i]?.trim() || "You left this blank, so it scores zero."}</blockquote>
          {exam.explain[i]?.trim() && <RubricMarks item={e} ticks={ticks[i] ?? []} onChange={(t) => setTicks({ ...ticks, [i]: t })} />}
        </div>
      ))}
      <button className="primary" onClick={finish}>See my result</button>
    </>
  );

  // 3. In progress
  const minutes = Math.max(0, Math.floor(left / 60_000)), seconds = Math.max(0, Math.floor(left / 1000) % 60);
  const set = (change: Partial<typeof exam>) => setExam({ ...getProgress().exam!, ...change });
  const blank = version.quiz.length - Object.keys(exam.quiz).length + (exam.cause === undefined ? 1 : 0) + version.explain.filter((_, i) => !exam.explain[i]?.trim()).length;
  return (
    <>
      <p className="clock" role="timer">{now ? `${minutes}:${String(seconds).padStart(2, "0")} left` : "…"}</p>
      <h2>Add a tool (40%)</h2>
      <CodeStep code={version.build} exam />
      <h2>Diagnose (25%)</h2>
      <CodeStep code={version.debug} exam />
      <div className="step"><Options item={version.cause} picked={exam.cause} onPick={(cause) => set({ cause })} /></div>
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
