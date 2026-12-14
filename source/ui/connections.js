// Connections view (V1 prototype). Nothing here is built: cards are sample data, every action is disabled and tagged planned.
// Called by the router as drawConnections(id, query).
const cxPlanned = (label) => `<span class="cx-planned"><button type="button" disabled>${esc(label)}</button>${statusTag("planned")}</span>`;
// Escape everything, then restore only <b> and </b>.
const cxBold = (s) => esc(s).replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>");
// True V1 status per setting. workspace.js stores the target design (On, US, 90 days), which is not shown.
const CX_V1 = {
  "Redact PII before any model call": statusTag("planned"),
  "Data region": esc("Nothing stored · the app runs in your browser"),
  "Retention after audit closes": esc("Nothing stored · the app runs in your browser"),
  "Extraction model family": esc("No model calls in V1"),
  "Use de-identified data to improve models": esc("Off"),
};

function cxCard(c) {
  return `<section class="cx-card${c.connected ? "" : " cx-card--off"}" aria-label="${esc(c.name)}"><div class="cx-card__head"><h2>${esc(c.name)}</h2>${c.connected ? factChip("CONNECTED", "match") : severityTag("major", "NOT CONNECTED")}</div>` +
    `<p class="cx-what">${esc(c.what)}</p>` +
    (c.scopes ? `<p class="mono cx-scopes">${esc(c.scopes)}</p>` : "") +
    (c.synced ? `<p class="cx-sync">${esc(c.synced + (c.name === "Help desk" ? " · " + fmtInt(contactsTotal()) + " this period" : ""))}</p>` : "") +
    (c.action ? cxPlanned(c.action) : "") +
    `<p class="cx-tag">${statusTag("sample")}</p></section>`;
}

function cxImportBody() {
  const m = WORKSPACE.connections.mapping;
  const li = WORKSPACE.connections.lastImport;
  const drop = `<div class="cx-drop"><p><b>Drop a CSV or JSON file</b></p><p>Format <span class="mono">pillarpoint.transcripts/1</span>, or any CSV you map below · up to 50 MB</p>${cxPlanned("Choose file")}<p class="cx-note">File import isn't built yet (roadmap R7). To score a pre-release run today, use <a href="#compare/pre-release" data-inline-link>Compare vendors → Pre-release</a>.</p></div>`;
  const map = `<p class="cx-label"><b>Column mapping</b> · <span class="mono">${esc(m.file)}</span> ${statusTag("sample")}</p>` +
    dataTable({
      heads: ["Your column", "PillarPoint field", "Status"],
      rows: m.rows.map((r) => [r.column, r.field, { text: r.status === "matched" ? "✓ matched" : "? confirm", tone: r.status === "matched" ? "ok" : "major" }]),
      mono: true, rowHead: false, label: "Column mapping",
    });
  const last = `<div class="cx-last"><p><b>Last import</b> · ${esc(fmtInt(li.rows) + " rows")} · <span class="tone-ok">${esc(fmtInt(li.imported) + " imported and grading")}</span> · <span class="tone-major">${esc(fmtInt(li.attention) + " need attention")}</span> ${statusTag("sample")}</p>${cxPlanned("Download the " + li.attention + " rows")}<ul class="cx-errors">${li.errors.map((e) => `<li><span class="mono">${esc("Row " + e.row)}</span><span>${cxBold(e.html)}${e.more ? ` <span class="cx-more">${esc("+" + e.more + " more")}</span>` : ""}</span></li>`).join("")}</ul></div>`;
  return drop + map + last;
}

function drawConnections(id, query) {
  const dh = WORKSPACE.connections.dataHandling;
  $("#app").innerHTML =
    titleRow({ eyebrow: "Connectors aren't built yet. These cards show the sample workspace; every planned connection is read-only.", title: "Connections", actions: cxPlanned("+ Add connection") }) +
    `<div class="cx-cards">${WORKSPACE.connections.cards.map(cxCard).join("")}</div>` +
    `<div class="cx-grid">` +
    panel({ title: "Import AI vendor transcripts", sub: "For vendors without an API connection, and for pre-release test runs", body: cxImportBody() }) +
    panel({
      title: "Data handling", flush: true,
      body: dh.map(([label]) => `<div class="cx-dh"><span>${esc(label)}</span><b>${CX_V1[label] ?? statusTag("planned")}</b></div>`).join(""),
      foot: `${statusTag("planned")} ${esc("Pinned model and rule versions on every finding arrive with the rule engine (roadmap R2).")}`,
    }) + `</div>`;
}
