import { useId, useState } from "react";
import { Bars, Slider } from "@/components/demo-parts";
import * as d from "@/lib/demos-f1";
import type { F1Demo } from "@/lib/types";

function Rules() {
  const id = useId(), [text, setText] = useState("How much is it?");
  const fired = d.firstRule(text);
  return (
    <>
      <label htmlFor={id}>Write to the gym</label>
      <input id={id} type="text" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="actions">{["Is it expensive?", "I don't want to cancel, just to pause"].map((s) => <button key={s} className="quiet" onClick={() => setText(s)}>{s}</button>)}</div>
      <p aria-live="polite"><b>{fired < 0 ? d.DEFAULT : d.RULES[fired].answer}</b><br />{fired < 0 ? "No rule fits, so this is the standard answer." : `Rule ${fired + 1} answered.`}</p>
      <div className="scroll" tabIndex={0}><table>
        <thead><tr><th>Rule</th><th>If one of these words is there</th><th>Answer</th></tr></thead>
        <tbody>{d.RULES.map((r, i) => <tr key={r.answer} className={i === fired ? "fires" : ""}><th scope="row">{i + 1}</th><td>{r.words.join(", ")}</td><td>{r.answer}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}

function Line() {
  const [line, setLine] = useState(7), [learned, setLearned] = useState(false);
  const x = (soft: number) => 20 + soft * 36, wrong = d.wrongAt(line), missed = wrong.filter(([, ripe]) => ripe).length;
  return (
    <>
      <Slider label="Ripe from a softness of" value={line} shown={line.toFixed(1)} min={0} max={10} step={0.1} onChange={(n) => { setLine(n); setLearned(false); }} />
      <figure>
        <svg viewBox="0 0 400 160" role="img" aria-label={`Twelve mangoes by softness, and a line at ${line.toFixed(1)}. ${wrong.length} of them are on the wrong side.`}>
          <text x="20" y="14" className="row-name">were ripe</text><text x="20" y="78" className="row-name">were not ripe</text>
          <line x1="20" x2="380" y1="132" y2="132" className="grid" />
          {[0, 2, 4, 6, 8, 10].map((n) => <text key={n} x={x(n)} y="152" textAnchor="middle">{n}</text>)}
          <line x1={x(line)} x2={x(line)} y1="20" y2="132" className="guess" />
          {d.MANGOES.map(([soft, ripe], i) => {
            // Two mangoes are nearly equally soft, so every second one sits a little lower.
            const cx = x(soft), cy = (ripe ? 34 : 96) + (i % 2) * 14;
            return (
              <g key={soft}><title>{`Softness ${soft}, ${ripe ? "ripe" : "not ripe"}`}</title><circle cx={cx} cy={cy} r="6" className={ripe ? "ripe" : "unripe"} />
                {wrong.some(([s]) => s === soft) && <path d={`M${cx - 9} ${cy - 9}l18 18m0 -18l-18 18`} className="wrong" />}</g>
            );
          })}
        </svg>
        <figcaption>From the line to the right, the rule says “ripe”. A cross marks each mango for which it is wrong.</figcaption>
      </figure>
      <p aria-live="polite">{learned && "The program tried all the lines and chose this one. "}<b>{wrong.length} {wrong.length === 1 ? "mistake" : "mistakes"}</b>: {missed} ripe called unripe, and {wrong.length - missed} unripe called ripe.</p>
      <div className="actions"><button className="primary" onClick={() => { setLine(d.learnLine()); setLearned(true); }}>Let the program try all the lines</button></div>
    </>
  );
}

const SHAPES: [string, number[]][] = [["Left column", [0, 3, 6]], ["Top row", [0, 1, 2]], ["Cross", [1, 3, 4, 5, 7]], ["Empty", []]];
function Cells() {
  const [lit, setLit] = useState<boolean[]>(Array(9).fill(false));
  const { first, score } = d.look(lit), found = first.some((x) => x.out);
  return (
    <>
      <div className="cells" role="group" aria-label="A picture of 3 by 3 cells">{lit.map((on, i) => (
        <button key={i} aria-pressed={on} aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`} onClick={() => setLit(lit.map((x, n) => (n === i ? !x : x)))} />
      ))}</div>
      <div className="actions">{SHAPES.map(([name, cells]) => <button key={name} className="quiet" onClick={() => setLit(lit.map((_, i) => cells.includes(i)))}>{name}</button>)}</div>
      <div className="scroll" tabIndex={0}><table>
        <thead><tr><th>First layer</th><th>Lit cells, minus 2</th><th>Reports</th></tr></thead>
        <tbody>{d.DETECTORS.map((x, i) => <tr key={x.name} className={first[i].out ? "fires" : ""}><th scope="row">{x.name}</th><td>{first[i].on} − 2 = {`${first[i].on - 2}`.replace("-", "−")}</td><td>{first[i].out ? "1, it fires" : "0"}</td></tr>)}</tbody>
      </table></div>
      <p aria-live="polite">The second layer adds the columns and takes away the rows: <b>{`${score}`.replace("-", "−")}</b>. {score > 0 ? "That means vertical." : score < 0 ? "That means horizontal." : found ? "The columns and rows cancel out, so it can't decide." : "Nothing was found."}</p>
    </>
  );
}

const MACHINES: [d.Looks, string][] = [["nothing", "Looks at nothing. It takes any row that came in this place"], ["above", "Looks at the row above"], ["everything", "Looks at everything drawn so far"]];
function Picture({ at, label }: { at: number[]; label: string }) {
  return <svg viewBox="-0.1 -0.1 5.2 5.2" role="img" aria-label={label}>{at.flatMap((c, row) => [0, 1, 2, 3, 4].map((n) => <rect key={`${row}-${n}`} x={n} y={row} width="1" height="1" className={n === c ? "lit" : ""} />))}</svg>;
}
function Pictures() {
  const [looks, setLooks] = useState<d.Looks>("nothing"), [drawn, setDrawn] = useState<number[][]>([]);
  const where = (at: number[]) => `Lit from top to bottom: columns ${at.map((c) => c + 1).join(", ")}`;
  const copies = drawn.filter(d.copyOf).length, good = drawn.filter((p) => !d.copyOf(p) && d.fitsTogether(p)).length;
  return (
    <>
      <p>The three examples:</p>
      <ul className="pictures">{d.STROKES.map((s) => <li key={s.name}><Picture at={s.at} label={where(s.at)} />{s.name}</li>)}</ul>
      <fieldset><legend>Choose a machine</legend>
        {MACHINES.map(([value, name]) => <label key={value} className="option"><input type="radio" name="machine" checked={looks === value} onChange={() => { setLooks(value); setDrawn([]); }} /><span>{name}</span></label>)}
      </fieldset>
      <div className="actions"><button className="primary" onClick={() => setDrawn(Array.from({ length: 8 }, () => d.drawPicture(looks, Math.random)))}>Draw eight pictures</button></div>
      {drawn.length > 0 && <ul className="pictures">{drawn.map((p, i) => <li key={i}><Picture at={p} label={where(p)} />{d.copyOf(p) ? "a copy" : d.fitsTogether(p) ? <b>new</b> : "broken"}</li>)}</ul>}
      <p aria-live="polite">{drawn.length > 0 && <><b>{good} new</b> that {good === 1 ? "makes" : "make"} sense, {copies} {copies === 1 ? "copy" : "copies"}, {drawn.length - copies - good} broken. In a broken picture, a row doesn't fit the row above it.</>}</p>
    </>
  );
}

function Steps() {
  const [evening, setEvening] = useState(0), [shown, setShown] = useState(1);
  const { free } = d.EVENINGS[evening], runs = [{ name: "Fixed workflow", steps: d.workflow(free) }, { name: "Agent", steps: d.agent(free) }];
  const longest = Math.max(...runs.map((r) => r.steps.length));
  return (
    <>
      <p className="note">The goal: a table for 4, between 19:00 and 21:00.</p>
      <fieldset><legend>Choose an evening</legend>
        {d.EVENINGS.map((e, i) => <label key={e.name} className="option"><input type="radio" name="evening" checked={evening === i} onChange={() => { setEvening(i); setShown(1); }} /><span>{e.name}</span></label>)}
      </fieldset>
      <div className="runs" aria-live="polite">{runs.map((r) => (
        <section key={r.name}><h4>{r.name}</h4>
          <ol>{r.steps.slice(0, shown).map((s) => <li key={s.step}>{s.step}<small>Result: {s.result}</small></li>)}</ol>
          {shown >= r.steps.length && <p><b>{r.steps.some((s) => s.result === "booked") ? "The table is booked." : r.name === "Agent" ? "No table, and the guest knows it." : "No table, and the guest was told that there is one."}</b></p>}
        </section>
      ))}</div>
      <div className="actions"><button className="primary" disabled={shown >= longest} onClick={() => setShown(shown + 1)}>Next step</button><button className="quiet" onClick={() => setShown(1)}>Start again</button></div>
    </>
  );
}

const euros = (n: number) => `€${n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function Ways() {
  const [items, setItems] = useState(2), [mistake, setMistake] = useState(3);
  const costs = d.dayCosts(d.ITEMS[items], d.MISTAKES[mistake]);
  const best = costs.reduce((a, b) => (b.cost < a.cost ? b : a)), most = Math.max(...costs.map((c) => c.cost));
  return (
    <>
      <Slider label="Messages a day" value={items} shown={d.ITEMS[items].toLocaleString("en")} min={0} max={d.ITEMS.length - 1} step={1} onChange={setItems} />
      <Slider label="Cost of one mistake" value={mistake} shown={euros(d.MISTAKES[mistake])} min={0} max={d.MISTAKES.length - 1} step={1} onChange={setMistake} />
      <Bars caption="Cost of a day" rows={costs.map((c) => ({ key: c.name, name: c.name, share: c.cost / most, shown: euros(c.cost), note: c === best ? "cheapest" : undefined }))} />
      <p aria-live="polite">Cheapest here: <b>{best.name}</b>, with {euros(best.cost)} a day.</p>
    </>
  );
}

export const F1_DEMOS: Record<F1Demo, () => React.ReactNode> = { rules: Rules, line: Line, cells: Cells, pictures: Pictures, steps: Steps, ways: Ways };
