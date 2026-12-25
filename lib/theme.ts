/** The page's background, for the browser's own bar: the same colours as --paper in app/globals.css. */
export const PAPER = { light: "#ffffff", dark: "#0f1116" };
/** Runs before the page is painted, so that a chosen theme doesn't flash. Without a choice, the system decides. */
export const themeScript = `try{const t=localStorage.getItem("theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;for(const m of document.querySelectorAll("meta[name=theme-color]"))m.content=${JSON.stringify(PAPER)}[t]}}catch{}`;
