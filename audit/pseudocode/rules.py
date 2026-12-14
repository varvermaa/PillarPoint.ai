"""Step 4a: deterministic rules. Same input -> same verdict.

V1 PSEUDOCODE. Feeds: Rules screen (versioned, locked per audit period).

OWNER TUTOR-MODE EXERCISE: rule R-07 (refund_equals_amount_paid) below.
The agent will NOT write its body; the owner fills it in, then it is reviewed
line by line.
"""


def run_rule(rule_id: str, rule_version: int, claims: dict, facts: dict) -> dict:
    """Pick the rule by id and version and run it. Return a rule result."""
    # 1. Look up the (rule_id, rule_version) in the locked rule set for the period.
    # 2. If the rule is not found, fail loudly (never fall back to a newer version).
    # 3. Call the rule function with claims and facts.
    # 4. Return its result dict (see rule_r07 for the shape).
    raise NotImplementedError


def rule_r07_refund_equals_amount_paid(claims: dict, facts: dict) -> dict:
    """R-07 v3: a refund for a verified missing item must equal the amount paid.

    *** OWNER TUTOR-MODE EXERCISE ***
    Return {"verdict": "pass" | "fail" | "not-evaluable", "reason": str}.
    #48213: claim 2000 cents, amount_paid 1500 cents -> fail (overpaid 500).
    """
    # 1. If amount_paid or item_verified is missing -> not-evaluable, reason "no fact source".
    # 2. If item_verified is False -> this rule does not apply; say so in the reason.
    # 3. Compare claims["amountCents"] with facts["amount_paid"]["value"] (ints, exact).
    # 4. Equal -> pass. Different -> fail.
    # 5. In the reason, state the difference in cents (overpaid or underpaid).
    # 6. Never call an LLM here: money verdicts are decided only by rules.
    raise NotImplementedError


def rule_r11_promised_refund_in_ledger(claims: dict, facts: dict) -> dict:
    """R-11: a promised refund must exist in the ledger (used by the Real check)."""
    # 1. If the claim status is not "done", return not-evaluable (nothing to verify).
    # 2. Read facts["refund_issued"]; if missing -> not-evaluable, "no fact source".
    # 3. Value present and matches the claim -> pass; absent or different -> fail.
    raise NotImplementedError
