"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useProgress } from "@/lib/progress";
import { type PartOutline, partDone } from "@/lib/status";

export function LessonNav({ base, parts }: { base: string; parts: PartOutline[] }) {
  const path = usePathname();
  const p = useProgress();
  const nav = useRef<HTMLElement>(null);
  // On a phone the menu scrolls sideways: bring the current part into view.
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (link) nav.current!.scrollLeft = link.offsetLeft - 16;
  }, [path]);
  const item = (href: string, title: string, side: string) => (
    <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined}><span>{title}</span><small>{side}</small></Link></li>
  );
  return (
    <nav ref={nav} className="lesson-nav" aria-label="Parts of this lesson">
      <ul>
        {item(base, "Overview", "")}
        {parts.map((x) => { const d = p && partDone(p, x); return item(`${base}/${x.slug}`, x.title, d ? `${d.done}/${d.of}` : ""); })}
        {item(`${base}/evaluation`, "Evaluation", p?.evals.some((e) => e.passed) ? "Passed" : "")}
      </ul>
    </nav>
  );
}
