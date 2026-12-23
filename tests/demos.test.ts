// The things to try in the foundation lessons must show the numbers that its text and Python files use.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import * as d from "../lib/demos.ts";
import * as f1 from "../lib/demos-f1.ts";

const python = (name: string) => readFileSync(`content/support/${name}.py`, "utf8");
const near = (a: number, b: number, by = 0.006) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);

test("the demos and the Python files use the same examples", () => {
  assert.ok(python("deliveries").includes(`PAST = [${d.PAST.map(([a, b]) => `(${a}, ${b})`).join(", ")}]`));
  assert.ok(python("tiny_text").includes(`PETS = "${d.TEXT}"`));
});

test("learning: the first step, the settled value, and steps that are too big", () => {
  near(d.trainingStep(0, 0.05), 1.55);
  let small = 1, big = 1;
  for (let i = 0; i < 30; i++) small = d.trainingStep(small, 0.05);
  near(small, 4.13);
  // The text explains why training ends beside the smallest average miss.
  near(d.averageMiss(4), 0.5); near(d.averageMiss(small), 0.6, 0.05);
  for (let i = 0; i < 6; i++) { const next = d.trainingStep(big, 0.3); assert.ok(d.averageMiss(next) > d.averageMiss(big)); big = next; }
});

test("tokens: nothing is lost, and a capital letter changes the pieces", () => {
  for (const text of ["How many letters in strawberry?", "Zoë 🙂 ORD-7781", ""]) assert.equal(d.pieces(text).join(""), text);
  assert.deepEqual(d.pieces("strawberry"), ["straw", "berry"]);
  // The table in Section 2
  assert.deepEqual(d.pieces("the order"), ["the", " order"]);
  assert.deepEqual(d.pieces("ORD-77"), ["O", "R", "D", "-", "7", "7"]);
  assert.ok(d.pieces("Strawberry").length > 2);
});

test("next word: after \"the\" come cat and dog, twice each out of eight", () => {
  const next = d.nextWords("the");
  assert.deepEqual(next.slice(0, 2).map((n) => [n.word, n.count, n.share]), [["cat", 2, 0.25], ["dog", 2, 0.25]]);
  near(next.reduce((s, n) => s + n.share, 0), 1);
});

test("temperature: the shares in the text", () => {
  const at = (t: number) => d.softmax(d.SCORES.map(([, s]) => s), t);
  for (const [t, expected] of [[1, [0.67, 0.24, 0.09]], [0.5, [0.87, 0.12, 0.02]], [2, [0.51, 0.31, 0.19]]] as const) at(t).forEach((s, i) => near(s, expected[i]));
  assert.deepEqual([0, 0.7, 0.95, 0.9999].map((r) => d.pick(at(1), r)), [0, 1, 2, 2]);
});

test("attention: river, money, and nothing that helps", () => {
  const [river, money, nothing] = d.SENTENCES.map((s) => d.attend(s, "bank"));
  near(river.shares[4], 0.64); near(river.shares[5], 0.23, 0.01); near(river.mix[0], 0.23, 0.01); near(river.mix[1], 2.15);
  assert.ok(money.mix[0] > 2 && money.mix[1] < 0.3);
  near(nothing.mix[0], nothing.mix[1]);
});

test("window: what fits in 30 tokens, and the price of keeping the instructions", () => {
  assert.equal(d.CHAT.reduce((s, m) => s + m.tokens, 0), 80);
  const kept = (n: number, keep: boolean) => d.fits(n, keep).map((k) => (k ? 1 : 0)).join("");
  assert.equal(kept(80, false), "111111");
  assert.equal(kept(75, false), "011111");
  assert.equal(kept(30, false), "000011");
  assert.equal(kept(30, true), "100001");
});

// ---------- F1 ----------
/** Runs Python beside the course's own files and returns what it prints as JSON. */
const fromPython = (code: string) => JSON.parse(execFileSync("python3", ["-B", "-c", `import json\n${code}`], { cwd: "content/support", encoding: "utf8" }));

test("F1: the demos and the Python files use the same examples", () => {
  assert.deepEqual(fromPython("import gym; print(json.dumps([gym.RULES, gym.DEFAULT]))"), [f1.RULES.map((r) => [r.words, r.answer]), f1.DEFAULT]);
  assert.deepEqual(fromPython("import mangoes; print(json.dumps(mangoes.PRACTICE))"), f1.MANGOES);
  assert.deepEqual(fromPython("import strokes; print(json.dumps([[row.index('#') for row in p] for p in strokes.EXAMPLES]))"), f1.STROKES.map((s) => s.at));
  assert.deepEqual(fromPython("import approaches; print(json.dumps([[n, a['right'], a['price'], a['fixed']] for n, a in approaches.APPROACHES.items()]))"), f1.WAYS.map((w) => [w.name, w.right, w.price, w.fixed]));
});

