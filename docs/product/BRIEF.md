# PillarPoint.ai: brief for the SWE team (v4)

Paste into Claude Code from the repo root. You are the **SWE manager**. Follow `AGENTS.md` (team workflow, Definition of done, Never list, build-mode explanations). This replaces all earlier briefs. Design details are in `DESIGN_SPEC.md`.

## 1. The product

**An independent audit layer for AI support agents** (Intercom Fin, Decagon, Sierra, in-house). Chat only for now. B2B SaaS.

For every conversation an AI agent handles, PillarPoint answers three questions:

| Check | Question | Compared against |
|---|---|---|
| **Right** | Correct resolution and amount under the company's rules? | Rules + facts (order system) |
| **Real** | Did the promised refund, credit or transfer actually happen? | Ledger / help desk records |
| **Stuck** | Did the customer stay resolved? | Contact history (recontact within 72h / 7d, any channel) |

**Two modes, one engine:**
1. **Pre-release:** build test cases from facts per issue type, run them in the vendor's own simulator, import the transcripts, grade them.
2. **Production audit (the business):** read conversations from the help desk, pull facts from systems of record, grade every contact automatically.

**Why we win:** vendors grade their own work, and generic QA grades transcripts. We grade against the customer's **data** and **rules**, the same way for every vendor, with evidence for every finding.

## 2. Independence = product requirements, not marketing

- No AI agent features, ever. No vendor rev-share or referral code paths.
- **Money verdicts are decided only by deterministic rules.** An LLM never decides a money finding.
- Rules are **versioned and locked per audit period**; changes apply going forward only.
- Every finding stores: the quote, the facts used (with their source system), the rule ID + version, the **method** (`rule` | `judge` | `estimate`), and the model + prompt version. Same input → same verdict.
- Extraction uses a **different model family** from the audited vendor's agent (configurable per workspace).
- Pricing code never depends on findings.

## 3. Evaluation layers

| Layer | Role | Decides a verdict? |
|---|---|---|
| 0. Extraction (LLM) | Pull claims: resolution, amount, payment method, status (done/pending/failed), transfer claim, restated facts | **No** |
| 1. Rule (deterministic) | Claims vs. facts vs. rules → pass / fail / not-evaluable | **Yes. The only verdict layer for Verified contacts.** |
| 2. Judge (LLM) | Only where no structured fact exists (how-to, policy explanations) | Yes, Standard tier only; shown as `judge` |
| 3. Estimate (statistical) | Human-label sampling, judge calibration, CIs on $ totals, drift by vendor × issue type, significance tests for vendor comparisons | Population-level only |

**Order of authority:** rule beats judge. A conflict between them goes to human review. If the judge's agreement with human labels falls below its threshold, its findings are automatically downgraded to "advisory."

## 4. Tiers (drives pricing and depth)

| | Standard (every contact) | Verified (money contacts) |
|---|---|---|
| Trigger | Default | **Objective only:** a linked ledger money event, or an extracted money claim. The trigger is stored and shown. Customer tag mapping as fallback. |
| Extraction | 1 pass, small model | 2 passes (small + stronger model); disagreement goes to a human |
| Verdict | Rules where facts exist, otherwise judge | Rules only |
| Human review | Judge calibration sample | 2% of contacts + every critical finding |
| Precision target | ≥ 90% | ≥ 95% |

Contacts with no fact source are marked **`not-evaluable: no fact source`**, never guessed.

## 5. Data contracts (foundation PR; everything builds on these)

1. **`pillarpoint.evalset/1`:** issue types, typed facts (`money | number | boolean | enum | text | date`), **each fact with `source`** (`manual | order_system | ledger | helpdesk | contacts`), cases with expected resolution(s), `severityIfWrong`.
2. **`pillarpoint.transcripts/1`:** `vendor`, `runLabel`, conversations keyed by `caseId` or `conversationId`, messages, optional `actions` and `handoff` (grading must still work from text alone and say which evidence it used).
3. **`pillarpoint.finding/1`:**
   - `conversationId`, `issueType`, `tier` + `tierTrigger`
   - `check` (`right | real | stuck`), `verdict` (`pass | fail | not-evaluable`), `severity`
   - `method`, `evidence[]` (quote, fact, source), `ruleId@version`, `model@version`
