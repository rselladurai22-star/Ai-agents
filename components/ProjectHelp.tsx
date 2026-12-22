"use client";
import Link from "next/link";
import { nextMilestone, strength } from "@/lib/adapt";
import { getProgress, getSkills, record as save } from "@/lib/progress";
import type { Code, Milestone, StepRecord } from "@/lib/types";
import { Html } from "./Html";

export type Other = { anchor: string; title: string };

/** Asks what is in the way of an unfinished project, and offers a way on for each answer. */
export function ProjectHelp({ code, milestones, record, other, today }: { code: Code; milestones: Milestone[]; record: StepRecord; other?: Other; today: string }) {
  const say = (why: "steps" | "swap" | "time") => save({ type: "stuck", key: code.key, why });
  const next = nextMilestone(milestones, record.passed ?? []);
  // The idea that is most likely to be the problem.
  const lesson = Number(code.key.split(":")[0]);
  const l = getProgress(), all = getSkills().filter((k) => k.lesson === lesson);
  const tried = all.filter((k) => k.steps.some((s) => l.steps[s.key]?.done));
  const weakest = [...tried].sort((a, b) => strength(l, a) - strength(l, b))[0];
  const idea = weakest ?? all[0];
  const struggling = !record.stuck && ((record.attempts ?? 0) > 2 || (!!record.day && record.day < today));
  return (
    <>
      {record.stuck?.why === "steps" && (
        <section aria-label="Small steps">
          <h4>Small steps</h4>
          <ol className="milestones">
            {milestones.map((m, i) => (
              <li key={m.title} aria-current={i === next ? "step" : undefined}>
                <b>{m.title}</b>{i < next && <span className="good"> Done</span>}
                {i === next && <p><Html html={m.body} inline /></p>}
              </li>
            ))}
          </ol>
          <p className="note">Press Check after each step. A step is done when its tests pass.</p>
        </section>
      )}
      {record.stuck?.why === "time" && <p className="note">Saved for later. It will be on your Today page from tomorrow.</p>}
      <details open={struggling || undefined} className="stuck">
        <summary>Not getting anywhere?</summary>
        <p>What is in the way?</p>
        <ul className="choices">
          {record.stuck?.why !== "steps" && <li><button onClick={() => say("steps")}>I don’t know where to begin, or what comes next<small>Shows {milestones.length} small steps. Counts as help.</small></button></li>}
          <li><Link className="button" href={idea.extra.href}>One of the ideas isn’t clear<small>Opens extra practice on “{idea.name}”, {weakest ? "your weakest skill here" : "the first skill it needs"}.</small></Link></li>
          {other && <li><a className="button" href={`#${other.anchor}`} onClick={() => say("swap")}>I’d rather build something else<small>“{other.title}” has the same requirements in a different business.</small></a></li>}
          <li><button onClick={() => say("time")}>I’ve run out of time<small>Your code is saved, and Today will remind you.</small></button></li>
          <li><Link className="button" href="/setup">Python or the editor isn’t working<small>Checks your setup. This never counts against you.</small></Link></li>
        </ul>
      </details>
    </>
  );
}
