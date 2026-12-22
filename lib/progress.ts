"use client";
import { useSyncExternalStore } from "react";

/** Everything the learner has done, kept in this browser until accounts exist. */
export type StepRecord = { done?: boolean; ok?: boolean; attempts?: number; helped?: boolean; picked?: number; ticks?: number[]; hints?: number };
export type EvalScore = { version: string; at: number; build: number; debug: number; explain: number; quiz: number; access: boolean; total: number; passed: boolean; failed: string[] };
export type ExamState = {
  version: string; startedAt: number; submitted?: boolean; quiz: Record<number, number>; cause?: number; explain: Record<number, string>;
  result?: Omit<EvalScore, "explain" | "total" | "passed">;
};
export type Progress = { steps: Record<string, StepRecord>; drafts: Record<string, string>; exam: ExamState | null; evals: EvalScore[] };

const KEY = "course-progress-v1";
const EMPTY: Progress = { steps: {}, drafts: {}, exam: null, evals: [] };
let state: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  if (!state) {
    try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { state = EMPTY; }
  }
  return state!;
}
export function update(change: (p: Progress) => Progress) {
  state = change(read());
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage is full or blocked: keep working in memory */ }
  listeners.forEach((l) => l());
}
export const updateStep = (key: string, change: Partial<StepRecord>) =>
  update((p) => ({ ...p, steps: { ...p.steps, [key]: { ...p.steps[key], ...change } } }));
export const saveDraft = (key: string, text: string) => update((p) => ({ ...p, drafts: { ...p.drafts, [key]: text } }));
export const getProgress = read;

function subscribe(l: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { state = null; l(); } };
  listeners.add(l);
  window.addEventListener("storage", other);
  return () => { listeners.delete(l); window.removeEventListener("storage", other); };
}
/** null while the page is first rendered, before the browser's data is available. */
export const useProgress = (): Progress | null => useSyncExternalStore(subscribe, read, () => null);
