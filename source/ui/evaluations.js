// Evaluations view: page header, run selectors, KPI strip, gate callout, results table.
// Owner: T1. Registers its own actions at the bottom of the file.
const runSelect = (index, id) =>
  `<label class="ev-run">${id === "base" ? "Baseline" : "Candidate"}<select id="${esc(id)}">${runs.map((x, k) => opt(index, k, x.name)).join("")}</select></label>`;
function scoreHeader(r) {
  const tone = r.critical ? "danger" : r.missing || r.correct !== r.count ? "warn" : "ok";
  const evidence =
    r.rows.find((t) => t.block) ||
    r.rows.find((t) => t.status === "Regression") ||
    r.rows.find((t) => !t.after);
  const message = r.critical
    ? `${r.critical} critical ${r.critical === 1 ? "case failed" : "cases failed"}${r.missing ? " · " + r.missing + " unscored" : ""}.${evidence ? " " + esc(evidence.id) + " required “" + esc(expected(evidence)) + "” but the agent chose “" + esc(describe(evidence.b)) + "”." : ""}`
    : r.missing
      ? `${r.missing} cases have no candidate decision. Complete the set before release.`
      : r.correct < r.count
        ? `Check the ${r.count - r.correct} remaining errors before you sign off.`
        : "All selected cases pass. This result only covers the scenarios tested.";
  const kpis = [
    kpi({
      label: "Pass rate",
      value: fmt(r.rate),
      sub: `${r.correct} of ${r.count} scored · <span class="${r.delta < 0 ? "tone-danger" : "tone-ok"}">${esc(deltaText(r))}</span>`,
    }),
    ...[
      ["Fixed", r.fixes, "Fail to pass", "ok"],
      ["Regressions", r.reg, "Pass to fail", "danger"],
      ["Critical failures", r.critical, "Block release", "danger"],
    ].map(([label, v, sub, t]) => kpi({ label, value: v, sub, tone: v ? t : "", act: "quick" })),
    kpi({ label: "Unscored", value: r.missing, sub: "No candidate decision", tone: r.missing ? "warn" : "neutral" }),
  ].join("");
  return `<div class="ev-runs"><div class="actions">${runSelect(base, "base")}${btn(icon("swap"), "swap", "icon-btn", "", 'aria-label="Swap baseline and candidate" title="Swap runs"')}${runSelect(target, "target")}${pill(runs[target].type === "Sample" && runs[base].type === "Sample" ? "Sample runs" : runs[target].type)}</div></div>
 <div class="kpi-grid ev-kpis">${kpis}</div>
 ${callout(tone, `<b>${esc(r.gate)}${cat === "All" ? "" : " · " + esc(cat) + " slice"}</b> · ${message}${evidence ? " " + btn("Inspect " + esc(evidence.id), "case", "link", "", `data-id="${esc(evidence.id)}"`) : ""}`, r.critical ? "alert" : r.correct === r.count && !r.missing ? "check" : "lens", "ev-gate")}`;
}
function home() {
  $("#app").innerHTML =
    pageHeader({
      title: "Evaluations",
      meta: "Compare two support agents and catch policy errors before launch.",
      actions:
        btn("Run evaluation", "new", "primary", "play") + btn("Export report", "report", "", "report"),
    }) + '<section id="results"></section>';
  comparison();
}
function comparison() {
  const r = current();
  if (filter === "Failures" && r.correct === r.count) filter = "All";
  setCrumb("Evaluations", runs[target].name + " vs " + runs[base].name);
  $("#results").innerHTML =
    scoreHeader(r) +
    `<div class="toolbar"><h2>Case results</h2><div class="toolbar__tools">${segments(
      [
        ["Failures", "Failures " + (r.count - r.correct)],
        ["Fixed", "Fixed " + r.fixes],
        ["All", "All " + r.rows.length],
      ],
      filter,
      "status",
    )}${groupSelect()}</div></div>
 <div id="list"></div>`;
  list();
}
function resultRows() {
  const r = current();
  const data = r.rows.filter(
    (t) =>
      filter === "All" ||
      (filter === "Failures" && !t.after && t.b) ||
      (filter === "Regressions" && t.status === "Regression") ||
      (filter === "Critical failures" && t.block) ||
      t.status === filter,
  );
  const { visible, pager } = paginate(data);
  const rows = visible.map(
    (t) =>
      `<button class="dt__row" data-do="case" data-id="${esc(t.id)}">${dtCell("Scenario", `<span class="dt__title">${esc(t.title)}<small><span class="mono">${esc(t.id)}</span> · ${esc(t.group)}${t.block ? ' · <b class="ev-critical">Critical</b>' : ""}</small></span>`, "dt__cell--main")}${dtCell("Expected", esc(expected(t)))}${dtCell("Baseline", esc(describe(t.a)))}${dtCell("Candidate", esc(describe(t.b)), !t.after && t.b ? (t.status === "Regression" ? "tone-danger" : "tone-warn") : "")}${dtCell("Change", badge(t), "dt__cell--status")}<span class="dt__cell dt__more" aria-hidden="true">›</span></button>`,
  );
  $("#list").innerHTML =
    (["Regressions", "Critical failures"].includes(filter)
      ? `<div class="filter-note">Showing ${esc(filter.toLowerCase())} ${btn("Clear filter ×", "clear", "link")}</div>`
      : "") +
    dataTable({
      heads: ["Scenario", "Expected", "Baseline", "Candidate", "Change", ""],
      cols: "minmax(0,2fr) minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr) 104px 12px",
      rows,
    }) +
    pager;
}
registerActions({
  swap() {
    [base, target] = [target, base];
    page = 0;
    comparison();
  },
  // status, quick and clear all set the result filter; quick (KPI cards) also scrolls to the table
  status(b) {
    setFilter(b);
  },
  quick(b) {
    setFilter(b);
    $("#results .toolbar").scrollIntoView({ block: "nearest" });
  },
  clear(b) {
    setFilter(b);
  },
  next() {
    page += 1;
    list();
    $(".toolbar").scrollIntoView({ block: "start" });
  },
  prev() {
    page -= 1;
    list();
    $(".toolbar").scrollIntoView({ block: "start" });
  },
  report: () => exportReport(),
});
function setFilter(b) {
  filter = b.dataset.key || "All";
  page = 0;
  comparison();
}
