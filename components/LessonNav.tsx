"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/lib/progress";
import { type LessonOutline, partDone } from "@/lib/status";
import { Stop, Tick } from "./look/icons";

export function LessonNav({ base, lesson }: { base: string; lesson: LessonOutline }) {
  const path = usePathname();
  const p = useProgress();
  const nav = useRef<HTMLElement>(null);
  // On a phone the menu scrolls sideways: bring the current part into view.
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (link) nav.current!.scrollLeft += link.getBoundingClientRect().left - 16;
  // The counts make the links wider when the progress arrives, so do it again then.
  }, [path, !!p]);
  const here = lesson.parts.find((x) => path === `${base}/${x.slug}`);
  const [at, choose] = useStepInView(here?.steps.map((s) => s.anchor).join(" ") ?? "");
  // On a large screen the menu can be longer than the window: keep the current step in view.
  useEffect(() => {
    const list = nav.current?.firstElementChild, step = nav.current?.querySelector("[data-here]");
    if (!list || !step || list.scrollHeight <= list.clientHeight) return;
    const box = list.getBoundingClientRect(), y = step.getBoundingClientRect();
    if (y.top < box.top + 60) list.scrollTop += y.top - box.top - 60;
    else if (y.bottom > box.bottom - 60) list.scrollTop += y.bottom - box.bottom + 60;
  }, [at]);
  const item = (href: string, title: string, side: string, state = "", steps?: React.ReactNode) => (
    <li key={href} className={state}><Link href={href} aria-current={path === href ? "page" : undefined}><Stop done={state === "done"} /><span>{title}</span><small>{side}</small></Link>{steps}</li>
  );
  const passed = !!p?.evals.some((e) => e.passed && e.lesson === lesson.number);
  return (
    <nav ref={nav} className="lesson-nav" aria-label="Parts of this lesson">
      <ul>
        {item(base, "Overview", "")}
        {lesson.parts.map((x) => {
          const d = p && partDone(p, x);
          return item(`${base}/${x.slug}`, numbered(x), d ? `${d.done}/${d.of}` : "", d && d.done >= d.of ? "done" : d?.done ? "begun" : "", x === here && (
            <ul className="steps-here" aria-label="Steps on this page">{x.steps.filter((s) => s.label).map((s) => (
              <li key={s.key}><a href={`#${s.anchor}`} onClick={() => choose(s.anchor)} data-here={s.anchor === at || undefined}><span>{s.label}</span>{p?.steps[s.key]?.done && <><Tick /><span className="sr">, done</span></>}</a></li>
            ))}</ul>
          ));
        })}
        {item(`${base}/evaluation`, "Evaluation", passed ? "Passed" : "", passed ? "done" : "")}
      </ul>
    </nav>
  );
}

/** The lessons speak of "Section 4", so the menu shows the number too. */
const numbered = (x: LessonOutline["parts"][number]) => { const n = /^Section (\d+)$/.exec(x.label)?.[1]; return n ? `${n}. ${x.title}` : x.title; };

/** The step that the learner is reading: the one chosen in the menu until they move on, or else the last one that has reached the upper third of the window. */
function useStepInView(anchors: string) {
  const [at, setAt] = useState(""), chosen = useRef("");
  useEffect(() => {
    const ids = anchors.split(" ").filter(Boolean);
    let frame = 0;
    const linked = decodeURIComponent(location.hash.slice(1));
    chosen.current = ids.includes(linked) ? linked : "";
    const look = () => { frame = 0; setAt(chosen.current || (ids.findLast((id) => { const e = document.getElementById(id); return e && e.getBoundingClientRect().top < innerHeight / 3; }) ?? ids[0] ?? "")); };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    soon();
    addEventListener("scroll", soon, { passive: true });
    const moves = ["wheel", "touchmove", "pointerdown", "keydown"], moved = () => { chosen.current = ""; };
    moves.forEach((m) => addEventListener(m, moved, { passive: true }));
    return () => { moves.forEach((m) => removeEventListener(m, moved)); removeEventListener("scroll", soon); cancelAnimationFrame(frame); };
  }, [anchors]);
  return [at, (id: string) => { chosen.current = id; setAt(id); }] as const;
}
