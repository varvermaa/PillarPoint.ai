# Copilot instructions

The full instructions for AI coding agents live in [AGENTS.md](../AGENTS.md) at the repo root. Read it before making changes. The top rules:

1. **Never hand-edit `index.html`.** It is generated: edit `source/`, run `node build.mjs`, and commit both. On a conflict, resolve `source/` and rebuild.
2. **Verify before you finish.** App: `node test.mjs`. Lab: `python3 -m unittest discover -s learn -p "test_*.py"`. Website: `cd website && npm ci && npm run qc`.
3. **Never rename CI jobs** (`App tests and build`, `Python lab sanity checks`, `Website QC`); the `main` ruleset requires those exact names. Bump `upload-pages-artifact` and `deploy-pages` together.
4. **No new runtime dependencies** in the eval app or the Python lab without discussion; they are dependency-free by design. No secrets, `.env` files or real customer data; all cases are synthetic.
5. **One area per PR** (app, lab, website or CI), conventional commit subjects, no reformatting of unrelated files, no invented product claims or stats on the website.
