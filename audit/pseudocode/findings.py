"""Step 6: build a finding (one graded verdict with its evidence).

V1 PSEUDOCODE. Feeds: Findings screen (groups + evidence panel), Conversations.
"""


def build_finding(conversation: dict, check_result: dict, claims: dict, facts: dict, tier: dict) -> dict:
    """Assemble a finding shaped like contracts/finding.example.json."""
    # 1. Copy conversationId and issueType from the conversation.
    # 2. Copy check, verdict, ruleId and ruleVersion from the check result.
    # 3. Copy tier and tierTrigger from the tier step.
    # 4. Build evidence[]: for each fact the rule used, add
    #    {"quote": the agent's exact words, "fact": {id, type, value}, "source": system}.
    # 5. Set severity from the case's severityIfWrong (or the rule's default).
    # 6. Set method = "rule" and record the extraction model and prompt version.
    # 7. If the verdict is not-evaluable, include the reason.
    # 8. Run validate_finding before returning.
    raise NotImplementedError


def validate_finding(finding: dict) -> list[str]:
    """Return a list of problems; an empty list means the finding is valid.

    These checks ARE the BRIEF section 2 guarantees, written as code.
    """
    # 1. Money type and method is not "rule" -> problem "money verdicts are rules only".
    # 2. Verdict "not-evaluable" with no reason -> problem.
    # 3. Method "rule" without ruleId and ruleVersion -> problem.
    # 4. Method "judge" without modelId and promptVersion -> problem.
    # 5. Tier "verified" without tierTrigger -> problem.
    # 6. Any evidence item without quote, fact or source -> problem (give its position).
    # 7. Any money value that is not an int -> problem.
    raise NotImplementedError
