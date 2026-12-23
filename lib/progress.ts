"use client";
import { useSyncExternalStore } from "react";
import { type Learning, type LearningEvent, type NewEvent, type SkillOutline, dayOf, replay } from "./learning";
import { type Attempt, EMPTY, type ExamState, type Stored, type AnswerPlace, type OpenExam, answerDraft, asideCount, clean, examKey, merge, openExams, sameWork, submission } from "./stored";
import type { EvalScore, StepRecord } from "./types";
import { MAX_CODE } from "./valid";

/**
 * The learner's work. It is kept in this browser so that the page is quick and
 * works offline, and copied to the database within a second or two (see sync.ts). Results are a list of events that is only
 * added to. Everything on screen is calculated from it.
 */
/** Stored with the drafts, so that they are saved in the same way. */
const EXAM = "$exam", MINUTES = "$minutes";
export type Progress = Learning & Pick<Stored, "owner"> & { /** Drafts that the database doesn't have yet. */ unsentDrafts: string[]; /** Evaluations that are not finished, the oldest first. */ exams: OpenExam[]; /** The results of evaluations, by id. */ finished: Map<string, EvalScore>; /** Length of a study session. */ minutes: number; drafts: Record<string, string>; /** When each draft was last changed. */ draftAt: Record<string, number>; lastReviewed?: string;
  /** How many things the database refused. */
  aside: number };

const KEY = "course-progress-v2", OLD_KEY = "course-progress-v1", DAMAGED_KEY = "course-progress-damaged";
let stored: Stored | null = null;
/** The text this tab last read or wrote, to notice what another tab has written. */
let seenText: string | null = null;
const listeners = new Set<() => void>();
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

export function getStored(): Stored {
  if (stored) return stored;
  const text = seenText = read(KEY), old = read(OLD_KEY);
  try {
    const { exam, ...found } = text ? JSON.parse(text) ?? {} : old ? fromVersion1(JSON.parse(old)) : {};
    stored = clean(found);
    // An unfinished evaluation used to have a place of its own.
    if (exam) stored = withDrafts(stored, { [EXAM]: JSON.stringify(exam) });
  } catch (e) {
    // Start again from what the database has, and keep the damaged text in case it holds something more.
    console.error("The work saved in this browser could not be read.", e);
    try { localStorage.setItem(DAMAGED_KEY, (text ?? old)!); } catch { /* no room */ }
    stored = EMPTY;
  }
  return stored;
}
function write() {
  try {
    const text = JSON.stringify(stored);
    localStorage.setItem(KEY, text);
    seenText = text;
    localStorage.removeItem(OLD_KEY);
  } catch { /* storage is full or blocked: keep working in memory */ }
}
/**
 * Takes in what another tab wrote. Two tabs can write at the same moment, and
 * then the browser keeps only one of the two texts. Each tab still holds its
 * own work, so it adds that to what it finds and writes the result back.
 */
function takeIn(text: string | null) {
  if (text === seenText) return;
  seenText = text;
  // The browser's data was cleared.
  if (text === null) { stored = null; return; }
  let theirs: Stored;
  try { theirs = clean(JSON.parse(text)); } catch { return write(); }
  const mine = getStored();
  stored = merge(mine, theirs);
  if (!sameWork(stored, theirs)) write();
}
export function setStored(change: (s: Stored) => Stored) {
  getStored();
  takeIn(read(KEY));
  stored = change(getStored());
  write();
  listeners.forEach((l) => l());
}

// ---------- recording work ----------

/** Give an id when doing the same thing on two devices must count once. */
export function record(event: NewEvent, id = newId()) {
  setStored((s) => {
    if (s.events.some((e) => e.id === id)) return s;
    // Never earlier than the last event, so a slow clock can't reorder them.
    const at = Math.max(Date.now(), (s.events.at(-1)?.at ?? 0) + 1);
    return { ...s, events: [...s.events, { id, at, day: dayOf(new Date()), ...event }], unsent: [...s.unsent, id] };
  });
}
/** randomUUID needs https, and people may run this on a local network. */
const newId = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");

