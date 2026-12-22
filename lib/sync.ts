"use client";
import { useSyncExternalStore } from "react";
import { getStored, setStored, subscribe, tooLong } from "./progress";
import { EMPTY, type Stored, asideCount, batchSize, have, nextBatch, retryAside, sendAll, sent, setAside } from "./stored";
import { validDraft, validEvent, wellFormed } from "./valid";

/** Copies work between this browser and the database. Nobody has to sign in for that. */
type Status = "saved" | "saving" | "offline" | "expired" | "refused";
let status: Status = "saved";
const watchers = new Set<() => void>();
const setStatus = (s: Status) => { status = s; watchers.forEach((w) => w()); };
export const useSyncStatus = () => useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => status, () => "saved" as Status);

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
/** A server that accepts a request and never answers must not look like one that is saving. */
const WAIT_MS = 15_000, MAX_REFUSALS = 20;
async function call(method: string, path: string, data?: unknown) {
  let response: Response;
  try {
    response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: method === "GET" ? undefined : JSON.stringify(wellFormed(data ?? {})), signal: AbortSignal.timeout(WAIT_MS) });
  } catch { throw new ApiError(0, "The server can't be reached. Your work is still saved in this browser."); }
  const result = await response.json().catch(() => null) ?? {};
  if (!response.ok) throw new ApiError(response.status, result.error ?? "The server had a problem. Your work is still saved in this browser.");
  return result;
}

const pending = () => { const s = getStored(); return s.unsent.length + s.unsentDrafts.length + s.unsentAttempts.length; };
/** Only one tab at a time, where the browser allows it, so that two tabs don't start two records for a new learner. */
const alone = (work: () => Promise<void>) => (navigator.locks ? navigator.locks.request("course-sync", work) : work());
let running: Promise<void> | null = null;

/** Resolves when everything is copied, or when it can't be for now. */
export function syncNow(): Promise<void> {
  return (running ??= alone(run).finally(() => { running = null; }));
}
async function run() {
  if (!getStored().owner && !pending()) return;
  setStatus("saving");
  let restarted = false, limit = Infinity, refusals = 0;
  /** Sends everything again, once. */
  const restart = (from: string, owner: Stored["owner"]) => { restarted = true; setStored((s) => (s.owner?.id === from ? sendAll(s, owner) : s)); };
  try {
    do {
      if (!getStored().owner) await identify();
      const state = getStored(), { owner, cursor } = state;
      if (!owner) return setStatus("saved");
      const batch = nextBatch(state, limit);
      const long = batch.drafts.filter((d) => d.text !== null && tooLong(d.text));
      if (long.length) { setStored((s) => setAside(s, { events: [], drafts: long, attempts: [] })); continue; }
      const ids = new Set(batch.events);
      let got;
      try {
        got = await call("POST", "/api/sync", { account: owner.id, cursor, events: state.events.filter((e) => ids.has(e.id)), drafts: batch.drafts, attempts: batch.attempts, have: have(state) });
      } catch (e) {
        const code = e instanceof ApiError ? e.status : -1;
        // The database was replaced, or a guest was away too long. This browser still has the work.
        if (code === 401 && owner.guest && !restarted) { restart(owner.id, null); continue; }
        const size = batchSize(batch);
        if ((code !== 400 && code !== 413) || !size) throw e;
        // Something in this batch can't be stored. Halve it until that one thing is found, and let everything else through.
        if (size > 1) limit = Math.ceil(size / 2);
        else {
          // A server that refuses everything has a problem of its own.
          if (++refusals > MAX_REFUSALS) throw e;
          setStored((s) => (s.owner?.id === owner.id ? setAside(s, batch) : s));
          limit = Infinity;
        }
        continue;
      }
      setStored((s) => {
        if (s.owner?.id !== owner.id) return s; // signed out while waiting
        const known = new Set(s.events.map((e) => e.id));
        const added = got.events.filter((e: { id: string }) => validEvent(e) && !known.has(e.id));
        const merged = { ...s.drafts };
        for (const d of got.drafts) if (validDraft(d) && d.at > (merged[d.key]?.at ?? -1)) merged[d.key] = { text: d.text, at: d.at };
        return sent({
          ...s, cursor: Math.max(s.cursor, got.cursor), drafts: merged,
          // Every device replays in the same order, so they all agree on what is due.
          events: added.length ? [...s.events, ...added].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)) : s.events,
        }, batch);
      });
      // It has less than it once confirmed, so it was restored from an older copy.
      if (got.lost && !restarted) restart(owner.id, owner);
    } while (pending());
    setStatus("saved");
  } catch (e) {
    const code = e instanceof ApiError ? e.status : -1;
    if (code === -1) console.error(e);
    setStatus(code === 401 ? "expired" : code === 400 || code === 413 ? "refused" : "offline");
  }
}

