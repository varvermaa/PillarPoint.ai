import type { NextConfig } from "next";

// Base path the site is served under. Empty for local dev, `npm run qc` and
// Vercel. The GitHub Pages build (scripts/build-pages.sh) sets it to
// "/PillarPoint.ai" because a project site lives at <user>.github.io/<repo>/.
const basePath = process.env.PAGES_BASE_PATH ?? "";

// Static export: `next build` writes plain HTML/CSS/JS to out/.
const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
  // Exposed to components so plain <a>/<img> URLs can add the prefix too
  // (next/link and _next assets get it automatically; raw strings do not).
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
