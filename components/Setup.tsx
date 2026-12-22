"use client";
import { useCallback, useEffect, useState } from "react";
import { runCode } from "@/lib/runner";

type Result = { ok: boolean; detail?: string };
const TESTS: { name: string; fix: string; run: () => Promise<Result> }[] = [
  {
    name: "Python runs in this browser",
    fix: "Use an up-to-date Chrome, Edge, Firefox or Safari. Turn off extensions that block scripts on this page. The first start downloads about 12 MB, so a slow connection can take a minute. Then reload the page.",
    run: async () => { const r = await runCode("print(6 * 7)"); return { ok: r.stdout.trim() === "42", detail: r.error ?? undefined }; },
  },
  {
    name: "The browser can keep your work",
    fix: "Private windows and strict privacy settings can block storage. Use a normal window, or allow this site to store data.",
    run: async () => { localStorage.setItem("setup-test", "1"); const ok = localStorage.getItem("setup-test") === "1"; localStorage.removeItem("setup-test"); return { ok }; },
  },
  {
    name: "The database can be reached",
    fix: "Check that the site is still running. If you started it yourself, look for an error in its terminal window. Until it is back, your work stays in this browser and is sent later.",
    run: async () => { const r = await fetch("/api/session", { cache: "no-store" }); return { ok: r.ok, detail: r.ok ? undefined : `The server answered ${r.status}.` }; },
  },
];

export function Setup() {
  const [results, setResults] = useState<(Result | null)[]>(TESTS.map(() => null));
  const start = useCallback(() => {
    setResults(TESTS.map(() => null));
    TESTS.forEach(async (t, i) => {
      let result: Result;
      try { result = await t.run(); } catch (e) { result = { ok: false, detail: (e as Error).message }; }
      setResults((all) => all.map((r, j) => (j === i ? result : r)));
    });
  }, []);
  useEffect(start, [start]);
  const done = results.every(Boolean), good = results.every((r) => r?.ok);
  return (
    <>
      <ul className="tests panel" aria-live="polite">{TESTS.map((t, i) => {
        const r = results[i];
        return (
          <li key={t.name} className={r ? (r.ok ? "good" : "bad") : ""}>
            <span aria-hidden="true">{r ? (r.ok ? "✓" : "✗") : "…"}</span>
            <div><b>{t.name}</b>{!r && <span className="note"> Checking…</span>}{r && <span className="sr">{r.ok ? ": working" : ": not working"}</span>}{r && !r.ok && <p>{r.detail && <>{r.detail} </>}{t.fix}</p>}</div>
          </li>
        );
      })}</ul>
      {done && <p className="status">{good ? "Everything works. If your code still fails, the cause is in the code: read the first failed test." : "Fix the item marked ✗, then check again."}</p>}
      <button onClick={start} disabled={!done}>Check again</button>
    </>
  );
}
