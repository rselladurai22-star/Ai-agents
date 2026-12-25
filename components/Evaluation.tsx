"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { passedEvaluation } from "@/lib/learning";
import { getProgress, getSkills, answerExam, examNow, record, saveAttempt, startExam, submitExam, useProgress } from "@/lib/progress";
import { SetupError, runTests } from "@/lib/runner";
import { WEIGHTS, finish as total, grade } from "@/lib/scoring";
import { type OpenExam, examDraft, examStage, leftOut, resultId, submission } from "@/lib/stored";
import { connected, hasDevices, outOfDate, syncAgain, syncNow, useSyncStatus } from "@/lib/sync";
import type { Lesson, TestResult } from "@/lib/types";
import { type LessonOutline, lessonName, practiseAfter } from "@/lib/status";
import { CodeStep } from "./CodeStep";
import { GoOn } from "./GoOn";
import { LessonAdvice } from "./AdviceList";
import { Html } from "./Html";
import { Options, RubricMarks } from "./Steps";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const PARTS = [
  { key: "build", name: "Build" }, { key: "debug", name: "Diagnose" }, { key: "explain", name: "Explain" }, { key: "quiz", name: "Questions" },
] as const;
const STAGES = { marks: "waiting for your marks", over: "over. Open it to submit what you have and to see your result", running: "still open, and its clock is running" };

