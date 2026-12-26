"use client";
import { Fragment, useEffect } from "react";
import type { Step } from "@/lib/types";
import { useProgress } from "@/lib/progress";
import { CodeStep } from "./CodeStep";
import { DemoView } from "./demos/DemoView";
import { Html } from "./Html";
import { ChoiceStep, ExplainStep } from "./Steps";

/** The other project that shows the same skills. */
const otherProject = (steps: Step[], step: Step) => {
  const o = steps.find((s) => s.kind === "code" && s.milestones && s.key !== step.key);
  return o && { anchor: o.anchor, title: o.title! };
};

function StepView({ step, steps }: { step: Step; steps: Step[] }) {
  const p = useProgress();
  if (step.kind === "code") return <CodeStep code={step} other={step.milestones && otherProject(steps, step)} />;
  if (step.kind === "read" && step.deeper) return (
    <details className="deeper" id={step.anchor}><summary>{step.title}</summary><Html html={step.body} /></details>
  );
  const first = step.after ? p?.steps[step.after] : undefined;
  if (step.after && !first?.done && !first?.solution)
    return <div className="step" id={step.anchor}><p className="note">A question about the cause appears here once your fix passes.</p></div>;
  return (
    <div className={`step ${step.kind === "read" ? "read" : ""}`} id={step.anchor}>
      {step.title && <h3>{step.title}</h3>}
      {step.kind === "read" && <Html html={step.body} />}
      {step.kind === "try" && <><Html html={step.body} /><DemoView demo={step.demo} /></>}
      {step.kind === "explain" && <ExplainStep item={step} stepKey={step.key} />}
      {(step.kind === "quiz" || step.kind === "predict") && <ChoiceStep item={step} stepKey={step.key} predict={step.kind === "predict"} />}
    </div>
  );
}

/** Editors and suggestions appear after the page loads and push everything down, so keep a linked task in view until the page settles or the learner moves. */
function useLinkedTask() {
  useEffect(() => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    const watch = new ResizeObserver(() => document.getElementById(target.id)?.scrollIntoView());
    const stop = () => { watch.disconnect(); clearTimeout(timer); events.forEach((e) => removeEventListener(e, stop)); };
    const timer = setTimeout(stop, 3000);
    watch.observe(document.body);
    events.forEach((e) => addEventListener(e, stop, { passive: true }));
    return stop;
  }, []);
}

export function PartView({ steps }: { steps: Step[] }) {
  useLinkedTask();
  return steps.map((s, i) => (
    <Fragment key={s.key}>
      {s.phase && s.phase !== steps[i - 1]?.phase && <h2 className="phase">{s.phase}</h2>}
      <StepView step={s} steps={steps} />
    </Fragment>
  ));
}
