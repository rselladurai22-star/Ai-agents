/** One colour for each stage, on the map and in the list of lessons. */
export const STAGE_COLOURS = ["#0a5cff", "#e0358b", "#e6261f", "#ff7a00", "#f2b200", "#00a05a", "#00a3b4", "#7a4dff"];
const LEFT = 48, RIGHT = 552, TOP = 38, ROW = 64;

/** The whole course as one line. Each row is a stage and each stop is a lesson. */
export function RouteMap({ stages }: { stages: { title: string; lessons: { number: number; ready: boolean }[] }[] }) {
  const total = stages.reduce((n, s) => n + s.lessons.length, 0), ready = stages.flatMap((s) => s.lessons).filter((l) => l.ready).length;
  return (
    <figure className="route">
      <svg viewBox={`0 0 600 ${TOP + ROW * (stages.length - 1) + 24}`} role="img" aria-label={`The course as one line with ${total} lessons in ${stages.length} parts: ${stages.map((s) => s.title).join(", ")}.`}>
        {stages.map((s, i) => {
          const y = TOP + i * ROW, right = i % 2 === 0, from = right ? LEFT : RIGHT, to = right ? RIGHT : LEFT, last = i === stages.length - 1;
          const gap = (to - from) / (s.lessons.length + 1);
          return (
            <g key={s.title} style={{ "--stage": STAGE_COLOURS[i % STAGE_COLOURS.length] } as React.CSSProperties}>
              <path d={`M${from} ${y}H${to}${last ? "" : `a${ROW / 2} ${ROW / 2} 0 0 ${right ? 1 : 0} 0 ${ROW}`}`} />
              <text x={LEFT + 4} y={y - 18}>{s.title}</text>
              {s.lessons.map((l, n) => <circle key={l.number} cx={from + gap * (n + 1)} cy={y} r={l.ready ? 9 : 5} className={l.ready ? "ready" : undefined} />)}
            </g>
          );
        })}
      </svg>
      <figcaption>Every stop is a lesson. The {ready} large ones are open now, and the others follow one by one.</figcaption>
    </figure>
  );
}
