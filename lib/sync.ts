"use client";
import { useSyncExternalStore } from "react";
import { EMPTY, getStored, isLocal, setStored, subscribe } from "./progress";

/** Copies work between this browser and the learner's account. */
type Status = "saved" | "saving" | "offline" | "expired" | "refused";
let status: Status = "saved";
const watchers = new Set<() => void>();
const setStatus = (s: Status) => { status = s; watchers.forEach((w) => w()); };
export const useSyncStatus = () => useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => status, () => "saved" as Status);

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
async function call(method: string, path: string, data?: unknown) {
  let response: Response;
  try {
    response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data ?? {}) });
  } catch { throw new ApiError(0, "The server can't be reached. Your work is still saved in this browser."); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, result.error ?? "The server had a problem. Your work is still saved in this browser.");
  return result;
}

const EVENTS = 400, DRAFTS = 20, MAX_DRAFT = 100_000;
const pending = () => { const s = getStored(); return s.unsent.length + s.unsentDrafts.length; };
let running: Promise<void> | null = null;

/** Resolves when everything is copied, or when it can't be for now. */
export function syncNow(): Promise<void> {
  return (running ??= run().finally(() => { running = null; }));
}
async function run() {
  if (!getStored().owner) return;
  setStatus("saving");
  try {
    do {
      const { owner, events, drafts, unsent, unsentDrafts, cursor } = getStored();
      if (!owner) return setStatus("saved");
      const ids = new Set(unsent.slice(0, EVENTS));
      const keys = unsentDrafts.slice(0, DRAFTS);
      const sent = keys.map((key) => ({ key, ...drafts[key] }));
      const got = await call("POST", "/api/sync", {
        account: owner.id, cursor, events: events.filter((e) => ids.has(e.id)), drafts: sent.filter((d) => (d.text?.length ?? 0) <= MAX_DRAFT),
      });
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

/** Saves shortly after a change, and fetches when the learner comes back to the page. */
export function startSync() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const soon = () => { if (getStored().owner && pending()) { clearTimeout(timer); timer = setTimeout(syncNow, 1500); } };
  const now = () => { clearTimeout(timer); syncNow(); };
  const stop = subscribe(soon);
  document.addEventListener("visibilitychange", now);
  window.addEventListener("online", now);
  now();
  return () => { stop(); clearTimeout(timer); document.removeEventListener("visibilitychange", now); window.removeEventListener("online", now); };
}

/** Work done here before signing in, or while signed in as this person. */
export const hasGuestWork = () => { const s = getStored(); return !s.owner && s.events.length > 0; };

export async function signIn(create: boolean, name: string, password: string, keepGuestWork: boolean) {
  const { account } = await call("POST", create ? "/api/account" : "/api/session", { name, password });
  await running;
  setStored((s) => {
    if (s.owner?.id === account.id) return { ...s, owner: account };
    // Another person's work must never be added to this account.
    if (s.owner || !keepGuestWork) return { ...EMPTY, owner: account };
    return { ...s, owner: account, cursor: 0, unsent: s.events.map((e) => e.id), unsentDrafts: Object.keys(s.drafts).filter((k) => !isLocal(k)) };
  });
  await syncNow();
}

/** What would be lost by signing out now, or "" if nothing would. */
export async function beforeSignOut() {
  await running;
  await syncNow();
  const s = getStored();
  return [pending() && "Some of your latest work has not reached your account.", s.exam && "Your unfinished evaluation will be lost."].filter(Boolean).join(" ");
}
export async function signOut() {
  await call("DELETE", "/api/session");
  setStored(() => EMPTY);
}
export async function deleteAccount(password: string) {
  await call("DELETE", "/api/account", { password });
  setStored(() => EMPTY);
}
