"use client";
import { useId, useState } from "react";
import * as d from "@/lib/demos";
import type { Demo } from "@/lib/types";

const pct = (n: number) => `${(n * 100).toFixed(n > 0 && n < 0.1 ? 1 : 0)}%`;

function Slider({ label, value, shown, min, max, step, onChange }: { label: string; value: number; shown?: string; min: number; max: number; step: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <p className="slider">
      <label htmlFor={id}>{label}: <b>{shown ?? value}</b></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} />
    </p>
  );
}
/** One row for each item: its name, a bar and the number itself. */
function Bars({ caption, rows }: { caption: string; rows: { name: React.ReactNode; key: string; share: number; note?: string }[] }) {
  return (
    <table className="bars">
      <caption>{caption}</caption>
      <tbody>{rows.map((r) => (
        <tr key={r.key}><th scope="row">{r.name}</th><td aria-hidden="true"><span style={{ width: `${Math.max(r.share * 100, 0.5)}%` }} /></td><td>{pct(r.share)}{r.note && <small> {r.note}</small>}</td></tr>
      ))}</tbody>
    </table>
  );
}

function Learning() {
  const [w, setW] = useState(1), [rate, setRate] = useState(0.05), [steps, setSteps] = useState(0);
  const x = (km: number) => 40 + km * 80, y = (m: number) => 190 - m * 8;
  const far = Math.abs(w) > 1000, number = far ? w.toExponential(1) : w.toFixed(2), miss = d.averageMiss(w);
  const reset = (n: number) => { setW(n); setSteps(0); };
  return (
    <>
      <Slider label="Minutes for each kilometre" value={Math.min(8, Math.max(0, w))} shown={number} min={0} max={8} step={0.1} onChange={reset} />
      <figure>
        <svg viewBox="0 0 400 230" role="img" aria-label={`Four past deliveries, and a line for the guess of ${number} minutes for each kilometre. The guesses miss by ${miss.toFixed(1)} minutes on average.`}>
          <defs><clipPath id="learning-plot"><rect x="40" y="10" width="350" height="180" /></clipPath></defs>
          {[0, 5, 10, 15, 20].map((m) => <g key={m}><line x1="40" x2="390" y1={y(m)} y2={y(m)} className="grid" /><text x="32" y={y(m) + 4} textAnchor="end">{m}</text></g>)}
          {[1, 2, 3, 4].map((km) => <text key={km} x={x(km)} y="207" textAnchor="middle">{km}</text>)}
          <text x="215" y="228" textAnchor="middle">kilometres</text><text x="42" y="9">minutes</text>
          <g clipPath="url(#learning-plot)">
            {Math.abs(w) < 200 && <>{d.PAST.map(([km, m]) => <line key={km} x1={x(km)} x2={x(km)} y1={y(m)} y2={y(w * km)} className="miss" />)}
              <line x1={x(0)} y1={y(0)} x2={x(4.3)} y2={y(w * 4.3)} className="guess" /></>}
          </g>
          {d.PAST.map(([km, m]) => <circle key={km} cx={x(km)} cy={y(m)} r="6"><title>{`${km} km took ${m} minutes. The guess is ${(w * km).toFixed(1)}.`}</title></circle>)}
        </svg>
        <figcaption>Dots are real deliveries. The line is the guess. Dashed lines show how far off each guess is.</figcaption>
      </figure>
      {w < 0 && <p>The numbers have jumped below zero, so the line is now below the chart.</p>}
      {w > 25 && <p>The line is now so steep that it leaves the chart almost at once.</p>}
      <p aria-live="polite">The guesses miss by <b>{miss > 1000 ? "more than 1,000" : miss.toFixed(1)} minutes</b> on average{steps > 0 && `, after ${steps} training ${steps === 1 ? "step" : "steps"}`}.</p>
      <div className="actions">
        <button className="primary" disabled={Math.abs(w) > 1e9} onClick={() => { setW(d.trainingStep(w, rate)); setSteps(steps + 1); }}>Take one training step</button>
        <button className="quiet" onClick={() => reset(1)}>Start again</button>
        <label><input type="radio" name="rate" checked={rate === 0.05} onChange={() => setRate(0.05)} /> Small steps (0.05)</label>
        <label><input type="radio" name="rate" checked={rate === 0.3} onChange={() => setRate(0.3)} /> Big steps (0.3)</label>
      </div>
    </>
  );
}

function Tokens() {
  const id = useId(), [text, setText] = useState("How many letters in strawberry?");
  const list = d.pieces(text);
  return (
    <>
      <label htmlFor={id}>Type something</label>
      <textarea id={id} rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="tokens" aria-label="The pieces">{list.map((p, i) => <span key={i}>{p.replaceAll(" ", "␣").replaceAll("\n", "↵")}</span>)}</p>
      <p aria-live="polite"><b>{list.length}</b> tokens for <b>{[...text].length}</b> characters. <span className="note">␣ is a space. This toy tokenizer knows {d.PIECES.length} pieces. A real one knows tens of thousands or more, so it cuts words less often.</span></p>
    </>
  );
}

