"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { Paper } from "@/lib/theme";

/** The browser's own bar follows the system, so a chosen theme has to be told to it. */
function paintBar(paper: Paper) {
  const theme = document.documentElement.dataset.theme;
  if (theme === "light" || theme === "dark") document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]").forEach((m) => { m.content = paper[theme]; });
}

export function ThemeButton({ paper }: { paper: Paper }) {
  const path = usePathname();
  useEffect(() => paintBar(paper), [path, paper]);
  function change() {
    const root = document.documentElement, dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    paintBar(paper);
    try { localStorage.setItem("theme", root.dataset.theme); } catch { /* It then holds until the page is closed. */ }
  }
  return (
    <button className="theme" onClick={change} aria-label="Change between light and dark" title="Light or dark">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" /></svg>
    </button>
  );
}
