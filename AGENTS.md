# AGENTS.md

Instructions for AI coding agents (Claude Code, Copilot, Cursor, others) and a fast onboarding for humans. This is the single source of truth for how to work in this repo. `CLAUDE.md` and `.github/copilot-instructions.md` point here.

Several engineers and agents work in parallel on branches. Keep changes small, scoped and verified.

**This file is a living document.** The product and this repo evolve as the owner learns AI engineering. When a mistake, a better practice or a new convention is discovered, add it here (usually to *Gotchas*) in the same PR or a follow-up `docs:` PR.

## Working with the owner: build mode and tutor mode

The owner is a data scientist learning AI engineering on this product. Every change should leave them understanding more, not less.

Pitch explanations accordingly. Statistics, metrics and evaluation ideas (precision and recall, thresholds, regressions, holdout sets) are home ground, so don't over-explain them. The new ground is software and AI engineering: web frameworks, CI/CD, git workflows, security, deployment and agent tooling. Explain those in plain English, and where it helps, connect them to a data-science idea the owner already knows (for example, "a required CI check is a pre-registered acceptance test for every merge").

- **Build mode (default for product work).** Agents implement features fully through the team workflow below. In the PR description and the final summary, explain in plain English: what changed, why, and the one or two new concepts involved (for example "a ruleset", "a static export", "a regression gate"). Prefer short tables and bullets over long prose.
- **Tutor mode (when the owner says "teach me", "I'll write it", or works in `learn/`).** Do not generate the solution. Give a short skeleton (about 10 lines) with clear `TODO` comments, explain what each line does (types, decorators, framework features), let the owner fill in the logic, then review their attempt line by line. Write the full implementation only when explicitly told "write the full code".
- **Explain before acting on anything hard to reverse** (deleting, force-pushing, changing repo Settings) and let the owner confirm.
- **Flag data quality and correctness problems loudly**, never bury them. Report test and CI results honestly, including failures.

## SWE team onboarding for the sample audit workspace

Start in the PillarPoint.ai checkout. The sibling `aws-ai-agent` repo contains the FastAPI learning project. Read the owner decisions in [the product package](docs/product/README.md), then [the product brief](docs/product/BRIEF.md) and [the screen spec](docs/product/DESIGN_SPEC.md). The current milestone is a navigable audit workspace with labeled sample data, the public landing page, and a Python pseudocode map. The existing run evaluator, case library and judge calibration still work locally. The Phase 7 simulator is paused.

| Role and branch | Owns | First acceptance check |
| --- | --- | --- |
| App engineer on `feat/ui-foundation` | `source/`, app build, generated HTML and app tests | Open the built app offline. Follow the refund finding for conversation #48213 from Findings to its evidence. Confirm the order shows $15 paid and the ledger shows $20 refunded. Test the case library, run comparison and judge calibration. |
| Website engineer on `feat/site-v3` | `website/` and its Pages smoke check | Preview the static export under `/PillarPoint.ai/` at 390 and 1440 pixels. Follow “Open the app” to `/PillarPoint.ai/app/`. Review the illustrative labels and visible owner placeholders. |
| Audit engineer on `feat/audit-contracts` | `audit/` example contracts, pseudocode and pipeline map | Trace #48213 from transcript to finding. Amounts use integer cents. The owner writes R-07 and the Right check in tutor mode. |
| SWE manager and moderator | Shared interfaces, sample consistency and integration | Rebuild from source, compare sidebar and group totals, exercise all seven routes, run the combined checks and report the tested commit IDs. |
| Owner | Product decisions, tutor exercises and release | Review the local feature branches, push from VS Code, open PRs and merge one at a time after checks pass. |

### First local run

1. At the repo root, run `node --version` (22+) and `python3 --version` (3.10+). On the app branch, run `node build.mjs` and `node test.mjs`. Open the generated `index.html` in a browser.
2. On the website branch, run `npm ci` and `npm run qc` from `website/`. From the repo root, run `PAGES_BASE_PATH=/PillarPoint.ai bash scripts/build-pages.sh` to build the combined site. See the setup table below for the full checks.
3. On the audit branch, read `audit/README.md` beside the four JSON examples in `audit/contracts/`. The next engineering slice adds contract validation. The owner then implements R-07 and Right, followed by Real, Stuck, extraction, statistics and connectors in separate changes.

Keep sample counts and customer data distinguishable in the UI, downloads and public copy. Refer questions about booking, sign-in, SOC 2, prices and vendor importer support to the owner when they affect a release. Include the branch, checks run, a reproducible example and any open decision in each handoff.

## Default feature workflow

Models: the SWE manager runs on Claude Opus with high reasoning effort; SWE agents run on Claude Sonnet with medium effort.

