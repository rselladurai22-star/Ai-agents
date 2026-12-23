/**
 * What the browser keeps, how damaged data is cleaned, and how two open tabs
 * are combined. No browser code here. See tests/stored.test.ts.
 */
import type { LearningEvent } from "./learning.ts";
import type { EvalScore } from "./types.ts";
import { isText, isTime, validAttempt, validDraft, validEvent } from "./valid.ts";

export type ExamState = {
  lesson: number; version: string; startedAt: number; submitted?: boolean; quiz: Record<number, number>; cause?: number; explain: Record<number, string>;
  /** The learner's own marks, by explanation. */
  ticks?: Record<number, number[]>;
  result?: Omit<EvalScore, "explain" | "total" | "passed">;
  /** The code as it was submitted, by task. */
  code?: Record<string, string>;
};
/** One run or check, with the code as it was. Kept here only until it reaches the database. */
export type Attempt = { id: string; at: number; key: string; kind: "run" | "check" | "evaluation"; code: string; result: Record<string, unknown> };
export type Draft = { text: string | null; at: number };
export type Stored = {
  owner: { id: string; name: string; guest?: boolean } | null;
  events: LearningEvent[];
  drafts: Record<string, Draft>;
  /** Not yet copied to the database. */
  unsent: string[]; unsentDrafts: string[]; unsentAttempts: Attempt[];
  /** What the database refused. It stays here, and is tried again when a page is next opened. */
  aside: { events: string[]; drafts: string[]; attempts: Attempt[] };
  /** Attempts already copied, so that another tab doesn't bring them back. */
  sentAttempts: string[];
  cursor: number;
  /** Counts how often this browser was emptied for another person. */
  resets: number;
  /** Counts how often everything was marked to be sent again. */
  resends: number;
};
const NOTHING_ASIDE: Stored["aside"] = { events: [], drafts: [], attempts: [] };
export const EMPTY: Stored = { owner: null, events: [], drafts: {}, unsent: [], unsentDrafts: [], unsentAttempts: [], aside: NOTHING_ASIDE, sentAttempts: [], cursor: 0, resets: 0, resends: 0 };

const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const number = (v: unknown) => (isTime(v) ? v : 0);
const order = (a: LearningEvent, b: LearningEvent) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const byId = <T extends { id: string }>(...lists: T[][]) => [...new Map(lists.flat().map((x) => [x.id, x])).values()];

/** Keeps every part that can be used, and drops the rest. */
export function clean(raw: any): Stored {
  if (!raw || typeof raw !== "object") return EMPTY;
  const events = byId(list(raw.events).filter(validEvent) as LearningEvent[]);
  const ids = new Set(events.map((e) => e.id));
  const drafts = Object.fromEntries(Object.entries(raw.drafts && typeof raw.drafts === "object" ? raw.drafts : {}).filter(([k, d]) => isText(k, 100) && validDraft(d))) as Record<string, Draft>;
  const keys = (v: unknown) => [...new Set(list(v))].filter((k) => typeof k === "string" && k in drafts);
  const known = (v: unknown) => [...new Set(list(v))].filter((id) => ids.has(id));
  const o = raw.owner;
  return {
    owner: o && isText(o.id, 100) && isText(o.name, 200) ? { id: o.id, name: o.name, guest: !!o.guest } : null,
    events, drafts, unsent: known(raw.unsent), unsentDrafts: keys(raw.unsentDrafts), unsentAttempts: list(raw.unsentAttempts).filter(validAttempt),
    aside: { events: known(raw.aside?.events), drafts: keys(raw.aside?.drafts), attempts: list(raw.aside?.attempts).filter(validAttempt) },
    sentAttempts: list(raw.sentAttempts).filter((x) => typeof x === "string"),
    cursor: number(raw.cursor), resets: number(raw.resets), resends: number(raw.resends),
  };
}

/**
 * Combines what two tabs hold. Whichever tab does it, the result is the same,
 * so they always end up equal however their saves overlap.
 */
