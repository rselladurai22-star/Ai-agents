import type { Metadata, Viewport } from "next";
import { Frame } from "@/components/Frame";
import { PAPER, themeScript } from "@/lib/theme";
import { getSkills } from "@/lib/course";
import "@fontsource-variable/figtree/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Agentic AI Engineer", template: "%s | Agentic AI Engineer" },
  description: "A practical course for software developers: build, break, debug and evaluate agentic AI systems.",
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: PAPER.light }, { media: "(prefers-color-scheme: dark)", color: PAPER.dark }] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a className="skip" href="#main">Skip to content</a>
        <Frame skills={getSkills()} />
        {children}
      </body>
    </html>
  );
}
