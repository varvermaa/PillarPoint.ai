# Eval regression gate

CI scores the proposed support agent against the released one with PillarPoint's own engine (`source/core.js`). A PR that makes the agent worse cannot merge.

| File | What it is |
| --- | --- |
| `runs/baseline.json` | Decisions of the currently released agent. All 100 case IDs. |
| `runs/candidate.json` | Decisions of the agent in your PR. All 100 case IDs. |
| `gate.config.json` | Thresholds, explained below. |

Both runs use the same JSON format as the app's **My model** flow: `{"R01":"refund:15","R04":"deny","R05":"review",...}`.

> Never put real customer data, prompts with secrets, API keys or production logs in `runs/`. The cases are fictional; the runs should contain only case IDs and decisions.

## 1. Produce `candidate.json` from your model

1. Open the app, choose **Run evaluation** → **My model**, and select the **full benchmark** (the gate needs all 100 IDs).
2. Copy the generated prompt into your changed agent (new prompt or model) with payment tools disabled.
3. Save the returned JSON as `evals/runs/candidate.json`.

To script this instead, see the Python lab in [`learn/`](../learn/README.md). It walks through building model inputs and comparing two runs.

## 2. Run the gate locally

```sh
node --test scripts/eval-gate.test.mjs   # the gate's own tests
node scripts/eval-gate.mjs               # baseline vs candidate
node scripts/eval-gate.mjs --candidate my-run.json --baseline evals/runs/baseline.json --config evals/gate.config.json
```

It prints pass rate (baseline → candidate), paired delta, fixes, regressions, critical failures, missing cases and the gate decision. Exit code 0 means merge allowed and 1 means blocked. In CI the same table, plus the regressed case IDs, is written to the job summary.

## 3. What blocks a merge

The **Eval regression gate** check fails when any of these is true:

| Rule | Source |
| --- | --- |
| The candidate fails a critical case. The engine reports this as **Hold release**. | engine |
| `critical failures > maxCriticalFailures` (0) | config |
| `regressions > maxRegressions` (0). A regression is a case the baseline passed and the candidate fails. | config |
| `pass rate < minPassRate` (90%) | config |
| Any case is missing when `requireFullCoverage` is `true` | config |
| A run is invalid: unknown ID, malformed decision, missing ID or bad JSON | validate() |

An engine result of **Review needed** (some non-critical cases still fail) does not block the merge if every threshold holds.

`gate.config.json`:

| Key | Meaning |
| --- | --- |
| `minPassRate` | Minimum candidate pass rate in percent. |
| `maxRegressions` | Maximum number of baseline passes that may fail in the candidate. |
| `maxCriticalFailures` | Maximum number of failed critical cases. Keep this at 0. |
| `requireFullCoverage` | Require a decision for every case. |

Do not loosen thresholds in the same PR that needs them loosened. Ask for review first.

## 4. Promote the candidate after release

When the candidate agent ships, open a **separate** PR that only copies the file:

```sh
cp evals/runs/candidate.json evals/runs/baseline.json
```

From then on, regressions are measured against the new release. Do not promote in the PR that changes the agent. Otherwise that PR would compare the candidate with itself.