export function merge(a: Stored, b: Stored): Stored {
  // One tab signed out or changed person. The other tab's copy belongs to someone else now.
  if (a.resets !== b.resets) return a.resets > b.resets ? a : b;
  const lead = a.resends >= b.resends ? a : b, other = lead === a ? b : a;
  const equal = a.resends === b.resends;
  // Of two results for one evaluation, the one that the database knows counts.
  const settled = (s: Stored) => s.events.filter((e) => e.type === "eval" && !s.unsent.includes(e.id) && !s.aside.events.includes(e.id));
  const events = byId(a.events, b.events, settled(a), settled(b)).sort(order);
  const [inLead, inOther] = [lead, other].map((s) => new Set(s.events.map((e) => e.id)));
  const waiting = (s: Stored) => new Set([...s.unsent, ...s.aside.events]);
  const [leadWaits, otherWaits] = [lead, other].map(waiting);
  /** Sent once is sent, unless the newer tab wants everything sent again. */
  const waits = (id: string) => (!inLead.has(id) ? otherWaits.has(id) : !inOther.has(id) || !equal ? leadWaits.has(id) : leadWaits.has(id) && otherWaits.has(id));
  const drafts: Record<string, Draft> = {}, unsentDrafts: string[] = [], draftsAside: string[] = [];
  for (const key of [...new Set([...Object.keys(a.drafts), ...Object.keys(b.drafts)])].sort()) {
    const x = lead.drafts[key], y = other.drafts[key];
    // The same time in both tabs with different text is as good as impossible. Any fixed choice will do.
    const same = !!x && !!y && x.at === y.at && x.text === y.text;
    const from = !y || (x && (x.at > y.at || (x.at === y.at && (x.text ?? "") >= (y.text ?? "")))) ? lead : other;
    drafts[key] = from.drafts[key];
    const holds = (s: Stored, where: "unsent" | "aside") => (where === "unsent" ? s.unsentDrafts : s.aside.drafts).includes(key);
    const waiting = holds(from, "unsent") || holds(from, "aside");
    if (!waiting || (same && equal && !holds(other, "unsent") && !holds(other, "aside"))) continue;
    (holds(from, "aside") || (same && holds(other, "aside")) ? draftsAside : unsentDrafts).push(key);
  }
  const eventsAside = new Set([...a.aside.events, ...b.aside.events]);
  const sentAttempts = [...new Set([...a.sentAttempts, ...b.sentAttempts])].sort().slice(-500);
  const attemptsAside = byId(a.aside.attempts, b.aside.attempts).filter((x) => !sentAttempts.includes(x.id)).sort((x, y) => (x.id < y.id ? -1 : 1));
  const attempts = byId(a.unsentAttempts, b.unsentAttempts).filter((x) => !sentAttempts.includes(x.id) && !attemptsAside.some((y) => y.id === x.id)).sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
  const owner = !equal ? lead.owner : a.owner && b.owner ? (a.owner.id <= b.owner.id ? (a.owner.guest && !b.owner.guest ? b.owner : a.owner) : b.owner.guest && !a.owner.guest ? a.owner : b.owner) : a.owner ?? b.owner;
  return {
    owner, events, drafts,
    unsent: events.filter((e) => waits(e.id) && !eventsAside.has(e.id)).map((e) => e.id),
    unsentDrafts, unsentAttempts: attempts, sentAttempts,
    aside: { events: events.filter((e) => waits(e.id) && eventsAside.has(e.id)).map((e) => e.id), drafts: draftsAside, attempts: attemptsAside },
    // Each tab holds everything up to its own number, so together they hold everything up to the higher one.
    cursor: equal ? Math.max(a.cursor, b.cursor) : lead.cursor, resets: a.resets, resends: lead.resends,
  };
}
/** Do these hold the same work, whatever order it is listed in? */
export function sameWork(a: Stored, b: Stored) {
  const plain = (s: Stored) => JSON.stringify([
    s.resets, s.resends, s.cursor, s.owner?.id, s.owner?.name, s.events.map((e) => e.id).sort(), Object.entries(s.drafts).map(([k, d]) => [k, d.at, d.text]).sort((x, y) => (x[0]! < y[0]! ? -1 : 1)),
    [...s.unsent].sort(), [...s.unsentDrafts].sort(), s.unsentAttempts.map((x) => x.id).sort(), [...s.sentAttempts].sort(),
    [...s.aside.events].sort(), [...s.aside.drafts].sort(), s.aside.attempts.map((x) => x.id).sort(),
  ]);
  return plain(a) === plain(b);
}

// ---------- changes while copying to the database ----------

