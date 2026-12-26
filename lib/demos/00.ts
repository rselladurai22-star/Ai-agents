/**
 * The numbers behind the things to try in the foundation lesson. The lesson's
 * text and Python files use the same examples. See tests/demos.test.ts.
 */
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

// ---------- learning ----------
/** Kilometres and minutes. The same list is in content/support/deliveries.py. */
export const PAST: [number, number][] = [[1, 5], [2, 8], [3, 13], [4, 16]];
export const averageMiss = (w: number) => sum(PAST.map(([km, minutes]) => Math.abs(minutes - w * km))) / PAST.length;
export const trainingStep = (w: number, rate: number) => w + rate * sum(PAST.map(([km, minutes]) => (minutes - w * km) * km)) / PAST.length;

// ---------- tokens ----------
export const PIECES = ["the", " the", " is", " straw", "straw", "berry", " token", "token", "izer", "ization", " un", "un", "believ", "able", "ing", " order", "order", " my", "my", "Where", "where", " in", " many", "how", "How", " letters", "ed", "er", " a", " and", " of", " to", " cat", "cat", "s "];
/** Cuts text into the longest known pieces, and single characters where nothing is known. */
export function pieces(text: string): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest) {
    const best = PIECES.filter((p) => rest.startsWith(p)).sort((a, b) => b.length - a.length)[0] ?? [...rest][0];
    out.push(best);
    rest = rest.slice(best.length);
  }
  return out;
}

// ---------- next word ----------
/** The same text is in content/support/tiny_text.py. */
export const TEXT = "the cat sat on the mat . the cat ate the fish . the dog sat on the rug . the dog ate the bone .";
export function nextWords(word: string): { word: string; count: number; share: number }[] {
  const words = TEXT.split(" "), counts = new Map<string, number>();
  words.forEach((w, i) => { if (w === word && i + 1 < words.length) counts.set(words[i + 1], (counts.get(words[i + 1]) ?? 0) + 1); });
  const all = sum([...counts.values()]);
  return [...counts].map(([w, count]) => ({ word: w, count, share: count / all })).sort((a, b) => b.count - a.count);
}

// ---------- temperature ----------
export const SCORES: [string, number][] = [["good", 2], ["salty", 1], ["strange", 0]];
export function softmax(scores: number[], temperature = 1): number[] {
  const powers = scores.map((s) => Math.exp((s - Math.max(...scores)) / temperature));
  return powers.map((p) => p / sum(powers));
}
export function pick(shares: number[], r: number): number {
  let reached = 0;
  for (let i = 0; i < shares.length; i++) { reached += shares[i]; if (r < reached) return i; }
  return shares.length - 1;
}

// ---------- attention ----------
/** Two numbers for each word: how much it is about money, and about water. */
export const MEANING: Record<string, [number, number]> = { bank: [1, 1], river: [0, 3], money: [3, 0], paid: [2, 0] };
export const SENTENCES = ["she sat on the river bank", "she paid money into the bank", "she walked to the bank"];
export function attend(sentence: string, word: string) {
  const words = sentence.split(" "), of = (w: string) => MEANING[w] ?? [0, 0], q = of(word);
  const shares = softmax(words.map((w) => q[0] * of(w)[0] + q[1] * of(w)[1]));
  const mix = [0, 1].map((i) => sum(words.map((w, n) => shares[n] * of(w)[i])));
  return { words, shares, mix };
}

// ---------- context window ----------
export const CHAT: { role: "system" | "user" | "assistant"; text: string; tokens: number }[] = [
  { role: "system", text: "Always answer in French.", tokens: 10 },
  { role: "user", text: "My name is Ada and I am allergic to nuts.", tokens: 15 },
  { role: "assistant", text: "Enchanté, Ada. C'est noté.", tokens: 15 },
  { role: "user", text: "Suggest a soup.", tokens: 10 },
  { role: "assistant", text: "Une soupe à l'oignon, peut-être ?", tokens: 20 },
  { role: "user", text: "And a dessert for me?", tokens: 10 },
];
/** Which messages fit, newest first. Optionally the instructions are kept, whatever else has to go. */
export function fits(limit: number, keepSystem: boolean): boolean[] {
  let left = limit - (keepSystem ? CHAT[0].tokens : 0), open = true;
  const kept = CHAT.map(() => false);
  for (let i = CHAT.length - 1; i >= (keepSystem ? 1 : 0); i--) {
    open = open && CHAT[i].tokens <= left;
    if (open) { kept[i] = true; left -= CHAT[i].tokens; }
  }
  if (keepSystem) kept[0] = CHAT[0].tokens <= limit;
  return kept;
}
