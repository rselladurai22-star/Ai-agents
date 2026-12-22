"use client";
import { useSyncExternalStore } from "react";
import { type Learning, type LearningEvent, type NewEvent, type SkillOutline, dayOf, replay } from "./learning";
import type { EvalScore, StepRecord } from "./types";

/**
 * The learner's work, kept in this browser and copied to their account when
 * they are signed in (see sync.ts). Results are a list of events that is only
 * added to. Everything on screen is calculated from it.
 */
export type ExamState = {
  lesson: number; version: string; startedAt: number; submitted?: boolean; quiz: Record<number, number>; cause?: number; explain: Record<number, string>;
  result?: Omit<EvalScore, "explain" | "total" | "passed">;
};
type Draft = { text: string | null; at: number };
export type Stored = {
  owner: { id: string; name: string } | null;
  events: LearningEvent[];
  drafts: Record<string, Draft>;
  /** Not yet copied to the account. */
  unsent: string[]; unsentDrafts: string[];
  cursor: number;
  /** An evaluation stays in the browser where it was started. */
  exam: ExamState | null;
  /** Length of a study session. */
  minutes: number;
};
export type Progress = Learning & Pick<Stored, "owner" | "exam" | "minutes"> & { drafts: Record<string, string>; lastReviewed?: string };

const KEY = "course-progress-v2", OLD_KEY = "course-progress-v1";
export const EMPTY: Stored = { owner: null, events: [], drafts: {}, unsent: [], unsentDrafts: [], cursor: 0, exam: null, minutes: 60 };
let stored: Stored | null = null;
const listeners = new Set<() => void>();

export function getStored(): Stored {
  if (!stored) {
    try {
      const text = localStorage.getItem(KEY), old = localStorage.getItem(OLD_KEY);
      stored = { ...EMPTY, ...(text ? JSON.parse(text) : old ? fromVersion1(JSON.parse(old)) : {}) };
    } catch { stored = EMPTY; }
  }
  return stored!;
}
export function setStored(change: (s: Stored) => Stored) {
  stored = change(getStored());
  try {
    localStorage.setItem(KEY, JSON.stringify(stored));
    localStorage.removeItem(OLD_KEY);
  } catch { /* storage is full or blocked: keep working in memory */ }
  listeners.forEach((l) => l());
}

// ---------- recording work ----------

export function record(...added: NewEvent[]) {
  setStored((s) => {
    // Never earlier than the last event, so a slow clock can't reorder them.
    let at = Math.max(Date.now(), (s.events.at(-1)?.at ?? 0) + 1);
    const day = dayOf(new Date());
    const events = added.map((e) => ({ id: newId(), at: at++, day, ...e }) as LearningEvent);
    return { ...s, events: [...s.events, ...events], unsent: [...s.unsent, ...events.map((e) => e.id)] };
  });
}
/** randomUUID needs https, and people may run this on a local network. */
const newId = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");

/** null goes back to the starter code. Code written in an evaluation stays in this browser. */
export const saveDraft = (key: string, text: string | null) =>
  setStored((s) => ({
    ...s, drafts: { ...s.drafts, [key]: { text, at: Math.max(Date.now(), (s.drafts[key]?.at ?? 0) + 1) } },
    unsentDrafts: isLocal(key) || s.unsentDrafts.includes(key) ? s.unsentDrafts : [...s.unsentDrafts, key],
  }));
export const isLocal = (draftKey: string) => draftKey.startsWith("exam:");
export const setExam = (exam: ExamState | null) => setStored((s) => ({ ...s, exam }));

// ---------- reading it ----------

let skills: SkillOutline[] = [];
let view: { from: Stored; skills: SkillOutline[]; learning: Learning; value: Progress } | null = null;
/** Called once by the page frame, before anything reads progress. */
export function provideSkills(list: SkillOutline[]) { if (!skills.length) skills = list; }

export function getProgress(): Progress {
  const from = getStored();
  if (view?.from === from && view.skills === skills) return view.value;
  const learning = view?.from.events === from.events && view.skills === skills ? view.learning : replay(from.events, skills);
  const drafts: Record<string, string> = {};
  for (const [key, d] of Object.entries(from.drafts)) if (d.text !== null) drafts[key] = d.text;
  view = { from, skills, learning, value: { ...learning, owner: from.owner, exam: from.exam, minutes: from.minutes, drafts, lastReviewed: from.events.findLast((e) => e.type === "review")?.skill } };
  return view.value;
}
export function subscribe(l: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { stored = null; l(); } };
  listeners.add(l);
  window.addEventListener("storage", other);
  return () => { listeners.delete(l); window.removeEventListener("storage", other); };
}
/** null while the page is first rendered, before the browser's data is available. */
export const useProgress = (): Progress | null => useSyncExternalStore(subscribe, getProgress, () => null);

/** Today's date, which also changes when a page is left open overnight. */
export const useToday = () => useSyncExternalStore(everyMinute, () => dayOf(new Date()), () => "");
function everyMinute(l: () => void) {
  const t = setInterval(l, 60_000);
  document.addEventListener("visibilitychange", l);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", l); };
}

// ---------- the first version kept totals instead of events ----------

type Version1 = { steps?: Record<string, StepRecord>; drafts?: Record<string, string>; exam?: ExamState | null; evals?: EvalScore[] };
function fromVersion1(old: Version1): Partial<Stored> {
  const list: NewEvent[] = [];
  for (const [id, r] of Object.entries(old.steps ?? {})) {
    const key = `1:${id}`;
    const isCode = r.attempts !== undefined || r.hints !== undefined || (r.helped && !r.done);
    if (!isCode) {
      if (r.done) list.push({ type: "answer", key, ok: !!r.ok, ...(r.ticks ? { ticks: r.ticks } : { picked: r.picked }) });
      continue;
    }
    for (let i = 0; i < (r.attempts ?? 0); i++) list.push({ type: "check", key, ok: false });
    const help: NewEvent[] = Array.from({ length: r.hints ?? 0 }, () => ({ type: "hint", key }));
    if (r.helped && !help.length) help.push({ type: "solution", key });
    const pass: NewEvent[] = r.done ? [{ type: "check", key, ok: true }] : [];
    list.push(...(r.ok ? [...pass, ...help] : [...help, ...pass]));
  }
  for (const score of old.evals ?? []) list.push({ type: "eval", score: { ...score, lesson: 1 } });
  const now = Date.now(), day = dayOf(new Date());
  const events = list.map((e, i) => ({ id: newId(), at: now + i, day, ...e }) as LearningEvent);
  const drafts = Object.fromEntries(Object.entries(old.drafts ?? {}).map(([k, text]) => [k.startsWith("exam:") ? `exam:1:${k.slice(5)}` : `1:${k}`, { text, at: now }]));
  return { events, drafts, unsent: events.map((e) => e.id), unsentDrafts: Object.keys(drafts).filter((k) => !isLocal(k)), exam: old.exam ? { ...old.exam, lesson: 1 } : null };
}