export type Batch = { events: string[]; drafts: { key: string; text: string | null; at: number }[]; attempts: Attempt[] };
/** The next things to send, at most `limit` of them. */
export function nextBatch(s: Stored, limit = Infinity): Batch {
  const events = s.unsent.slice(0, Math.min(400, limit));
  const drafts = s.unsentDrafts.slice(0, Math.min(20, limit - events.length)).map((key) => ({ key, ...s.drafts[key] }));
  return { events, drafts, attempts: s.unsentAttempts.slice(0, Math.min(10, limit - events.length - drafts.length)) };
}
export const batchSize = (b: Batch) => b.events.length + b.drafts.length + b.attempts.length;
/** Takes things off the list of what to send, unless they changed in the meantime. */
export function sent(s: Stored, b: Batch): Stored {
  const ids = new Set(b.events), done = new Set(b.attempts.map((x) => x.id));
  return {
    ...s, unsent: s.unsent.filter((id) => !ids.has(id)), unsentAttempts: s.unsentAttempts.filter((x) => !done.has(x.id)),
    sentAttempts: done.size ? [...new Set([...s.sentAttempts, ...done])].slice(-500) : s.sentAttempts,
    unsentDrafts: s.unsentDrafts.filter((k) => !b.drafts.some((d) => d.key === k && d.at === s.drafts[k].at)),
  };
}
/** Puts what was refused to one side, so that everything after it can still be saved. */
export function setAside(s: Stored, b: Batch): Stored {
  const next = sent(s, { ...b, attempts: [] }), refused = new Set(b.attempts.map((x) => x.id));
  return { ...next, unsentAttempts: next.unsentAttempts.filter((x) => !refused.has(x.id)), aside: {
    events: [...new Set([...s.aside.events, ...b.events])],
    drafts: [...new Set([...s.aside.drafts, ...b.drafts.map((d) => d.key).filter((k) => !next.unsentDrafts.includes(k))])],
    attempts: byId(s.aside.attempts, b.attempts),
  } };
}
export const asideCount = (s: Stored) => s.aside.events.length + s.aside.drafts.length + s.aside.attempts.length;
/** Another try for everything that was refused. */
export const retryAside = (s: Stored): Stored => (asideCount(s) ? {
  ...s, aside: NOTHING_ASIDE, unsent: [...new Set([...s.unsent, ...s.aside.events])], unsentDrafts: [...new Set([...s.unsentDrafts, ...s.aside.drafts])],
  unsentAttempts: byId(s.aside.attempts, s.unsentAttempts),
} : s);
/** Marks everything in this browser as still to be sent to this person's record. */
export const sendAll = (s: Stored, owner: Stored["owner"]): Stored => ({
  ...s, owner, cursor: 0, resends: s.resends + 1, unsent: s.events.map((e) => e.id), unsentDrafts: Object.keys(s.drafts),
  aside: { ...NOTHING_ASIDE, attempts: s.aside.attempts },
});
/** A short fingerprint of a set of ids, in any order. Two different sets as good as never share one. */
export function fingerprint(ids: string[]): string {
  let a = 0, b = 0;
  for (const id of ids) {
    let x = 0x811c9dc5, y = 0x9e3779b9;
    for (let i = 0; i < id.length; i++) { const c = id.charCodeAt(i); x = Math.imul(x ^ c, 0x01000193); y = Math.imul(y ^ c, 0x85ebca6b); y ^= y >>> 13; }
    a = (a + (x >>> 0)) >>> 0; b = (b + (y >>> 0)) >>> 0;
  }
  return `${ids.length}-${a}-${b}`;
}
/**
 * What this browser believes the database holds up to its cursor. A count is not
 * enough: after a restore, other work from another device can take the place of
 * what went missing.
 */
export type Have = { events: string; drafts: Record<string, number>; /** Drafts that changed here, so they can't be compared. */ changed: string[] };
export function have(s: Stored): Have {
  const waiting = new Set([...s.unsent, ...s.aside.events]), changed = [...new Set([...s.unsentDrafts, ...s.aside.drafts])];
  return {
    events: fingerprint(s.events.filter((e) => !waiting.has(e.id)).map((e) => e.id)), changed,
    drafts: Object.fromEntries(Object.entries(s.drafts).filter(([k]) => !changed.includes(k)).map(([k, d]) => [k, d.at])),
  };
}

