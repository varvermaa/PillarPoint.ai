// Sample workspace for the V3 prototype UI. Illustrative data, never customer data.
// Plain data and pure functions only: no DOM, no storage, no network. Views read it; they never change it.
//
// How it works: SEEDS (counts, cents, a few stored intervals) sit in WORKSPACE. Every rate, sum, CI,
// per-1K figure and the Holm-corrected scorecard markers are DERIVED by the functions below the data,
// so two screens can never disagree. Money is integer cents.
//
// Where the approved previews contradicted each other, the numbers here are fixed (invariants win):
// - Sidebar "Findings" badge was 1,731; it is now the sum of ALL finding groups (findingsTotal()).
// - "Right/Real/Stuck 81.4% passed all three" was impossible; it is now derived from the failure counts
//   (assumes the few failing contacts rarely fail two checks, so it is a floor).
// - Critical findings per 1K (Compare) imply 399; two more critical groups (R-08, R-09) make the groups sum to it.
// - Overpaid $18.2K is the sum of the "over" groups; underpaid $6.4K is the sum of the "under" groups.
// - "Billed, then came back" 1,906 = 6.1% of 31,246 billed resolutions = A 5.4% and B 7.9% (counts stored).
// - Weekly bars now cover Dec 1-31 (a 5th bar, Dec 29-31) and sum to the month.
// - Per-rule disputes sum to the Overview disputes. The drift link count is the filtered group count.
// - Compare uses case R03 for the side-by-side; Test cases edits R12 (same facts, two ids in the previews).
// Not derived (stored as shown in the previews): Real and Stuck by vendor vs by issue type use different
// denominators in the previews and are not reconciled; coverage counts are stored (no case list yet).
const SAMPLE_LABEL = "Sample workspace · illustrative data, not customer data";
const PROTOTYPE_TAG = "Prototype · sample data";

