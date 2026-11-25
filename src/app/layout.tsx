import type { Metadata, Viewport } from "next";
import {
  Inter,
  Manrope,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
} from "next/font/google";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

/**
 * Fonts are self-hosted at build time via `next/font/google` so Vercel
 * serves `.woff2` subsets from the Edge CDN with zero external roundtrips
 * and zero layout shift.
 */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "600"],
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  variable: "--font-noto-tamil",
  subsets: ["tamil"],
  weight: ["400", "600"],
  display: "swap",
});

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
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${notoDevanagari.variable} ${notoTamil.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
