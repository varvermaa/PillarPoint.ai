// App shell: hash routing, sidebar data, global listeners and boot. Owned by the foundation.
// This file must stay last in build.mjs: it captures cleanCopy and then calls render().
// Route table. draw(id, query) fills #app. The hash format is #<view>/<id>?k=v, for example
// #findings?severity=critical or #rules/R-07 (id = "R-07", query = {}). id is "" when absent.
const views = {
  overview: { title: "Overview", draw: (id, query) => drawOverview(id, query) },
  findings: { title: "Findings", draw: (id, query) => drawFindings(id, query) },
  conversations: { title: "Conversations", draw: (id, query) => drawConversations(id, query) },
  compare: { title: "Compare vendors", draw: () => home() }, // today's Evaluations view
  rules: { title: "Rules", draw: () => judge() }, // today's Judge lab view
  tests: { title: "Test cases", draw: () => dataset() }, // today's Test cases view
  connections: { title: "Connections", draw: (id, query) => drawConnections(id, query) },
};
// Old hashes keep working: they are replaced (no extra history entry) with the new route.
const legacyHashes = { evaluations: "compare/pre-release", dataset: "tests", judge: "rules/judge" };
const defaultRoute = "overview";
function parseHash() {
  const [path, qs = ""] = location.hash.slice(1).split("?");
  const [name, ...rest] = path.split("/");
  let id = rest.join("/");
  try {
    id = decodeURIComponent(id);
  } catch (e) {}
  return { name, id, query: Object.fromEntries(new URLSearchParams(qs)) };
}
let sampleSuffix = "";
// A view may add a short plain-text note after the sample label, for example "vendors anonymized".
function setSampleNote(suffix = "") {
  sampleSuffix = suffix;
  $("#sampleNote").innerHTML = `<span class="proto-tag">${esc(PROTOTYPE_TAG)}</span>${sampleNote(suffix)}`;
}
function render() {
  let route = parseHash();
  const legacy = legacyHashes[route.name];
  if (legacy || !(route.name in views)) {
    history.replaceState(null, "", "#" + (legacy || defaultRoute));
    route = parseHash();
  }
  tab = route.name; // the older views read `tab` ("compare", "tests", "rules")
  dialog.close();
  resetFilters();
  document
    .querySelectorAll(".sidebar__nav a.nav-item")
    .forEach((a) =>
      a.getAttribute("href") === "#" + tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"),
    );
  document.title = views[tab].title + " · PillarPoint.ai";
  setSampleNote();
  views[tab].draw(route.id, route.query);
  window.scrollTo(0, 0);
}
// Sidebar badge and footer come from the sample workspace, so they cannot disagree with the screens.
function drawSidebar() {
  $("#findingsBadge").textContent = fmtInt(findingsTotal());
  $("#sidebarFoot").innerHTML = `<p class="sidebar__name">${esc(WORKSPACE.name)}</p><p>${esc(WORKSPACE.systems)}</p>${WORKSPACE.readOnly ? '<p class="sidebar__ro">Read-only</p>' : ""}<span class="proto-tag">${esc(PROTOTYPE_TAG)}</span>`;
}
// "Export audit report": a local HTML file of the sample workspace, labeled as sample data. No network.
function auditReportHtml() {
  const tile = (k) => {
    const d = kpiData(k);
    return `<li><b>${esc(d.label)}</b>: ${esc(d.value)} (${esc(d.sub)})</li>`;
  };
  const types = WORKSPACE.issueTypes.map(issueTypeRow).map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${fmtInt(r.contacts)}</td><td>${esc(rateText(r.right))}</td><td>${esc(rateText(r.real))}</td><td>${esc(rateText(r.stuck))}</td><td>${esc(r.method)}</td></tr>`).join("");
  const groups = WORKSPACE.findingGroups.map((g) => `<li>${esc(g.severity.toUpperCase())} · ${esc(g.title)} · ${fmtInt(groupCount(g))}${groupCents(g) ? " · " + esc(fmtUsdK(groupCents(g))) : ""} · ${esc(g.issueType)} · ${esc(g.tier)} · ${esc(g.method)}</li>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Audit report (sample)</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}th,td{border:1px solid gray;padding:6px 10px;text-align:left}.sample{border:2px dashed currentColor;padding:8px 12px;font-weight:600}</style></head><body><p class="sample">${esc(PROTOTYPE_TAG)} · ${esc(SAMPLE_LABEL)}</p><h1>Audit report · ${esc(WORKSPACE.period.label)}</h1><p>${esc(WORKSPACE.ruleSet.lockedLabel)} · ${esc(WORKSPACE.name)}</p><ul>${["contacts", "rrs", "overpaid", "underpaid", "billedBack"].map(tile).join("")}</ul><h2>Checks by issue type</h2><table><thead><tr><th>Issue type</th><th>Contacts</th><th>Right</th><th>Real</th><th>Stuck</th><th>Method</th></tr></thead><tbody>${types}</tbody></table><h2>Finding groups</h2><ul>${groups}</ul><p>${esc(SAMPLE_LABEL)}</p></body></html>`;
}
registerActions({
  close: () => dialog.close(),
  auditReport: () => saveBlob(auditReportHtml(), "pillarpoint-sample-audit-report.html", "text/html"),
});
// The skip link must not change the hash (the hash is the route): focus the main area instead.
document.querySelector(".skip").addEventListener("click", (e) => {
  e.preventDefault();
  $("#app").focus();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-do]");
  if (b) {
    const run = actions[b.dataset.do];
    if (run) run(b);
    else console.warn("No action registered for data-do=" + b.dataset.do);
  }
  if (e.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close();
  }
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "base" || el.id === "target") {
    const idx = Number(el.value);
    if (el.id === "base") {
      if (idx === target) target = base;
      base = idx;
    } else {
      if (idx === base) base = target;
      target = idx;
    }
    page = 0;
    filter = "Failures";
    comparison();
  }
  if (el.id === "cat") {
    cat = el.value;
    page = 0;
    filter = "Failures";
    if (tab === "tests") dataset();
    else comparison();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "find") {
    term = e.target.value;
    page = 0;
    list();
  }
});
window.addEventListener("hashchange", render);
drawSidebar();
const cleanCopy = "<!doctype html>\n" + document.documentElement.outerHTML;
render();
