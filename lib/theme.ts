/** Runs before the page is painted, so that a chosen theme doesn't flash. Without a choice, the system decides. */
export const themeScript = `try{const t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}`;
