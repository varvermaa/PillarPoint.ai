"""Step 7: report and statistics.

V1 PSEUDOCODE. Feeds: Overview, Compare vendors, Rules (disputes) and the
exported audit report. This is the only step where statistics enter; it never
changes a single finding's verdict.
"""


def build_report(findings: list[dict], period: dict, rule_set_version: str) -> dict:
    """Roll findings up into a report shaped like contracts/report.example.json."""
    # 1. Keep findings inside the period; note the locked rule set version.
    # 2. Count pass / fail / not-evaluable by check x issue type x vendor.
    # 3. Add up dollar differences (cents) from failing money findings.
    # 4. Call dollar_estimate_with_ci for the population totals.
    # 5. Call judge_calibration for judge findings.
    # 6. Return the report dict.
    raise NotImplementedError


def dollar_estimate_with_ci(overpaid_cents: list[int], sampled: int, total: int) -> dict:
    """Estimate total dollars wrong with a 95% interval (bootstrap)."""
    # 1. Resample the overpaid amounts with replacement many times.
    # 2. Scale each resample up from the sampled count to the total count.
    # 3. Take the 2.5th and 97.5th percentiles as the interval.
    # 4. Return amounts in integer cents.
    raise NotImplementedError


def judge_calibration(judge_labels: list[str], human_labels: list[str], threshold: float) -> dict:
    """Compare the judge with human labels; downgrade it if agreement is low."""
    # 1. Compute agreement (share of matching labels) and the sample size.
    # 2. If agreement < threshold, set advisory = True (findings shown as advisory).
    # 3. Return the stats dict.
    raise NotImplementedError


def compare_vendors(report_a: dict, report_b: dict) -> dict:
    """Compare two vendors' failure rates with a significance test."""
    # 1. Take fail counts and totals per vendor for one issue type.
    # 2. Run a two-proportion test; report the rate gap (effect size) with the p-value.
    # 3. Return the comparison dict.
    raise NotImplementedError
