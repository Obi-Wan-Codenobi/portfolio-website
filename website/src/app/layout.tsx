import type { Metadata, Viewport } from "next";
import { Geist_Mono, Workbench } from "next/font/google";
import Television from "@/components/set/television";
import Tracker from "@/components/tracker";
import { BEFORE_PAINT_SCRIPT } from "@/lib/before-paint";
import "./globals.css";

const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

const display = Workbench({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["BLED", "SCAN"],
});

const description =
  "Kodenobi's corner of the internet: projects, posts, a shell and three chickens, broadcast on an old CRT.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kadesingleton.com"),
  title: { default: "Kodenobi's Blog", template: "%s | Kodenobi" },
  description,
  openGraph: { title: "Kodenobi's Blog", description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#161513" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BEFORE_PAINT_SCRIPT }} />
      </head>
      <body className={`${mono.variable} ${display.variable}`}>
        <Television>{children}</Television>
        <Tracker />
      </body>
    </html>
  );
}
