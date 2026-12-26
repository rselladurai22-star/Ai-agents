export const Tick = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const Arrow = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
/** A stop on the line. It is full when everything there is done. */
export const Stop = ({ done }: { done?: boolean }) => <i className="stop" aria-hidden="true">{done && <Tick />}</i>;
/** The same line as in the course: two stops and the way between them. */
export const Mark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="var(--brand)" />
    <path d="M9 23V17a4 4 0 0 1 4-4h6a4 4 0 0 0 4-4" fill="none" stroke="var(--on-brand)" strokeWidth="3.2" />
    <circle cx="9" cy="23" r="3.4" fill="var(--brand)" stroke="var(--on-brand)" strokeWidth="2.4" /><circle cx="23" cy="9" r="3.4" fill="var(--on-brand)" />
  </svg>
);
export const Meter = ({ done, of }: { done: number; of: number }) => <span className={`meter ${of && done >= of ? "full" : ""}`} aria-hidden="true"><i style={{ width: `${of ? (done / of) * 100 : 0}%` }} /></span>;
