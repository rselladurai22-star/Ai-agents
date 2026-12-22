import type { Metadata, Viewport } from "next";
import { Frame } from "@/components/Frame";
import { getSkills } from "@/lib/course";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Agentic AI Engineer", template: "%s | Agentic AI Engineer" },
  description: "A practical course for software developers: build, break, debug and evaluate agentic AI systems.",
};
export const viewport: Viewport = { themeColor: "#14233f" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Frame skills={getSkills()} />
        {children}
      </body>
    </html>
  );
}
