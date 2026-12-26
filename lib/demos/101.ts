/** The numbers behind the things to try in lesson F1. The same examples are in content/support/. See tests/demos.test.ts. */

// ---------- rules (gym.py) ----------
export const RULES: { words: string[]; answer: string }[] = [
  { words: ["open", "close", "hours"], answer: "We are open from 6 to 22 every day." },
  { words: ["price", "cost", "much"], answer: "A month costs 35 euros." },
  { words: ["cancel"], answer: "You can cancel your membership on the Account page." },
  { words: ["hi", "hello"], answer: "Hello! How can I help?" },
];
export const DEFAULT = "Sorry, I didn't understand. A person will answer you soon.";
/** The first rule with one of its words in the message, or -1. */
export function firstRule(message: string): number {
  const words: string[] = message.toLowerCase().replaceAll("’", "'").match(/[a-z']+/g) ?? [];
  return RULES.findIndex((r) => r.words.some((w) => words.includes(w)));
}

// ---------- line (mangoes.py) ----------
export const MANGOES: [number, boolean][] = [[1, false], [2, false], [3, false], [3.5, false], [4.5, true], [4.8, false], [5, false], [5.5, true], [6, true], [6.5, true], [7, true], [8, true]];
export const wrongAt = (line: number) => MANGOES.filter(([soft, ripe]) => soft >= line !== ripe);
export const learnLine = () => MANGOES.map(([soft]) => soft).reduce((best, line) => (wrongAt(line).length < wrongAt(best).length ? line : best));

// ---------- cells ----------
/** Each detector looks at three of the nine cells. Weights are 1, the bias is -2. */
export const DETECTORS: { name: string; cells: number[] }[] = [
  { name: "Left column", cells: [0, 3, 6] }, { name: "Middle column", cells: [1, 4, 7] }, { name: "Right column", cells: [2, 5, 8] },
  { name: "Top row", cells: [0, 1, 2] }, { name: "Middle row", cells: [3, 4, 5] }, { name: "Bottom row", cells: [6, 7, 8] },
];
export function look(lit: boolean[]) {
  const first = DETECTORS.map((x) => { const on = x.cells.filter((c) => lit[c]).length; return { on, out: Math.max(0, on - 2) }; });
  // The second layer: columns count +1, rows count -1.
  return { first, score: first.reduce((s, x, i) => s + (i < 3 ? x.out : -x.out), 0) };
}

// ---------- pictures (strokes.py) ----------
/** For each row, the column of the cell that is lit. */
export const STROKES: { name: string; at: number[] }[] = [{ name: "falling", at: [0, 1, 2, 3, 4] }, { name: "rising", at: [4, 3, 2, 1, 0] }, { name: "upright", at: [2, 2, 2, 2, 2] }];
export type Looks = "nothing" | "above" | "everything";
/** What can come next: the rows that came in this place in an example that agrees with what the machine looks at. */
export const nextRows = (soFar: number[], looks: Looks) => STROKES.map((s) => s.at).filter((at) =>
  looks === "nothing" || !soFar.length || (looks === "above" ? at[soFar.length - 1] === soFar.at(-1) : soFar.every((c, i) => at[i] === c))).map((at) => at[soFar.length]);
export function drawPicture(looks: Looks, random: () => number): number[] {
  const out: number[] = [];
  while (out.length < 5) { const options = nextRows(out, looks); out.push(options[Math.floor(random() * options.length)]); }
  return out;
}
export const copyOf = (picture: number[]) => STROKES.find((s) => s.at.join() === picture.join())?.name;
/** Does each row fit the row above it? */
export const fitsTogether = (picture: number[]) => picture.every((c, i) => i === 0 || nextRows(picture.slice(0, i), "above").includes(c));

// ---------- steps (bistro.py) ----------
export type Taken = { step: string; result: string };
export const EVENINGS: { name: string; free: Record<number, number> }[] = [
  { name: "A quiet evening", free: { 19: 10, 20: 12, 21: 14 } },
  { name: "19:00 is full", free: { 19: 2, 20: 0, 21: 8 } },
  { name: "Everything is full", free: { 19: 2, 20: 0, 21: 1 } },
];
const PEOPLE = 4;
const check = (hour: number, free: Record<number, number>): Taken => ({ step: `Look up the free seats at ${hour}:00`, result: `${free[hour]}` });
const book = (hour: number, free: Record<number, number>): Taken => ({ step: `Book ${hour}:00 for ${PEOPLE}`, result: free[hour] < PEOPLE ? "error: not enough seats" : "booked" });
export const workflow = (free: Record<number, number>): Taken[] => [check(19, free), book(19, free), { step: "Send: “Your table is booked for 19:00.”", result: "sent" }];
/** The same choices as decide() in bistro.py. */
export function agent(free: Record<number, number>): Taken[] {
  const taken: Taken[] = [];
  for (const hour of [19, 20, 21]) {
    taken.push(check(hour, free));
    if (free[hour] >= PEOPLE) return [...taken, book(hour, free), { step: `Send: “Your table is booked for ${hour}:00.”`, result: "sent" }];
  }
  return [...taken, { step: "Send: “I found no table at the times you gave me. Would another day work?”", result: "sent" }];
}

// ---------- ways (approaches.py) ----------
export const WAYS: { name: string; right: number; price: number; fixed: number }[] = [
  { name: "rules", right: 0.8, price: 0, fixed: 2 }, { name: "trained model", right: 0.92, price: 0.0002, fixed: 30 },
  { name: "language model", right: 0.95, price: 0.01, fixed: 10 }, { name: "person", right: 0.98, price: 0.6, fixed: 0 },
];
export const ITEMS = [10, 100, 1000, 10_000, 100_000], MISTAKES = [0.01, 0.05, 0.2, 1, 5, 20, 50];
export const dayCosts = (items: number, mistake: number) => WAYS.map((w) => ({ name: w.name, cost: w.fixed + items * w.price + items * (1 - w.right) * mistake }));
