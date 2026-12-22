/**
 * What counts as usable data. The server refuses anything else, and the browser
 * ignores it, so damaged data can never stop a page from opening.
 */
import type { EvalScore } from "./types.ts";

/** The longest code and other text that the database keeps. */
export const MAX_CODE = 100_000;

export const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max && !v.includes("\0");
/** Milliseconds, within what a Date can hold. */
export const isTime = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 8e15;
const isObject = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);
const isCount = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v < 1000;
const isShare = (v: unknown) => typeof v === "number" && v >= 0 && v < 1.001; // sums of fractions can be a hair above 1
const listOf = (v: unknown, ok: (x: unknown) => boolean) => Array.isArray(v) && v.length <= 200 && v.every(ok);
const isLabel = (v: unknown) => isText(v, 1000);

/** A day that exists. 2027-02-31 does not. */
export function isDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^(19[7-9]\d|20\d\d|21\d\d)-\d{2}-\d{2}$/.test(v)) return false;
  const time = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(v);
}

function isScore(s: unknown): s is EvalScore {
  return isObject(s) && isCount(s.lesson) && isLabel(s.version) && isTime(s.at) && typeof s.passed === "boolean" && typeof s.access === "boolean" &&
    [s.build, s.debug, s.explain, s.quiz, s.total].every(isShare) && listOf(s.failed, isLabel) &&
    (s.cause === undefined || typeof s.cause === "boolean") &&
    (s.missed === undefined || listOf(s.missed, (m) => isObject(m) && isText(m.skill, 100) && isLabel(m.topic)));
}

const TYPES = ["answer", "check", "hint", "solution", "guided", "retry", "stuck", "skip", "eval", "review-help", "review"];
/** Checks everything about an event that the learning rules use. */
export function validEvent(e: any): boolean {
  if (!isObject(e) || !isText(e.id, 64) || !isTime(e.at) || !isDay(e.day) || !TYPES.includes(e.type)) return false;
  const text = JSON.stringify(e);
  if (text.length > 8000 || text.includes("\\u0000")) return false;
  if (e.type === "eval") return isScore(e.score);
  if (e.type === "review" || e.type === "review-help") return isText(e.skill, 100) && isText(e.item, 100) && (e.type === "review-help" || typeof e.ok === "boolean");
  if (!isText(e.key, 100)) return false;
  if (e.type === "stuck") return ["steps", "swap", "time"].includes(e.why);
  if (e.type !== "answer" && e.type !== "check") return true;
  return typeof e.ok === "boolean" && (e.picked === undefined || isCount(e.picked)) && (e.ticks === undefined || listOf(e.ticks, isCount)) && (e.passed === undefined || listOf(e.passed, isLabel));
}

export const validDraft = (d: any): boolean => isObject(d) && isTime(d.at) && (d.text === null || typeof d.text === "string");
export const validAttempt = (a: any): boolean => isObject(a) && isText(a.id, 64) && isTime(a.at) && isText(a.key, 100) && ["run", "check", "evaluation"].includes(a.kind) &&
  typeof a.code === "string" && a.code.length <= MAX_CODE && isObject(a.result) && JSON.stringify(a.result).length <= 200_000;

/**
 * Replaces half of a surrogate pair, which a program can print but a database
 * can't store. Without this, one such character would be refused for ever.
 */
export function wellFormed<T>(value: T): T {
  if (typeof value === "string") return value.toWellFormed() as T;
  if (Array.isArray(value)) return value.map(wellFormed) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k.toWellFormed(), wellFormed(v)])) as T;
  return value;
}