1. **SWE manager** (one agent) reads the code, writes a short plan, splits the work into parallel tasks with clear file ownership and a shared contract (names, tokens, function signatures), and lists questions only the owner can answer.
2. **SWE agents** (one per task) each work in their own branch, ideally a separate git worktree, commit only, and report `NEEDS OWNER:` items instead of guessing. A foundation task that unblocks the others merges first.
3. **Moderator** (the main session) routes questions, makes clear-cut calls, escalates product decisions, checks the branches for conflicts and runs the combined checks.
4. **PRs** are merged one at a time; use *Update branch* when behind `main`. Required checks gate the merge; **Deploy** publishes after CI passes on `main`. The manager reviews the integrated result and the live site is checked.

## Code style

- **Simple and readable over clever.** Linear, top-to-bottom functions with descriptive names. Avoid custom classes, inheritance, deep abstraction layers and "frameworks inside the app" unless there is a clear need. Prefer plain objects, arrays and functions (JS) and plain dicts, lists and functions (Python).
- **Comment the why, not the what.** One short comment above non-obvious logic.
- **Python tooling:** the lab is standard-library only and runs with `python3`. If a Python tool is ever needed for development, use `uv` (`uv run`, `uv add`); never `pip`, `poetry` or `conda`.
- **JavaScript tooling:** the eval app needs only Node 22+. The website uses `npm` with the committed `package-lock.json` (`npm ci`).

## Project map

| Area | Path | What it is | Runtime deps |
| --- | --- | --- | --- |
| Eval app | `source/` -> `build.mjs` -> `index.html` | Offline evaluation platform, shipped as one self-contained HTML file. Deployed to GitHub Pages. | None (Node 22+ to build/test) |
| App tests | `test.mjs` | Regression tests, built-in `node:test` | None |
| Python lab | `learn/` | Six-phase "build it yourself" lab: `check.py` (checker), `workbook.py` (learner code), `labels.json`, `data/` | None (Python 3.10+) |
| Website | `website/` | Next.js 16 static marketing site, self-contained. See `website/README.md`. | npm, `package-lock.json` |
| CI/CD | `.github/workflows/` | `ci.yml` (jobs `app`, `lab`, `website`), `eval-gate.yml` (eval regression gate), `security.yml` (secret scan, CodeQL, dependency audit), `deploy.yml` (Pages after CI on `main`), `labels.yml` | GitHub Actions |
| Eval gate | `evals/`, `scripts/eval-gate.mjs` | Scores `evals/runs/candidate.json` against `baseline.json`; blocks below 90% or on any critical regression. See `evals/README.md`. | None |
| Product brief | `docs/product/` | **Product and design source of truth.** `BRIEF.md` (what to build, phases, guarantees), `DESIGN_SPEC.md` (tokens, components, screens), `design/preview/*.html` (approved screens; open in a browser). `design/source/` is reference only, never shipped. | - |
| Audit engine | `audit/` | Pseudocode map for V1; nothing runs yet. `README.md` (pipeline, build order), `contracts/` (example JSON per contract), `pseudocode/` (one stub file per step). | None (standard library) |
| Repo config | `.github/` | `CODEOWNERS`, `dependabot.yml`, PR template, issue templates, `labels.yml` | - |

Key files in `source/`: `cases.js` (synthetic cases, accepted actions), `core.js` (graders, comparison, judge metrics), `ui/*.js` (UI and state, one file per view; the contract is in `source/ui/README.md`), `styles/*.css` (tokens, shell, components, views), `template.html` / `*.svg` (page shell and mark).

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
| Eval gate | `node --test scripts/eval-gate.test.mjs && node scripts/eval-gate.mjs` | Tests pass and the gate prints `PASS` |
| Live site (CI parity) | `cd website && npm ci && cd .. && bash scripts/build-pages.sh` | Builds `_site/` exactly as Deploy does (website at `/`, eval app at `/app/`) |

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
- **A green CI does not prove the deploy works.** `deploy-pages` only runs after merge. `scripts/build-pages.sh` is shared by CI and Deploy so PRs at least build the exact site; still watch the **Deploy** run after each merge.
- **Required checks must run on every PR.** A path-filtered workflow never reports on PRs outside its paths, so making it required blocks those PRs forever. That is why the eval gate has no path filter.
- **GitHub Pages serves this project under `/PillarPoint.ai/`.** Website links and assets need the base path (`PAGES_BASE_PATH`); the eval app lives at `/app/`.
- **Code owners cannot approve their own PRs.** With a single maintainer, "Require review from Code Owners" would block every merge; enable it once a second reviewer joins.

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
