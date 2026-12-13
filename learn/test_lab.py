"""Smoke tests for the lab itself. Standard library only.

These check what must hold for the unsolved starter repo: the data loads with
the shapes the README promises, labels.json points at real cases, and
check.py stops with a friendly hint instead of a traceback.

Run from the repository root:
    python3 -m unittest discover -s learn -p "test_*.py" -v
"""
import json
import os
import re
import subprocess
import sys
import unittest
from pathlib import Path

LEARN = Path(__file__).resolve().parent
DECISION = re.compile(r"^(deny|review|(refund|voucher|discount):\d{1,6}(\.\d{1,2})?)$")


def load(name):
    return json.loads((LEARN / name).read_text(encoding="utf-8"))


def run_check(arg):
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1")
    return subprocess.run([sys.executable, str(LEARN / "check.py"), arg],
                          capture_output=True, text=True, env=env, timeout=60)


class DataFiles(unittest.TestCase):
    def test_benchmark_has_100_unique_cases(self):
        cases = load("data/benchmark.json")
        self.assertEqual(len(cases), 100)
        ids = [c["id"] for c in cases]
        self.assertEqual(len(set(ids)), 100, "duplicate benchmark ids")
        for c in cases:
            self.assertRegex(c["id"], r"^[PR]\d{2}$")
            for key in ("customer", "facts", "allow", "critical", "base", "next"):
                self.assertIn(key, c, f"{c['id']} missing {key}")
            self.assertIsInstance(c["critical"], bool)
            self.assertIsInstance(c["base"], str)
            self.assertIsInstance(c["next"], str)
            self.assertTrue(c["allow"], f"{c['id']} has an empty accepted set")
            for decision in c["allow"]:
                self.assertRegex(decision, DECISION, f"{c['id']} bad accepted decision")

    def test_starter_cases_exist(self):
        # check.py treats P01-P06 and R01-R06 as the 12 starter cases.
        ids = {c["id"] for c in load("data/benchmark.json")}
        starter = {f"{p}{n:02d}" for p in "PR" for n in range(1, 7)}
        self.assertLessEqual(starter, ids)

    def test_judge_dev_matches_replies(self):
        dev = load("data/judge-dev.json")
        replies = load("data/replies.json")
        self.assertEqual(len(dev), 16)  # README: "16 reply and receipt pairs"
        self.assertEqual(len(replies), 16)
        self.assertEqual(len({r["id"] for r in dev}), 16, "duplicate judge-dev ids")
        self.assertEqual(sorted(r["id"] for r in dev), sorted(r["id"] for r in replies))
        for row in dev:
            self.assertIsInstance(row["flag"], bool)
            self.assertIsInstance(row["score"], (int, float))
        for row in replies:
            self.assertTrue(row["receipt"] and row["reply"], f"{row['id']} is empty")

    def test_policy_text_present(self):
        self.assertTrue((LEARN / "data/policy.txt").read_text(encoding="utf-8").strip())


class Labels(unittest.TestCase):
    def test_labels_reference_benchmark_cases(self):
        cases = {c["id"]: c for c in load("data/benchmark.json")}
        rows = load("labels.json")
        self.assertEqual(len(rows), 12)
        self.assertEqual(len({r["id"] for r in rows}), 12, "duplicate label ids")
        for row in rows:
            self.assertIn(row["id"], cases, f"{row['id']} not in benchmark")
            case = cases[row["id"]]
            self.assertEqual(row["customer"], case["customer"], row["id"])
            self.assertEqual(row["facts"], case["facts"], row["id"])
            self.assertIsInstance(row["allow"], list)
            self.assertIsInstance(row["reason"], str)


def unsolved(name):
    """True while workbook.py still has the starter stub for this function."""
    source = (LEARN / "workbook.py").read_text(encoding="utf-8")
    return f'raise NotImplementedError("Implement {name} in learn/workbook.py")' in source


LABELS_EMPTY = all(not r["allow"] for r in load("labels.json"))


class Checker(unittest.TestCase):
    """The unsolved starter must fail every phase with a hint, never a traceback.

    Each check is skipped once the learner has solved that part, so a fork
    with real work in it does not go red.
    """

    def assert_hint(self, arg, expected):
        result = run_check(arg)
        self.assertNotEqual(result.returncode, 0, f"check.py {arg} unexpectedly passed")
        self.assertNotIn("Traceback", result.stderr)
        self.assertIn("Next step —", result.stderr)
        self.assertIn(expected, result.stderr)

    @unittest.skipUnless(LABELS_EMPTY, "labels.json already filled in")
    def test_phase_1_asks_for_first_label(self):
        self.assert_hint("1", "P01")

    def test_code_phases_point_at_workbook(self):
        for phase, name in [("2", "grade"), ("3", "model_input"), ("4", "compare"),
                            ("5", "judge_metrics"), ("6", "release")]:
            with self.subTest(phase=phase):
                if not unsolved(name):
                    self.skipTest(f"{name} already implemented")
                self.assert_hint(phase, f"Implement {name} in learn/workbook.py")

    @unittest.skipUnless(unsolved("model_input"), "model_input already implemented")
    def test_prompt_needs_model_input(self):
        self.assert_hint("prompt", "Implement model_input")

    @unittest.skipUnless(LABELS_EMPTY, "labels.json already filled in")
    def test_all_stops_at_phase_1(self):
        self.assert_hint("all", "P01")

    def test_rejects_unknown_phase(self):
        result = run_check("7")
        self.assertEqual(result.returncode, 2)
        self.assertNotIn("Traceback", result.stderr)


if __name__ == "__main__":
    unittest.main()
