"use client";
import { useSyncExternalStore } from "react";
import { getStored, setStored, subscribe, tooLong } from "./progress";
import { type Answer, EMPTY, type Stored, adopt, asideCount, batchSize, have, madeAgain, nextBatch, receive, retryAside, sendAll, setAside } from "./stored";
import { wellFormed } from "./valid";

/** Copies work between this browser and the database. Nobody has to sign in for that. */
type Status = "saved" | "saving" | "offline" | "expired" | "refused";
let status: Status = "saved";
const watchers = new Set<() => void>();
const setStatus = (s: Status) => { status = s; watchers.forEach((w) => w()); };
export const useSyncStatus = () => useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => status, () => "saved" as Status);

/** Can this learner have other devices? A guest can't. */
export const hasDevices = () => { const o = getStored().owner; return !!o && !o.guest; };
/** Why this browser can't know what the learner's other devices saved, or null if it does. */
export const outOfDate = () => (hasDevices() && status !== "saved" && status !== "saving" ? status : null);

/** Fetches what other devices have saved until now. A sync that is already running may have asked before that. */
export async function syncAgain() {
  await running;
  await syncNow();
}
/** An evaluation is submitted and finished only with a connection. Otherwise two devices could each submit their own. */
export async function connected(): Promise<"offline" | "expired" | null> {
  if (!hasDevices()) return null;
  await syncAgain();
  return status === "offline" || status === "expired" ? status : null;
}

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
/** A server that accepts a request and never answers must not look like one that is saving. */
const WAIT_MS = 15_000, TURN_MS = 20_000, MAX_REFUSALS = 20;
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
/** Set while the learner is leaving this page. Firefox keeps such a page, frozen, for the Back button. */
let gone = false, letGo = () => {};
/**
 * Only one tab at a time, where the browser allows it, so that two tabs don't
 * start two records for a new learner. A page that was left gives up its turn,
 * and nobody waits for ever: saving matters more than the turn.
 */
async function alone(work: () => Promise<void>) {
  if (!navigator.locks) return work();
  try {
    await navigator.locks.request("course-sync", { signal: AbortSignal.timeout(TURN_MS) }, () => Promise.race([work(), new Promise<void>((r) => { letGo = r; })]));
  } catch { await work(); }
}
let running: Promise<void> | null = null;

/** Resolves when everything is copied, or when it can't be for now. */
export function syncNow(): Promise<void> {
  if (gone) return Promise.resolve();
  return (running ??= alone(run).finally(() => { running = null; }));
}
async function run() {
  if (!getStored().owner && !pending()) return;
  // Someone who has been signed out may be typing their password. Only a sync that works changes that.
  if (status !== "expired") setStatus("saving");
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
      let got: Answer;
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
        return receive(s, batch, got);
      });
      // It no longer holds what it once confirmed, so it was restored from an older copy.
      if (got.lost && !restarted) restart(owner.id, owner);
    } while (pending());
    setStatus("saved");
  } catch (e) {
    const code = e instanceof ApiError ? e.status : -1;
    if (code === -1) console.error(e);
    // Without an answer from the server, someone who was signed out still is.
    if (code === 401 || code === 400 || code === 413) setStatus(code === 401 ? "expired" : "refused");
    else if (status !== "expired") setStatus("offline");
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
  const leave = () => { gone = true; letGo(); }, back = (e: PageTransitionEvent) => { gone = false; if (e.persisted) now(); };
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", back);
  document.addEventListener("visibilitychange", now);
  window.addEventListener("online", now);
  restore();
  const retry = setInterval(() => { if (status === "offline") now(); }, 20_000);
  return () => { stop(); clearInterval(retry); clearTimeout(timer); window.removeEventListener("pagehide", leave); window.removeEventListener("pageshow", back); document.removeEventListener("visibilitychange", now); window.removeEventListener("online", now); };
}

/** Work done here before signing in. */
export const hasGuestWork = () => { const s = getStored(); return (!s.owner || !!s.owner.guest) && s.events.length + Object.keys(s.drafts).length > 0; };

/** `ask` is called when this browser holds work for an earlier account of the same name. */
export async function signIn(create: boolean, name: string, password: string, keep: boolean, ask?: (name: string) => "add" | "remove" | "stop") {
  await running;
  await syncNow();
  const { account } = await call("POST", create ? "/api/account" : "/api/session", { name, password, keep });
  await running;
  if (!create && madeAgain(getStored(), account)) {
    const choice = ask?.(account.name) ?? "stop";
    if (choice === "stop") { await call("DELETE", "/api/session"); return; }
    keep = choice === "add";
  }
  setStored((s) => adopt(s, account, { create, keep }));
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
