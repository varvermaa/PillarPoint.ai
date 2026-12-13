# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue, discussion, or pull request for a
security problem.

Report it privately through GitHub:

1. Go to the repository's **Security** tab.
2. Click **Report a vulnerability** (GitHub private vulnerability reporting).
3. Describe the issue, how to reproduce it, and the impact you expect.

Only the maintainers can see the report. We aim to acknowledge it within
5 business days and will keep you updated in the advisory thread until it is
fixed and, if appropriate, disclosed.

If you accidentally find a **leaked credential** (API key, token) in this
repository or its history, report it the same way and do not use it.

## Supported versions

Only the `main` branch (and the site deployed from it) is supported. Fixes are
made on `main`; there are no maintained release branches.

## Scope

In scope:

- The offline eval app (`index.html`, `source/`, `build.mjs`)
- The Python lab (`learn/`)
- The website (`website/`) and its production dependencies
- GitHub Actions workflows in `.github/workflows/`
- Secrets or credentials committed to the repository

Out of scope:

- Vulnerabilities in third-party services (GitHub, model providers) — report
  those to the vendor
- Issues only in dev-only tooling that do not affect what is built or deployed
- Social engineering, denial of service, or findings that require a
  compromised maintainer account

## How we prevent issues

- `Security` workflow: gitleaks secret scan, CodeQL (JavaScript/TypeScript and
  Python), and `npm audit` on production dependencies
- Dependabot for dependency and GitHub Actions updates
- Secrets handling guidance: [docs/security/secrets.md](docs/security/secrets.md)
