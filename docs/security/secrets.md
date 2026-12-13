# Handling secrets (API keys) — guide for AI engineers

Running evals against real model APIs means real keys with real spend. Follow
these rules.

## Local development

- `cp .env.example .env` and put your keys in `.env`.
- `.env` and `.env.*` are git-ignored (only `.env.example` is tracked). Check
  with `git status` before committing — `.env` must never appear.
- Use your **own** personal/dev keys with a spending limit, not shared
  production keys.
- Load keys from the environment in code (`os.environ["OPENAI_API_KEY"]`,
  `process.env.ANTHROPIC_API_KEY`). Never hard-code them, not even "temporarily".

## CI: repository secrets vs environment secrets

| | Repository secrets | Environment secrets |
|---|---|---|
| Where | Settings → Secrets and variables → Actions | Settings → Environments → *name* → secrets |
| Available to | Any workflow job in the repo (not to PRs from forks) | Only jobs that declare `environment: <name>` |
| Protection | None beyond repo write access | Required reviewers, wait timer, branch restrictions |
| Use for | Low-risk, low-spend keys (e.g. a capped eval key) | Production / high-spend keys |

For production keys, create an environment (e.g. `production`) with
**required reviewers** and restrict it to `main`. A job then pauses until a
reviewer approves:

```yaml
jobs:
  eval:
    environment: production
    steps:
      - run: python learn/your_eval_script.py # placeholder
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

Pass secrets via `env:` on the step that needs them only; never `echo` them or
write them into artifacts or logs.

## Never paste keys into

- Prompts to AI assistants, eval datasets, or prompt logs/traces
- Issues, PR descriptions, review comments, commit messages
- Screenshots, notebooks with saved output, chat

## If a key leaks

1. **Revoke/rotate it immediately** at the provider. Deleting the commit is
   not enough — assume it is already copied.
2. Replace it in your `.env` and in GitHub secrets.
3. Check the provider's usage dashboard for unexpected spend.
4. Report it privately (see [SECURITY.md](../../SECURITY.md)).

## Guardrails in this repo

- **Push protection** (GitHub secret scanning) blocks pushes containing
  known key formats. If it blocks you, remove the secret — don't bypass it
  unless it is a confirmed false positive.
- The **Security** workflow runs gitleaks on every PR's commits and on the full
  history weekly. Run it locally before pushing:
  `gitleaks git --redact -v .` (install: `brew install gitleaks`).
