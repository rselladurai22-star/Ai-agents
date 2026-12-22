"use client";
import { useSyncExternalStore } from "react";
import { type Learning, type LearningEvent, type NewEvent, type SkillOutline, dayOf, replay } from "./learning";
import type { EvalScore, StepRecord } from "./types";

/**
 * The learner's work. It is kept in this browser so that the page is quick and
 * works offline, and copied to the database within a second or two (see sync.ts). Results are a list of events that is only
 * added to. Everything on screen is calculated from it.
 */
export type ExamState = {
  lesson: number; version: string; startedAt: number; submitted?: boolean; quiz: Record<number, number>; cause?: number; explain: Record<number, string>;
  result?: Omit<EvalScore, "explain" | "total" | "passed">;
};
/** One run or check, with the code as it was. Kept here only until it reaches the database. */
export type Attempt = { id: string; at: number; key: string; kind: "run" | "check" | "evaluation"; code: string; result: Record<string, unknown> };
type Draft = { text: string | null; at: number };
export type Stored = {
  owner: { id: string; name: string; guest?: boolean } | null;
  events: LearningEvent[];
  drafts: Record<string, Draft>;
  /** Not yet copied to the database. */
  unsent: string[]; unsentDrafts: string[]; unsentAttempts: Attempt[];
  cursor: number;
};
/** Stored with the drafts, so that they are saved in the same way. */
const EXAM = "$exam", MINUTES = "$minutes";
export type Progress = Learning & Pick<Stored, "owner"> & { exam: ExamState | null; /** Length of a study session. */ minutes: number; drafts: Record<string, string>; lastReviewed?: string };

const KEY = "course-progress-v2", OLD_KEY = "course-progress-v1";
export const EMPTY: Stored = { owner: null, events: [], drafts: {}, unsent: [], unsentDrafts: [], unsentAttempts: [], cursor: 0 };
let stored: Stored | null = null;
const listeners = new Set<() => void>();

export function getStored(): Stored {
  if (!stored) {
    try {
      const text = localStorage.getItem(KEY), old = localStorage.getItem(OLD_KEY);
      const { exam, ...found } = text ? JSON.parse(text) : old ? fromVersion1(JSON.parse(old)) : {};
      stored = { ...EMPTY, ...found };
      // An unfinished evaluation used to have a place of its own.
      if (exam) stored = withDrafts(stored!, { [EXAM]: JSON.stringify(exam) });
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

/** Give an id when doing the same thing on two devices must count once. */
export function record(event: NewEvent, id = newId()) {
  setStored((s) => {
    // Never earlier than the last event, so a slow clock can't reorder them.
    const at = Math.max(Date.now(), (s.events.at(-1)?.at ?? 0) + 1);
    return { ...s, events: [...s.events, { id, at, day: dayOf(new Date()), ...event }], unsent: [...s.unsent, id] };
  });
}
/** randomUUID needs https, and people may run this on a local network. */
const newId = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");

const MAX_CODE = 100_000, MAX_OUTPUT = 20_000, MAX_WAITING = 300;
/** Keeps a copy of what was run and what happened. Very long output is cut short. */
export function saveAttempt(kind: Attempt["kind"], key: string, code: string, result: Record<string, unknown>) {
  const short = JSON.parse(JSON.stringify(result, (_, v) => (typeof v === "string" && v.length > MAX_OUTPUT ? `${v.slice(0, MAX_OUTPUT)}…` : v)));
  const attempt: Attempt = { id: newId(), at: Date.now(), key, kind, code: code.slice(0, MAX_CODE), result: short };
  // The browser has little room, so a very long time offline keeps only the latest.
  setStored((s) => ({ ...s, unsentAttempts: [...s.unsentAttempts, attempt].slice(-MAX_WAITING) }));
}

function withDrafts(s: Stored, changes: Record<string, string | null>): Stored {
  const drafts = { ...s.drafts };
  for (const [key, text] of Object.entries(changes)) drafts[key] = { text, at: Math.max(Date.now(), (drafts[key]?.at ?? 0) + 1) };
  return { ...s, drafts, unsentDrafts: [...new Set([...s.unsentDrafts, ...Object.keys(changes)])] };
}
/** null goes back to the starter code. */
export const saveDrafts = (changes: Record<string, string | null>) => setStored((s) => withDrafts(s, changes));
export const saveDraft = (key: string, text: string | null) => saveDrafts({ [key]: text });
export const setMinutes = (minutes: number) => saveDraft(MINUTES, String(minutes));
export const setExam = (exam: ExamState | null) => saveDraft(EXAM, exam && JSON.stringify(exam));

// ---------- reading it ----------

let skills: SkillOutline[] = [];
let view: { from: Stored; skills: SkillOutline[]; learning: Learning; value: Progress } | null = null;
export const getSkills = () => skills;
/** Called once by the page frame, before anything reads progress. */
export function provideSkills(list: SkillOutline[]) { if (!skills.length) skills = list; }

export function getProgress(): Progress {
  const from = getStored();
  if (view?.from === from && view.skills === skills) return view.value;
  const learning = view?.from.events === from.events && view.skills === skills ? view.learning : replay(from.events, skills);
  const drafts: Record<string, string> = {};
  for (const [key, d] of Object.entries(from.drafts)) if (d.text !== null) drafts[key] = d.text;
  view = { from, skills, learning, value: { ...learning, owner: from.owner, exam: drafts[EXAM] ? JSON.parse(drafts[EXAM]) : null, minutes: Number(drafts[MINUTES] ?? 60), drafts, lastReviewed: from.events.findLast((e) => e.type === "review")?.skill } };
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
function fromVersion1(old: Version1): Partial<Stored> & { exam: ExamState | null } {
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
  return { events, drafts, unsent: events.map((e) => e.id), unsentDrafts: Object.keys(drafts), exam: old.exam ? { ...old.exam, lesson: 1 } : null };
}
