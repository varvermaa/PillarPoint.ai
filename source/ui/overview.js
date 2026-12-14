// Overview view (#overview). All numbers and text come from workspace.js readers.
const ovCell = (c) => ({ text: rateText(c), align: "right", tone: c && c.tone ? c.tone : "" });
const ovHealth = (c) =>
  `<div class="ov-health"><p class="ov-health__top"><span>${esc(c.label)}</span><b class="ov-health__val mono${c.tone ? " tone-" + c.tone : ""}">${esc(c.value)}</b></p><p class="ov-health__sub">${esc(c.sub)}</p></div>`;
function ovDriftHtml() {
  const d = driftAlert();
  if (!d.significant) return "";
  return `<div class="ov-drift" role="note">${severityTag("major", d.tag)}<p><b>${esc(d.boldText)}</b>${esc(d.text)} <a href="${esc(d.href)}" data-inline-link>${esc(d.linkLabel)}</a></p></div>`;
}
function ovIssuePanel() {
  return panel({
    title: "Checks by issue type",
    tools: `<span class="ov-legend">Pass rate · 95% CI</span>`,
    flush: true,
    body: dataTable({
      heads: ["Issue type", { label: "Contacts", align: "right" }, { label: "Right", align: "right" }, { label: "Real", align: "right" }, { label: "Stuck", align: "right" }, "Method"],
      rows: WORKSPACE.issueTypes.map(issueTypeRow).map((r) => [r.name, { text: fmtInt(r.contacts), align: "right" }, ovCell(r.right), ovCell(r.real), ovCell(r.stuck), r.method]),
      mono: true,
      minWidth: 620,
      label: "Checks by issue type",
      foot: esc("— = no fact source for this check (not evaluable, not billed)"),
    }),
  });
}
function ovWeeksPanel() {
  return panel({
    title: "Overpaid to customers, by week",
    tools: `<span class="ov-legend">${esc("Estimate · weekly totals · month total " + fmtUsdK(moneyCents("over")) + " ± " + fmtUsdK(WORKSPACE.overCiCents))}</span>`,
    body: `<ol class="ov-bars" aria-label="Overpaid to customers by week">${weeklyBars()
      .map((w) => `<li class="ov-bar${w.emphasis ? " ov-bar--hot" : ""}"><span class="ov-bar__val mono">${esc(w.text)}</span><span class="ov-bar__col" style="height:${Number(w.heightPx)}px" aria-hidden="true"></span><span class="ov-bar__label">${esc(w.label)}</span></li>`)
      .join("")}</ol>`,
  });
}
function drawOverview(id, query) {
  $("#app").innerHTML =
    auditTitleRow("Overview", periodChip() + btn("Export audit report", "auditReport", "primary")) +
    kpiStrip(["contacts", "rrs", "overpaid", "underpaid", "billedBack"], "overview") +
    ovDriftHtml() +
    `<div class="ov-grid">${ovIssuePanel()}${panel({ title: "Evaluation health", body: healthCards().map(ovHealth).join("") })}</div>` +
    ovWeeksPanel();
}