test("F1 rules: the messages in the text", () => {
  const of = f1.firstRule;
  assert.deepEqual([of("How much is it?"), of("Is it expensive?"), of("I don't want to cancel, just to pause"), of("which?"), of(""), of("HELLO"), of("I don’t have much time")], [1, -1, 2, -1, -1, 3, 1]);
});

test("F1 line: 4 mistakes at 7 and at 3, and 1 at the line that is learned", () => {
  assert.deepEqual([7, 3, 5.5].map((n) => f1.wrongAt(n).length), [4, 4, 1]);
  assert.equal(f1.learnLine(), 5.5);
  for (let n = 0; n <= 100; n++) assert.ok(f1.wrongAt(n / 10).length >= 1);
});

test("F1 cells: a column, a gap in it, a row, and a cross", () => {
  const see = (...on: number[]) => f1.look(Array.from({ length: 9 }, (_, i) => on.includes(i)));
  assert.equal(see(0, 3, 6).score, 1);
  assert.deepEqual(see(0, 3, 6).first.map((x) => x.out), [1, 0, 0, 0, 0, 0]);
  assert.equal(see(0, 6).first.some((x) => x.out), false);
  assert.equal(see(0, 1, 2).score, -1);
  const cross = see(1, 3, 4, 5, 7);
  assert.equal(cross.score, 0); assert.equal(cross.first.filter((x) => x.out).length, 2);
});

test("F1 pictures: nothing leads to broken ones, the row above to 9 of which 6 are new, everything to copies", () => {
  const every = (looks: f1.Looks, soFar: number[] = []): number[][] => (soFar.length === 5 ? [soFar] : [...new Set(f1.nextRows(soFar, looks))].flatMap((c) => every(looks, [...soFar, c])));
  assert.equal(every("above").length, 9);
  assert.equal(every("above").filter((p) => !f1.copyOf(p)).length, 6);
  assert.ok(every("above").every(f1.fitsTogether));
  assert.ok(every("everything").every(f1.copyOf)); assert.equal(every("everything").length, 3);
  assert.ok(every("nothing").some((p) => !f1.fitsTogether(p)));
  const always = every("nothing").map((p) => p.join());
  for (let i = 0; i < 50; i++) assert.ok(always.includes(f1.drawPicture("nothing", Math.random).join()));
});

test("F1 steps: the agent does what decide() in bistro.py does, on each evening", () => {
  for (const { free } of f1.EVENINGS) {
    const real: [string, Record<string, number>, number | string][] = fromPython(`import bistro
place, history = bistro.Bistro(${JSON.stringify(free).replace(/"(\d+)"/g, "$1")}), []
while (step := bistro.decide(bistro.GOAL, history))["action"] != "finish":
    history.append({**step, "result": place.tools()[step["action"]](**step["input"])})
print(json.dumps([[h["action"], h["input"], h["result"]] for h in history] + [["finish", {}, step["answer"]]]))`);
    const shown = f1.agent(free);
    assert.equal(shown.length, real.length);
    real.forEach(([action, input, result], i) => {
      if (action === "finish") return assert.ok(shown[i].step.includes(String(result)));
      assert.equal(shown[i].result, String(result));
      assert.ok(shown[i].step.includes(`${input.hour}:00`));
    });
  }
  // Exactly as many free seats as people is enough.
  assert.deepEqual(f1.agent({ 19: 4, 20: 0, 21: 0 }).map((s) => s.result), ["4", "booked", "sent"]);
  assert.equal(f1.workflow({ 19: 4 })[1].result, "booked");
  assert.deepEqual(f1.workflow(f1.EVENINGS[1].free).map((s) => s.result), ["2", "error: not enough seats", "sent"]);
});

test("F1 ways: the sums in the text, and each way is the cheapest somewhere on the sliders", () => {
  f1.dayCosts(1000, 1).forEach((c, i) => near(c.cost, [202, 110.2, 70, 620][i]));
  near(f1.dayCosts(1000, 0.05)[0].cost, 12); near(f1.dayCosts(1000, 0.05)[2].cost, 22.5);
  const winner = (items: number, mistake: number) => f1.dayCosts(items, mistake).reduce((a, b) => (b.cost < a.cost ? b : a)).name;
  assert.deepEqual([winner(1000, 0.05), winner(100_000, 0.2), winner(1000, 1), winner(100, 50)], f1.WAYS.map((w) => w.name));
  assert.equal(new Set(f1.ITEMS.flatMap((i) => f1.MISTAKES.map((m) => winner(i, m)))).size, 4);
});