export type Answer = { lost: boolean; events: LearningEvent[]; drafts: { key: string; text: string | null; at: number }[]; cursor: number };
/** Takes in the server's answer to a batch. */
export function receive(s: Stored, batch: Batch, got: Answer): Stored {
  const known = new Set(s.events.map((e) => e.id)), there = new Set(got.events.map((e) => e.id));
  const added = got.events.filter((e) => validEvent(e) && !known.has(e.id));
  // Two devices finished the same evaluation at almost the same moment. The database keeps the first result, and so does every device.
  const results = new Map(got.events.filter((e) => e.type === "eval" && validEvent(e) && known.has(e.id)).map((e) => [e.id, e]));
  const drafts = { ...s.drafts };
  for (const d of got.drafts) if (validDraft(d) && d.at > (drafts[d.key]?.at ?? -1)) drafts[d.key] = { text: d.text, at: d.at };
  return sent({
    ...s, cursor: Math.max(s.cursor, got.cursor), drafts,
    // What came back from the database doesn't have to be sent to it.
    unsent: s.unsent.filter((id) => !there.has(id)), aside: { ...s.aside, events: s.aside.events.filter((id) => !there.has(id)) },
    // Every device replays in the same order, so they all agree on what is due.
    events: added.length || results.size ? [...s.events.map((e) => results.get(e.id) ?? e), ...added].sort(order) : s.events,
  }, batch);
}

/**
 * Does this browser hold work for an earlier account of the same name? Either
 * the site was restored from an older copy, or the account was deleted and the
 * name used again, perhaps by somebody else. Only the learner can say.
 */
export const madeAgain = (s: Stored, account: NonNullable<Stored["owner"]>) => !!s.owner && !s.owner.guest && s.owner.name === account.name && s.owner.id !== account.id;
/**
 * What this browser keeps when someone signs in. `keep` is their choice about a
 * guest's work, or about the work of the person who was here before.
 */
export function adopt(s: Stored, account: NonNullable<Stored["owner"]>, how: { create: boolean; keep: boolean }): Stored {
  if (s.owner?.id === account.id) return { ...s, owner: account };
  // A person's work is never added to an account with another name, unless they are making a new one for it.
  const another = !!s.owner && !s.owner.guest && !how.create && !madeAgain(s, account);
  if (!how.keep || another) return { ...EMPTY, resets: s.resets + 1, owner: account };
  return sendAll(s, account);
}

/**
 * An evaluation in progress. `$exam:<lesson>:<start>` says that it was started. Each answer has a draft of its own, so what is
 * written on one device never takes away what was written on another. What is submitted has a draft too, with all the answers as they were.
 * Before that, the answers were inside, and the very first evaluations all shared one place called $exam. Both can still be finished.
 */
export type OpenExam = ExamState & { key: string; /** When anything in it was last changed. */ changedAt: number };
type Start = Pick<ExamState, "lesson" | "startedAt">;
export const examKey = (e: Start) => `$exam:${e.lesson}:${e.startedAt}`;
/** Where an evaluation keeps the code for one of its tasks. */
export const examDraft = (examKey: string, codeKey: string) => `${examKey.slice(1)}:${codeKey}`;
/** Its result has this id, so that it counts once, however many devices finish it. */
export const resultId = (e: Start) => `eval-${e.lesson}-${e.startedAt}`;
const answers = (e: Start) => `exam:${e.lesson}:${e.startedAt}/`;
export type AnswerPlace = "cause" | `quiz/${number}` | `explain/${number}` | /** The marks for an explanation, with the time of the submission that it belongs to. */ `ticks/${number}/${number}`;
export const answerDraft = (e: Start, place: AnswerPlace) => answers(e) + place;
/**
 * The newest draft wins everywhere: in a tab, on a device and in the database. A submission is the other way round, because the first
 * one counts, so its time is counted backwards.
 */
export const submission = (e: Start, at: number) => ({ key: `${answers(e)}submitted`, at: BACKWARDS - at });
const BACKWARDS = 8e15;
/** The time at which a draft was really saved. */
export const savedAt = (d: { key: string; at: number }) => (/^exam:\d+:\d+\/submitted$/.test(d.key) ? BACKWARDS - d.at : d.at);
/** The code of the very first format stands under exam:<lesson>:, where newer evaluations keep everything of theirs. */
const isCodeOf = (e: Start & { key: string }, k: string) =>
  e.key === "$exam" ? k.startsWith(`exam:${e.lesson}:`) && !/^exam:\d+:\d+[:/]/.test(k) : k.startsWith(`${e.key.slice(1)}:`);
/** Is it waiting for marks, is its time over, or is its clock running? */
export const examStage = (e: ExamState, minutes: number, now: number): "marks" | "over" | "running" => (e.submitted ? "marks" : now >= e.startedAt + minutes * 60_000 ? "over" : "running");

