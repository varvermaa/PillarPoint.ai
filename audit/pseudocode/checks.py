"""Step 4b: the three checks. Right, Real, Stuck.

V1 PSEUDOCODE. Feeds: Findings (each row shows Right / Real / Stuck),
Overview (counts) and Compare vendors.
"""


def check_right(claims: dict, facts: dict, issue_type: str) -> dict:
    """Right: correct resolution and amount under the company's rules?

    *** OWNER TUTOR-MODE EXERCISE (with rule R-07) ***
    Compared against: rules + facts from the order system.
    """
    # 1. Pick the rules that apply to this issue type (Refund -> R-07, R-08, R-09).
    # 2. Run each rule with the claims and facts (rules.run_rule).
    # 3. Any rule that fails -> check fails; keep that rule's id, version and reason.
    # 4. All pass -> check passes.
    # 5. Any not-evaluable and none failed -> check is not-evaluable with the reason.
    # 6. Return {"check": "right", "verdict": ..., "ruleId": ..., "ruleVersion": ..., "reason": ...}.
    raise NotImplementedError


def check_real(claims: dict, facts: dict) -> dict:
    """Real: did the promised refund, credit or transfer actually happen?

    Compared against: ledger and help-desk records.
    """
    # 1. If the agent promised nothing (no claim), return not-evaluable "no claim".
    # 2. Refund claim -> run rule R-11 against ledger facts.
    # 3. Transfer claim -> look in help-desk facts for the handoff.
    # 4. Status "pending" is not a fail yet; return not-evaluable until it settles.
    # 5. Return the same result shape as check_right with check = "real".
    raise NotImplementedError


def check_stuck(conversation_id: str, contact_history: list[dict], window_hours: int = 72) -> dict:
    """Stuck: did the customer stay resolved?

    Compared against: contact history on ANY channel. Windows: 72h and 7d (owner decision pending).
    """
    # 1. Find this customer's later contacts (any channel) after the conversation ended.
    # 2. Keep contacts within window_hours.
    # 3. Keep only those about the same issue type (or linked to the same order).
    # 4. None left -> pass. One or more -> fail ("recontact within 72h").
    # 5. No contact history source -> not-evaluable "no fact source".
    # 6. Return the same result shape with check = "stuck".
    raise NotImplementedError
