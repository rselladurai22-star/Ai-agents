"use client";
import { useId, useState } from "react";
import { record as save, saveDraft, useProgress } from "@/lib/progress";
import type { Choice, Explain } from "@/lib/types";
import { shownOrder } from "@/lib/order";
import { Html } from "./Html";

export function Options({ item, picked, onPick, reveal, disabled }: {
  item: Choice; picked?: number; onPick: (i: number) => void; reveal?: boolean; disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset disabled={disabled}>
      <legend><Html html={item.body} /></legend>
      {shownOrder(item).map((i) => {
        const mark = reveal ? (i === item.answer ? "right" : i === picked ? "wrong" : "") : "";
        return (
          <label key={i} className={`option ${mark}`}>
            <input type="radio" name={name} value={i} checked={picked === i} onChange={() => onPick(i)} />
            <span><Html html={item.options[i]} inline />{mark && <em> {mark === "right" ? "Correct answer" : "Your answer"}</em>}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

export function ChoiceStep({ item, stepKey, predict }: { item: Choice; stepKey: string; predict?: boolean }) {
  const progress = useProgress(), record = progress?.steps[stepKey];
  const [picked, setPicked] = useState<number>();
  const done = !!record?.done;
  const choice = done ? record!.picked : picked;
  return (
    <div className="question">
      <Options item={item} picked={choice} onPick={setPicked} reveal={done} disabled={done || !progress} />
      {!done && <button className="primary" disabled={picked === undefined}
        onClick={() => save({ type: "answer", key: stepKey, picked, ok: picked === item.answer })}>
        {predict ? "Lock in my prediction" : "Check my answer"}</button>}
      <div aria-live="polite">{done && <div className="why">
        <p><b>{record!.ok ? "Correct." : predict ? "Not quite. That's what predictions are for." : "Not this time."}</b></p>
        <Html html={item.why ?? ""} />
      </div>}</div>
    </div>
  );
}

export function RubricMarks({ item, ticks, onChange }: { item: Explain; ticks: number[]; onChange: (t: number[]) => void }) {
  return (
    <div className="why">
      <p><b>A strong answer</b></p>
      <Html html={item.model} />
      <p><b>Mark your own answer.</b> Tick only what you actually wrote.</p>
      {item.rubric.map((r, i) => (
        <label key={i} className="option">
          <input type="checkbox" checked={ticks.includes(i)} onChange={(e) => onChange(e.target.checked ? [...ticks, i] : ticks.filter((t) => t !== i))} />
          <Html html={r} inline />
        </label>
      ))}
    </div>
  );
}

export function ExplainStep({ item, stepKey }: { item: Explain; stepKey: string }) {
  const progress = useProgress();
  const id = useId();
  const [compare, setCompare] = useState(false);
  const [ticks, setTicks] = useState<number[]>([]);
  const record = progress?.steps[stepKey];
  const text = progress?.drafts[stepKey] ?? "";
  const done = !!record?.done;
  const mark = (t: number[]) => save({ type: "answer", key: stepKey, ticks: t, ok: t.length === item.rubric.length });
  const marked = done ? record!.ticks ?? [] : ticks;
  return (
    <div className="question">
      <label htmlFor={id}><Html html={item.body} /></label>
      <textarea id={id} rows={5} value={text} disabled={!progress} readOnly={compare || done} onChange={(e) => saveDraft(stepKey, e.target.value)} placeholder="Write it as you would say it to a colleague." />
      {!compare && !done && <>
        <button className="primary" disabled={text.trim().length < 40} onClick={() => setCompare(true)}>Compare with a strong answer</button>
        {text.trim().length < 40 && <span className="note">Write at least a sentence first.</span>}
      </>}
      {(compare || done) && <RubricMarks item={item} ticks={marked} onChange={(t) => (done ? mark(t) : setTicks(t))} />}
      {compare && !done && <button className="primary" onClick={() => mark(ticks)}>Save my marks</button>}
      {done && <p className="status">{marked.length} of {item.rubric.length} points, marked by you</p>}
    </div>
  );
}