const MAX_OUTPUT = 20_000, MAX_WAITING = 300;
/** The database keeps no more than this for one task. The page says so when it happens. */
export const tooLong = (code: string) => code.length > MAX_CODE;
/** Keeps a copy of what was run and what happened. Very long output is cut short. */
export function saveAttempt(kind: Attempt["kind"], key: string, code: string, result: Record<string, unknown>) {
  if (tooLong(code)) return;
  const short = JSON.parse(JSON.stringify(result, (_, v) => (typeof v === "string" && v.length > MAX_OUTPUT ? `${v.slice(0, MAX_OUTPUT)}…` : v)));
  const attempt: Attempt = { id: newId(), at: Date.now(), key, kind, code, result: short };
  // The browser has little room, so a very long time offline keeps only the latest.
  setStored((s) => ({ ...s, unsentAttempts: [...s.unsentAttempts, attempt].slice(-MAX_WAITING) }));
}

function withDrafts(s: Stored, changes: Record<string, string | null>): Stored {
  const drafts = { ...s.drafts };
  for (const [key, text] of Object.entries(changes)) drafts[key] = { text, at: Math.max(Date.now(), (drafts[key]?.at ?? 0) + 1) };
  return { ...s, drafts, unsentDrafts: [...new Set([...s.unsentDrafts, ...Object.keys(changes)])],
    aside: { ...s.aside, drafts: s.aside.drafts.filter((k) => !(k in changes)) } };
}
/** null goes back to the starter code. */
export const saveDrafts = (changes: Record<string, string | null>) => setStored((s) => withDrafts(s, changes));
export const saveDraft = (key: string, text: string | null) => saveDrafts({ [key]: text });
export const setMinutes = (minutes: number) => saveDraft(MINUTES, String(minutes));
export const startExam = (lesson: number, version: string) => {
  const startedAt = Date.now(), key = examKey({ lesson, startedAt });
  saveDraft(key, JSON.stringify({ lesson, version, startedAt, quiz: {}, explain: {} }));
  return key;
};
/** The evaluation as it is now, or undefined if it was finished somewhere else. */
export const examNow = (key: string) => getProgress().exams.find((e) => e.key === key);
export function answerExam(key: string, place: AnswerPlace, value: string | number | number[]) {
  const now = examNow(key);
  if (now) saveDraft(answerDraft(now, place), typeof value === "string" ? value : JSON.stringify(value));
}
/** Saves the answers as they were graded. What was submitted first stays. */
export function submitExam({ lesson, version, startedAt, quiz, cause, explain }: OpenExam, code: Record<string, string>, result: NonNullable<ExamState["result"]>) {
  const place = submission({ lesson, startedAt }, result.at), all = { lesson, version, startedAt, quiz, cause, explain, submitted: true, result };
  // Very long code would make it too large for the database. It has its own drafts as well.
  const whole = JSON.stringify({ ...all, code }), text = tooLong(whole) ? JSON.stringify(all) : whole;
  setStored((s) => (s.drafts[place.key]?.text ? s : { ...s, drafts: { ...s.drafts, [place.key]: { text, at: place.at } }, unsentDrafts: [...new Set([...s.unsentDrafts, place.key])] }));
}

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
  const drafts: Record<string, string> = {}, draftAt: Record<string, number> = {};
  for (const [key, d] of Object.entries(from.drafts)) if (d.text !== null) { drafts[key] = d.text; draftAt[key] = d.at; }
  const finished = new Map(from.events.flatMap((e) => (e.type === "eval" ? [[e.id, e.score] as const] : [])));
  view = { from, skills, learning, value: { ...learning, owner: from.owner, unsentDrafts: from.unsentDrafts, exams: openExams(drafts, draftAt, finished), finished, draftAt, aside: asideCount(from), minutes: Number(drafts[MINUTES]) || 60, drafts, lastReviewed: from.events.findLast((e) => e.type === "review")?.skill } };
  return view.value;
}
export function subscribe(l: () => void) {
  // Many parts of a page listen, but another tab's text is taken in once.
  if (!listeners.size) { window.addEventListener("storage", other); window.addEventListener("pageshow", back); }
  listeners.add(l);
  return () => {
    listeners.delete(l);
    if (!listeners.size) { window.removeEventListener("storage", other); window.removeEventListener("pageshow", back); }
  };
}
/** Takes in what is stored now. The message may be older than that, and answering old messages could go on for ever. */
const back = () => { takeIn(read(KEY)); listeners.forEach((l) => l()); };
/** e.key is null when everything was cleared. */
const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) back(); };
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
