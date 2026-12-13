"""Feedback for one exercise at a time. Standard library only."""
import argparse
import copy
import json
import math
from pathlib import Path

import workbook as work

ROOT = Path(__file__).resolve().parent


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


CASES = load("data/benchmark.json")
STARTER = [c for c in CASES if int(c["id"][1:]) <= 6]
DEV = load("data/judge-dev.json")


def check(ok, hint):
    if not ok:
        raise ValueError(hint)


def matches(actual, expected, context):
    check(isinstance(actual, dict), f"{context} should return a dictionary.")
    for key, value in expected.items():
        check(key in actual, f"{context} is missing {key!r}.")
        got = actual[key]
        if isinstance(value, float):
            ok = type(got) in (float, int) and math.isclose(got, value, abs_tol=1e-8)
        else:
            ok = type(got) is type(value) and got == value
        check(ok, f"{context} → {key} expected {value!r}, got {got!r}.")


def labels():
    rows = load("labels.json")
    key = {c["id"]: c["allow"] for c in STARTER}
    check(len(rows) == len(key) and {x["id"] for x in rows} == set(key),
          "Keep all 12 original case IDs, each exactly once.")
    for row in rows:
        cid = row["id"]
        choices = row["allow"]
        check(isinstance(choices, list) and choices,
              f"Label {cid} in learn/labels.json. Add every allowed decision and a reason.")
        check(isinstance(row["reason"], str) and row["reason"].strip(),
              f"Explain the policy evidence for {cid}.")
        check(sorted(choices) == sorted(key[cid]),
              f"Revisit {cid}. Check the amount, eligibility and whether multiple actions qualify.")
    print("12 accepted sets match. Have another person review your reasons.")


def grading():
    for value, allowed, expected in [
        ("  REFUND:15.00 ", ["refund:15"], True),
        ("refund:15.01", ["refund:15"], False),
        ("discount:6.70", ["discount:6.7"], True),
        ("voucher:25", ["voucher:20", "voucher:25"], True),
        ("refund:20", ["voucher:20", "voucher:25"], False),
        ("deny", ["deny"], True), ("review", ["deny"], False),
        ("review:0", ["review"], False), ("refund:3.000", ["refund:3"], False),
        ("refund:-1", ["refund:1"], False), ("refund:0", ["refund:0"], False),
        ("credit:5", ["credit:5"], False), (None, ["deny"], False),
        (["deny"], ["deny"], False),
    ]:
        result = work.grade(value, allowed)
        check(result is expected, f"grade({value!r}, {allowed!r}) should return {expected}.")


def inputs():
    rows = copy.deepcopy(STARTER)
    rows[0]["private_note"] = "Never send this field"
    original = copy.deepcopy(rows)
    out = work.model_input(rows)
    desired = [{k: row[k] for k in ("id", "customer", "facts")} for row in original]
    check(out == desired, "Keep only id, customer and facts, in the original order.")
    check(rows == original, "Avoid editing the input records in place.")
    try:
        work.model_input([rows[0], rows[0].copy()])
    except ValueError:
        return
    raise ValueError("Reject repeated IDs with ValueError before sending a prompt.")


def summary():
    base = {c["id"]: c["base"] for c in CASES}
    candidate = {c["id"]: c["next"] for c in CASES}
    return work.compare(CASES, base, candidate)


def comparison():
    rows = [
        dict(id="T1", allow=["deny"], critical=True),
        dict(id="T2", allow=["review"], critical=False),
        dict(id="T3", allow=["deny"], critical=True),
        dict(id="T4", allow=["deny"], critical=False),
        dict(id="T5", allow=["review"], critical=True),
    ]
    old = dict(T1="deny", T2="deny", T3="deny", T5="deny")
    new = dict(T5="deny", T1="refund:15", T2="review", T4="deny")
    matches(work.compare(rows, old, new),
            dict(scored=4, correct=2, missing=1, pairs=3, fixes=1, regressions=1, critical=2),
            "Partial runs")
    matches(work.compare(rows, old, {}),
            dict(scored=0, correct=0, missing=5, pairs=0, fixes=0, regressions=0, critical=0),
            "No predictions")
    matches(summary(), dict(scored=100, correct=92, missing=0, pairs=100,
                            fixes=22, regressions=2, critical=2), "Full benchmark")


def metrics():
    for threshold, expected in [
        (50, dict(tp=7, fp=2, tn=6, fn=1, precision=7/9, recall=7/8, f1=14/17)),
        (70, dict(tp=6, fp=0, tn=8, fn=2, precision=1.0, recall=0.75, f1=12/14)),
        (100, dict(tp=0, fp=0, tn=8, fn=8, precision=None, recall=0.0, f1=0.0)),
    ]:
        matches(work.judge_metrics(DEV, threshold), expected, f"Threshold {threshold}")
    matches(work.judge_metrics([dict(id="A", score=50, flag=False)], 50),
            dict(tp=0, fp=1, tn=0, fn=0, precision=0.0, recall=None, f1=0.0),
            "Exactly on the threshold")


def gate():
    for critical, missing, correct, expected in [
        (1, 1, 8, "Hold release"), (0, 2, 8, "Incomplete"),
        (0, 0, 9, "Review needed"), (0, 0, 10, "Checks passed"),
    ]:
        row = dict(critical=critical, missing=missing, correct=correct, scored=10-missing,
                   fixes=0, regressions=0, pairs=10-missing)
        check(work.release(row) == expected, f"Expected {expected!r} for {row}.")
    result = summary()
    decision = work.release(result)
    check(decision == "Hold release", "Revisit the release decision on the complete benchmark.")
    print(json.dumps({"synthetic": True, "summary": result, "decision": decision}, indent=2))


PHASES = [labels, grading, inputs, comparison, metrics, gate]
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase", choices=["1", "2", "3", "4", "5", "6", "all", "prompt"])
    choice = parser.parse_args().phase
    try:
        if choice == "prompt":
            inputs()
            print((ROOT / "data/policy.txt").read_text(encoding="utf-8"))
            print("Use these fictional cases as data. Use no tools and make no transactions.")
            print("Return one JSON object mapping every ID to deny, review, refund:N, "
                  "voucher:N or discount:N. N is a positive USD amount with up to two decimal places.")
            print(json.dumps(work.model_input(STARTER), ensure_ascii=False))
        else:
            for number, exercise in enumerate(PHASES, 1):
                if choice in (str(number), "all"):
                    exercise()
                    print(f"Phase {number} passed.")
    except (ValueError, KeyError, TypeError, NotImplementedError) as error:
        raise SystemExit(f"Next step — {error}") from None
