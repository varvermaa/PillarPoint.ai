# Contributing

How we ship changes safely when several people work on the repo at once.

## CI vs CD in plain English

- **CI (Continuous Integration):** every pull request and every push to `main` is automatically tested and built. A red check means "do not merge". Defined in `.github/workflows/ci.yml`.
- **CD (Continuous Deployment):** once CI passes on `main`, the website (at `/`) and the eval app (at `/app/`) are published to GitHub Pages automatically, with no manual step. Defined in `.github/workflows/deploy.yml`; both CI and CD build the Pages folder with `scripts/build-pages.sh`.

## Branches

Never push directly to `main`. Create a branch named by intent:

| Prefix | Use for | Example |
| --- | --- | --- |
| `feat/` | New features | `feat/judge-holdout-report` |
| `fix/` | Bug fixes | `fix/refund-grader-rounding` |
| `docs/` | Docs only | `docs/lab-setup` |
| `ci/` | Workflows, tooling, repo config | `ci/cache-node` |

Keep PRs small: one concern per PR, ideally a few hundred lines or less. Small PRs review faster and conflict less.

## The flow

1. Branch from the latest `main`.
2. Commit with conventional subjects (`feat: ...`, `fix: ...`, `docs: ...`, `ci: ...`).
3. Open a PR. Fill in the template.
4. CI runs these checks:
   - **App tests and build** (`app`): `node test.mjs` and a check that `index.html` matches `source/`
   - **Python lab sanity checks** (`lab`): Python files compile, JSON data files parse
   - **Website QC** (`website`): quality checks and build of the Next.js site in `website/`, then the full GitHub Pages build (`scripts/build-pages.sh`), checked and uploaded as the `pages-preview` artifact (kept 7 days) so reviewers can download the exact site
5. CODEOWNERS (see `.github/CODEOWNERS`) are requested for review automatically.
6. When checks are green and approved: **squash merge**.
7. CI runs again on `main`; when it passes, deploy runs automatically.

If you changed anything in `source/`, run `node build.mjs` and commit the rebuilt `index.html`, or the app check fails.

```mermaid
flowchart LR
    A[Branch from main] --> B[Open PR]
    B --> C{CI checks<br/>app, lab, website}
    C -- red --> D[Fix and push] --> C
    C -- green --> E[CODEOWNERS review]
    E -- changes requested --> D
    E -- approved --> F[Squash merge to main]
    F --> G{CI on main}
    G -- green --> H[Deploy to GitHub Pages]
    G -- red --> I[No deploy; fix forward]
```

## When your PR is behind `main` or has conflicts

Someone merged first; that is normal. Bring your branch up to date, then push. CI reruns on the new commit.

```sh
git fetch origin
git rebase origin/main          # or: git merge origin/main
# resolve conflicts, then: git add <files> && git rebase --continue
git push --force-with-lease     # after a rebase; a plain push is enough after a merge
```

If `index.html` conflicts, do not hand-merge it: resolve `source/`, then run `node build.mjs` and commit the result.

## Recommended branch protection for `main`

Settings -> Branches (or Rules -> Rulesets) -> add a rule for `main`:

- Require a pull request before merging
- Require review from Code Owners
- Require status checks to pass: `App tests and build`, `Python lab sanity checks`, `Website QC`
- Require branches to be up to date before merging
- Block force pushes (and deletions)
- Allow squash merging only (Settings -> General -> Pull Requests)
