# AGENTS.md

Instructions for AI coding agents (Claude Code, Copilot, Cursor, others) and a fast onboarding for humans. This is the single source of truth for how to work in this repo. `CLAUDE.md` and `.github/copilot-instructions.md` point here.

Several engineers and agents work in parallel on branches. Keep changes small, scoped and verified.

## Project map

| Area | Path | What it is | Runtime deps |
| --- | --- | --- | --- |
| Eval app | `source/` -> `build.mjs` -> `index.html` | Offline evaluation platform, shipped as one self-contained HTML file. Deployed to GitHub Pages. | None (Node 22+ to build/test) |
| App tests | `test.mjs` | Regression tests, built-in `node:test` | None |
| Python lab | `learn/` | Six-phase "build it yourself" lab: `check.py` (checker), `workbook.py` (learner code), `labels.json`, `data/` | None (Python 3.10+) |
| Website | `website/` | Next.js 16 static marketing site, self-contained. See `website/README.md`. | npm, `package-lock.json` |
| CI/CD | `.github/workflows/` | `ci.yml` (jobs `app`, `lab`, `website`), `deploy.yml` (Pages after CI on `main`), `labels.yml` | GitHub Actions |
| Repo config | `.github/` | `CODEOWNERS`, `dependabot.yml`, PR template, issue templates, `labels.yml` | - |

Key files in `source/`: `cases.js` (synthetic cases, accepted actions), `core.js` (graders, comparison, judge metrics), `app.js` (UI and state), `template.html` / `style.css` / `*.svg` (layout and art).

## Setup and verify

Run from the repo root unless stated. Requirements: Node.js 22+, Python 3.10+.

| Area | Command | Passes when |
| --- | --- | --- |
| App | `node test.mjs` | All tests pass |
| App | `node build.mjs` | Rebuilds `index.html`; `git diff index.html` shows only changes you expect |
| App (CI parity) | `node build.mjs _ci_build && cmp index.html _ci_build/index.html && rm -rf _ci_build` | No output from `cmp` |
| Lab | `python3 -m unittest discover -s learn -p "test_*.py"` | `OK` |
| Lab | `python3 -m py_compile learn/*.py` | No output |
| Lab | `python3 learn/check.py <phase>` (`1`-`6`, `all`, `prompt`) | Checks a learner's progress. On a fresh checkout phase 1 exits 1 at P01 by design (labels are blank). Do not "fix" that by filling in `labels.json`. |
| Website | `cd website && npm ci && npm run qc` | Ends with `PASS check:site` (typecheck, lint, prettier, build, site checks) |
| Website (full) | `cd website && npm run qc:full` | Adds pa11y and Lighthouse; needs a local Chrome |

## Definition of done

- **App (`source/`, `build.mjs`, `test.mjs`):** `node test.mjs` passes; `node build.mjs` run and the regenerated `index.html` committed in the same PR; new grading or scoring behavior has a test in `test.mjs`.
- **Lab (`learn/`):** unittest passes; `py_compile` clean; every JSON file parses (`python3 -m json.tool <file>`); still standard library only; `learn/README.md` updated if a phase's contract changed.
- **Website (`website/`):** `npm run qc` passes; copy changed only in `src/content/site.ts`; desktop and mobile screenshots in the PR.
- **CI (`.github/`):** YAML parses; job names unchanged; action upgrades that depend on each other move together; explain the change and its blast radius in the PR.
- **Every PR:** PR template filled in, all three required checks green, CODEOWNERS review.

## Branches and commits

- Branch from the latest `main`. Prefixes: `feat/`, `fix/`, `docs/`, `ci/` (for example `fix/refund-grader-rounding`).
- Conventional commit subjects: `feat: ...`, `fix: ...`, `docs: ...`, `ci: ...`, `chore: ...`, `test: ...`.
- One concern per PR, ideally a few hundred lines or less. PRs are squash merged.
- Behind `main` or conflicting: `git fetch origin && git rebase origin/main`, resolve, then `git push --force-with-lease`.

## Gotchas (learned the hard way)

- **`index.html` is generated.** Edit `source/`, then run `node build.mjs`. Never hand-edit `index.html`. On a merge conflict in `index.html`, resolve `source/` and rebuild; never hand-merge it. CI fails if it is stale.
- **Workflow file conflicts: keep the whole file.** Resolve hunk by hunk and re-read the full result. A bad resolution once replaced `ci.yml` with only the conflict hunk.
- **GitHub Actions upgrades move together.** `actions/upload-pages-artifact` and `actions/deploy-pages` must be bumped in the same PR; bumping one alone broke the deploy. Dependabot groups all action bumps for this reason.
- **CI job names are load-bearing.** The `main` ruleset requires checks named exactly `App tests and build`, `Python lab sanity checks` and `Website QC`. Renaming a job (its `name:`) blocks every merge.
- **`learn/check.py 1` failing on a clean checkout is expected.** It is the learner's first exercise.

## Never

- Push to `main` or force-push a shared branch. Work through a PR.
- Commit secrets, API keys, `.env` files or real customer data. All cases and fixtures are synthetic.
- Hand-edit or hand-merge the generated `index.html`.
- Rename CI jobs or change the required check names.
- Invent product claims, stats, customers, pricing or features on the website or in the README. Describe only what the product does today.
- Add runtime dependencies to the eval app or the Python lab without discussion first. They are dependency-free by design (single HTML file; standard-library Python).
- Edit `learn/check.py` to make a learner's check pass. It is the independent check.
- Bump `upload-pages-artifact` without `deploy-pages` (or the reverse).

## Working in parallel without conflicts

- **One area per PR:** app, lab, website or CI. Cross-area changes get separate PRs unless they truly must land together.
- **Do not reformat or reorder unrelated files.** No drive-by formatting, import sorting or whitespace fixes outside your change.
- **Prefer adding new files to editing hot shared files** (`README.md`, `CONTRIBUTING.md`, `ci.yml`, `deploy.yml`, `source/cases.js`). If you must edit one, keep the diff minimal and rebase often.
- **Check open PRs first** (`gh pr list`) and avoid touching files another open PR is changing.
- **Commit the regenerated `index.html` with its `source/` change**, in the same commit, so rebases stay mechanical.
- **Keep generated and local output out of git:** `_ci_build/`, `_site/`, `website/out/`, `website/.next/`, `learn/runs/`.
