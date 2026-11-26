import type { Metadata, Viewport } from "next";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

/**
 * FONTS — self-hosted from npm (`@fontsource*`), not `next/font/google`.
 *
 * `next/font/google` downloads font files at BUILD time, so any build without
 * network access to fonts.googleapis.com fails outright — CI runners, offline
 * machines, and sandboxes included. The @fontsource packages ship the same
 * .woff2 files as npm dependencies, so the fonts are still self-hosted and
 * served from the Edge CDN with no external roundtrip at runtime, but the
 * build no longer depends on reaching Google.
 *
 * The CSS variables below are declared in globals.css and are unchanged, so
 * nothing else in the codebase cares which mechanism supplies the files.
 */
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/600.css";

const SITE_TITLE = "DukaanLine AI — Never Miss a Customer. Never Miss an Order.";
const SITE_DESCRIPTION =
  "DukaanLine answers the calls your shop cannot, understands customer orders in their own language, and delivers ready-to-accept orders to the owner.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  applicationName: "DukaanLine AI",
  title: {
    default: SITE_TITLE,
    template: "%s | DukaanLine AI",
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "DukaanLine AI",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#16382c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