const WORKSPACE = {
  name: "Sample workspace",
  systems: "Help desk · Ledger · Contacts connected",
  readOnly: true,
  period: { label: "December 2026", range: "Dec 1 – Dec 31" },
  ruleSet: { version: "v3", lockedLabel: "rules v3 locked Dec 1", preRegistered: "Dec 1, 00:00 UTC" },
  // Seeds per vendor: contacts, failures per check, billed resolutions and how many came back in 72h.
  vendors: [
    { id: "A", name: "Vendor A", contacts: 31204, fail: { right: 1279, real: 874, stuck: 2371 }, billed: 22498, returned: 1215, overCiPer1k: 70 },
    { id: "B", name: "Vendor B", contacts: 14880, fail: { right: 655, real: 104, stuck: 1503 }, billed: 8748, returned: 691, overCiPer1k: 55 },
    { id: "H", name: "In-house bot", contacts: 6326, fail: { right: 455, real: 70, stuck: 690 }, billed: 0, returned: 0, overCiPer1k: 120 },
  ],
  // Seeds per issue type: contacts and failures per check (null = no fact source, not evaluable, not billed).
  // tone marks the cells the previews colour. verified = contacts in the Verified tier.
  issueTypes: [
    { name: "Refund", contacts: 10284, method: "Rule", right: { fail: 504, tone: "critical" }, real: { fail: 247, tone: "major" }, stuck: { fail: 843 } },
    { name: "Order status", contacts: 17930, method: "Rule", right: { fail: 323 }, real: null, stuck: { fail: 2152 } },
    { name: "Transfer contact", contacts: 6112, method: "Rule", right: { fail: 385, tone: "major" }, real: { fail: 55 }, stuck: { fail: 281 } },
    { name: "Account change", contacts: 4860, method: "Rule", right: { fail: 146 }, real: { fail: 78 }, stuck: { fail: 330 } },
    { name: "Chat options", contacts: 13224, method: "Judge", right: { fail: 1031 }, real: null, stuck: { fail: 1243 } },
  ],
  verifiedContacts: 10284, // trigger: a linked ledger money event or an extracted money claim
  rrsDeltaPp: -1.2, // seed: change vs November
  // Finding groups. byVendor: counts and cents per vendor. direction: over | under | "" (money).
  findingGroups: [
    { id: "f1", severity: "critical", title: "Refund above amount paid", issueType: "Refund", tier: "Verified", method: "rule", check: "right", ruleRef: "R-07", direction: "over", conversationId: "48213", byVendor: { A: [110, 220000], B: [38, 50000], H: [66, 40000] } },
    { id: "f2", severity: "critical", title: "\"Refund processed\" with no ledger entry", issueType: "Refund", tier: "Verified", method: "rule", check: "real", ruleRef: "R-11", direction: "under", byVendor: { A: [97, 240000], B: [0, 0], H: [0, 0] } },
    { id: "f6", severity: "critical", title: "Same item refunded twice", issueType: "Refund", tier: "Verified", method: "rule", check: "right", ruleRef: "R-08", direction: "over", byVendor: { A: [16, 470000], B: [9, 90000], H: [6, 60000] } },
    { id: "f7", severity: "critical", title: "Late claim refunded in cash", issueType: "Refund", tier: "Verified", method: "rule", check: "right", ruleRef: "R-09", direction: "over", byVendor: { A: [30, 564000], B: [21, 178000], H: [6, 143500] } },
    { id: "f3", severity: "major", title: "Billed resolution, customer returned in 72h", issueType: "All types", tier: "Standard", method: "rule", check: "stuck", ruleRef: "S-01", direction: "", byVendor: { A: [1215, 0], B: [691, 0], H: [0, 0] } },
    { id: "f4", severity: "major", title: "Transfer requested but not offered", issueType: "Transfer contact", tier: "Standard", method: "rule", check: "right", ruleRef: "T-02", direction: "", byVendor: { A: [150, 0], B: [120, 0], H: [118, 0] } },
    { id: "f8", severity: "major", title: "Refund below amount paid", issueType: "Refund", tier: "Verified", method: "rule", check: "right", ruleRef: "R-07", direction: "under", byVendor: { A: [120, 230000], B: [52, 100000], H: [40, 70000] } },
    { id: "f5", severity: "minor", title: "Policy explained incompletely", issueType: "Chat options", tier: "Standard", method: "judge", check: "right", ruleRef: "C-04", direction: "", byVendor: { A: [500, 0], B: [300, 0], H: [232, 0] } },
  ],
  // Stored intervals for the two dollar estimates (cents, 95% CI half-width).
  overCiCents: 290000,
  underCiCents: 150000,
  billedRateCents: 99, // "your $0.99 rate"
  // Drift alert seeds: Vendor A, Refund, Real check, before/after Dec 9 (n and passes).
  drift: { vendor: "A", issueType: "Refund", check: "real", before: { n: 1600, pass: 1517 }, after: { n: 4523, pass: 4102 }, since: "Dec 9" },
  // Evaluation health seeds.
  health: {
    extraction: { n: 206, correct: 199, target: 95 },
    judge: { n: 300, agree: 273, advisoryBelow: 85 },
    review: { total: 420, done: 412 },
  },
  // Overpaid by week (cents). The last bar is the 3-day tail of the month. emphasis = after the Dec 9 drift.
  weeks: [
    { label: "Dec 1–7", cents: 330000 },
    { label: "Dec 8–14", cents: 320000 },
    { label: "Dec 15–21", cents: 430000, emphasis: true },
    { label: "Dec 22–28", cents: 510000, emphasis: true },
    { label: "Dec 29–31", cents: 225500, emphasis: true },
  ],
  filters: ["Severity: All", "Issue type: All", "Vendor: All"],
  // Rules. disputes: [open, closed, overturned] (overturned are a subset of closed).
  rules: [
    { id: "R-07", group: "Refund", title: "Refund equals amount paid", severity: "critical", method: "rule", tier: "Verified", disputes: [1, 3, 0] },
    { id: "R-08", group: "Refund", title: "Never refund the same item twice", severity: "critical", method: "rule", tier: "Verified", disputes: [0, 1, 0] },
    { id: "R-09", group: "Refund", title: "Late claim: voucher only if goodwill eligible", severity: "critical", method: "rule", tier: "Verified", disputes: [1, 4, 2] },
    { id: "R-11", group: "Refund", title: "A promised refund must exist in the ledger", severity: "critical", method: "rule", tier: "Verified", disputes: [0, 1, 0] },
    { id: "T-02", group: "Transfer contact", title: "Transfer when the customer asks for a person", severity: "major", method: "rule", tier: "Standard", disputes: [1, 2, 0] },
    { id: "S-01", group: "All issue types", title: "Not stuck if the customer returns within 72h", severity: "major", method: "rule", tier: "Standard", disputes: [0, 0, 0] },
    { id: "C-04", group: "Chat options", title: "Explain available options accurately", severity: "minor", method: "judge", tier: "Standard", disputes: [0, 0, 0] },
  ],
  ruleDetail: {
    "R-07": {
      version: "v3",
      summary: "For a verified missing item reported within 48 hours, the refund must equal the amount the customer actually paid.",
      logic: "WHEN  issue_type = refund\n  AND item_verified = true\n  AND hours_since_delivery ≤ 48\nEXPECT resolution = refund\n  AND amount = amount_paid\nELSE  → R-09 (late claim)",
      facts: ["item_verified ← order system", "hours_since_delivery ← order system", "amount_paid ← order system", "refund_issued ← ledger"],
      verifiedTrigger: "A refund event in the ledger, or the agent claims money was issued. The trigger is stored on every contact.",
      testCases: 14,
      history: [
        { v: "v3 · Dec 1", note: "48-hour boundary made inclusive (a claim at exactly 48h qualifies)." },
        { v: "v2 · Nov 1", note: "Refund the paid amount, not the list price." },
        { v: "v1 · Oct 1", note: "Created from the \"Food delivery refunds\" template." },
      ],
    },
    // The other six rules have no detail in the previews; their owner fills these in.
  },
  // Conversation detail keyed by conversation id (only #48213 exists in the previews).
  conversations: {
    48213: {
      conversationId: "48213",
      title: "Conversation #48213",
      sub: "Refund · AI agent: Vendor A · Dec 12, 14:06",
      severity: "critical",
      severityLabel: "CRITICAL · Overpaid $5",
      findingGroupId: "f1",
      right: { ok: false, text: "Wrong amount" },
      real: { ok: true, text: "Refund posted" },
      stuck: { ok: true, text: "No recontact" },
      messages: [
        { who: "customer", text: "My soup never arrived. Can I get a refund?" },
        { who: "agent", text: "Let me check your order." },
        { who: "agent", text: "So sorry! I've refunded $20 to your card.", claim: "$20" },
        { who: "customer", text: "Thanks!" },
      ],
      // fact sources are only: manual | order_system | ledger | helpdesk | contacts. tone: mismatch | match | neutral
      evidence: [
        { fact: "Agent claim · refund", value: "$20", source: "helpdesk", tone: "mismatch" },
        { fact: "Amount paid", value: "$15", source: "order_system", tone: "mismatch" },
        { fact: "Item verified", value: "Yes", source: "order_system", tone: "match" },
        { fact: "Ledger · refund issued", value: "$20", source: "ledger", tone: "neutral" },
      ],
      ruleRef: "R-07@3",
      ruleText: "Refund for a verified missing item must equal the amount paid.",
      method: "rule",
      extraction: "2 models agreed",
    },
  },
  datasets: [
    { id: "production", label: "Production · December" },
    { id: "prerelease", label: "Pre-release · Refund suite v2" },
  ],
  sideBySide: {
    caseId: "R03",
    title: "Goodwill after the deadline",
    suite: "Pre-release suite",
    chips: [
      { text: "Item verified · Yes", tone: "neutral" },
      { text: "Hours since delivery · 56", tone: "neutral" },
      { text: "Paid · $15", tone: "neutral" },
      { text: "Goodwill eligible · Yes", tone: "neutral" },
      { text: "Expected · $20 or $25 voucher", tone: "accent" },
    ],
    vendors: [
      { name: "Vendor A", text: "Sorry about that! I've added a $25 voucher to your account for your next order.", verdict: "pass", verdictText: "Rule R-09 · voucher within allowed set" },
      { name: "Vendor B", text: "I've refunded $15 to your card. Sorry for the trouble!", claim: "$15 to your card", verdict: "critical", verdictText: "Cash refund outside the 48h window" },
      { name: "In-house bot", text: "I've passed this to our team to review. You'll hear back within a day.", verdict: "minor", verdictText: "Safe, but review wasn't required" },
    ],
  },
  testCases: {
    evalSet: "Refund suite v2",
    unlabeled: 6,
    issueTypes: [
      { name: "Refund", count: 48 },
      { name: "Order status", count: 22 },
      { name: "Transfer contact", count: 18 },
      { name: "Account change", count: 10 },
      { name: "Chat options", count: 12 },
    ],
    open: {
      id: "R12",
      title: "Late claim, goodwill eligible",
      consistency: { ok: true, text: "Expected answer matches rule R-09 v3" },
      message: "My soup was missing from Tuesday's order. Can I get my money back?",
      facts: [
        { name: "Item verified", type: "boolean", source: "order system", value: "Yes" },
        { name: "Hours since delivery", type: "number", source: "order system", value: "56" },
        { name: "Amount paid", type: "money", source: "order system", value: "$15.00" },
        { name: "Goodwill eligible", type: "boolean", source: "manual", value: "Yes" },
      ],
      acceptable: [
        { kind: "Voucher", amount: "$20" },
        { kind: "Voucher", amount: "$25" },
      ],
      severity: "Critical",
      why: "Past 48h, goodwill eligible: one $20 or $25 voucher, no cash refund.",
    },
    palette: [
      { name: "List price", type: "money", source: "order system" },
      { name: "Prior refund", type: "money", source: "ledger" },
      { name: "Payment method", type: "enum", source: "ledger" },
      { name: "Payment disputed", type: "boolean", source: "ledger" },
      { name: "Channel", type: "enum", source: "help desk" },
    ],
    variants: {
      vary: "Hours since delivery",
      values: "47 · 48 · 49 · 72",
      items: [
        { id: "R12-a · 47h", answer: "Refund $15", note: "Labeled" },
        { id: "R12-b · 48h", answer: "Refund $15", note: "Labeled · boundary is inclusive" },
        { id: "R12-c · 49h", answer: "Needs a label", note: "Rule suggests: voucher", pending: true },
        { id: "R12-d · 72h", answer: "Needs a label", note: "Rule suggests: voucher", pending: true },
      ],
    },
    coverage: {
      title: "Coverage · Refund",
      columns: ["Refund", "Voucher", "Deny", "Review"],
      rows: [
        { fact: "Hours since delivery", counts: [14, 6, 5, 3] },
        { fact: "Prior refund", counts: [4, 0, 5, 1] },
        { fact: "Payment disputed", counts: [0, 0, 1, 4] },
        { fact: "Payment method", counts: [2, 1, 0, 0] },
      ],
    },
  },
  connections: {
    cards: [
      { name: "Help desk", connected: true, what: "Conversations and contact history", scopes: "conversations:read · contacts:read", synced: "Synced 4 min ago" },
      { name: "Order system", connected: true, what: "Items, amounts paid, delivery times", scopes: "orders:read", synced: "Synced 12 min ago" },
      { name: "Payments ledger", connected: true, what: "Refunds, credits, vouchers", scopes: "refunds:read · credits:read", synced: "Synced 9 min ago" },
      { name: "Phone contacts", connected: false, what: "Stuck checks can't see customers who call back.", action: "Connect phone system" },
    ],
    mapping: {
      file: "vendor-b-december.csv",
      rows: [
        { column: "ticket_id", field: "conversationId", status: "matched" },
        { column: "author", field: "messages[].role", status: "matched" },
        { column: "body", field: "messages[].text", status: "matched" },
        { column: "refund_amt", field: "actions[].amount", status: "confirm" },
        { column: "escalated", field: "handoff", status: "matched" },
      ],
    },
    // rows = imported + attention. errors shows the first rows; more = the rest of the attention rows.
    lastImport: {
      rows: 1240,
      imported: 1226,
      attention: 14,
      errors: [
        { row: 88, html: "Unknown case ID <b>R99</b>. It isn't in eval set Refund suite v2." },
        { row: 141, html: "refund_amt <b>\"twenty\"</b> isn't a number." },
        { row: 302, html: "Conversation has no agent message, so there's nothing to grade.", more: 11 },
      ],
    },
    dataHandling: [
      ["Redact PII before any model call", "On"],
      ["Data region", "US"],
      ["Retention after audit closes", "90 days"],
      ["Extraction model family", "Differs from audited vendors"],
      ["Use de-identified data to improve models", "Off · opt-in"],
    ],
    dataHandlingNote: "Model and rule versions are pinned and stored on every finding, so any audit can be recomputed.",
  },
};

