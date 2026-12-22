"use client";
import type { RunResult, TestResult } from "./types";

/** Python itself did not work. That says nothing about the learner's code, so it is never recorded. */
export class SetupError extends Error {}

const LIMIT_MS = 10_000, START_LIMIT_MS = 90_000;
let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let queue: Promise<unknown> = Promise.resolve();
let nextId = 1;

function start() {
  const w = new Worker("/py-worker.mjs", { type: "module" });
  worker = w;
  ready = new Promise((resolve, reject) => {
    const fail = (why: string) => { stop(); clearTimeout(slow); reject(new SetupError(`Python could not start here. (${why})`)); };
    const slow = setTimeout(() => fail("it took too long to load"), START_LIMIT_MS);
    w.addEventListener("message", ({ data }) => { if (data.ready) { clearTimeout(slow); resolve(); } if (data.failed) fail(data.failed); });
    w.addEventListener("error", (e) => fail(e.message || "the worker did not load"));
  });
}
function stop() { worker?.terminate(); worker = null; ready = null; }

function send<T>(code: string, tests: string | null): Promise<T> {
  const job = queue.catch(() => {}).then(async () => {
    if (!worker) start();
    await ready;
    const w = worker!;
    const id = nextId++;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        stop();
        reject(new Error("Stopped after 10 seconds. Look for a loop that never ends."));
      }, LIMIT_MS);
      const done = ({ data }: MessageEvent) => {
        if (data.id !== id) return;
        clearTimeout(timer);
        w.removeEventListener("message", done);
        if (!data.problem) return resolve(data.result);
        stop(); // Python may be left in a bad state, so the next run gets a new one
        reject(new Error(`Python stopped: ${data.problem}`));
      };
      w.addEventListener("message", done);
      w.postMessage({ id, code, tests });
    });
  });
  queue = job;
  return job;
}
export const runCode = (code: string) => send<RunResult>(code, null);
export const runTests = (code: string, tests: string) => send<{ results: TestResult[] }>(code, tests).then((r) => r.results);
