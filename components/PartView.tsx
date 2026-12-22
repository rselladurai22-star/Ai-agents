"use client";
import { Fragment } from "react";
import type { Part, Step } from "@/lib/types";
import { CodeStep } from "./CodeStep";
import { Html } from "./Html";
import { ChoiceStep, ExplainStep } from "./Steps";

function StepView({ step }: { step: Step }) {
  if (step.kind === "code") return <CodeStep code={step} />;
  return (
    <div className="step" id={step.anchor}>
      {step.title && <h3>{step.title}</h3>}
      {step.kind === "read" && <Html html={step.body} />}
      {step.kind === "explain" && <ExplainStep item={step} stepKey={step.key} />}
      {(step.kind === "quiz" || step.kind === "predict") && <ChoiceStep item={step} stepKey={step.key} predict={step.kind === "predict"} />}
    </div>
  );
}

export function PartView({ part }: { part: Part }) {
  return part.steps.map((s, i) => (
    <Fragment key={s.key}>
      {s.phase && s.phase !== part.steps[i - 1]?.phase && <h2>{s.phase}</h2>}
      <StepView step={s} />
    </Fragment>
  ));
}