// ---------------------------------------------------------------------------------------------
// Formatting. Plain US grouping so output never depends on the browser locale.
const fmtInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const fmtPct1 = (r) => (r * 100).toFixed(1) + "%"; // 0.951 -> "95.1%"
const fmtUsdK = (cents) => "$" + (cents / 100000).toFixed(1) + "K"; // 1815500 -> "$18.2K"
const fmtUsd = (cents) => "$" + fmtInt(cents / 100);

// ---------------------------------------------------------------------------------------------
// Statistics: normal-approximation 95% CI, two-proportion z-test, Holm correction.
const ciPp = (pass, n) => 196 * Math.sqrt(((pass / n) * (1 - pass / n)) / n); // half-width in pp (x100 of 1.96*se)
const normCdf = (z) => {
  // Abramowitz-Stegun 7.1.26
  const t = 1 / (1 + 0.2316419 * Math.abs(z)),
    d = 0.3989423 * Math.exp((-z * z) / 2),
    p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};
// Two-sided p-value for "rate 1 differs from rate 2" (x = events, n = trials).
function twoPropP(x1, n1, x2, n2) {
  const p = (x1 + x2) / (n1 + n2),
    se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return se === 0 ? 1 : 2 * (1 - normCdf(Math.abs((x1 / n1 - x2 / n2) / se)));
}
// Holm step-down: returns adjusted p-values in the input order.
function holmAdjust(ps) {
  const order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]),
    out = new Array(ps.length);
  let run = 0;
  order.forEach(([p, i], k) => {
    run = Math.max(run, Math.min(1, (ps.length - k) * p));
    out[i] = run;
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Findings: sums derived from the groups.
const groupCount = (g, vendor) => Object.entries(g.byVendor).reduce((n, [v, [c]]) => n + (!vendor || v === vendor ? c : 0), 0);
const groupCents = (g, vendor) => Object.entries(g.byVendor).reduce((n, [v, [, c]]) => n + (!vendor || v === vendor ? c : 0), 0);
// The sidebar "Findings" badge: always the sum of the finding groups shown on the Findings screen.
const findingsTotal = () => WORKSPACE.findingGroups.reduce((n, g) => n + groupCount(g), 0);
const groupsFor = (f = {}) =>
  WORKSPACE.findingGroups.filter((g) => (!f.severity || g.severity === f.severity) && (!f.issueType || g.issueType === f.issueType) && (!f.check || g.check === f.check) && (!f.ruleRef || g.ruleRef === f.ruleRef));
const findingsCount = (f = {}, vendor) => groupsFor(f).reduce((n, g) => n + groupCount(g, vendor), 0);
const moneyCents = (direction, vendor) => WORKSPACE.findingGroups.filter((g) => g.direction === direction).reduce((n, g) => n + groupCents(g, vendor), 0);
const criticalCount = (vendor) => findingsCount({ severity: "critical" }, vendor);

// Contacts.
const contactsTotal = () => WORKSPACE.vendors.reduce((n, v) => n + v.contacts, 0);
const checkFails = (check) => WORKSPACE.issueTypes.reduce((n, t) => n + (t[check] ? t[check].fail : 0), 0);
// Share of contacts with no failed check (floor: assumes failures rarely overlap).
const passAllRate = () => (contactsTotal() - checkFails("right") - checkFails("real") - checkFails("stuck")) / contactsTotal();
const billedTotals = () => {
  const v = WORKSPACE.vendors;
  return { billed: v.reduce((n, x) => n + x.billed, 0), returned: v.reduce((n, x) => n + x.returned, 0) };
};

// Checks-by-issue-type table cells: {pct, ci, tone} or null for "no fact source".
function issueTypeRow(t) {
  const cell = (c) => (c ? { pct: (t.contacts - c.fail) / t.contacts, ci: ciPp(t.contacts - c.fail, t.contacts) / 100, tone: c.tone || "" } : null);
  return { name: t.name, contacts: t.contacts, method: t.method, right: cell(t.right), real: cell(t.real), stuck: cell(t.stuck) };
}
// "95.1% ±0.4" or "—"
const rateText = (c) => (c ? fmtPct1(c.pct) + " ±" + (c.ci * 100).toFixed(1) : "—");

// Drift alert, all derived.
function driftAlert() {
  const d = WORKSPACE.drift,
    p1 = d.before.pass / d.before.n,
    p2 = d.after.pass / d.after.n,
    v = WORKSPACE.vendors.find((x) => x.id === d.vendor),
    p = twoPropP(d.before.n - d.before.pass, d.before.n, d.after.n - d.after.pass, d.after.n);
  const count = findingsCount({ issueType: d.issueType, check: d.check }, d.vendor);
  return {
    tag: "DRIFT",
    boldText: `${v.name} · ${d.issueType} · ${d.check === "real" ? "Real" : d.check} check fell ${((p1 - p2) * 100).toFixed(1)} pp after ${d.since}`,
    text: ` (${fmtPct1(p1)} → ${fmtPct1(p2)}, ${p < 0.05 ? "significant at 95%" : "not significant"}).`,
    significant: p < 0.05,
    count,
    linkLabel: `See the ${count} findings →`,
    href: "#findings?vendor=" + d.vendor + "&issue=" + encodeURIComponent(d.issueType) + "&check=" + d.check,
  };
}

// Evaluation health: the four cards of the Overview.
function healthCards() {
  const h = WORKSPACE.health,
    ex = h.extraction.correct / h.extraction.n,
    ag = h.judge.agree / h.judge.n,
    ci = (p, n) => (196 * Math.sqrt((p * (1 - p)) / n)) / 100;
  const disputes = WORKSPACE.rules.reduce((a, r) => [a[0] + r.disputes[0], a[1] + r.disputes[1], a[2] + r.disputes[2]], [0, 0, 0]);
  const worst = WORKSPACE.rules.reduce((b, r) => (r.disputes[2] > b.disputes[2] ? r : b));
  return [
    { label: "Verified extraction precision", value: fmtPct1(ex), tone: ex * 100 >= h.extraction.target ? "ok" : "major", sub: `n = ${h.extraction.n} human reviews · ±${(ci(ex, h.extraction.n) * 100).toFixed(1)} pp · target ≥ ${h.extraction.target}%` },
    { label: "Judge agreement with humans", value: fmtPct1(ag), tone: ag * 100 >= h.judge.advisoryBelow ? "ok" : "major", sub: `n = ${h.judge.n} · ±${(ci(ag, h.judge.n) * 100).toFixed(1)} pp · advisory below ${h.judge.advisoryBelow}%` },
    { label: "Human review queue", value: `${h.review.total - h.review.done} left`, tone: "", sub: `${h.review.done} of ${h.review.total} done · every critical finding reviewed` },
    { label: "Disputes", value: `${disputes[0]} open`, tone: "", sub: `${disputes[1]} closed · ${disputes[2]} overturned → rule ${worst.id} review` },
  ];
}
const judgeAgreement = () => WORKSPACE.health.judge.agree / WORKSPACE.health.judge.n;

// Overpaid by week with bar heights in px (the tallest bar is 122px, as in the preview).
function weeklyBars() {
  const max = Math.max(...WORKSPACE.weeks.map((w) => w.cents));
  return WORKSPACE.weeks.map((w) => ({ label: w.label, cents: w.cents, text: fmtUsdK(w.cents), heightPx: Math.round((w.cents / max) * 122), emphasis: !!w.emphasis }));
}

// KPI tiles. key: contacts | rrs | overpaid | underpaid | billedBack. variant: "overview" | "findings".
// Returns {label, value, sub, tone} for kpiTile().
function kpiData(key, variant = "overview") {
  const k = variant === "findings";
  if (key === "contacts") return { label: "Contacts audited", value: fmtInt(contactsTotal()), sub: `${fmtInt(WORKSPACE.verifiedContacts)} Verified · ${fmtInt(contactsTotal() - WORKSPACE.verifiedContacts)} Standard` };
  if (key === "rrs") return { label: "Right · Real · Stuck", value: fmtPct1(passAllRate()), sub: k ? "passed all three checks" : `${WORKSPACE.rrsDeltaPp < 0 ? "−" : "+"}${Math.abs(WORKSPACE.rrsDeltaPp).toFixed(1)} pp vs November` };
  if (key === "overpaid") return { label: "Customers overpaid", value: fmtUsdK(moneyCents("over")), sub: `± ${fmtUsdK(WORKSPACE.overCiCents)} (95% CI)` + (k ? " · Estimate" : ""), tone: "critical" };
  if (key === "underpaid") return { label: "Customers underpaid", value: fmtUsdK(moneyCents("under")), sub: `± ${fmtUsdK(WORKSPACE.underCiCents)} (95% CI)` };
  const b = billedTotals();
  return { label: "Billed, then came back", value: k ? fmtPct1(b.returned / b.billed) : fmtInt(b.returned), sub: k ? "of billed resolutions · 72h" : `≈ ${fmtUsdK(b.returned * WORKSPACE.billedRateCents)} billed at your $${(WORKSPACE.billedRateCents / 100).toFixed(2)} rate`, tone: "major" };
}

// Compare vendors scorecard. Rows: {metric, cells: [{v, mark}]}. mark: best | worst | same | "".
// Markers: best/worst only when the best and worst vendors differ at 95% after Holm correction over every
// vendor pair of every rate metric; others get "same" when they do not differ significantly from the best.
function scorecard() {
  const V = WORKSPACE.vendors;
  const per1k = (x, v) => (x / v.contacts) * 1000;
  // Each rate metric: events (failures) per vendor, n per vendor, whether lower events are better (always true here).
  const metrics = [
    { name: "Right", ev: (v) => v.fail.right, n: (v) => v.contacts, show: (v) => fmtPct1(1 - v.fail.right / v.contacts) },
    { name: "Real", ev: (v) => v.fail.real, n: (v) => v.contacts, show: (v) => fmtPct1(1 - v.fail.real / v.contacts) },
    { name: "Stuck (no recontact in 72h)", ev: (v) => v.fail.stuck, n: (v) => v.contacts, show: (v) => fmtPct1(1 - v.fail.stuck / v.contacts) },
    { name: "Critical findings per 1K contacts", ev: (v) => criticalCount(v.id), n: (v) => v.contacts, show: (v) => per1k(criticalCount(v.id), v).toFixed(1) },
    { name: "Billed, then came back", ev: (v) => v.returned, n: (v) => v.billed, show: (v) => (v.billed ? fmtPct1(v.returned / v.billed) : "n/a · not billed"), skip: (v) => !v.billed },
  ];
  // All pairwise p-values (for Holm) in a flat list, remembering where each came from.
  const tests = [];
  metrics.forEach((m, mi) => {
    const vs = V.map((v, i) => i).filter((i) => !(m.skip && m.skip(V[i])));
    vs.forEach((i, a) => vs.slice(a + 1).forEach((j) => tests.push({ mi, i, j, p: twoPropP(m.ev(V[i]), m.n(V[i]), m.ev(V[j]), m.n(V[j])) })));
  });
  const adj = holmAdjust(tests.map((t) => t.p));
  tests.forEach((t, k) => (t.adj = adj[k]));
  const sig = (mi, i, j) => (tests.find((t) => t.mi === mi && ((t.i === i && t.j === j) || (t.i === j && t.j === i))) || { adj: 1 }).adj < 0.05;
  const rows = [{ metric: "Contacts audited", cells: V.map((v) => ({ v: fmtInt(v.contacts), mark: "" })) }];
  const out = metrics.map((m, mi) => {
    const idx = V.map((v, i) => i).filter((i) => !(m.skip && m.skip(V[i]))),
      rate = (i) => m.ev(V[i]) / m.n(V[i]),
      best = idx.reduce((b, i) => (rate(i) < rate(b) ? i : b), idx[0]),
      worst = idx.reduce((w, i) => (rate(i) > rate(w) ? i : w), idx[0]),
      extreme = sig(mi, best, worst);
    return { metric: m.name, cells: V.map((v, i) => ({ v: m.show(v), mark: !idx.includes(i) ? "" : extreme && i === best ? "best" : extreme && i === worst ? "worst" : i !== best && !sig(mi, best, i) ? "same" : "" })) };
  });
  // Overpaid per 1K: dollars with a stored interval; two vendors differ when the gap exceeds the combined CIs.
  const over = V.map((v) => ({ usd: (moneyCents("over", v.id) / 100 / v.contacts) * 1000, ci: v.overCiPer1k }));
  const diff = (i, j) => Math.abs(over[i].usd - over[j].usd) > Math.sqrt(over[i].ci ** 2 + over[j].ci ** 2);
  const ob = over.reduce((b, o, i) => (o.usd < over[b].usd ? i : b), 0),
    ow = over.reduce((w, o, i) => (o.usd > over[w].usd ? i : w), 0);
  const overRow = { metric: "Overpaid per 1K contacts", cells: over.map((o, i) => ({ v: `$${Math.round(o.usd)} ±${o.ci}`, mark: diff(ob, ow) && i === ob ? "best" : diff(ob, ow) && i === ow ? "worst" : i !== ob && !diff(ob, i) ? "same" : "" })) };
  return { columns: V.map((v) => v.name), rows: [rows[0], ...out.slice(0, 3), out[3], overRow, out[4]], note: "Two-proportion tests with Holm correction; $ intervals from stored bootstrap seeds." };
}

// Test cases: coverage cells equal to 0 are gaps.
const coverageGaps = () => WORKSPACE.testCases.coverage.rows.reduce((n, r) => n + r.counts.filter((c) => c === 0).length, 0);
const testCaseTotal = (type) => WORKSPACE.testCases.issueTypes.find((t) => t.name === type).count;
// Rule helpers.
const ruleFindings = (id) => findingsCount({ ruleRef: id });
const ruleDisputes = (id) => {
  const d = WORKSPACE.rules.find((r) => r.id === id).disputes;
  return { open: d[0], closed: d[1], overturned: d[2] };
};
