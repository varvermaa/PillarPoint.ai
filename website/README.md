# PillarPoint.ai landing page

Marketing landing page for PillarPoint.ai (live at https://varvermaa.github.io/PillarPoint.ai/), the offline evaluation platform for customer-support agents in this repository. It is a self-contained subproject: the eval app (`source/` -> `index.html`) and the Python lab (`learn/`) at the repo root do not depend on it, and it does not depend on them.

## Stack

- **Next.js 16 (App Router)** + **TypeScript**
- **Tailwind CSS v4**: design tokens (DESIGN_SPEC §1: light theme, accent `#1F4FD6`, status palettes, type scale) are defined once in `src/app/globals.css` under `@theme`
- **Fonts**: IBM Plex Sans and Mono, self-hosted from `@fontsource/*` (no runtime request to Google)
- **Static export** (`output: "export"`): `npm run build` writes plain HTML/CSS/JS to `out/`
- **Node.js 22** (`.nvmrc`), **npm** with a committed `package-lock.json`

## Folder map

```
website/
  src/
    app/
      layout.tsx           # <html> shell, fonts, site-wide metadata (SEO)
      page.tsx             # home page: composes the section components in order
      not-found.tsx        # 404 page (exported as out/404.html)
      globals.css          # Tailwind import + design tokens (@theme)
      robots.ts            # generates /robots.txt
      sitemap.ts           # generates /sitemap.xml
      icon.svg             # favicon
    components/            # one file per section or component (Hero, FindingCard, PricingCard, ScrollSpy, ...)
    content/site.ts        # ALL page copy and links
  public/hero.svg          # static assets, served from /
  scripts/check-site.mjs   # custom checks on out/: SEO, links, page weight
  package.json, .nvmrc     # npm scripts, Node 22
  (configs)                # next, tsconfig, eslint, prettier, pa11y, lighthouserc
```

## Run locally

```bash
cd website
nvm use              # Node 22 from .nvmrc
npm ci
npm run dev          # http://localhost:3000 (hot reload)
```

To preview the production build: `npm run build && npm run serve` (http://127.0.0.1:4173).

## npm scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build and static export to `out/` |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm run format:check` | Prettier check (`npm run format` rewrites files) |
| `npm run check:site` | SEO, broken local links, duplicate ids and page weight checks on `out/` (run `build` first) |
| `npm run serve` | Serve `out/` at http://127.0.0.1:4173 |
| `npm run a11y` | Accessibility (WCAG 2 AA) with pa11y-ci; starts its own server |
| `npm run lighthouse` | Lighthouse CI budgets (perf 0.9, a11y 0.95, best practices 0.9, SEO 0.95); reports in `.lighthouseci/` |
| `npm run qc` | `typecheck` + `lint` + `format:check` + `build` + `check:site` |
| `npm run qc:full` | `qc` + `a11y` + `lighthouse` |

Run `npm run qc` before committing. CI runs it in the **Website QC** job of `.github/workflows/ci.yml`.

## Editing copy

- All text and links live in `src/content/site.ts`; components only read from it.
- The page is the V3 prototype from `docs/product/design/preview/landing.html`. Claims for things not built yet (vendor names, read-only access, PII redaction, pinned versions, same input same verdict) stay out; `site.ts` starts with a `NEEDS_OWNER` block listing what was removed or left as a placeholder. The vendor strip renders only if `vendorsWithImporters` is non-empty.
- "Open the app ↗" points to `/app/`, where the deploy publishes the eval app next to this site. It is a plain link, prefixed with `BASE_PATH`. In `npm run dev` it 404s because the app is not part of this project.
- The footer "Contact" link opens the repo's GitHub issues.
- `SITE_URL` in `site.ts` is the public URL used for `metadataBase` (og: tags), `robots.txt` and `sitemap.xml`.

## Conventions

- One section component per file in `src/components/`.
- New colors and spacing only as tokens in `globals.css` `@theme`; use the generated Tailwind classes, not arbitrary hex values.
- Keep PRs small and include desktop and mobile screenshots.

## Base path

GitHub Pages serves this project site under `/PillarPoint.ai/`, so the Pages build sets `PAGES_BASE_PATH=/PillarPoint.ai`. `next.config.ts` turns it into `basePath`; `next/link` and `_next/` assets get the prefix automatically. Plain `<a>`/`<img>` URLs to local files must add `BASE_PATH` from `site.ts` (see the hero image and the app link). With the variable unset (default), the site is served from `/`, so `npm run dev`, `npm run qc`, a11y, Lighthouse and Vercel need no change.

## Deploying on GitHub Pages

`.github/workflows/deploy.yml` runs after CI passes on `main`. It runs `npm ci` here, then `bash scripts/build-pages.sh` from the repo root, which:

1. builds this site with `PAGES_BASE_PATH=/PillarPoint.ai` and copies `out/` into `_site/`,
2. builds the eval app into `_site/app/` (`node build.mjs _site/app`),
3. adds `_site/.nojekyll` (otherwise Pages drops the `_next/` folder),

and then uploads `_site/` to Pages. The **Website QC** CI job runs the same script on every PR, checks the result and uploads it as the `pages-preview` artifact.

To preview the Pages build locally: `bash scripts/build-pages.sh`, copy `_site/` to `<dir>/PillarPoint.ai/`, serve `<dir>` (for example `npx http-server <dir>`) and open `/PillarPoint.ai/`.

## Deploying on Vercel (optional, later)

GitHub Pages is the current host. To also host the site on Vercel, leave `PAGES_BASE_PATH` unset (the site is then served from `/`), import the repo and set:

- **Root Directory** = `website`
- **Framework Preset** = Next.js
- **Node.js Version** = 22.x

On Vercel, `/app/` does not exist and `SITE_URL` still points to GitHub Pages; update both in `site.ts` if Vercel becomes the main host.

Optionally set Project Settings -> Git -> **Ignored Build Step** to `git diff --quiet HEAD^ HEAD -- .` so commits that do not touch `website/` skip a Vercel build.
