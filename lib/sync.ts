"use client";
import { useSyncExternalStore } from "react";
import { EMPTY, type Stored, getStored, setStored, subscribe } from "./progress";

/** Copies work between this browser and the database. Nobody has to sign in for that. */
type Status = "saved" | "saving" | "offline" | "expired" | "refused";
let status: Status = "saved";
const watchers = new Set<() => void>();
const setStatus = (s: Status) => { status = s; watchers.forEach((w) => w()); };
export const useSyncStatus = () => useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => status, () => "saved" as Status);

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
async function call(method: string, path: string, data?: unknown) {
  let response: Response;
  try {
    response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: method === "GET" ? undefined : JSON.stringify(data ?? {}) });
  } catch { throw new ApiError(0, "The server can't be reached. Your work is still saved in this browser."); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, result.error ?? "The server had a problem. Your work is still saved in this browser.");
  return result;
}

const EVENTS = 400, DRAFTS = 20, ATTEMPTS = 10, MAX_DRAFT = 100_000;
const pending = () => { const s = getStored(); return s.unsent.length + s.unsentDrafts.length + s.unsentAttempts.length; };
/** Marks everything in this browser as still to be sent to this person's record. */
const adopt = (s: Stored, owner: Stored["owner"]): Stored => ({ ...s, owner, cursor: 0, unsent: s.events.map((e) => e.id), unsentDrafts: Object.keys(s.drafts) });
let running: Promise<void> | null = null;

/** Resolves when everything is copied, or when it can't be for now. */
export function syncNow(): Promise<void> {
  return (running ??= run().finally(() => { running = null; }));
}
async function run() {
  if (!getStored().owner && !pending()) return;
  setStatus("saving");
  let restarted = false;
  try {
    do {
      if (!getStored().owner) await identify();
      const { owner, events, drafts, unsent, unsentDrafts, unsentAttempts, cursor } = getStored();
      if (!owner) return setStatus("saved");
      const ids = new Set(unsent.slice(0, EVENTS));
      const keys = unsentDrafts.slice(0, DRAFTS);
      const sent = keys.map((key) => ({ key, ...drafts[key] }));
      const attempts = unsentAttempts.slice(0, ATTEMPTS);
      const got = await call("POST", "/api/sync", {
        account: owner.id, cursor, events: events.filter((e) => ids.has(e.id)), drafts: sent.filter((d) => (d.text?.length ?? 0) <= MAX_DRAFT), attempts,
      }).catch((e) => {
        // The database was replaced, or a guest was away too long. This browser still has the work.
        if (!(e instanceof ApiError && e.status === 401 && owner.guest) || restarted) throw e;
        restarted = true;
        setStored((s) => (s.owner?.id === owner.id ? adopt(s, null) : s));
      });
      if (!got) continue;
      setStored((s) => {
        if (s.owner?.id !== owner.id) return s; // signed out while waiting
        const known = new Set(s.events.map((e) => e.id));
        const added = got.events.filter((e: { id: string }) => !known.has(e.id));
        const merged = { ...s.drafts };
        for (const d of got.drafts) if (d.at > (merged[d.key]?.at ?? -1)) merged[d.key] = { text: d.text, at: d.at };
        return {
          ...s, cursor: Math.max(s.cursor, got.cursor), drafts: merged,
          // Every device replays in the same order, so they all agree on what is due.
          events: added.length ? [...s.events, ...added].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)) : s.events,
          unsent: s.unsent.filter((id) => !ids.has(id)),
          unsentAttempts: s.unsentAttempts.filter((a) => !attempts.some((b) => b.id === a.id)),
          // Keep drafts that were edited again while this was being sent.
          unsentDrafts: s.unsentDrafts.filter((k) => !sent.some((d) => d.key === k && d.at === s.drafts[k].at)),
        };
      });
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
  setStored((s) => (s.owner ? s : adopt(s, account)));
}
/** Brings work back if the browser's own copy was cleared, and keeps regular visitors signed in. */
async function restore() {
  const { account } = await call("GET", "/api/session").catch(() => ({ account: null }));
  if (account) setStored((s) => (s.owner ? s : adopt(s, account)));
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
    if ((s.owner && !s.owner.guest) || !keepGuestWork) return { ...EMPTY, owner: account };
    return adopt(s, account);
  });
  await syncNow();
}

/** What would be lost by signing out now, or "" if nothing would. */
export async function beforeSignOut() {
  await running;
  await syncNow();
  return pending() ? "Some of your latest work has not reached your account." : "";
}
export async function signOut() {
  await call("DELETE", "/api/session");
  setStored(() => EMPTY);
}
export async function deleteAccount(password: string) {
  await call("DELETE", "/api/account", { password });
  setStored(() => EMPTY);
}

export type EarlierAttempt = { id: string; at: number; kind: "run" | "check"; code: string; result: { tests?: { ok: boolean }[]; error?: string | null } };
export async function earlierAttempts(key: string): Promise<EarlierAttempt[]> {
  await syncNow();
  return getStored().owner ? (await call("GET", `/api/attempts?key=${encodeURIComponent(key)}`)).attempts : [];
}
