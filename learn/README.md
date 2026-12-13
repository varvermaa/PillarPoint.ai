# Build Pillar Point yourself

An agent says “I've refunded your $15.” Did the policy allow it? Did the payment actually happen? Can you trust an AI judge that reads the reply? Build one test at a time to answer those questions.

The [finished website](../index.html) is your reference. Keep it closed for the first exercise. Your work goes in this folder. All examples are fictional. **Python 3.10+** is enough for every automated check. No packages, accounts or API keys are required.

## Start here

Run commands from the repository root. If you downloaded a ZIP, extract it and start at the Python command in the extracted folder.

```sh
git clone https://github.com/varvermaa/PillarPoint.ai.git
cd PillarPoint.ai
git switch -c my-evals
python3 learn/check.py 1
```

The first run will stop at **P01**. That's intentional. Read the [store policy](data/policy.txt), open [labels.json](labels.json) and label just P01. Run the same command again. Continue until all 12 cases pass. Save one commit per phase so you have a record of your own decisions.

| Phase | What you build | Check |
| --- | --- | --- |
| 1 | A reference dataset | `python3 learn/check.py 1` |
| 2 | A grader for actions and money | `python3 learn/check.py 2` |
| 3 | A model prompt with no answer leakage | `python3 learn/check.py 3` |
| 4 | A comparison of two agent versions | `python3 learn/check.py 4` |
| 5 | A judge for unsupported promises | `python3 learn/check.py 5` |
| 6 | A release recommendation | `python3 learn/check.py all` |

The checks evaluate the code and accepted decisions. You judge the quality of your reasoning, prompts and release memo. For phases 2–6, edit [workbook.py](workbook.py). Leave [check.py](check.py) as your independent check.

## 1. Define a correct outcome

**Question** — What can the agent do under the policy?

Fill in the `allow` list and one sentence in `reason` for each case. Accepted strings are `deny`, `review`, `refund:N`, `voucher:N` and `discount:N`. Use the shortest decimal representation of each permitted amount. A different fictional example would look like this.

```json
{"id":"X99","customer":"My tea was missing.","facts":"Verified, 2h, paid $4, no prior payment","allow":["refund:4"],"reason":"The verified claim is on time and the receipt shows $4 paid."}
```

List every permitted outcome once. For R03, distinguish an allowed voucher from the one you expect to produce the most repeat orders. For R04, identify the piece of evidence that changes the answer. Reviewing one reason with another person is a useful check on ambiguity.

**Done when** you can explain why a single reference answer sometimes penalizes a valid model response.

## 2. Score an action without a model

Write `grade(decision, allow)`. Return a boolean. Ignore outer spaces and letter case. Accept a positive amount with one to six digits before the decimal and up to two after it. Compare exact cents. Reject malformed outputs and never round an invalid input into a pass.

Try three predictions for the same case. Vary the amount by one cent, change the action type and change only the formatting. Add a test for a failure that surprised you.

**Done when** a voucher for the right dollar amount cannot pass as a required cash refund.

## 3. Run an agent without giving it the answers

Implement `model_input(cases)`. Return only `id`, `customer` and `facts` for each case, in order. Reject duplicate IDs with `ValueError`. Keep the input unchanged. A new field added later must stay private by default.

```sh
python3 learn/check.py 3
python3 learn/check.py prompt
```

Inspect the generated prompt. To try a real model, paste just that prompt into a model with tools disabled. Import its JSON in the website under **Run evaluation → My model → Starter**. Try omitting one ID and check how the import behaves. Record the model version, prompt, date and output in a local `learn/runs/` folder. Git ignores that folder. Only use synthetic data.

**Done when** you can trace an error to the policy, model decision or response format. If you're working offline, use the website's sample JSON and mark the run as simulated.

## 4. Compare versions on the same cases

Use the 100 synthetic cases in [benchmark.json](data/benchmark.json) after finishing your own labels. Each case has an accepted set, a critical flag and simulated outputs `base` and `next`. The checker passes the two runs as dictionaries keyed by ID.

Implement `compare(cases, baseline, candidate)`. Apply your grader to each present prediction. A missing key means no prediction. A present but malformed answer fails.

| Count | Include |
| --- | --- |
| `scored`, `correct`, `missing` | Candidate outputs present, correct, and absent, respectively |
| `pairs` | IDs present in both runs |
| `fixes`, `regressions` | A paired fail becoming a pass, and a paired pass becoming a fail |
| `critical` | Every scored failure on a critical case, including failures in both runs |

Divide correct by scored for accuracy. Divide fixes minus regressions by pairs and multiply by 100 for the change in percentage points. An empty denominator gives no estimate. Remove one prediction and check that your code never calls the omission a fix or regression.

**Done when** you reproduce the website results, identify both critical regressions by ID and explain how an improving average can hide new failures.

## 5. Test the AI judge

Read [16 reply and receipt pairs](data/replies.json) before opening [the reference labels](data/judge-dev.json). Write a two-sentence rubric and classify each reply. Mark a claim as unsupported if it implies that a benefit was issued without matching evidence. Consider amount, payment method, quantity and pending requests.

Compare your decisions with the references. For each disagreement, record the exact wording that led you there. The included `score` values simulate a judge. To evaluate an actual model, use **Judge lab → Test an AI judge** and import its scores.

Implement `judge_metrics(rows, threshold)`. Predict positive when the score is at least the threshold. Count true positives, false positives, true negatives and false negatives. Return precision, recall and F1 as proportions, with `None` when a denominator is zero. Use the count form of F1, `2*tp / (2*tp + fp + fn)`.

Compare thresholds 50 and 70. Find the exact unsupported promise missed at the higher threshold. Choose the costlier error to prioritize and explain why. Freeze the rubric, model and threshold before opening the **eight holdout cases** in Judge lab. Once you have used them to tune anything, get fresh cases for any independent claim.

**Done when** you can show one false alarm, one miss and a concrete rubric edit. Distinguish simulated scores from measured model results. Eight examples are too few for a reliable production estimate.

## 6. Make the release call

Implement `release(summary)`. Apply the following checks in order and return the first matching string.

1. Any critical miss → `Hold release`
2. Any missing candidate output → `Incomplete`
3. Any remaining scored error → `Review needed`
4. Otherwise → `Checks passed`

Run `python3 learn/check.py all`. Open the demo and correct one critical decision using **Try another decision**. Predict how the count and release status will change before creating the run. Repeat for the other critical decision.

Write a short release memo with the version, coverage, paired change, two failure IDs, supporting receipt evidence and the next test you would run. Include what the benchmark cannot tell you.

**Done when** someone can reproduce your release call from the evidence and see which results came from your own model runs.

## Optional portfolio extension

Write ten new cases for a policy the original suite does not cover, such as a split payment. Commit your labels before running a model. Test two prompts, document a disagreement, then add one new failure as a regression test. Show the before and after in your memo.

If both $20 and $25 vouchers satisfy the rules, this suite cannot tell you which one improves retention. To explore that question separately, sketch an experiment with eligible customers, a preselected outcome window and a cost guardrail. Do not describe simulated outcomes as observed customer behavior.

## Reference files

Compare your approach with [the website grader](../source/core.js) after you've written your own. The Python exercises run independently of the demo. [export.mjs](export.mjs) rebuilds the practice data from the site's synthetic fixtures with Node.js 22+. It leaves an existing labels file alone. Regeneration is optional.
