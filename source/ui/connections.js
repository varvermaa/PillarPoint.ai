// Connections view (V1 prototype). Cards are sample data and most actions are disabled and tagged planned.
// The one working action is the public GitHub import: it calls the connector API (API Gateway, then Lambda, then S3).
// Called by the router as drawConnections(id, query).
// Limits the screen shows. The backend must enforce the same limits again: this browser check is only a courtesy.
const CX_MAX_BYTES = 10 * 1024 * 1024;
const CX_UPLOAD_EXTENSIONS = [".csv", ".json"];

// Accepts "github.com/owner/repo" with an optional scheme, ".git" suffix and trailing slash, and nothing else:
// no other host, no plain http, no credentials, no port, no query, no branch paths. Returns { ok, repoPath } or { ok, reason }.
function cxParseGithubUrl(input) {
  const text = String(input ?? "").trim();
  if (!text) return { ok: false, reason: "Enter a GitHub repository URL." };
  if (/^http:/i.test(text)) return { ok: false, reason: "Use a secure link (https), not http." };
  const m = /^(?:https:\/\/)?github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/i.exec(text);
  // A repo name made only of dots would point at a parent folder.
  if (!m || /^\.+$/.test(m[2])) return { ok: false, reason: "Only public GitHub repositories are supported, like github.com/owner/repo." };
  return { ok: true, repoPath: m[1] + "/" + m[2] };
}

// file is { name, size } so the rule can be tested without a real File.
function cxCheckUpload(file) {
  const name = String(file?.name ?? "");
  const size = Number(file?.size);
  const dot = name.lastIndexOf(".");
  const ext = dot < 0 ? "" : name.slice(dot).toLowerCase();
  if (!CX_UPLOAD_EXTENSIONS.includes(ext)) return { ok: false, reason: "Only CSV or JSON files are supported." };
  if (!Number.isFinite(size) || size <= 0) return { ok: false, reason: "The file is empty." };
  if (size > CX_MAX_BYTES) return { ok: false, reason: "The file is larger than " + CX_MAX_BYTES / 1048576 + " MB." };
  return { ok: true };
}

// The one network address in the whole app. test.mjs allow-lists exactly this string, so changing it is a deliberate edit.
const CX_API_URL = "https://o0sqotgumi.execute-api.us-east-2.amazonaws.com/dev/import-github";

// Turns an API reply into one plain sentence for the status panel. Pure, so it can be tested without a network.
function cxExplainResponse(status, payload) {
  const body = payload && typeof payload === "object" ? payload : {};
  if (status === 200 && body.ok === true)
    return { ok: true, message: "Saved " + body.repo + " (" + body.bytes + " bytes). It is deleted after 14 days." };
  if (status === 403) return { ok: false, message: "The access key was not accepted." };
  if (status === 429) return { ok: false, message: "Too many requests. Wait a minute and try again." };
  if (typeof body.error === "string" && body.error) return { ok: false, message: body.error };
  return { ok: false, message: "Something went wrong (code " + status + ")." };
}

// Sends one import request. The key goes in a header, never in the address, and is not kept anywhere.
async function cxSend(repoPath, key) {
  try {
    const res = await fetch(CX_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: JSON.stringify({ repo: "github.com/" + repoPath }),
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch (e) {
      // A reply that is not JSON is explained by its status code alone.
    }
    return cxExplainResponse(res.status, payload);
  } catch (e) {
    return { ok: false, message: "Could not reach the import service. It only works from the published app, with a connection." };
  }
}

// The circular status panel: logo with a turning line while working, then a check or a cross with the reason below.
const cxLogoSrc = () => document.querySelector(".sidebar__brand img")?.src || "";
// After a successful import the next step is the Rules screen, where the columns get matched; failures only offer the close button.
const cxStatusHtml = (state, text) =>
  `<div class="cx-status cx-status--${state}" role="status" aria-live="polite" tabindex="-1"><div class="cx-ring">${state === "working" ? `<img alt="" src="${esc(cxLogoSrc())}">` : ""}</div><p class="cx-status__text">${esc(text)}</p>` +
  (state === "ok" ? `<button type="button" class="primary" data-do="cxGoRules">Set up rules</button>` : "") +
  `</div>`;

const cxRepoField = () =>
  `<div class="cx-repo"><label class="field" for="cxRepoUrl"><span class="field__label">Public GitHub repository</span><input id="cxRepoUrl" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="github.com/owner/repo" aria-describedby="cxRepoMsg"></label>` +
  `<label class="field" for="cxAccessKey"><span class="field__label">Access key</span><input id="cxAccessKey" type="password" autocomplete="off" spellcheck="false" aria-describedby="cxRepoMsg"></label>` +
  `<p class="cx-note">The key stays in this page's memory only. Imports are limited to ${CX_MAX_BYTES / 1048576} MB and deleted after 14 days.</p>` +
  `<button type="button" class="primary small" data-do="cxImport">Import repository</button><p id="cxRepoMsg" class="cx-note" role="status"></p></div>`;

const cxPlanned = (label) => `<span class="cx-planned"><button type="button" disabled>${esc(label)}</button>${statusTag("planned")}</span>`;
// Escape everything, then restore only <b> and </b>.
const cxBold = (s) => esc(s).replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>");
// True V1 status per setting. workspace.js stores the target design (On, US, 90 days), which is not shown.
const CX_V1 = {
  "Redact PII before any model call": statusTag("planned"),
  "Data region": esc("us-east-2 (Ohio) · only GitHub imports are stored"),
  "Retention after audit closes": esc("GitHub imports are deleted 14 days after import · nothing else is stored"),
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
  const drop = `<div class="cx-drop"><p><b>Drop a CSV or JSON file</b></p><p>Format <span class="mono">pillarpoint.transcripts/1</span>, or any CSV you map below · up to ${CX_MAX_BYTES / 1048576} MB</p>${cxPlanned("Choose file")}${cxRepoField()}<p class="cx-note">CSV and JSON upload isn't built yet (roadmap R7). To score a pre-release run today, use <a href="#compare/pre-release" data-inline-link>Compare vendors → Pre-release</a>.</p></div>`;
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

let cxBusy = false;
registerActions({
  // Close the panel, then let the router draw the Rules screen.
  cxGoRules() {
    dialog.close();
    location.hash = "#rules";
  },
  async cxImport() {
    if (cxBusy) return;
    const msg = $("#cxRepoMsg");
    const parsed = cxParseGithubUrl($("#cxRepoUrl").value);
    const key = $("#cxAccessKey").value.trim();
    // Mistakes the browser can see are shown inline; only a real request opens the status panel.
    const problem = !parsed.ok ? parsed.reason : !key ? "Enter your access key." : "";
    // textContent, not innerHTML: the text can echo what the user typed.
    msg.textContent = problem;
    msg.className = "cx-note tone-major";
    if (problem) return;
    cxBusy = true;
    pop("Importing repository", cxStatusHtml("working", "Importing " + parsed.repoPath + "…"));
    const result = await cxSend(parsed.repoPath, key);
    cxBusy = false;
    // The person may have closed the panel while waiting; then there is nothing to update.
    if (!dialog.open) return;
    $("#dialogTitle").textContent = result.ok ? "Import finished" : "Import failed";
    dialogBody.innerHTML = cxStatusHtml(result.ok ? "ok" : "fail", result.message);
    $("#dialogBody .cx-status").focus();
  },
});
