# PillarPoint.ai marketing site

Marketing site for PillarPoint.ai (AI evals). It lives in its own folder, separate from the Python backend (`app/`, `tests/`, `evals/`), so many people can work on it in parallel.

## Stack

- **Next.js (App Router)** + **TypeScript**
- **Tailwind CSS v4**: design tokens (colors, spacing, type) are defined once in `src/app/globals.css` under `@theme`
- **Static export** (`output: "export"`): `npm run build` writes plain HTML/CSS/JS to `out/`
- **Vercel** hosts it (preview per PR, production on merge to `main`)

## Folder map

```
pillar-point-ai/
  src/
    app/
      layout.tsx           # <html> shell, fonts, site-wide metadata (SEO)
      page.tsx             # home page: composes the section components in order
      globals.css          # Tailwind import + design tokens (@theme)
      robots.ts            # generates /robots.txt
      sitemap.ts           # generates /sitemap.xml
      icon.svg             # favicon
    components/            # one file per page section (Hero, Features, ...)
    content/site.ts        # ALL page copy (headlines, text, links)
  public/hero.svg          # static assets, served from /
  scripts/check-site.mjs   # custom checks on out/: SEO, links, page weight
  package.json, .nvmrc     # npm scripts, Node 22
  (configs)                # next, tsconfig, eslint, prettier, pa11y, lighthouserc
```

## Run locally

```bash
cd pillar-point-ai
nvm use              # Node 22 from .nvmrc
npm ci
npm run dev          # http://localhost:3000 (hot reload)
```

To preview the production build: `npm run build && npm run serve` (http://127.0.0.1:4173).

## Quality checks

| Check | Tool | Command |
|---|---|---|
| Types | TypeScript (`tsc`) | `npm run typecheck` |
| Code rules | ESLint | `npm run lint` |
| Formatting | Prettier | `npm run format:check` |
| Production build / static export | `next build` | `npm run build` |
| SEO, broken links, page weight | `scripts/check-site.mjs` (needs `out/`) | `npm run check:site` |
| Accessibility (WCAG 2 AA) | pa11y-ci | `npm run a11y` |
| Budgets: perf 0.9, a11y 0.95, best practices 0.9, SEO 0.95 | Lighthouse CI | `npm run lighthouse` |
| **Everything above except a11y + Lighthouse** | | **`npm run qc`** |
| Everything | | `npm run qc:full` |

`a11y` and `lighthouse` each start their own local server. Lighthouse reports are written to `.lighthouseci/`.

## CI vs CD

- **CI (continuous integration) = "is this change safe?"** GitHub Actions (`.github/workflows/website-ci.yml`) runs on every PR and push to `main` that touches `pillar-point-ai/`. Job `qc` runs `npm run qc` and saves `out/`; job `a11y-and-performance` reuses that `out/` to run pa11y and Lighthouse. A red check means fix before merge.
- **CD (continuous deployment) = "ship it."** Vercel's GitHub integration (not GitHub Actions) builds the site: every PR gets a **preview URL** posted on the PR, and every merge to `main` deploys **production**.

```mermaid
flowchart LR
  A[Open PR] --> B[GitHub Actions: Website CI<br/>qc, a11y, Lighthouse]
  A --> C[Vercel: preview deployment<br/>URL posted on PR]
  B --> D[Review + CODEOWNERS approval]
  C --> D
  D --> E[Merge to main]
  E --> F[Vercel: production deployment]
```

### One-time Vercel setup

1. In Vercel, **Add New Project** and import this repo (or `varvermaa/PillarPoint.ai` if the site has moved there).
2. **Root Directory** = `pillar-point-ai`; **Framework Preset** = Next.js; **Node.js Version** = 22.x (Project Settings -> General). Build/output defaults are fine.
3. Optional: Project Settings -> Git -> **Ignored Build Step**, custom command `git diff --quiet HEAD^ HEAD -- .` so commits that do not touch `pillar-point-ai/` skip a Vercel build.
4. In GitHub: Settings -> Branches -> branch protection for `main` -> **require status check "Website CI / qc"** (and require review from Code Owners).

## Working in parallel

| Area | Files | Owner (see `.github/CODEOWNERS`) |
|---|---|---|
| UI | `src/components/` | UI |
| Copy / marketing | `src/content/site.ts` | content |
| Design tokens | `src/app/globals.css` | design |
| Assets | `public/` | design |
| Platform | configs, `scripts/`, `.github/` | platform |

Conventions:
- **One section component per PR.** Each page section is its own file in `src/components/`.
- **Copy changes only in `src/content/site.ts`.** Components read text from there; never hard-code copy in JSX.
- **New colors/spacing only as tokens** in `globals.css` `@theme`; use the generated Tailwind classes, no arbitrary hex values.
- **Keep PRs small**, include desktop + mobile screenshots and the Vercel preview link.
- CODEOWNERS are auto-requested for review; run `npm run qc` before pushing.

Note: the contact email in `src/content/site.ts` is a **placeholder**; replace it before launch.

## Moving to its own repo

If the site moves to https://github.com/varvermaa/PillarPoint.ai: copy this folder's contents to that repo's root, move `website-ci.yml` into its `.github/workflows/`, drop the `defaults.run.working-directory` and `paths` lines, and change `pillar-point-ai/...` paths in the workflow to repo-root paths. In Vercel, set **Root Directory** to `/` (repo root).
