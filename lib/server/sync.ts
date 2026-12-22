import { Refused } from "./refused.ts";
import { db } from "./db.ts";

const TYPES = ["answer", "check", "hint", "solution", "guided", "retry", "stuck", "skip", "eval", "review-help", "review"];
const NEEDS_RESULT = ["answer", "check"], STUCK = ["steps", "swap", "time"];
export const MAX_EVENTS = 500, MAX_DRAFTS = 50, MAX_ATTEMPTS = 50;
const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max && !v.includes("\0");
const isTime = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

/** Rejects anything the learning rules could not replay. */
function validEvent(e: any) {
  if (!e || !isText(e.id, 64) || !isTime(e.at) || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || !TYPES.includes(e.type)) return false;
  const text = JSON.stringify(e);
  if (text.length > 8000 || text.includes("\\u0000")) return false;
  if (e.type === "eval") return typeof e.score === "object" && !!e.score && typeof e.score.passed === "boolean" && Array.isArray(e.score.failed);
  if (e.type === "review" || e.type === "review-help") return isText(e.skill, 100) && isText(e.item, 100) && (e.type === "review-help" || typeof e.ok === "boolean");
  return isText(e.key, 100) && (!NEEDS_RESULT.includes(e.type) || typeof e.ok === "boolean") && (e.type !== "stuck" || STUCK.includes(e.why));
}

const validAttempt = (a: any) => a && isText(a.id, 64) && isTime(a.at) && isText(a.key, 100) && ["run", "check", "evaluation"].includes(a.kind) &&
  typeof a.code === "string" && a.code.length <= 100_000 && !!a.result && typeof a.result === "object" && JSON.stringify(a.result).length <= 200_000;
/** Postgres can't store the zero character, which a program may well print. */
const withoutZeros = (value: unknown) => JSON.stringify(value, (_, v) => (typeof v === "string" ? v.replaceAll("\0", "") : v));

/** Stores what the browser sends, and returns whatever it has not seen yet. */
export async function sync(userId: string, input: Record<string, unknown>) {
  const { events = [], drafts = [], attempts = [], cursor = 0 } = input as { events?: any[]; drafts?: any[]; attempts?: any[]; cursor?: number };
  if (!Array.isArray(events) || events.length > MAX_EVENTS || !events.every(validEvent)) throw new Refused(400, "Some progress could not be saved.");
  if (!Array.isArray(drafts) || drafts.length > MAX_DRAFTS ||
    !drafts.every((d) => d && isText(d.key, 100) && isTime(d.at) && (d.text === null || (typeof d.text === "string" && d.text.length <= 100_000))))
    throw new Refused(400, "Some code could not be saved.");
  if (!Array.isArray(attempts) || attempts.length > MAX_ATTEMPTS || !attempts.every(validAttempt)) throw new Refused(400, "Some attempts could not be saved.");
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
    if (attempts.length)
      await q(`insert into attempts (user_id, id, at, key, kind, code, result)
        select $1, x->>'id', (x->>'at')::bigint, x->>'key', x->>'kind', x->>'code', x->'result' from jsonb_array_elements($2::jsonb) x on conflict do nothing`, [userId, withoutZeros(attempts)]);
    const newEvents = await q("select data, seq from events where user_id = $1 and seq > $2 order by seq", [userId, cursor]);
    const newDrafts = await q("select key, text, at, seq from drafts where user_id = $1 and seq > $2", [userId, cursor]);
    return {
      events: newEvents.map((r) => r.data),
      drafts: newDrafts.map((r) => ({ key: r.key, text: r.text, at: Number(r.at) })),
      cursor: Math.max(cursor, ...[...newEvents, ...newDrafts].map((r) => Number(r.seq))),
    };
  });
}

export async function attemptsAt(userId: string, key: string) {
  const rows = await (await db()).query("select id, at, kind, code, result from attempts where user_id = $1 and key = $2 order by at desc limit 50", [userId, key]);
  return rows.map((r) => ({ id: r.id, kind: r.kind, code: r.code, result: r.result, at: Number(r.at) }));
}

export async function everything(userId: string) {
  const { query } = await db();
  const [[user], events, drafts, attempts] = await Promise.all([
    query("select name, created_at from users where id = $1", [userId]),
    query("select data from events where user_id = $1 order by data->'at', id", [userId]),
    query("select key, text, at from drafts where user_id = $1 order by key", [userId]),
    query("select key, kind, at, code, result from attempts where user_id = $1 order by at", [userId]),
  ]);
  const at = (r: { at?: unknown }) => new Date(Number(r.at)).toISOString();
  return {
    name: user.name, since: user.created_at, results: events.map((r) => r.data),
    drafts: drafts.map((r) => ({ ...r, at: at(r) })), attempts: attempts.map((r) => ({ ...r, at: at(r) })),
  };
}

/** Adds one learner's work to another's, when a guest signs in to an account they already have. */
export async function moveWork(from: string, to: string) {
  await (await db()).transaction(async (q) => {
    await q("select 1 from users where id in ($1, $2) order by id for update", [from, to]);
    await q("insert into events (user_id, id, data) select $2, id, data from events where user_id = $1 on conflict do nothing", [from, to]);
    await q(`insert into drafts (user_id, key, text, at, seq) select $2, key, text, at, nextval('change_seq') from drafts where user_id = $1
      on conflict (user_id, key) do update set text = excluded.text, at = excluded.at, seq = excluded.seq where excluded.at > drafts.at`, [from, to]);
    await q("insert into attempts select $2, id, at, key, kind, code, result from attempts where user_id = $1 on conflict do nothing", [from, to]);
  });
}
