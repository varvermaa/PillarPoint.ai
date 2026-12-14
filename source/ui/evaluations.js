// Compare vendors view: Production (sample scorecard) and Pre-release (today's Evaluations).
// Registers its own actions at the bottom of the file.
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
const evCell = (c) =>
  c.mark === "best" ? { html: `<span aria-hidden="true">▲ </span><span class="ev-sr">best, significant at 95%: </span>${esc(c.v)}`, tone: "ok", align: "right" }
  : c.mark === "worst" ? { html: `<span aria-hidden="true">▼ </span><span class="ev-sr">worst, significant at 95%: </span>${esc(c.v)}`, tone: "critical", align: "right" }
  : c.mark === "same" ? { html: `${esc(c.v)} <span aria-hidden="true">≈</span><span class="ev-sr"> (no significant difference)</span>`, align: "right" }
  : { text: c.v, align: "right" };
function evTitle(evPre) {
  const tabs = `<div class="ev-tabs" role="group" aria-label="Compare mode"><a href="#compare"${evPre ? "" : ' aria-current="page"'}>${esc(WORKSPACE.datasets[0].label)}</a><a href="#compare/pre-release"${evPre ? ' aria-current="page"' : ""}>Pre-release · Store benchmark</a></div>`;
  return titleRow({ eyebrow: "Same rules (" + WORKSPACE.ruleSet.version + ") · same facts · same grader for every vendor", title: "Compare vendors", actions: tabs });
}
function evProduction() {
  const sc = scorecard();
  const s = WORKSPACE.sideBySide;
  return (
    '<div class="ev-stack">' +
    panel({
      title: "Scorecard",
      tools: `<span class="ev-legend"><span class="tone-ok">▲ best</span> / <span class="tone-critical">▼ worst</span> only when significant at 95% · ≈ no significant difference</span>`,
      flush: true,
      body: dataTable({
        heads: ["Metric", ...sc.columns.map((c) => ({ label: c, align: "right" }))],
        rows: sc.rows.map((r) => [r.metric, ...r.cells.map(evCell)]),
        mono: true,
        minWidth: 640,
        label: "Vendor scorecard",
        foot: esc(sc.note),
      }),
    }) +
    panel({
      title: "Same test case, side by side",
      sub: s.caseId + " · " + s.title + " · " + s.suite,
      tools: s.chips.map((c) => factChip(c.text, c.tone)).join(""),
      flush: true,
      body: `<div class="ev-sbs">${s.vendors.map((v) => `<div class="ev-sbs__col"><h3>${esc(v.name)}</h3><div class="chat">${chatBubble("agent", v.text, v.claim || "")}</div><p class="ev-sbs__verdict">${severityTag(v.verdict)} ${esc(v.verdictText)}</p></div>`).join("")}</div>`,
    }) +
    "</div>"
  );
}
const evPreRelease = () =>
  `<section class="ev-pre"><div class="ev-pre__head"><p>${statusTag("working")} ${esc("Today's store benchmark: compare two agent runs on " + suite.length + " synthetic cases. The same engine gates every pull request in CI.")}</p><div class="actions">${btn("Run evaluation", "new", "primary", "play") + btn("Export report", "report", "", "report")}</div></div><section id="results"></section></section>`;
// home() is the router for this screen: #compare = Production, #compare/pre-release = today's comparison.
function home() {
  const evPre = parseHash().id === "pre-release";
  $("#app").innerHTML = evTitle(evPre) + (evPre ? evPreRelease() : evProduction());
  if (evPre) comparison();
  else setSampleNote("vendors anonymized");
}
function comparison() {
  const r = current();
  if (filter === "Failures" && r.correct === r.count) filter = "All";
  setCrumb("Compare vendors", runs[target].name + " vs " + runs[base].name);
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
