import { useId } from "react";

const pct = (n: number) => `${(n * 100).toFixed(n > 0 && n < 0.1 ? 1 : 0)}%`;

export function Slider({ label, value, shown, min, max, step, onChange }: { label: string; value: number; shown?: string; min: number; max: number; step: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <p className="slider">
      <label htmlFor={id}>{label}: <b>{shown ?? value}</b></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} />
    </p>
  );
}
/** One row for each item: its name, a bar and the number itself. */
export function Bars({ caption, rows }: { caption: string; rows: { name: React.ReactNode; key: string; share: number; /** Instead of the share in percent. */ shown?: string; note?: string }[] }) {
  return (
    <table className="bars">
      <caption>{caption}</caption>
      <tbody>{rows.map((r) => (
        <tr key={r.key}><th scope="row">{r.name}</th><td aria-hidden="true"><span style={{ width: `${Math.max(r.share * 100, 0.5)}%` }} /></td><td>{r.shown ?? pct(r.share)}{r.note && <small> {r.note}</small>}</td></tr>
      ))}</tbody>
    </table>
  );
}
