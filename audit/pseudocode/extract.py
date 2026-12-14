"""Step 2: extract claims from a conversation.

V1 PSEUDOCODE. Nothing here runs yet. Standard library only.
Extraction pulls out what the agent CLAIMED. It never decides a verdict
(BRIEF section 2). Feeds: Conversations screen (claims shown beside the transcript).
"""


def extract_claims(conversation: dict) -> dict:
    """Return the claims made in one conversation.

    Example result for #48213:
    {"resolution": "refund", "amountCents": 2000, "status": "done",
     "quote": "So sorry! I've refunded $20 to your card."}
    """
    # 1. Take the agent messages only (role == "agent"); ignore the customer.
    # 2. Rule-based first: look for money phrases ("refunded $20", "voucher of $5")
    #    and turn dollars into integer cents (20 -> 2000). Never keep a float.
    # 3. Look for status words: "I've refunded" = done, "I'll refund" = pending.
    # 4. Look for transfer claims ("I'm passing you to billing").
    # 5. Keep the exact quote of each claim; evidence needs it later.
    # 6. If rules find nothing, call the LLM extractor (step 7) behind ONE interface.
    # 7. Verified tier: run the extractor twice (small + stronger model);
    #    if the two disagree, flag the conversation for a human.
    # 8. Return the claims dict.
    raise NotImplementedError


def money_text_to_cents(text: str) -> int:
    """Convert "$20" or "$20.50" to integer cents (2000, 2050)."""
    # 1. Strip the "$" and any commas.
    # 2. Split on "." into dollars and cents (pad cents to 2 digits).
    # 3. Return dollars * 100 + cents as an int. Do not use float().
    raise NotImplementedError