/** Every evaluation that isn't finished, the oldest first. `finished` holds the ids of the results. */
export function openExams(drafts: Record<string, string>, draftAt: Record<string, number> = {}, finished: { has(id: string): boolean } = new Set<string>()): OpenExam[] {
  return Object.keys(drafts).filter((k) => k === "$exam" || k.startsWith("$exam:")).flatMap((key) => {
    const begun = readExam(drafts[key]);
    if (!begun || finished.has(resultId(begun))) return [];
    const sent = readExam(drafts[submission(begun, 0).key]), start = sent?.submitted ? sent : begun;
    const e: ExamState = { ...start, quiz: { ...start.quiz }, explain: { ...start.explain }, ticks: { ...start.ticks } };
    const places = Object.keys(drafts).filter((k) => k.startsWith(answers(start)));
    for (const k of places) {
      const [what, i, of] = k.slice(answers(start).length).split("/"), n = Number(i), text = drafts[k];
      // After it was submitted, only the marks can change. Marks for another text don't count.
      if (start.submitted && what !== "ticks" || of && Number(of) !== start.result?.at) continue;
      if (what === "explain") { e.explain[n] = text; continue; }
      let value: unknown;
      try { value = JSON.parse(text); } catch { continue; }
      if (what === "ticks" && Array.isArray(value)) e.ticks![n] = value.filter(Number.isInteger);
      if (what === "quiz" && Number.isInteger(value)) e.quiz[n] = value as number;
      if (what === "cause" && Number.isInteger(value)) e.cause = value as number;
    }
    const code = Object.keys(drafts).filter((k) => isCodeOf({ ...start, key }, k)), timed = [key, ...places, ...code].filter((k) => k !== submission(start, 0).key);
    return [{ ...e, key, changedAt: Math.max(start.startedAt, start.result?.at ?? 0, ...timed.map((k) => draftAt[k] ?? 0)) }];
  }).sort((a, b) => a.startedAt - b.startedAt || (a.key < b.key ? -1 : 1));
}
/**
 * What was written for an evaluation but isn't part of what was submitted: on another device without a connection, say. Nothing of an
 * evaluation is ever deleted, so the page can show it. `graded` is the time of the submission that the result is for. When it is another
 * one than the one that is stored, it is the stored one that doesn't count.
 */
export function leftOut(drafts: Record<string, string>, e: Start, graded?: number): { explain: Record<number, string>; code: Record<string, string>; options: number } {
  const key = readExam(drafts.$exam)?.startedAt === e.startedAt ? "$exam" : examKey(e);
  const out: ReturnType<typeof leftOut> = { explain: {}, code: {}, options: 0 }, sent = readExam(drafts[submission(e, 0).key]);
  if (!sent?.submitted) return out;
  const swap = graded !== undefined && graded !== sent.result?.at;
  for (const [k, text] of Object.entries(drafts)) {
    if (k.startsWith(answers(e))) {
      const [what, i] = k.slice(answers(e).length).split("/"), n = Number(i);
      const theirs = sent.explain[n] ?? "", unused = swap ? theirs : text;
      if (what === "explain" && unused.trim() && text.trim() !== theirs.trim()) out.explain[n] = unused;
      if (what === "quiz" && text !== JSON.stringify(sent.quiz[n]) && !(swap && sent.quiz[n] === undefined)) out.options++;
      if (what === "cause" && text !== JSON.stringify(sent.cause) && !(swap && sent.cause === undefined)) out.options++;
    } else if (sent.code && isCodeOf({ ...e, key }, k)) {
      const task = k.slice(key.length);
      if (text !== sent.code[task]) out.code[task] = swap ? sent.code[task] ?? "" : text;
    }
  }
  return out;
}

/** An evaluation is stored as text, and may be damaged like anything else. */
export function readExam(text: string | null | undefined): ExamState | null {
  try {
    const e = JSON.parse(text ?? "null");
    const object = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
    const sound = object(e) && Number.isInteger(e.lesson) && typeof e.version === "string" && isTime(e.startedAt) && object(e.quiz) && object(e.explain) &&
      Object.values(e.explain).every((x) => typeof x === "string") && (e.ticks === undefined || (object(e.ticks) && Object.values(e.ticks).every(Array.isArray))) &&
      (!e.submitted || (object(e.result) && validEvent({ id: "x", at: 0, day: "2027-01-01", type: "eval", score: { ...e.result, explain: 0, total: 0, passed: false } })));
    return sound ? e : null;
  } catch { return null; }
}
