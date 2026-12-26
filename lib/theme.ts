import { readFileSync } from "node:fs";
import { join } from "node:path";

export type Paper = { light: string; dark: string };
/** The page's background, for the browser's own bar. It is read from the theme, so that it stands there only. */
export function getPaper(): Paper {
  const [, light, dark] = /--paper: light-dark\((#\w+), (#\w+)\)/.exec(readFileSync(join(process.cwd(), "theme/tokens.css"), "utf8")) ?? [];
  if (!light) throw new Error("theme/tokens.css needs --paper: light-dark(#..., #...)");
  return { light, dark };
}
/** Runs before the page is painted, so that a chosen theme doesn't flash. Without a choice, the system decides. */
export const themeScript = (paper: Paper) => `try{const t=localStorage.getItem("theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;for(const m of document.querySelectorAll("meta[name=theme-color]"))m.content=${JSON.stringify(paper)}[t]}}catch{}`;
