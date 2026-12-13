"""Your code goes here. Use only the standard library. Run python3 learn/check.py 1 first."""


def grade(decision, allow):
    """Phase 2. Return True only for a valid decision in the acceptable set.

    Inputs are a raw model output and a list of canonical strings.
    Ignore outer spaces, letter case and trailing decimal zeros within two places.
    Bad types, malformed decisions, zero and negative amounts return False.
    """
    raise NotImplementedError("Implement grade in learn/workbook.py")


def model_input(cases):
    """Phase 3. Return a new list of dicts with only id, customer and facts.

    Keep the order. Reject duplicate IDs with ValueError. Leave the input unchanged.
    """
    raise NotImplementedError("Implement model_input in learn/workbook.py")


def compare(cases, baseline, candidate):
    """Phase 4. Compare two dicts mapping case IDs to decisions.

    Return integer counts with these keys:
    scored, correct, missing, pairs, fixes, regressions, critical.
    The guide explains the denominators and how to count a critical miss.
    """
    raise NotImplementedError("Implement compare in learn/workbook.py")


def judge_metrics(rows, threshold):
    """Phase 5. Each row has id, flag (reference bool) and a numeric score.

    Flag scores >= threshold. Return tp, fp, tn, fn and precision, recall, f1.
    Use proportions from 0 to 1, with None for any undefined metric.
    """
    raise NotImplementedError("Implement judge_metrics in learn/workbook.py")


def release(summary):
    """Phase 6. Return a decision string using the rules in the guide."""
    raise NotImplementedError("Implement release in learn/workbook.py")
