"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useProgress } from "@/lib/progress";
import { type LessonOutline, partDone } from "@/lib/status";

export function LessonNav({ base, lesson }: { base: string; lesson: LessonOutline }) {
  const path = usePathname();
  const p = useProgress();
  const nav = useRef<HTMLElement>(null);
  // On a phone the menu scrolls sideways: bring the current part into view.
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (link) nav.current!.scrollLeft = link.offsetLeft - 16;
  // The counts make the links wider when the progress arrives, so do it again then.
  }, [path, !!p]);
  const item = (href: string, title: string, side: string) => (
    <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined}><span>{title}</span><small>{side}</small></Link></li>
  );
  return (
    <nav ref={nav} className="lesson-nav" aria-label="Parts of this lesson">
      <ul>
        {item(base, "Overview", "")}
        {lesson.parts.map((x) => { const d = p && partDone(p, x); return item(`${base}/${x.slug}`, x.title, d ? `${d.done}/${d.of}` : ""); })}
        {item(`${base}/evaluation`, "Evaluation", p?.evals.some((e) => e.passed && e.lesson === lesson.number) ? "Passed" : "")}
      </ul>
    </nav>
  );
}
