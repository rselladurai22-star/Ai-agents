import { Refused } from "./refused.ts";
import { db } from "./db.ts";

const TYPES = ["answer", "check", "hint", "solution", "eval", "review-help", "review"];
export const MAX_EVENTS = 500, MAX_DRAFTS = 50;
const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max && !v.includes("\0");
const isTime = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

/** Rejects anything the learning rules could not replay. */
function validEvent(e: any) {
  if (!e || !isText(e.id, 64) || !isTime(e.at) || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || !TYPES.includes(e.type)) return false;
  const text = JSON.stringify(e);
  if (text.length > 8000 || text.includes("\\u0000")) return false;
  if (e.type === "eval") return typeof e.score === "object" && !!e.score && typeof e.score.passed === "boolean" && Array.isArray(e.score.failed);
  if (e.type === "review" || e.type === "review-help") return isText(e.skill, 100) && isText(e.item, 100) && (e.type === "review-help" || typeof e.ok === "boolean");
  return isText(e.key, 100) && (e.type === "hint" || e.type === "solution" || typeof e.ok === "boolean");
}

/** Stores what the browser sends, and returns whatever it has not seen yet. */
export async function sync(userId: string, input: Record<string, unknown>) {
  const { events = [], drafts = [], cursor = 0 } = input as { events?: any[]; drafts?: any[]; cursor?: number };
  if (!Array.isArray(events) || events.length > MAX_EVENTS || !events.every(validEvent)) throw new Refused(400, "Some progress could not be saved.");
  if (!Array.isArray(drafts) || drafts.length > MAX_DRAFTS ||
    !drafts.every((d) => d && isText(d.key, 100) && isTime(d.at) && (d.text === null || (typeof d.text === "string" && d.text.length <= 100_000))))
    throw new Refused(400, "Some code could not be saved.");
  if (!isTime(cursor)) throw new Refused(400, "The request was not valid.");

  return (await db()).transaction(async (q) => {
    // One sync at a time for each learner, so a change can't slip in behind the cursor.
    await q("select 1 from users where id = $1 for update", [userId]);
    if (events.length)
      await q("insert into events (user_id, id, data) select $1, x->>'id', x from jsonb_array_elements($2::jsonb) x on conflict do nothing", [userId, JSON.stringify(events)]);
    for (const d of drafts)
      await q(`insert into drafts (user_id, key, text, at, seq) values ($1, $2, $3, $4, nextval('change_seq'))
        on conflict (user_id, key) do update set text = excluded.text, at = excluded.at, seq = excluded.seq where excluded.at > drafts.at`,
        [userId, d.key, d.text?.replaceAll("\0", "") ?? null, d.at]);
    const newEvents = await q("select data, seq from events where user_id = $1 and seq > $2 order by seq", [userId, cursor]);
    const newDrafts = await q("select key, text, at, seq from drafts where user_id = $1 and seq > $2", [userId, cursor]);
    return {
      events: newEvents.map((r) => r.data),
      drafts: newDrafts.map((r) => ({ key: r.key, text: r.text, at: Number(r.at) })),
      cursor: Math.max(cursor, ...[...newEvents, ...newDrafts].map((r) => Number(r.seq))),
    };
  });
}
