// Always picking the same place must be no better than guessing.
import assert from "node:assert/strict";
import { test } from "node:test";
import { getLessons, getReviewContent } from "../lib/course.ts";
import { questionsIn, saltFor, shownOrder, unevenPlaces } from "../lib/order.ts";
import type { Choice } from "../lib/types.ts";

const reviews = getReviewContent();
const groups: Record<string, Choice[]> = { "all reviews": questionsIn(reviews) };
for (const l of getLessons()) Object.assign(groups, {
  [`lesson ${l.number}`]: questionsIn(l.parts), [`lesson ${l.number}, extra practice`]: questionsIn(l.extra), [`lesson ${l.number}, evaluation`]: questionsIn(l.evaluation),
  [`lesson ${l.number}, reviews`]: questionsIn(reviews.filter((k) => k.id.startsWith(`${l.number}:`))),
});
groups.everything = Object.values(groups).flat();

test("the right option is shown in each place about equally often", () => {
  assert.ok(groups.everything.length >= 136);
  for (const [name, list] of Object.entries(groups)) assert.deepEqual(unevenPlaces(list), [], name);
});

test("a lesson whose right options would fall in one place is mixed another way", () => {
  // These are chosen so that the usual order always shows the right one first.
  const list = Array.from({ length: 200 }, (_, n) => ({ body: `Question ${n}`, options: ["a", "b", "c"], answer: 0 })).map((q) => ({ ...q, answer: shownOrder(q)[0] }));
  assert.equal(unevenPlaces(list).length, 3);
  const salt = saltFor([list]);
  assert.ok(salt);
  assert.deepEqual(unevenPlaces(list, salt), []);
});

test("every option is shown once, and nothing moves between visits", () => {
  for (const q of groups.everything) {
    assert.deepEqual([...shownOrder(q)].sort(), q.options.map((_, i) => i));
    assert.deepEqual(shownOrder(q), shownOrder({ ...q }));
  }
});
