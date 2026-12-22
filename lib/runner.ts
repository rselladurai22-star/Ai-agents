"use client";
import type { RunResult, TestResult } from "./types";

const LIMIT_MS = 10_000;
let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let queue: Promise<unknown> = Promise.resolve();
let nextId = 1;

function start() {
  const w = new Worker("/py-worker.mjs", { type: "module" });
  worker = w;
  ready = new Promise((resolve, reject) => {
    const fail = (why: string) => { stop(); reject(new Error(`Python could not start. Check your connection and try again. (${why})`)); };
    w.addEventListener("message", ({ data }) => { if (data.ready) resolve(); if (data.failed) fail(data.failed); });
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
        resolve(data.result);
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
