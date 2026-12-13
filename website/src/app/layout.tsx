import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { meta, SITE_NAME, SITE_URL } from "@/content/site";
import "./globals.css";

// Inter is self-hosted at build time by next/font (no request to Google at runtime).
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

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

// Marks <html class="js"> before first paint so the mobile menu collapses
// only when the toggle button can work.
const enableJs = `document.documentElement.classList.add("js")`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: enableJs }} />
      </head>
      <body>
        <a
          href="#main"
          className="absolute top-2 left-2 z-100 -translate-y-[200%] rounded-sm bg-amber px-4 py-3 font-bold text-on-amber no-underline focus:translate-y-0 focus:text-on-amber"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
