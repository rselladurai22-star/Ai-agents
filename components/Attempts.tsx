"use client";
import { useState } from "react";
import { type EarlierAttempt, earlierAttempts } from "@/lib/sync";

const time = (at: number) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const outcome = ({ kind, result }: EarlierAttempt) =>
  result.tests ? `${result.tests.filter((t) => t.ok).length} of ${result.tests.length} tests passed` : result.error ? "Stopped with an error" : kind === "run" ? "Ran" : "Checked";

/** Every run and check of one task, from the database. */
export function Attempts({ taskKey, onUse }: { taskKey: string; onUse: (code: string) => void }) {
  const [list, setList] = useState<EarlierAttempt[]>();
  const [problem, setProblem] = useState("");
  const load = async () => {
    setProblem("");
    try { setList(await earlierAttempts(taskKey)); } catch (e) { setProblem((e as Error).message); }
  };
  return (
    <details className="file attempts" onToggle={(e) => { if (e.currentTarget.open) load(); }}>
      <summary>Earlier attempts</summary>
      {problem ? <p className="bad">{problem}</p> : !list ? <p className="note">Loading…</p> : list.length === 0 ? <p className="note">None yet. Each time you press Run or Check, your code and its result are saved here.</p> : (
        <ul>{list.map((a) => (
          <li key={a.id}>
            <details><summary>{time(a.at)}: {outcome(a)}</summary>
              <pre tabIndex={0}>{a.code}</pre>
              <button className="quiet" onClick={() => { if (confirm("Replace the code in the editor with this version?")) onUse(a.code); }}>Use this version</button>
            </details>
          </li>
        ))}</ul>
      )}
    </details>
  );
}
