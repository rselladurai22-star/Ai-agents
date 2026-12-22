export function Html({ html, inline }: { html: string; inline?: boolean }) {
  return inline ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}