export function Evaluation({ lesson, outline, evaluation, base, after, lengths }: { /** The length of each lesson's evaluation. */ lengths: Record<number, number>; /** The lessons after this one that are ready. */ after: LessonOutline[]; lesson: number; outline: LessonOutline; evaluation: Lesson["evaluation"]; base: string }) {
  const p = useProgress();
  // Two can be open when they were started on two devices. Stay with the one on this page, and take the oldest first otherwise.
  const [shown, setShown] = useState("");
  const mine = p?.exams.filter((e) => e.lesson === lesson && evaluation.versions.some((v) => v.id === e.version)) ?? [];
  // When the one on this page is over, its result stays on the page until the learner goes on.
  const exam = (shown ? mine.find((e) => e.key === shown) : mine[0]) ?? null;
  if (exam && !shown) setShown(exam.key);
  const [open, setOpen] = useState<{ lesson: number; startedAt: number } | null>(null), [doneHere, setDoneHere] = useState("");
  if (exam && exam.startedAt !== open?.startedAt) setOpen({ lesson, startedAt: exam.startedAt });
  const doneElsewhere = !exam && !!shown && !!open && doneHere !== shown && !!p?.finished.has(resultId(open));
  const evals = p?.evals.filter((e) => e.lesson === lesson) ?? [];
  const version = evaluation.versions.find((v) => v.id === exam?.version);
  const other = p?.exams.find((e) => e.lesson !== lesson);
  const [starting, setStarting] = useState(false), [found, setFound] = useState(""), [blocked, setBlocked] = useState<ReturnType<typeof outOfDate>>(null);
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false), [testing, setTesting] = useState(false);
  const [problem, setProblem] = useState("");
  /** The evaluation whose possible causes were opened. */
  const [causesOf, setCausesOf] = useState("");
  const submitting = useRef(false);
  /** The result that this page showed first. */
  const [recorded, setRecorded] = useState({ id: "", total: 0 });
  /** Why it couldn't be submitted or finished yet. */
  const [offline, setOffline] = useState<Awaited<ReturnType<typeof connected>>>(null);
  const status = useSyncStatus();
  if (offline && status === "saved") setOffline(null);
  if (blocked && status === "saved") setBlocked(null);
  /** Without code that is still as it was given: nobody wrote that. */
  const notSubmitted = (e: { lesson: number; startedAt: number }, graded?: number) => {
    const all = leftOut(p!.drafts, e, graded), given = evaluation.versions.flatMap((v) => [v.build.starter, v.debug.starter]);
    return { ...all, code: Object.fromEntries(Object.entries(all.code).filter(([, code]) => !given.includes(code))) };
  };
  const left = exam ? exam.startedAt + evaluation.minutes * 60_000 - now : 0;

  const submit = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    // First fetch what was answered on another device.
    const lost = await connected();
    setOffline(lost);
    const { drafts } = getProgress(), exam = examNow(shown);
    const v = evaluation.versions.find((x) => x.id === exam?.version);
    if (lost || !exam || exam.lesson !== lesson || !v || exam.submitted) { submitting.current = false; setBusy(false); return; }
    const codeOf = (c: typeof v.build) => drafts[examDraft(exam.key, c.key)] ?? c.starter;
    const run = async (c: typeof v.build) => {
      const code = codeOf(c);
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
    setTesting(true);
    try {
      const build = await run(v.build);
      const debug = await run(v.debug);
      setProblem("");
      // Another device may have submitted it meanwhile, or the connection may be gone.
      const gone = await connected();
      setOffline(gone);
      if (!gone) submitExam(exam, { [v.build.key]: codeOf(v.build), [v.debug.key]: codeOf(v.debug) }, grade({ lesson, version: v.id, at: Date.now(), build, debug, cause: v.cause, picked: exam.cause, quiz: v.quiz, answers: exam.quiz }));
      if (!gone) { window.scrollTo(0, 0); setOffline(await connected()); }
    } catch (e) { setProblem((e as Error).message); }
    submitting.current = false;
    setTesting(false);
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
  // Answers from another device appear here, and so does the end of an evaluation that this page is waiting for.
  const anyOpen = !!p?.exams.length;
  useEffect(() => {
    if (!anyOpen) return;
    const t = setInterval(() => { if (hasDevices() && document.visibilityState === "visible") syncNow(); }, 8000);
    return () => clearInterval(t);
  }, [anyOpen]);
  const expired = running && now > 0 && left <= 0;
  useEffect(() => { if (expired && !offline) submit(); }, [expired, offline, submit]);
  // Time ran out without a connection, or Python didn't load: try again until it works.
  const again = expired && (!!offline || !!problem);
  useEffect(() => {
    if (!again) return;
    const t = setInterval(submit, 5000);
    return () => clearInterval(t);
  }, [again, submit]);

  if (!p) return <p className="note">Loading…</p>;

  async function start(anyway = false) {
    // One evaluation at a time. Another tab or device may have started one since this page was drawn.
    const open = () => getProgress().exams.find((e) => e.lesson !== lesson || evaluation.versions.some((v) => v.id === e.version));
    setStarting(true);
    setProblem("");
    setBlocked(null);
    await syncAgain();
    // Leaving the page while it checks cancels the start.
    if (!here.current) return;
    setStarting(false);
    const already = open();
    if (already) {
      if (already.lesson === lesson) { setFound(already.key); setShown(already.key); }
      return;
    }
    if (!anyway && outOfDate()) return setBlocked(outOfDate());
    // Read again: the last result may just have come from another device.
    const last = getProgress().evals.findLast((e) => e.lesson === lesson)?.version;
    const i = evaluation.versions.findIndex((v) => v.id === last);
    const v = evaluation.versions[(i + 1) % evaluation.versions.length];
    setShown(startExam(lesson, v.id));
    syncNow(); // at once, so that other devices can see it
    window.scrollTo(0, 0);
  }

  const ticks = exam?.ticks ?? {};
  async function finish() {
    setBusy(true);
    try { await toResult(); } finally { setBusy(false); }
  }
  async function toResult() {
    const lost = await connected();
    setOffline(lost);
    if (lost) return;
    const exam = examNow(shown);
    if (!exam?.result) return; // finished on another device, and the page says so
    const r = exam.result, ticks = exam.ticks ?? {};
    const written = version!.explain.map((_, i) => !!exam.explain[i]?.trim());
    const unmarked = written.filter((w, i) => w && !ticks[i]?.length).length;
    if (unmarked && !confirm(`You haven’t ticked any points for ${unmarked === 1 ? "one explanation" : `${unmarked} explanations`} that you wrote. ${unmarked === 1 ? "It" : "They"} will score zero. Continue?`)) return;
    // That question may have stood there for a while.
    const gone = await connected();
    setOffline(gone);
    if (gone || !examNow(shown)) return;
    const score = total(r, version!.explain.map((e, i) => ({ written: written[i], ticks: (ticks[i] ?? []).length, of: e.rubric.length })));
    // The id stops one evaluation, open on two devices, from counting twice.
    setDoneHere(exam.key);
    setRecorded({ id: resultId(exam), total: score.total });
    record({ type: "eval", score }, resultId(exam));
    saveAttempt("evaluation", `${lesson}:evaluation-${r.version}`, "", { answers: { cause: exam.cause, quiz: exam.quiz, explain: exam.explain }, marks: ticks, score });
    // Its drafts stay. Nothing that was written is ever deleted, and a finished evaluation isn't opened again.
    syncNow();
    window.scrollTo(0, 0);
  }

  // 1. Before starting, or looking at the last result
  if (!exam || !version) {
    const last = evals.at(-1);
    const passed = passedEvaluation(p, lesson), practise = practiseAfter(outline, last?.version ?? "");
    const id = [...p.finished].findLast(([, score]) => score === last)?.[0].split("-") ?? [], lastExam = id.length === 3 ? { lesson: Number(id[1]), startedAt: Number(id[2]) } : null;
    const skill = (id: string) => getSkills().find((k) => k.id === id);
    const link = (id: string) => { const k = skill(id); return k && <Link href={k.href}>{k.name}</Link>; };
    return (
      <>
        {mine.length > 0 && <div className="panel">
          <p><b>Your other evaluation is {STAGES[examStage(mine[0], evaluation.minutes, Date.now())]}.</b> The result below is for the one that is finished.</p>
          <button className="primary" onClick={() => { setShown(""); setProblem(""); window.scrollTo(0, 0); }}>Go on with the other evaluation</button>
        </div>}
        {doneElsewhere && <p className="status">This evaluation was finished in another window or on another device. This is its result.</p>}
        {(p.finished.get(recorded.id)?.total ?? recorded.total) !== recorded.total && <p className="status">You finished this evaluation in two places. The other result was saved first, so that one counts and not the one that you saw here.</p>}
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
            {passed && <p><GoOn after={after} /></p>}
          </section>
        )}
        {lastExam && <LeftOut {...notSubmitted(lastExam, last?.at)} />}
        {last && !passed && <LessonAdvice lesson={outline} title="Before you try again" />}
        <h2>{last ? "Take the other version" : "Before you start"}</h2>
        {blocked && <div className="panel" role="alert">
          <p><b>{blocked === "expired" ? "You have been signed out." : blocked === "refused" ? "The database didn’t accept some of your work." : "The database can’t be reached."}</b> So this page can’t see whether an evaluation is open on another device. If one is, both are kept, and both clocks run.</p>
          <p className="actions">{blocked === "expired" && <Link className="button primary" href="/account">Sign in</Link>}<button onClick={() => start(true)}>Start anyway</button></p>
        </div>}
        {other && <div className="panel">
          <p><b>The {lessonName(other.lesson)} evaluation is {STAGES[examStage(other, lengths[other.lesson], Date.now())]}.</b> Finish it first. Only one evaluation can be open at a time, so that no answers get lost.</p>
          <Link className="button primary" href={`/lessons/${other.lesson}/evaluation`}>Go to that evaluation</Link>
        </div>}
        <ul>
          <li>You have {evaluation.minutes} minutes. The clock keeps running if you leave the page, and your work is submitted when time runs out.</li>
          {hasDevices() && <li>You need a connection to submit and to see your result. Without one, your answers wait in this browser.</li>}
          <li>There are no hints, and the tests stay hidden until you submit. You can run your code as often as you like.</li>
          <li>To pass you need 80% overall, and at least 60% in every part{outline.practise.privacy && ", with every privacy test passing"}.</li>
          <li>You mark the two explanations yourself against a list of points. Be strict: nobody else sees them.</li>
        </ul>
        <p className="actions"><button className={passed || other || mine.length ? "" : "primary"} disabled={!!other || mine.length > 0 || starting} onClick={() => start()}>{starting ? "Checking your other devices…" : last ? "Start the other version" : "Start the evaluation"}</button></p>
      </>
    );
  }

  // After a reload, only the state of saving tells why a submission isn't saved.
  const saving = exam.submitted && hasDevices() && p.unsentDrafts.includes(submission(exam, 0).key);
  const why = offline ?? (saving && (status === "offline" || status === "expired") ? status : null);
  const checking = busy && !testing && !expired && hasDevices() && <p className="note">Checking your connection…</p>;
  const noConnection = why && <p className="status bad">{why === "expired" ? <>You have been signed out. <Link href="/account">Sign in</Link> to go on.</> : "The database can’t be reached."} Your answers are saved in this browser. {exam.submitted ? "To see your result, this page needs a connection." : expired ? "They are submitted as soon as there is a connection." : "To submit them, this page needs a connection."}</p>;
  const began = (e: OpenExam) => new Date(e.startedAt).toLocaleString([], { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const second = mine.find((e) => e.key !== exam.key);
  const both = <>
    {found === exam.key && <p className="note">This evaluation was already open in another window or on another device, so you carry on with it here.</p>}
    {second && <p className="status">You started this evaluation twice, on two devices. This one began on {began(exam)}. The other one, begun on {began(second)}, is kept and comes next. It is {STAGES[examStage(second, evaluation.minutes, Date.now())]}.</p>}
  </>;

  // Until the database has it, another device can still submit its own.
  if (saving) return (
    <>
      {both}
      <h2>Saving what you submitted</h2>
      <p>You can mark your explanations as soon as it is saved. If this evaluation is finished on another device before that, the result there counts.</p>
      <div aria-live="polite">{noConnection}</div>
    </>
  );

  // 2. Submitted: the learner marks the explanations
  if (exam.submitted) return (
    <>
      {both}
      <h2>Mark your explanations</h2>
      <p>Your code and answers are graded. Mark these two to see your result.</p>
      <div inert={busy}>
      {version.explain.map((e, i) => (
        <div className="step" key={i}>
          <Html html={e.body} />
          <blockquote>{exam.explain[i]?.trim() || "You left this blank, so it scores zero."}</blockquote>
          {exam.explain[i]?.trim() && <RubricMarks item={e} ticks={ticks[i] ?? []} onChange={(t) => answerExam(exam.key, `ticks/${i}/${exam.result!.at}`, t)} />}
        </div>
      ))}
      </div>
      <LeftOut {...notSubmitted(exam)} />
      <div aria-live="polite">{checking || noConnection}</div>
      <p className="actions"><button className="primary" disabled={busy} onClick={finish}>See my result</button></p>
    </>
  );

  // 3. In progress
  const minutes = Math.max(0, Math.floor(left / 60_000)), seconds = Math.max(0, Math.floor(left / 1000) % 60);
  const blank = version.quiz.length - Object.keys(exam.quiz).length + (exam.cause === undefined ? 1 : 0) + version.explain.filter((_, i) => !exam.explain[i]?.trim()).length;
  return (
    <>
      <p className="clock" role="timer">{expired ? `Time is over. ${again ? "Waiting to submit" : "Submitting"}` : now ? `${minutes}:${String(seconds).padStart(2, "0")} left` : "…"}</p>
      {both}
      {/* Nothing can change once it is submitted, or when the time is over. */}
      <div className="exam" inert={busy || expired}>
      <h2>Build (40%)</h2>
      <CodeStep key={`build ${exam.key}`} code={version.build} exam={exam.key} />
      <h2>Diagnose (25%)</h2>
      <CodeStep key={`debug ${exam.key}`} code={version.debug} exam={exam.key} />
      <div className="step">{causesOf === exam.key || exam.cause !== undefined
        ? <Options item={version.cause} picked={exam.cause} onPick={(cause) => answerExam(exam.key, "cause", cause)} />
        : <><p>Name the cause as well. It is worth 30% of this part. The answers could give the bug away, so look for it first.</p><button onClick={() => setCausesOf(exam.key)}>I’ve looked. Show the possible causes</button></>}</div>
      <h2>Explain (20%)</h2>
      {version.explain.map((e, i) => (
        <div className="step" key={i}>
          <label htmlFor={`explain-${i}`}><Html html={e.body} /></label>
          <textarea id={`explain-${i}`} rows={5} maxLength={20000} value={exam.explain[i] ?? ""} onChange={(ev) => answerExam(exam.key, `explain/${i}`, ev.target.value)} />
        </div>
      ))}
      <h2>Questions (15%)</h2>
      {version.quiz.map((q, i) => <div className="step" key={i}><Options item={q} picked={exam.quiz[i]} onPick={(n) => answerExam(exam.key, `quiz/${i}`, n)} /></div>)}
      </div>
      <div aria-live="polite">
        {checking || noConnection}
        {testing && !problem && <p className="note">Running the hidden tests…</p>}
        {problem && <p className="status bad">{problem} Your answers are saved. {expired ? "This page keeps trying to submit them." : "Submit again."}</p>}
      </div>
      <p className="actions"><button className="primary" disabled={busy || expired} onClick={() => {
        if (confirm(blank ? `${blank} ${blank === 1 ? "question is" : "questions are"} still blank. Submit anyway?` : "Submit your evaluation? You can't change it afterwards.")) { setProblem(""); submit(); }
      }}>Submit</button></p>
    </>
  );
}

/** Written for the evaluation, but not part of what was submitted. */
function LeftOut({ explain, code, options }: ReturnType<typeof leftOut>) {
  const texts = Object.entries(explain), files = Object.entries(code);
  if (!texts.length && !files.length && !options) return null;
  return (
    <section className="panel">
      <h2>Not part of what you submitted</h2>
      <p>This was written in another place or after the evaluation was submitted, so it doesn’t count. It is kept here for you.</p>
      {texts.map(([i, text]) => <div key={i}><p><b>Explanation {Number(i) + 1}</b></p><blockquote>{text}</blockquote></div>)}
      {files.map(([key, text]) => <details key={key}><summary>Code: {key.includes("debug") ? "Diagnose" : "Build"}</summary><pre tabIndex={0}>{text}</pre></details>)}
      {options > 0 && <p>{options} chosen {options === 1 ? "option was" : "options were"} different.</p>}
    </section>
  );
}
