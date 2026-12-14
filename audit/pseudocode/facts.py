"""Step 3: match facts from the systems of record.

V1 PSEUDOCODE. Feeds: Connections screen (where facts come from) and the
evidence panel on Findings.
"""


def get_facts(conversation: dict, issue_type: dict) -> dict:
    """Return {factId: {"type", "value", "source"}} for one conversation.

    Example: {"amount_paid": {"type": "money", "value": 1500, "source": "order_system"}}
    """
    # 1. List the facts the issue type needs (issue_type["facts"]).
    # 2. For each fact, look at its source:
    #    manual -> evalset case values; order_system -> order record;
    #    ledger -> payments/refunds; helpdesk -> ticket data; contacts -> contact history.
    # 3. Find the record linked to this conversation (order id, customer id).
    # 4. Read the value; check its type (money must be an int number of cents).
    # 5. If a source has no record, leave the fact out (do NOT guess a value).
    # 6. Return the facts found.
    raise NotImplementedError


def has_fact_source(facts: dict, needed_fact_ids: list[str]) -> bool:
    """True when every needed fact was found; False means not-evaluable."""
    # 1. Loop over needed_fact_ids.
    # 2. If any is missing from facts, return False ("no fact source").
    # 3. Otherwise return True.
    raise NotImplementedError
