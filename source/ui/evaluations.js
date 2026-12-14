function scoreHeader(r) {
  const color = r.critical ? "danger" : r.missing || r.correct !== r.count ? "warn" : "clear";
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
  return `<div class="runs row"><div class="actions">${names(base, "base")}${btn(icon("swap"), "swap", "swap", "", 'aria-label="Swap baseline and candidate" title="Swap runs"')}${names(target, "target")}</div><div class="actions">${pill(runs[target].type === "Sample" && runs[base].type === "Sample" ? "Sample runs" : runs[target].type)}${btn("Export report", "report", "quiet", "report")}</div></div>
 <div class="stats">
 <div class="rate"><div class="donut" style="--s:${r.rate || 0}%"><span>${fmt(r.rate)}</span></div><div><b>Pass rate</b><small>${r.correct} of ${r.count} scored</small><strong class="${r.delta < 0 ? "bad" : "teal"}">${deltaText(r)}</strong></div></div>
 ${[
   ["Fixed", r.fixes, "Fail to pass", "teal"],
   ["Regressions", r.reg, "Pass to fail", "bad"],
   ["Critical failures", r.critical, "Block release", "bad"],
 ]
   .map(
     ([l, v, d, tone]) =>
       `<button data-do="quick" data-key="${l}" class="metric"><b>${l}</b><strong class="${v ? tone : ""}">${v}</strong><small>${d}</small></button>`,
   )
   .join("")}</div>
 <section class="verdict ${color}">${icon(r.critical ? "alert" : r.correct === r.count && !r.missing ? "check" : "lens")}<span><b>${r.gate}${cat === "All" ? "" : " · " + cat + " slice"}</b>${message}</span>${evidence ? btn("Inspect " + esc(evidence.id), "case", "link", "", `data-id="${evidence.id}"`) : ""}</section>`;
}
function home() {
  $("#app").innerHTML =
    hero(
      "AI evaluation platform",
      "Refunds &amp; promotions",
      "Compare two support agents and catch policy errors before launch.",
      btn("Run evaluation", "new", "primary", "play") + btn("View policy", "policy", "", "sheet"),
    ) + '<section id="results"></section>';
  comparison();
}
function comparison() {
  const r = current();
  if (filter === "Failures" && r.correct === r.count) filter = "All";
  $("#results").innerHTML =
    scoreHeader(r) +
    `<div class="bar row"><h2>Case results</h2><div class="actions">${segments(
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