4. **`pillarpoint.report/1`:** period, locked rule set version, totals by check × issue type × vendor, $ estimates with 95% CI, judge calibration stats.

## 6. Phases

| Phase | Build | Done when |
|---|---|---|
| **A. Core grader** | Contracts + validators; claim extraction (rule-based first, LLM behind one interface); rule engine for Refund, Order status, Transfer, Account change; Right/Real/Stuck; synthetic fixtures with planted errors | Detector precision/recall report runs in tests; Verified ≥ 95%, Standard ≥ 90% on fixtures |
| **B. Pre-release evals** | Test-case builder (drag facts per issue type, keyboard alternative), variant generator (human-labeled), coverage grid, export of vendor test specs (Fin-shaped first), CSV/JSON transcript import with per-row errors | One synthetic Fin-shaped run imported and graded end to end |
| **C. Judge + statistics** | Judge for fact-less issue types, calibration workflow, bootstrap/CI on $ totals, drift charts, vendor comparison with significance tests | Calibration report + CI shown in the report |
| **D. App UI** | Restyle the app to `DESIGN_SPEC.md` tokens; build the 6 screens in `DESIGN_SPEC.md` §6 as their data arrives: Findings (groups + evidence panel), Overview, Compare vendors, Rules (versioned, locked), Test cases, Connections (stubbed) | Each matches its `design/preview/app-*.html`; works at 390 px; pa11y clean |
| **E. Website** | Rebuild the landing page per `DESIGN_SPEC.md` | Matches `design/preview/landing.html` at 1440 and 390 px; only true claims shipped |
| **F. Later (list only)** | Intercom API + Shopify/Stripe connectors, PII redaction service, consent flag storage, auth/multi-tenant, SOC 2 | — |

**Gate for E:** don't ship site claims ahead of the product. Phase E goes live only after A + D are merged, or with the unbuilt claims removed (see `DESIGN_SPEC.md` §5).

## 7. Model and cost guidance

- Batch API + prompt caching for all audit runs (they're not real-time). Small model first; escalate only low-confidence or flagged cases.
- Target cost: **≤ $0.003 per audited conversation**; log tokens per conversation and fail CI if a fixture run exceeds budget by 30%.
- Keep the model behind one interface; pin versions; store every extraction, human correction and dispute outcome (the future training set for an open-weight model).
- Never train on or retain customer data beyond the audit without an explicit consent flag. All repo data stays synthetic.

## 8. Constraints (from AGENTS.md, restated)

- The eval app stays a dependency-free single HTML file. The new audit engine goes in a new area (`audit/`); its stack is an owner decision.
- No invented claims, customers or stats. Sample numbers are always labeled.
- Small PRs, one area each; tests for every rule; never hand-edit `index.html`.

## 9. Owner decisions (ask before the affected task)

1. Audit engine stack: Python (stdlib-first, matches the lab) or Node? (Phase A)
2. Definitions, facts and resolutions for **Chat options** and **Transfer contact** (Phase A)
3. Repo model: open-core license or private? (affects footer + CONTRIBUTING)
4. Contact/booking link, banner wording, SOC 2 status line (Phase E)
5. Which vendor names may appear on the site, i.e. which importers will exist at launch (Phase E)
6. Audit defaults: recontact windows, human-review sample rate, unit prices (Phases C/E)

## 10. How to run this

1. Manager: read the repo, this brief and `DESIGN_SPEC.md`; open both previews in a browser. Confirm the contracts, split Phase A into tasks with file ownership, list `NEEDS OWNER:` items. **Stop for owner approval.**
2. Ship one phase at a time; the contracts PR merges first.
3. End-of-phase report: what shipped / precision and recall / cost per conversation / one new engineering concept in plain English / open questions.
