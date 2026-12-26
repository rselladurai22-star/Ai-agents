/**
 * The order in which a question's options are shown. Writers tend to put the
 * right one in the middle. Answers are still stored by their position in the
 * file. See tests/order.test.ts, which checks how the right ones are spread.
 */
import type { Choice } from "./types.ts";

const SALT = "6";
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 0x01000193); h ^= h >>> 15; }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}
/** Always the same for the same question, so that nothing moves between visits. */
export const shownOrder = (q: { body: string; options: string[]; salt?: string }) =>
  q.options.map((o, i) => ({ i, h: hash((q.salt ?? SALT) + q.body + o) })).sort((a, b) => a.h - b.h || a.i - b.i).map((x) => x.i);

/** Always picking the same place must be no better than guessing. Returns the places that are right too often or too rarely. */
export function unevenPlaces(list: Choice[], salt?: string): string[] {
  // In a small group, chance alone moves the share further.
  const [low, high] = list.length >= 60 ? [0.25, 0.42] : [0.15, 0.5];
  const right = [0, 0, 0];
  for (const q of list) right[shownOrder(salt === undefined ? q : { ...q, salt }).indexOf(q.answer)]++;
  return list.length < 8 ? [] : right.flatMap((n, place) => (n / list.length >= low && n / list.length <= high ? [] : [`place ${place + 1} is right in ${Math.round((n / list.length) * 100)}% of ${list.length} questions`]));
}
/** Every multiple-choice question inside a part of a lesson. */
export function questionsIn(value: unknown): Choice[] {
  if (!value || typeof value !== "object") return [];
  const inside = Object.values(value).flatMap(questionsIn);
  return "options" in value && "answer" in value ? [value as Choice, ...inside] : inside;
}
/** The text that mixes the options of a lesson so that the right ones are spread evenly in each of these groups. Undefined for the usual one. */
export function saltFor(groups: Choice[][]): string | undefined {
  const even = (salt?: string) => groups.every((g) => !unevenPlaces(g, salt).length);
  if (even()) return undefined;
  for (let n = 0; n < 5000; n++) if (even(`${n}`)) return `${n}`;
  throw new Error("The right options can't be spread evenly.");
}
