"""Step 5: assign the tier (Standard or Verified).

V1 PSEUDOCODE. Feeds: Overview (tier mix) and Findings (the stored trigger).
"""


def assign_tier(claims: dict, facts: dict) -> dict:
    """Return {"tier": "standard" | "verified", "tierTrigger": str | None}.

    Triggers are OBJECTIVE only (BRIEF section 4), and the trigger is stored.
    """
    # 1. If the ledger shows a money event linked to this conversation
    #    -> verified, trigger "ledger_money_event".
    # 2. Else if extraction found a money claim -> verified, trigger "money_claim".
    # 3. Else if the customer's tag mapping marks it money-related
    #    -> verified, trigger "customer_tag" (fallback only).
    # 4. Otherwise -> standard, trigger None.
    raise NotImplementedError


def verdict_method_for_tier(tier: str, has_facts: bool) -> str:
    """Return "rule" or "judge": which layer may decide the verdict."""
    # 1. Verified tier -> always "rule".
    # 2. Standard tier with facts -> "rule".
    # 3. Standard tier without facts -> "judge" (Phase C), shown as judge.
    # 4. Money issue types never use "judge".
    raise NotImplementedError
