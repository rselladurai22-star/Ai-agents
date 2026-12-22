// Always picking the same place must be no better than guessing.
import assert from "node:assert/strict";
import { test } from "node:test";
import { getLessons, getReviewContent } from "../lib/course.ts";
import { shownOrder } from "../lib/order.ts";
import type { Choice } from "../lib/types.ts";

function questions(value: unknown): Choice[] {
  if (!value || typeof value !== "object") return [];
  const inside = Object.values(value).flatMap(questions);
  return "options" in value && "answer" in value ? [value as Choice, ...inside] : inside;
}

const groups: Record<string, Choice[]> = { "all reviews": questions(getReviewContent()) };
for (const l of getLessons()) Object.assign(groups, {
  [`lesson ${l.number}`]: questions(l.parts), [`lesson ${l.number}, extra practice`]: questions(l.extra), [`lesson ${l.number}, evaluation`]: questions(l.evaluation),
});
groups.everything = Object.values(groups).flat();

test("the right option is shown in each place about equally often", () => {
  assert.ok(groups.everything.length >= 136);
  for (const [name, list] of Object.entries(groups)) {
    // In a small group, chance alone moves the share further.
    const [low, high] = list.length >= 60 ? [0.25, 0.42] : [0.15, 0.5];
    for (const place of [0, 1, 2]) {
      const share = list.filter((q) => shownOrder(q).indexOf(q.answer) === place).length / list.length;
      assert.ok(share >= low && share <= high, `${name}: place ${place + 1} is right in ${Math.round(share * 100)}% of ${list.length} questions. Try another SALT in lib/order.ts.`);
    }
  }
});

test("every option is shown once, and nothing moves between visits", () => {
  for (const q of groups.everything) {
    assert.deepEqual([...shownOrder(q)].sort(), q.options.map((_, i) => i));
    assert.deepEqual(shownOrder(q), shownOrder({ ...q }));
  }
});
