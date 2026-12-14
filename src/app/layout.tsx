import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import Cursor from "@/components/Cursor";
import { SITE_URL } from "@/lib/demo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Trader Autopsy — did the call survive?",
  description: "Pick a famous trader. See every public call next to the position behind it: entry, exit, the 30-day mark, and a verdict. Built on Centaur.",
  openGraph: { title: "Trader Autopsy", description: "They posted the call. Did it survive?", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b0a0d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Cursor />
      </body>
    </html>
  );
}
