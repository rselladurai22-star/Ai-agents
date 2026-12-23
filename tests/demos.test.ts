// The things to try in the foundation lesson must show the numbers that its text and Python files use.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as d from "../lib/demos.ts";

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
