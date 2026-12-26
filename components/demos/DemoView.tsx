"use client";
import dynamic from "next/dynamic";
import type { Demo } from "@/lib/types";

/** What each file in lessons/ exports as DEMOS: a component for each name that the lesson's YAML files use. */
type Demos = Record<string, () => React.ReactNode>;

// A lesson's things to try are loaded only on its own pages. A new file in lessons/ needs no registration.
const views = new Map<Demo, React.ComponentType>();
function viewOf(demo: Demo) {
  const [lesson, name] = demo.split("/");
  if (!views.has(demo)) views.set(demo, dynamic(async () => {
    const { DEMOS }: { DEMOS: Demos } = await import(`./lessons/${lesson}.tsx`);
    if (!DEMOS[name]) throw new Error(`components/demos/lessons/${lesson}.tsx has no "${name}"`);
    return DEMOS[name];
  }));
  return views.get(demo)!;
}

/** Something to try. It explains, and is never scored. */
export function DemoView({ demo }: { demo: Demo }) {
  const View = viewOf(demo);
  return <div className="demo"><View /></div>;
}
