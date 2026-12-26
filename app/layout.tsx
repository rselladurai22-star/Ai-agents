import type { Metadata, Viewport } from "next";
import { Frame } from "@/components/Frame";
import { getPaper, themeScript } from "@/lib/theme";
import "@/theme/index.css";

const paper = getPaper();

export const metadata: Metadata = {
  title: { default: "Agentic AI Engineer", template: "%s | Agentic AI Engineer" },
  description: "A practical course for software developers: build, break, debug and evaluate agentic AI systems.",
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: paper.light }, { media: "(prefers-color-scheme: dark)", color: paper.dark }] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript(paper) }} />
        <a className="skip" href="#main">Skip to content</a>
        <Frame paper={paper} />
        {children}
      </body>
    </html>
  );
}
