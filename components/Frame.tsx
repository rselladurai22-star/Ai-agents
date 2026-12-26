"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SKILLS } from "@/lib/generated/skills";
import { planReviews } from "@/lib/learning";
import { provideSkills, useProgress, useToday } from "@/lib/progress";
import { Mark } from "./look/icons";
import { ThemeButton } from "./look/ThemeButton";
import type { Paper } from "@/lib/theme";
import { startSync, useSyncStatus } from "@/lib/sync";

/** The top bar. It also gives the learning rules their skills and keeps the account up to date. */
export function Frame({ paper }: { paper: Paper }) {
  provideSkills(SKILLS);
  useEffect(startSync, []);
  const path = usePathname();
  const p = useProgress();
  const today = useToday();
  const status = useSyncStatus();
  const due = p ? planReviews(p, SKILLS, today, p.minutes).now.length : 0;
  const unsaved = status === "offline" || status === "refused" || !!p?.aside;
  const account = !p?.owner || p.owner.guest ? (unsaved ? "Not saved to the database" : "Sign in") : status === "expired" ? "Sign in again" : unsaved ? `${p.owner.name}: not synced` : p.owner.name;
  const link = (href: string, label: React.ReactNode) => <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
  return (
    <header className="top">
      <Link href="/" className="brand" aria-label="Agentic AI Engineer"><Mark /><span>Agentic AI Engineer</span></Link>
      <nav aria-label="Main">
        {link("/today", <>Today{due > 0 && <span className="count">{due}<span className="sr"> {due === 1 ? "review" : "reviews"} due</span></span>}</>)}
        {link("/progress", "Progress")}
        {link("/account", <><span className="long">{account}</span><span className="short">{unsaved ? "Not saved" : account}</span></>)}
        <ThemeButton paper={paper} />
      </nav>
    </header>
  );
}
