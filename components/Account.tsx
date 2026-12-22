"use client";
import { useState } from "react";
import { useProgress } from "@/lib/progress";
import { beforeSignOut, deleteAccount, hasGuestWork, signIn, signOut, syncNow, useSyncStatus } from "@/lib/sync";

const MESSAGES = {
  saved: "Everything is saved to your account.",
  saving: "Saving…",
  offline: "The server can't be reached. Your work is saved in this browser and will be copied when it is back.",
  refused: "The server refused some of your work. It is still saved in this browser.",
  expired: "You have been signed out. Your work is still saved in this browser. Sign in again to copy it to your account.",
};

/** The account is a new one with the same name, and this browser has work for the old one. */
function earlierWork(name: string) {
  if (confirm(`The account “${name}” was made again after this browser last saved to it. That happens when the site is restored from a copy, or when the account was deleted. Add the work in this browser to the new account?`)) return "add";
  return confirm("Remove that work from this browser instead? This can’t be undone. Choose Cancel to keep it here and stay signed out.") ? "remove" : "stop";
}

export function Account() {
  const p = useProgress(), status = useSyncStatus();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  if (!p) return <p className="note">Loading…</p>;

  /** Runs one action at a time and shows its error. */
  const act = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setProblem("");
    try { await work(); } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  };
  const alert = <div aria-live="polite">{problem && <p className="status bad">{problem}</p>}</div>;

  const aside = p.aside > 0 && <p className="status bad">The database can’t store {p.aside === 1 ? "one piece" : `${p.aside} pieces`} of your work, such as code that is too long. {p.aside === 1 ? "It is" : "They are"} still in this browser, and the rest is saved. It is tried again each time you open the site.</p>;
  const guest = !p.owner || p.owner.guest;
  if (guest || status === "expired") return (
    <>
      {guest
        ? <p className="lead">{status === "offline" || status === "refused" ? "Your work is saved in this browser, but not in the site’s database at the moment." : "Your work is already being saved in the site’s database, without an account."} Choose a name and password to reach it from another browser or device.</p>
        : <p className="status bad">{MESSAGES.expired}</p>}
      {guest && status !== "saved" && status !== "saving" && <p aria-live="polite" className="bad">{MESSAGES[status]}</p>}
      {aside}
      {alert}
      <div className="pair">
        <Form title="Sign in" button="Sign in" busy={busy} name={guest ? undefined : p.owner!.name} onSubmit={(name, password, keep) => act(async () => {
          if (!guest && p.owner && name.trim().toLowerCase() !== p.owner.name && !confirm(`This browser holds work by ${p.owner.name}. Signing in as someone else removes it from here, including anything not yet saved. Continue?`)) return;
          await signIn(false, name, password, keep, earlierWork);
        })} />
        {guest && <Form title="Create an account" button="Create account" create busy={busy} onSubmit={(name, password, keep) => act(() => signIn(true, name, password, keep))} />}
      </div>
      {!guest && <details>
        <summary>I’m sure of my password, but it no longer works</summary>
        <p>That happens when this site was restored from a copy made before you had an account. Your work is still in this browser. Create the account again to save it.</p>
        <Form title="Create my account again" button="Create account" create busy={busy} name={p.owner!.name} work={`by ${p.owner!.name} `}
          onSubmit={(name, password, keep) => act(async () => {
            if (!keep && !confirm(`Without the tick, the work by ${p.owner!.name} is removed from this browser. Continue?`)) return;
            await signIn(true, name, password, keep);
          })} />
      </details>}
      {p.owner && guest && <p><a href="/api/export">Download everything saved for you</a></p>}
    </>
  );
  if (!p.owner) return null;
  return (
    <>
      <div className="panel">
        <h2>Signed in as {p.owner.name}</h2>
        <p aria-live="polite" className={status === "offline" || status === "refused" ? "bad" : ""}>{status === "saved" && p.aside ? "Everything else is saved to your account." : MESSAGES[status]}</p>
        {aside}
        {alert}
        <div className="actions">
          {(status === "offline" || status === "refused") && <button onClick={() => syncNow()}>Try again now</button>}
          <button disabled={busy} onClick={() => act(async () => {
            const lost = await beforeSignOut();
            if (!lost || confirm(`${lost} Sign out anyway?`)) await signOut();
          })}>Sign out</button>
        </div>
        <p><a href="/api/export">Download everything saved for you</a></p>
        <p className="note">Signing out removes your work from this browser. It stays in your account.</p>
      </div>
      <details>
        <summary>Delete my account</summary>
        <form onSubmit={(e) => {
          e.preventDefault();
          const password = String(new FormData(e.currentTarget).get("password"));
          if (confirm("Delete your account and all your work, here and on the server? This can't be undone.")) act(() => deleteAccount(password));
        }}>
          <p>This removes your account, answers, code and review schedule for good.</p>
          <label className="field">Your password<input name="password" type="password" required autoComplete="current-password" /></label>
          <button disabled={busy}>Delete my account</button>
        </form>
      </details>
    </>
  );
}

function Form({ title, button, create, busy, name, work, onSubmit }: {
  title: string; button: string; create?: boolean; busy: boolean; name?: string; /** Whose work is here, when it isn’t a guest’s. */ work?: string; onSubmit: (name: string, password: string, keep: boolean) => void;
}) {
  return (
    <form className="panel" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      onSubmit(String(f.get("name")), String(f.get("password")), f.has("keep"));
    }}>
      <h2>{title}</h2>
      <label className="field">Name<input name="name" defaultValue={name} required autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>
      <label className="field">Password<input name="password" type="password" required minLength={create ? 10 : undefined} autoComplete={create ? "new-password" : "current-password"} /></label>
      {create && <p className="note">At least 10 characters. There is no email reset yet, so keep it somewhere safe.</p>}
      {(work || hasGuestWork()) && <label className="keep"><input type="checkbox" name="keep" defaultChecked /> Add the work {work}in this browser to {create ? "my new" : "my"} account. {work ? "Untick this if you are someone else." : "If you untick this, it is deleted."}</label>}
      <button className="primary" disabled={busy}>{button}</button>
    </form>
  );
}