function NextWord() {
  const [words, setWords] = useState(["the"]);
  const next = d.nextWords(words.at(-1)!);
  return (
    <>
      <p className="note">The model has read only this: “{d.TEXT}”</p>
      <p className="sofar" aria-live="polite">{words.join(" ")} <span aria-hidden="true">▁</span></p>
      {next.length ? <Bars caption={words.length >= 40 ? "That is enough: 40 words. The model itself would never stop." : `What came after “${words.at(-1)}”? Choose a word to add it.`} rows={next.map((n) => ({
        key: n.word, share: n.share, note: `(${n.count} of ${next.reduce((s, x) => s + x.count, 0)})`, name: <button className="quiet" disabled={words.length >= 40} onClick={() => setWords([...words, n.word])}>{n.word}</button>,
      }))} /> : <p>Nothing came after this word.</p>}
      <div className="actions"><button className="quiet" onClick={() => setWords(["the"])}>Start again</button></div>
    </>
  );
}

function Temperature() {
  const [t, setT] = useState(1), [drawn, setDrawn] = useState<number[]>([]);
  const shares = d.softmax(d.SCORES.map(([, s]) => s), t);
  return (
    <>
      <Slider label="Temperature" value={t} shown={t.toFixed(1)} min={0.1} max={3} step={0.1} onChange={(n) => { setT(n); setDrawn([]); }} />
      <Bars caption="“The soup tastes …”" rows={d.SCORES.map(([word, score], i) => ({ key: word, name: word, share: shares[i], note: `score ${score}` }))} />
      <div className="actions"><button className="primary" onClick={() => setDrawn(Array.from({ length: 20 }, () => d.pick(shares, Math.random())))}>Ask 20 times</button></div>
      <p aria-live="polite">{drawn.length > 0 && <>The 20 answers: {d.SCORES.map(([word], i) => `${word} ${drawn.filter((x) => x === i).length}`).join(", ")}. Press again. Do they change?</>}</p>
    </>
  );
}

function Attention() {
  const [n, setN] = useState(0);
  const { words, shares, mix } = d.attend(d.SENTENCES[n], "bank");
  return (
    <>
      <fieldset><legend>Choose a sentence</legend>
        {d.SENTENCES.map((s, i) => <label key={s} className="option"><input type="radio" name="sentence" checked={n === i} onChange={() => setN(i)} /><span>{s}</span></label>)}
      </fieldset>
      <Bars caption="How much “bank” takes from each word" rows={words.map((w, i) => ({ key: `${i}`, name: w, share: shares[i] }))} />
      <div className="scroll" tabIndex={0}><table>
        <thead><tr><th>“bank”</th><th>money</th><th>water</th></tr></thead>
        <tbody><tr><th scope="row">On its own</th><td>1.00</td><td>1.00</td></tr><tr><th scope="row">After looking around</th><td>{mix[0].toFixed(2)}</td><td>{mix[1].toFixed(2)}</td></tr></tbody>
      </table></div>
      <p aria-live="polite">{mix[0] > 2 * mix[1] ? "Here it means a place for money." : mix[1] > 2 * mix[0] ? "Here it means the side of a river." : "Nothing nearby helps, so it could still be either."}</p>
    </>
  );
}

function Window() {
  const [limit, setLimit] = useState(80), [keep, setKeep] = useState(false);
  const kept = d.fits(limit, keep);
  const problems = [!kept[0] && "It no longer knows that it must answer in French.", !kept[1] && "It no longer knows about the nut allergy.", !kept[5] && "It can't even see the question."].filter(Boolean);
  return (
    <>
      <Slider label="Room for what you send" value={limit} shown={`${limit} tokens`} min={10} max={80} step={5} onChange={setLimit} />
      <p><label><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Always keep the instructions</label></p>
      <ol className="window">{d.CHAT.map((m, i) => (
        <li key={i} className={kept[i] ? "" : "out"}><small>{m.role === "system" ? "instructions" : m.role}, {m.tokens} tokens{!kept[i] && ". Left out"}</small><span>{m.text}</span></li>
      ))}</ol>
      <p aria-live="polite">{problems.length ? problems.join(" ") : "Everything fits, so the model sees the whole conversation."}</p>
    </>
  );
}

const DEMOS: Record<Demo, () => React.ReactNode> = { learning: Learning, tokens: Tokens, "next-word": NextWord, temperature: Temperature, attention: Attention, window: Window };
export function DemoView({ demo }: { demo: Demo }) {
  const View = DEMOS[demo];
  return <div className="demo"><View /></div>;
}
