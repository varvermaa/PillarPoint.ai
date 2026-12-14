# PillarPoint.ai

**An offline evaluation platform for customer support agents handling refunds, vouchers and promotions.**

A newer agent passes 92% of cases, up from 72%. Would you release it? In this synthetic benchmark, the new version fixes 22 cases and introduces two critical regressions. Both would pay a customer twice. PillarPoint.ai puts those failures next to the overall score.

![PillarPoint.ai lighthouse checking a flock of AI outputs](website/public/hero.svg)

## Build it yourself

[Start the six-phase Python lab](learn/README.md) to write your own evaluation pipeline. Label 12 cases, build a grader, prepare model inputs, compare two runs, evaluate an AI judge and make a release decision. The lab uses Python 3.10+ with no third-party packages. The website runs independently.

```sh
python3 learn/check.py 1
```

The first check stops at the first unlabeled case. Fill in [your labels](learn/labels.json) as you go.

## Run it

Open the app at **https://varvermaa.github.io/PillarPoint.ai/app/**, or download the repository and open [index.html](index.html) in a modern browser. The project website is at https://varvermaa.github.io/PillarPoint.ai/. Everything the app needs is embedded in that one file. No account, API key, server, third-party packages or network connection is required. The page keeps its working state in memory, so export results before refreshing. Nothing is saved in the browser: no cookies and no local storage.

## Two-minute walkthrough

1. **Evaluations** — Compare the sample agents. Open R04 to see a duplicate $22 refund. Choose **Try another decision**, enter `deny` and select **Create new run**. The earlier run remains available. One other critical failure still blocks the release.
2. **Test cases** — Search for R03. The reference accepts either `voucher:20` or `voucher:25`. A policy check can establish whether an action is allowed. Measuring the effect on retention would require separate evidence.
3. **Judge lab** — Raise the flag threshold from 50 to 70. Inspect the false negatives to see which unsupported promises slip through. Run a blind review before inspecting the answers. Reserve the eight holdout cases for a final check.

## How scoring works

| Check | Evidence | Method |
| --- | --- | --- |
| Financial decision | Store rule, customer request and order facts | Match action and normalized dollar amount against one or more acceptable outputs |
| Regression | The same case ID in both runs | Count earlier passes that fail in the candidate |
| Release decision | Critical flags and test coverage | A critical miss blocks release. With no critical misses, show incomplete coverage, remaining errors or a pass |
| Financial promise | Reply and transaction receipt | Compare a human or model judgment with a separate reference label |

The pass rate uses scored cases. The percentage-point difference includes only cases with decisions from both runs. Missing cases are reported separately. The report covers the selected category, including its passing cases.

The judge flags a reply when its score is at least the threshold. Precision is the fraction of flags that are correct. Recall is the fraction of actual unsupported promises identified. F1 is their harmonic mean. Judge cases with a missing or non-numeric score are listed as missing and excluded from precision, recall and F1.

## Evaluate your own model

Choose **Run evaluation** and **My model**. Start with the 12-case set or use the full benchmark. Copy the generated prompt into a model of your choice with payment tools disabled. Paste the returned JSON or load it from a file. The app scores it locally. Sample decisions and reference answers are excluded from the prompt.

An excerpt of a response looks like this. A real run requires every ID in the selected set.

```json
{"R01":"refund:15","R03":"voucher:20","R04":"deny","R05":"review","P02":"discount:15"}
```

In **Judge lab**, use **Test an AI judge** to edit the rubric and score your model's outputs. Each ID maps to a number from 0 to 100. Use the same judge and rubric for the holdout. Scores are rankings, with no assumption that they are calibrated probabilities. Do not include private data in prompts, outputs or exports.

## Develop

Use Node.js 22 or later to rebuild and run the tests. No installation step is needed.

```sh
node build.mjs
node test.mjs
```

| File | Purpose |
| --- | --- |
| `source/cases.js` | Store rules, synthetic cases, accepted actions, demo outputs and labeled replies |
| `source/core.js` | Graders, input validation, comparison logic, prompt generation and judge metrics |
| `source/ui/*.js` | Interactions, session state, drills, reports and downloads, one file per view (see [source/ui/README.md](source/ui/README.md)) |
| `source/styles/*.css` | Design tokens, shell, shared components and per-view styles |
| `source/template.html`, `source/*.svg` | Page shell and brand mark |
| `build.mjs` | Packages the app as a single portable web page |
| `test.mjs` | Regression tests using the built-in Node test runner |

Edit the files in `source/` and rebuild before committing `index.html`. Any static web host can serve the generated file. A server is optional.

After CI passes on `main`, `.github/workflows/deploy.yml` publishes to GitHub Pages: the website (`website/`) at https://varvermaa.github.io/PillarPoint.ai/ and this app at https://varvermaa.github.io/PillarPoint.ai/app/. Both are assembled by `scripts/build-pages.sh` into `_site/`; run `cd website && npm ci && cd .. && bash scripts/build-pages.sh` to build the same folder locally.

## Contributing

Branch, open a PR, let CI pass and get a CODEOWNERS review. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow.

## Scope

The 50 refund and 50 promotion cases are synthetic, including controlled variations on the same policy boundaries. The judge lab contains 16 development cases and 8 holdout cases. Sample agent outputs and judge scores are hand-authored teaching examples. This project does not execute transactions or call a model provider. It evaluates supplied decisions and scores. Passing this suite cannot establish production reliability or savings.

See [the original 12-case prototype](https://github.com/varvermaa/PillarPoint.ai/tree/8557949e5f95e328c5c341d0d34762aa8d976d55) to compare the first version with the current benchmark.
