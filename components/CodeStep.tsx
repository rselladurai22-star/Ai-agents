"use client";
import { useState } from "react";
import { getProgress, saveDraft, update, updateStep, useProgress } from "@/lib/progress";
import { runCode, runTests } from "@/lib/runner";
import type { Code, RunResult, TestResult } from "@/lib/types";
import { Conversation } from "./Conversation";
import { Editor } from "./Editor";
import { Html } from "./Html";

type Output = { run?: RunResult; tests?: TestResult[]; problem?: string };
const CHECKS_BEFORE_SOLUTION = 3;

/** exam: tests stay hidden and there is no help. Drafts are kept separately. */
export function CodeStep({ code, exam }: { code: Code; exam?: boolean }) {
  const progress = useProgress();
  const [busy, setBusy] = useState("");
  const [out, setOut] = useState<Output>({});
  const draftKey = exam ? `exam:${code.id}` : code.id;
  if (!progress) return <p className="note">Loading the editor…</p>;

  const source = progress.drafts[draftKey] ?? code.starter;
  const record = progress.steps[code.id] ?? {};
  const shown = record.hints ?? 0;
  const attempts = record.attempts ?? 0;

  async function go(kind: "run" | "check") {
    if (busy) return;
    setBusy(kind);
    setOut({});
    const text = getProgress().drafts[draftKey] ?? code.starter;
    try {
      if (kind === "run") setOut({ run: await runCode(text) });
      else {
        const tests = await runTests(text, code.tests);
        const passed = tests.every((t) => t.ok);
        const old = getProgress().steps[code.id] ?? {};
        updateStep(code.id, {
          attempts: (old.attempts ?? 0) + (passed ? 0 : 1),
          done: old.done || passed,
          // "ok" means passed without hints or the solution.
          ok: old.ok || (passed && !old.helped),
        });
        setOut({ tests });
      }
    } catch (e) { setOut({ problem: (e as Error).message }); }
    setBusy("");
  }

  function showSolution() {
    if (!confirm("Show the solution? It replaces your code, and this task will be recorded as completed with help.")) return;
    updateStep(code.id, { helped: true });
    saveDraft(draftKey, code.solution);
  }
  function reset() {
    if (!confirm("Go back to the starter code? Your changes to this task will be lost.")) return;
    update((p) => { const { [draftKey]: _, ...drafts } = p.drafts; return { ...p, drafts }; });
    setOut({});
  }

  const passed = out.tests?.filter((t) => t.ok).length ?? 0;
  const firstFailure = out.tests?.find((t) => !t.ok && t.trace.length);
  const trace = out.run?.trace.length ? out.run.trace : firstFailure?.trace;

  return (
    <div className="code-step" id={code.id}>
      <div className="brief">
        <h3>{code.title}</h3>
        {!exam && record.done && <p className="status good">{record.ok ? "Passed without help" : "Passed with help"}</p>}
        <Html html={code.body} />
        {!exam && code.hints.length > 0 && (
          <div className="help">
            {shown > 0 && <ol>{code.hints.slice(0, shown).map((h, i) => <li key={i}><Html html={h} inline /></li>)}</ol>}
            {shown < code.hints.length && (
              <button className="quiet" onClick={() => updateStep(code.id, { hints: shown + 1, helped: true })}>
                {shown ? "Show another hint" : "Show a hint"} ({shown + 1} of {code.hints.length})
              </button>
            )}
          </div>
        )}
        {!exam && code.stuck && <details><summary>Not getting anywhere?</summary><Html html={code.stuck} /></details>}
        {!exam && !record.done && (attempts >= CHECKS_BEFORE_SOLUTION
          ? <button className="quiet" onClick={showSolution}>Show the solution</button>
          : <p className="note">The solution becomes available after {CHECKS_BEFORE_SOLUTION} checks that don’t pass.</p>)}
        {!exam && record.done && <details><summary>Compare with our solution</summary><pre tabIndex={0}>{code.solution}</pre></details>}
      </div>

      <div className="bench">
        {code.support.map((f) => <details key={f.name} className="file"><summary>{f.name} (read only)</summary><pre tabIndex={0}>{f.source}</pre></details>)}
        <Editor value={source} onChange={(v) => { if (v !== source) saveDraft(draftKey, v); }} onRun={() => go("run")} label={`Python code for ${code.title}. Press Escape, then Tab, to leave the editor.`} />
        <div className="actions">
          <button onClick={() => go("run")} disabled={!!busy}>Run</button>
          {!exam && <button className="primary" onClick={() => go("check")} disabled={!!busy}>Check</button>}
          <button className="quiet" onClick={reset} disabled={!!busy}>Reset</button>
          {exam && <span className="note">Tests run when you submit.</span>}
        </div>
        <div aria-live="polite" className="output">
          {busy && <p className="note">Working… The first run also loads Python, which can take a few seconds.</p>}
          {out.problem && <p className="status bad">{out.problem}</p>}
          {out.run && <>
            <h4>Output</h4>
            <pre tabIndex={0}>{out.run.stdout || (out.run.error ? "" : "(Your code ran and printed nothing.)")}{out.run.error && <span className="bad">{out.run.error}</span>}</pre>
          </>}
          {out.tests && <>
            <h4 className={passed === out.tests.length ? "good" : ""}>{passed} of {out.tests.length} tests passed</h4>
            <ul className="tests">
              {out.tests.map((t) => (
                <li key={t.name} className={t.ok ? "good" : "bad"}>
                  <span aria-hidden="true">{t.ok ? "✓" : "✗"}</span>
                  <div><span className="sr">{t.ok ? "Passed: " : "Failed: "}</span><b>{t.label}</b>{t.message && <p>{t.message}</p>}</div>
                </li>
              ))}
            </ul>
          </>}
          {trace && <details open={!!out.run}><summary>{out.run ? "Conversation" : `Conversation in the failed test: ${firstFailure!.label}`}</summary><Conversation trace={trace} /></details>}
        </div>
      </div>
    </div>
  );
}
