# PillarPoint.ai landing page

Marketing landing page for PillarPoint.ai, the offline evaluation platform for customer-support agents in this repository. It is a self-contained subproject: the eval app (`source/` -> `index.html`) and the Python lab (`learn/`) at the repo root do not depend on it, and it does not depend on them.

## Stack

- **Next.js 16 (App Router)** + **TypeScript**
- **Tailwind CSS v4**: design tokens (colors, spacing, type) are defined once in `src/app/globals.css` under `@theme`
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
    components/            # one file per page section (Hero, Features, ...)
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
- Describe only what the product does today (see the root `README.md`). Do not add stats, customers, pricing or features that do not exist.
- The "Open the eval app" link currently points to the repo's **Run it** section. Replace it with the deployed app URL once hosting is decided (see the TODO in `site.ts`).
- `CONTACT_EMAIL` is a **placeholder**; replace it before launch.

## Conventions

- One section component per file in `src/components/`.
- New colors and spacing only as tokens in `globals.css` `@theme`; use the generated Tailwind classes, not arbitrary hex values.
- Keep PRs small and include desktop and mobile screenshots.

## Deploying on Vercel

The site is not deployed by `.github/workflows/deploy.yml` (that publishes the eval app to GitHub Pages). To host it on Vercel, import the repo and set:

- **Root Directory** = `website`
- **Framework Preset** = Next.js
- **Node.js Version** = 22.x

Optionally set Project Settings -> Git -> **Ignored Build Step** to `git diff --quiet HEAD^ HEAD -- .` so commits that do not touch `website/` skip a Vercel build.
