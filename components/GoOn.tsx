"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { type LessonOutline, goOnTo, nextUnfinished } from "@/lib/status";

/** After a finished lesson: the next one with work left, or back to Today. */
export function GoOn({ after }: { after: LessonOutline[] }) {
  const p = useProgress(), next = p && nextUnfinished(p, after);
  return <Link className="button primary" href={next ? `/lessons/${next.number}` : "/today"}>{next ? goOnTo(next.number) : "Back to Today"}</Link>;
}
