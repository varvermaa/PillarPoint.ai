import type { Metadata, Viewport } from "next";
import { meta, SITE_NAME, SITE_URL } from "@/content/site";
// IBM Plex, self-hosted: webpack copies these woff2 files into _next/static,
// so the browser never contacts Google (and basePath is applied for us).
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";

// Page <head> tags. Next.js renders these as <title>, <meta>, og: and twitter: tags.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: meta.title,
  description: meta.description,
  openGraph: {
    title: meta.ogTitle,
    description: meta.ogDescription,
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    images: [{ url: "/hero.svg", width: 800, height: 640 }],
  },
  twitter: {
    card: "summary_large_image",
    title: meta.ogTitle,
    description: meta.ogDescription,
    images: ["/hero.svg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: meta.themeColor,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="absolute top-2 left-2 z-100 -translate-y-[200%] rounded-btn bg-accent px-4 py-3 font-semibold text-white no-underline focus:translate-y-0 focus:text-white"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
