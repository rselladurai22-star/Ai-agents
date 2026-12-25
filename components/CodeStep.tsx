"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { canRetry, codeHelp } from "@/lib/adapt";
import { getProgress, record as save, saveAttempt, saveDraft, tooLong, useProgress, useToday } from "@/lib/progress";
import { MAX_CODE } from "@/lib/valid";
import { SetupError, runCode, runTests } from "@/lib/runner";
import { examDraft } from "@/lib/stored";
import type { Code, RunResult, TestResult } from "@/lib/types";
import { Attempts } from "./Attempts";
import { Conversation } from "./Conversation";
import { Editor } from "./Editor";
import { Guard } from "./Guard";
import { Html } from "./Html";
import { type Other, ProjectHelp } from "./ProjectHelp";

type Output = { run?: RunResult; tests?: TestResult[]; problem?: string; setup?: boolean };
const CHECKS_BEFORE_SOLUTION = 3;

/**
 * exam: the key of the evaluation. Tests stay hidden and there is no help. Drafts are kept separately.
 * review: the result goes to the review schedule. Each review starts afresh.
 */
type Review = { due: string; done: boolean; onResult: (ok: boolean) => void };
export function CodeStep({ code, exam, review, other }: { code: Code; exam?: string; review?: Review; other?: Other }) {
  const progress = useProgress(), today = useToday();
  const [busy, setBusy] = useState("");
  const [out, setOut] = useState<Output>({});
  // The bench scrolls by itself beside a long task. Show the result there at once, with the buttons above it.
  const actions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = actions.current, bench = row?.parentElement;
    if (bench && (out.tests || out.run || out.problem)) bench.scrollTop += row.getBoundingClientRect().top - bench.getBoundingClientRect().top - 12;
  }, [out]);
  const draftKey = exam ? examDraft(exam, code.key) : review ? `${code.key}@${review.due}` : code.key;
  if (!progress) return <p className="note" id={code.id}>Loading the editor…</p>;

  const source = progress.drafts[draftKey] ?? code.starter;
  const lesson = !exam && !review;
  const record = (lesson && progress.steps[code.key]) || {};
  const shown = record.hints ?? 0;
  const attempts = record.attempts ?? 0;
  const gaps = (code.guided?.split("___").length ?? 1) - 1;

  async function go(kind: "run" | "check") {
    if (busy) return;
    setBusy(kind);
    setOut({});
    const text = getProgress().drafts[draftKey] ?? code.starter;
    try {
      if (kind === "run") {
        const run = await runCode(text);
        saveAttempt("run", code.key, text, { output: run.stdout, error: run.error });
        setOut({ run });
      } else {
        const tests = await runTests(text, code.tests);
        const passed = tests.every((t) => t.ok);
        saveAttempt("check", code.key, text, { passed, tests: tests.map((t) => ({ name: t.label, ok: t.ok, message: t.message })) });
        if (lesson) save({ type: "check", key: code.key, ok: passed, passed: code.milestones && tests.filter((t) => t.ok).map((t) => t.name) });
        else if (review && passed && !review.done) review.onResult(true);
        setOut({ tests });
      }
    } catch (e) {
      const problem = (e as Error).message;
      if (e instanceof SetupError) { setOut({ problem, setup: true }); setBusy(""); return; }
      saveAttempt(kind, code.key, text, { error: problem });
      // Code that never ends, or that stops Python, has failed the check like any other wrong answer.
      if (kind === "check" && lesson) save({ type: "check", key: code.key, ok: false });
      setOut({ problem });
    }
    setBusy("");
  }

  function showSolution() {
    if (!confirm("Show the solution? It replaces your code, and this task will be recorded as completed with help.")) return;
    save({ type: "solution", key: code.key });
    saveDraft(draftKey, code.solution);
  }
  function startGuided() {
    if (!confirm("Start from the partly written version? It replaces your code, which stays in Earlier attempts if you have run it. This task will be recorded as completed with help.")) return;
    save({ type: "guided", key: code.key });
    saveDraft(draftKey, code.guided!);
    setOut({});
  }
  function startAgain() {
    save({ type: "retry", key: code.key });
    saveDraft(draftKey, null);
    setOut({});
  }
  function reset() {
    if (!confirm("Go back to the starter code? Your changes to this task will be lost.")) return;
    saveDraft(draftKey, null);
    setOut({});
  }

  const passed = out.tests?.filter((t) => t.ok).length ?? 0;
  const firstFailure = out.tests?.find((t) => !t.ok && t.trace.length);
  const trace = out.run?.trace.length ? out.run.trace : firstFailure?.trace;

  return (
    <div className="code-step" id={code.id}>
      <div className="brief">
        <h3>{code.title}</h3>
        {record.done && !record.retry && <p className="status good">{record.ok ? "Passed without help" : "Passed with help"}</p>}
        {lesson && record.done && !record.ok && !record.retry && (canRetry(progress, code.key, today)
          ? <p><button onClick={startAgain}>Do it again without help</button></p>
          : <p className="note">From tomorrow you can do it again without help, to show that you can do it alone.</p>)}
        {record.retry && <p className="status">You are doing this again, alone.</p>}
        <Html html={code.body} />
        {lesson && code.hints.length > 0 && (
          <div className="help">
            {shown > 0 && <ol>{code.hints.slice(0, shown).map((h, i) => <li key={i}><Html html={h} inline /></li>)}</ol>}
            {shown < code.hints.length && (
              <button className="quiet" onClick={() => save({ type: "hint", key: code.key })}>
                {shown ? "Show another hint" : "Show a hint"} ({shown + 1} of {code.hints.length})
              </button>
            )}
          </div>
        )}
        {lesson && code.guided && !source.includes("___") && (!record.done || record.retry) && (codeHelp(progress, code.key) ? (
          <div className="offer">
            <p><b>Would a partly written version help?</b> The structure is there, and you fill in the {gaps} blanks that matter.</p>
            <button onClick={startGuided}>Start from the partly written version</button>
          </div>
        ) : record.guided ? (
          <p><button className="quiet" onClick={startGuided}>Open the partly written version again</button></p>
        ) : code.fillFirst && !record.retry && (
          <div className="offer">
            <p><b>Fill in the gaps first?</b> A partly written version leaves {gaps} blanks for you. It is recorded as completed with help, and from tomorrow you can do it alone.</p>
            <button onClick={startGuided}>Start from the partly written version</button>
          </div>
        ))}
        {lesson && record.guided && source.includes("___") && <p className="note">Replace each <code>___</code> with your own code.</p>}
        {lesson && code.milestones && (!record.done || record.retry) && <ProjectHelp code={code} milestones={code.milestones} record={record} other={other} today={today} />}
        {lesson && code.stuck && <details><summary>Not getting anywhere?</summary><Html html={code.stuck} /></details>}
        {lesson && (!record.done || record.retry) && (attempts >= CHECKS_BEFORE_SOLUTION
          ? <button className="quiet" onClick={showSolution}>Show the solution</button>
          : <p className="note">The solution becomes available after {CHECKS_BEFORE_SOLUTION} checks that don’t pass.</p>)}
        {((record.done && !record.retry) || review?.done) && <details open={review && !record.done && !out.tests}><summary>Compare with our solution</summary><pre tabIndex={0}>{code.solution}</pre></details>}
      </div>

      <div className="bench">
        {lesson && !record.retry && <Attempts taskKey={code.key} onUse={(text) => saveDraft(draftKey, text)} />}
        {code.support.map((f) => <details key={f.name} className="file"><summary>{f.name} (read only)</summary><pre tabIndex={0}>{f.source}</pre></details>)}
        <Editor value={source} onChange={(v) => { if (v !== source) saveDraft(draftKey, v); }} onRun={() => go("run")} label={`Python code for ${code.title}. Press Escape, then Tab, to leave the editor.`} />
        <p className="note">To leave the editor with the keyboard, press Escape and then Tab.</p>
        {tooLong(source) && <p className="status bad">This code is longer than {MAX_CODE.toLocaleString("en")} characters. It stays in this browser, but the database can’t keep it until it is shorter.</p>}
        <div className="actions" ref={actions}>
          <button onClick={() => go("run")} disabled={!!busy}>Run</button>
          {!exam && <button className="primary" onClick={() => go("check")} disabled={!!busy}>Check</button>}
          <button className="quiet" onClick={reset} disabled={!!busy}>Reset</button>
          {exam && <span className="note">Tests run when you submit.</span>}
        </div>
        <div aria-live="polite" className="output">
          {busy && <p className="note">Working… The first run also loads Python, which can take a few seconds.</p>}
          {out.problem && <p className="status bad">{out.problem}</p>}
          {out.setup && <p>This is about your browser or connection, not your code, and it doesn’t count against you. Try again, or <Link href="/setup">check your setup</Link>.</p>}
          {out.run && <>
            <h4>Output</h4>
            <pre tabIndex={0}>{out.run.stdout || (out.run.error ? "" : "(Your code ran and printed nothing.)")}{out.run.error && <span className="bad">{out.run.error}</span>}</pre>
          </>}
          {out.tests && <>
            <h4 className={passed === out.tests.length ? "good" : ""}>{passed} of {out.tests.length} tests passed</h4>
            {passed < out.tests.length && <Tests tests={out.tests.filter((t) => !t.ok)} />}
            {passed > 0 && (passed === out.tests.length ? <Tests tests={out.tests} /> : <details><summary>Show the {passed === 1 ? "test" : `${passed} tests`} that passed</summary><Tests tests={out.tests.filter((t) => t.ok)} /></details>)}
          </>}
          {trace && <details open={!!out.run}><summary>{out.run ? "Conversation" : `Conversation in the failed test: ${firstFailure!.label}`}</summary><Guard message="The conversation can’t be drawn. Print the messages to see what was sent."><Conversation trace={trace} /></Guard></details>}
        </div>
      </div>
    </div>
  );
}

const Tests = ({ tests }: { tests: TestResult[] }) => (
  <ul className="tests">
    {tests.map((t) => (
      <li key={t.name} className={t.ok ? "good" : "bad"}>
        <span aria-hidden="true">{t.ok ? "✓" : "✗"}</span>
        <div><span className="sr">{t.ok ? "Passed: " : "Failed: "}</span><b>{t.label}</b>{t.message && <p>{t.message}</p>}
          {!t.ok && t.stdout && <details><summary>What your code printed</summary><pre tabIndex={0}>{t.stdout}</pre></details>}</div>
      </li>
    ))}
  </ul>
);
