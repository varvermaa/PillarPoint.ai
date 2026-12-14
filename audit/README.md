# Audit engine: V1 map (pseudocode, nothing runs yet)

The audit engine is Python (owner decision). In V1 the app UI runs on a labeled sample workspace, and this folder is the **map of the engine that will replace the samples**, one aspect at a time. Standard library only for now. No dependencies, no CI.

| Folder | What it is |
| --- | --- |
| `contracts/` | One example JSON per data contract (`evalset`, `transcripts`, `finding`, `report`), with a field guide |
| `pseudocode/` | One file per pipeline step: signatures, docstrings, numbered plain-English steps, then `raise NotImplementedError` |

## The pipeline

Running example: conversation #48213, where the agent says it refunded $20 but the customer paid $15.

| # | Step | File | What happens | Screens it feeds |
| --- | --- | --- | --- | --- |
| 1 | Import | (contracts: `transcripts`) | Load conversations from a help desk or a vendor's simulator run | Conversations, Connections |
| 2 | Extract claims | `extract.py` | Pull what the agent claimed: "refund, 2000 cents, done" | Conversations |
| 3 | Match facts | `facts.py` | Look up amount paid (order system) and refund posted (ledger) | Connections, Findings |
| 4 | Rule check | `rules.py`, `checks.py` | **Right** (correct amount?), **Real** (did it happen?), **Stuck** (did they come back?) | Findings, Overview, Compare vendors, Rules |
| 5 | Tier | `tiers.py` | Standard or Verified, with a stored objective trigger | Overview, Findings |
| 6 | Finding | `findings.py` | One verdict with its quote, facts, sources, rule and version | Findings, Conversations |
| 7 | Report and statistics | `report.py` | Totals, dollar estimates with 95% intervals, judge calibration, vendor comparison | Overview, Compare vendors |

Test cases come from the `evalset` contract and feed **Test cases**. The **Rules** screen shows the versioned rules in `rules.py`.

Think of it as a data pipeline: claims are the raw extract, facts are the dimension tables, a rule is a deterministic join-and-compare, and a finding is one output row with its lineage attached.

## Guarantees (BRIEF section 2), one line each

- No AI agent features, ever, and no vendor rev-share code paths.
- Money verdicts are decided only by deterministic rules; an LLM never decides one.
- Rules are versioned and locked per audit period; changes apply going forward only.
- Every finding stores quote, facts and sources, rule id and version, method, and model and prompt version, so the same input gives the same verdict.
- Extraction uses a different model family from the audited vendor's agent.
- Pricing code never depends on findings.

Where a fact source is missing the verdict is `not-evaluable: no fact source`, never a guess.

## Build order: one aspect at a time

- [ ] 1. **Contracts**: settle the four JSON shapes in `contracts/` (field names, enums, money as cents)
- [ ] 2. **R-07 rule + Right check** (`rules.py`, `checks.py`): **owner, tutor mode.** The agent gives a skeleton and reviews; the owner writes the logic
- [ ] 3. **Real check**: R-11, did the promised refund reach the ledger
- [ ] 4. **Stuck check**: recontact within the window, any channel
- [ ] 5. **Extraction** (`extract.py`): rule-based first, LLM behind one interface
- [ ] 6. **Statistics** (`report.py`): bootstrap intervals, judge calibration, vendor comparison

Tiers, findings and import fall out of these steps and are filled in alongside them.

## Open questions for the owner

- Definitions, facts and resolutions for **Chat options** and **Transfer contact** (BRIEF section 9, item 2); the contracts only sketch them.
- `tierTrigger` values (`ledger_money_event`, `money_claim`, `customer_tag`) and recontact windows (72h / 7d) are drafts.
- Resolution strings reuse the lab's dollar format (`refund:15`) while facts use integer cents; the rule engine will need one conversion point.