/** Finds out whose browser this is, or starts a record for a new learner. */
async function identify() {
  const { account } = await call("PUT", "/api/session");
  setStored((s) => (s.owner ? s : sendAll(s, account)));
}
/** Brings work back if the browser's own copy was cleared, and keeps regular visitors signed in. */
async function restore() {
  const { account } = await call("GET", "/api/session").catch(() => ({ account: null }));
  setStored(retryAside);
  if (account) setStored((s) => (s.owner ? s : sendAll(s, account)));
  await syncNow();
}

/** Saves shortly after a change, and fetches when the learner comes back to the page. */
export function startSync() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const now = () => { clearTimeout(timer); timer = undefined; syncNow(); };
  // Further changes don't push this back, so work is saved even while someone types without a pause.
  const soon = () => { if (pending()) timer ??= setTimeout(now, 1500); };
  const stop = subscribe(soon);
  document.addEventListener("visibilitychange", now);
  window.addEventListener("online", now);
  restore();
  const retry = setInterval(() => { if (status === "offline") now(); }, 20_000);
  return () => { stop(); clearInterval(retry); clearTimeout(timer); document.removeEventListener("visibilitychange", now); window.removeEventListener("online", now); };
}

/** Work done here before signing in. */
export const hasGuestWork = () => { const s = getStored(); return (!s.owner || !!s.owner.guest) && s.events.length + Object.keys(s.drafts).length > 0; };

export async function signIn(create: boolean, name: string, password: string, keepGuestWork: boolean) {
  await running;
  await syncNow();
  const { account } = await call("POST", create ? "/api/account" : "/api/session", { name, password, keep: keepGuestWork });
  await running;
  setStored((s) => {
    if (s.owner?.id === account.id) return { ...s, owner: account };
    // Another person's work must never be added to this account.
    if ((s.owner && !s.owner.guest) || !keepGuestWork) return { ...EMPTY, resets: s.resets + 1, owner: account };
    return sendAll(s, account);
  });
  await syncNow();
}

/** What would be lost by signing out now, or "" if nothing would. */
export async function beforeSignOut() {
  await running;
  await syncNow();
  return pending() || asideCount(getStored()) ? "Some of your latest work has not reached your account." : "";
}
export async function signOut() {
  await call("DELETE", "/api/session");
  setStored((s) => ({ ...EMPTY, resets: s.resets + 1 }));
}
export async function deleteAccount(password: string) {
  await call("DELETE", "/api/account", { password });
  setStored((s) => ({ ...EMPTY, resets: s.resets + 1 }));
}

export type EarlierAttempt = { id: string; at: number; kind: "run" | "check"; code: string; result: { tests?: { ok: boolean }[]; error?: string | null } };
export async function earlierAttempts(key: string): Promise<EarlierAttempt[]> {
  await syncNow();
  return getStored().owner ? (await call("GET", `/api/attempts?key=${encodeURIComponent(key)}`)).attempts : [];
}
