"use client";
import Link from "next/link";
import { LESSONS } from "@/lib/generated/lessons";
import { useProgress } from "@/lib/progress";
import { goOnTo, nextUnfinished } from "@/lib/status";

/** After a finished lesson: the next one with work left, or back to Today. */
export function GoOn({ from }: { from: number }) {
  const p = useProgress(), next = p && nextUnfinished(p, LESSONS, from);
  return <Link className="button primary" href={next ? `/lessons/${next.number}` : "/today"}>{next ? goOnTo(next.number) : "Back to Today"}</Link>;
}
