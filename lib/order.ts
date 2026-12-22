/**
 * The order in which a question's options are shown. Writers tend to put the
 * right one in the middle. Answers are still stored by their position in the
 * file. See tests/order.test.ts, which checks how the right ones are spread.
 */
const SALT = "5";
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 0x01000193); h ^= h >>> 15; }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}
/** Always the same for the same question, so that nothing moves between visits. */
export const shownOrder = (q: { body: string; options: string[] }) =>
  q.options.map((o, i) => ({ i, h: hash(SALT + q.body + o) })).sort((a, b) => a.h - b.h || a.i - b.i).map((x) => x.i);
