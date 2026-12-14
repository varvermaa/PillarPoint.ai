// Shared helpers and the action registry. Owned by the foundation; see source/ui/README.md.
const $ = (s) => document.querySelector(s);
// Escapes text for HTML (element content and quoted attributes). Always use it for user,
// case or run text. Written as plain /g replaces so static analysers recognise it.
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const art = {
  play: '<path d="M6 4v16l13-8z" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  report: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
  sheet: '<path d="M5 4h14v17H5zM9 2v4m6-4v4m-6 5h6m-6 5h6"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-10v2m0 8v2"/>',
  tag: '<path d="M3 4h10l8 9-8 8-10-9V4Z"/><circle cx="8.5" cy="9.5" r="1.4"/>',
  alert:
    '<path d="M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3Z"/><path d="M12 9v4m0 4h.01"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  lens: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  review: '<path d="M4 4h16v12H9l-5 4zM8 8h8m-8 4h4"/>',
};
const icon = (k) => `<svg aria-hidden="true" viewBox="0 0 24 24">${art[k]}</svg>`;
const btn = (label, doit, cls = "", ic = "", extra = "") =>
  `<button data-do="${doit}" class="${cls}" ${extra}>${ic ? icon(ic) : ""}${label}</button>`;
const opt = (v, k, label) =>
  `<option value="${esc(k)}" ${k == v ? "selected" : ""}>${esc(label)}</option>`;
// tone: ok | warn | danger | neutral | accent. Status colours mean status only.
const pill = (word, tone = "neutral") => `<span class="pill pill--${tone}">${esc(word)}</span>`;
const badge = (r) =>
  pill(
    r.status,
    r.status === "Regression" ? "danger" : r.after ? "ok" : r.b ? "warn" : "neutral",
  );
const dialog = $("#panel"),
  dialogBody = $("#dialogBody");
let notify;
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").hidden = false;
  clearTimeout(notify);
  notify = setTimeout(() => ($("#toast").hidden = true), 3500);
}
function pop(title, html, wide = false) {
  $("#dialogTitle").textContent = title;
  dialogBody.innerHTML = html;
  dialog.classList.toggle("wide", wide);
  if (!dialog.open) dialog.showModal();
  else $("#panel .close").focus();
  dialog.scrollTop = 0;
}
// ---- Run loader: a short, purely presentational progress panel shown before results ----
// Scoring is instant and local, so the wait is cosmetic. Step labels must describe work the app
// really does (never a model, API or network call). Labels are plain text; they are escaped here.
const LOADER_MS = 1200; // total time on screen; tune here
const LOADER_HOLD_MS = 150; // the last part of it shows every step done at 100%
const LOADER_REDUCED_MS = 300; // with reduced motion: show the done state this long, then finish
let loaderBusy = false;
function runLoader(steps, done) {
  if (loaderBusy || !dialog.open) return false; // a second trigger while one runs is ignored
  loaderBusy = true;
  $("#dialogTitle").textContent = "Running evaluation";
  dialog.scrollTop = 0;
  dialogBody.innerHTML = `<div class="loader" role="status" aria-live="polite" tabindex="-1">
 <p class="loader__note">Scoring runs locally in your browser.</p>
 <div class="loader__meta"><b class="loader__count"></b></div>
 <div class="loader__bar" role="progressbar" aria-label="Evaluation progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
 <ol class="loader__steps">${steps.map((label) => `<li class="loader__step" data-state="pending"><span class="loader__mark" aria-hidden="true"></span><span>${esc(label)}</span></li>`).join("")}</ol></div>`;
  // Lock the dialog: no buttons, no Escape, until the results are applied.
  dialog.querySelectorAll("button").forEach((b) => (b.disabled = true));
  const box = $(".loader"),
    bar = $(".loader__bar"),
    count = $(".loader__count"),
    rows = [...document.querySelectorAll(".loader__step")];
  box.focus();
  let shown = -1;
  // fraction is 0..1 of the progress bar. Step i is active while the bar is inside its share.
  function paint(fraction) {
    const active = Math.min(steps.length, Math.floor(fraction * steps.length));
    bar.setAttribute("aria-valuenow", Math.round(fraction * 100));
    bar.firstElementChild.style.width = fraction * 100 + "%";
    if (active === shown) return;
    shown = active;
    rows.forEach((li, i) => (li.dataset.state = i < active ? "done" : i === active ? "active" : "pending"));
    count.textContent = active >= steps.length ? "Complete" : `Step ${active + 1} of ${steps.length}`;
  }
  function finish() {
    loaderBusy = false;
    $("#panel .close").disabled = false;
    if (dialog.open) done(); // closed from outside mid-run (for example browser Back): drop the run
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    paint(1);
    setTimeout(finish, LOADER_REDUCED_MS);
    return true;
  }
  paint(0);
  const start = Date.now();
  const timer = setInterval(() => {
    if (!dialog.open) {
      // Closed from outside (for example browser Back): drop the run instead of applying it.
      clearInterval(timer);
      loaderBusy = false;
      $("#panel .close").disabled = false;
      return;
    }
    const elapsed = Date.now() - start;
    paint(Math.min(1, elapsed / (LOADER_MS - LOADER_HOLD_MS)));
    if (elapsed >= LOADER_MS) {
      clearInterval(timer);
      finish();
    }
  }, 40);
  return true;
}
// While the loader runs, Escape and clicks on the backdrop must not close the dialog.
dialog.addEventListener("keydown", (e) => {
  if (loaderBusy && e.key === "Escape") e.preventDefault();
});
dialog.addEventListener("cancel", (e) => {
  if (loaderBusy) e.preventDefault();
});
document.addEventListener(
  "click",
  (e) => {
    if (loaderBusy && (e.target === dialog || dialog.contains(e.target))) e.stopPropagation();
  },
  true,
);
function error(message) {
  $(".error").textContent = message;
  $(".error").scrollIntoView({ block: "nearest" });
}
function saveBlob(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const saveJSON = (obj, name) =>
  saveBlob(JSON.stringify(obj, null, 2), name + ".json", "application/json");

// ---- Action registry: every data-do="key" button calls actions[key](button) ----
// Each view file registers its own keys with registerActions({ key(b) {...} }).
const actions = {};
function registerActions(map) {
  for (const key of Object.keys(map)) {
    if (key in actions) throw Error('Action "' + key + '" is registered twice');
    actions[key] = map[key];
  }
}

// ---- Breadcrumb (removed in V3). Kept as a no-op so the older views that still call it keep working;
// the title row (titleRow) replaces it. ----
function setCrumb() {}

// ---- Shared page pieces. Arguments marked html are inserted as-is: escape user text first ----
// Legacy name for titleRow: `meta` (raw html) becomes the eyebrow line. New screens call titleRow.
function pageHeader({ title, meta = "", actions = "" }) {
  return titleRow({ title, eyebrowHtml: meta, actions });
}
// A KPI card. `act` makes it a button (data-do=act, data-key=key); tone: ok | warn | danger | neutral.
function kpi({ label, value, sub = "", tone = "", act = "", key = label }) {
  const inner = `<span class="kpi__label">${esc(label)}</span><span class="kpi__value">${value}</span>${sub ? `<span class="kpi__sub">${sub}</span>` : ""}`;
  const cls = "kpi" + (tone ? " kpi--" + tone : "");
  return act
    ? `<button class="${cls}" data-do="${act}" data-key="${esc(key)}">${inner}</button>`
    : `<div class="${cls}">${inner}</div>`;
}
// A card with a header row. title, sub and id are plain text (escaped here); tools, body and foot are
// raw html. flush: no body padding (use it when the body is a table or a list that runs edge to edge).
function panel({ title, sub = "", tools = "", body = "", foot = "", id = "", flush = false }) {
  const hid = id ? ` id="${esc(id)}"` : "";
  return `<section class="panel"${id ? ` aria-labelledby="${esc(id)}"` : ""}><div class="panel__head"><h2${hid}>${esc(title)}</h2>${sub ? `<p class="panel__sub">${esc(sub)}</p>` : ""}<div class="actions">${tools}</div></div><div class="panel__body${flush ? " panel__body--flush" : ""}">${body}</div>${foot ? `<p class="panel__foot">${foot}</p>` : ""}</section>`;
}
// A message box. tone: ok | warn | danger | info; ic: optional icon name.
function callout(tone, html, ic = "", extra = "") {
  return `<div class="callout callout--${tone}${ic ? " callout--icon" : ""}${extra ? " " + extra : ""}">${ic ? icon(ic) : ""}<div class="callout__body">${html}</div></div>`;
}
function segments(values, v, act) {
  return `<div class="seg" role="group">${values.map(([k, label]) => btn(label, act, "", "", `data-key="${esc(k)}" aria-pressed="${k == v}"`)).join("")}</div>`;
}
// Data table. Two shapes, chosen by `rows`:
// - rows = html strings from dtRow-style buttons (old shape): a CSS-grid list with --dt-cols (see dtCell).
// - rows = arrays of cells (V3 shape): a real <table class="dtable"> that matches the previews.
//   heads: string | {label, align: "right", w: "26%"}. A cell is a string (plain text, escaped) or
//   {text, html, tone: critical|major|ok, align: "right"}. The first cell of each row is the row header
//   unless rowHead is false. mono: numbers in IBM Plex Mono. foot: raw html note under the table.
function dataTable({ heads, rows, cols = "", empty = "No matching cases. Try another filter.", mono = false, rowHead = true, minWidth = 0, foot = "", label = "" }) {
  if (!(rows.length && Array.isArray(rows[0]))) {
    return `<div class="dt" style="${cols ? "--dt-cols:" + cols : ""}"><div class="dt__head">${heads.map((h) => `<span>${h}</span>`).join("")}</div>${rows.join("") || `<p class="dt__empty">${empty}</p>`}</div>`;
  }
  const hd = heads.map((h) => (typeof h === "string" ? { label: h } : h));
  const cell = (c, i) => {
    const o = typeof c === "object" && c !== null ? c : { text: c };
    const cls = [hd[i]?.align === "right" || o.align === "right" ? "dtable__r" : "", o.tone ? "tone-" + o.tone : ""].filter(Boolean).join(" ");
    const inner = o.html ?? esc(o.text);
    return i === 0 && rowHead ? `<th scope="row" class="${cls}">${inner}</th>` : `<td class="${cls}">${inner}</td>`;
  };
  const head = hd.map((h) => `<th scope="col" class="${h.align === "right" ? "dtable__r" : ""}"${h.w ? ` style="width:${esc(h.w)}"` : ""}>${esc(h.label)}</th>`).join("");
  const table = `<table class="dtable${mono ? " dtable--mono" : ""}"${minWidth ? ` style="min-width:${Number(minWidth)}px"` : ""}><thead><tr>${head}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map(cell).join("")}</tr>`).join("")}</tbody></table>`;
  return scrollTable(table, label || "Data table") + (foot ? `<p class="panel__foot">${foot}</p>` : "");
}
// One cell of a table row. head shows as the label when the table collapses to cards (<= 640px).
const dtCell = (head, html, cls = "") =>
  `<span class="dt__cell ${cls}" data-head="${head}">${html}</span>`;
const finder = () =>
  `<div class="search">${icon("search")}<input type="search" id="find" placeholder="Search cases" aria-label="Search cases" value="${esc(term)}"></div>`;
const groupSelect = () =>
  `<select id="cat" aria-label="Case group">${[
    ["All", "All cases"],
    ["Refund", "Refunds"],
    ["Promotion", "Promotions"],
  ]
    .map(([v, l]) => opt(cat, v, l))
    .join("")}</select>`;

// ===================== V3 shared components (contract: source/ui/README.md) =====================
// Every text argument is escaped here with esc(). Arguments named *Html are inserted raw.

// The title row at the top of every screen. eyebrow = plain text; mono = optional text shown in the mono
// font after " · " (for example the locked rule version); eyebrowHtml replaces both with raw html.
function titleRow({ eyebrow = "", mono = "", eyebrowHtml = "", title, actions = "" }) {
  const line = eyebrowHtml || esc(eyebrow) + (mono ? (eyebrow ? " · " : "") + `<span class="mono">${esc(mono)}</span>` : "");
  return `<header class="title-row"><div>${line ? `<p class="title-row__eyebrow">${line}</p>` : ""}<h1>${esc(title)}</h1></div>${actions ? `<div class="title-row__actions">${actions}</div>` : ""}</header>`;
}
// The standard audit title row: "Audit · December 2026 · rules v3 locked Dec 1".
const auditTitleRow = (title, actions = "") =>
  titleRow({ eyebrow: "Audit · " + WORKSPACE.period.label, mono: WORKSPACE.ruleSet.lockedLabel, title, actions });

// KPI tile. tone: "" | "critical" | "major". All text is escaped. Use inside <div class="kpi-grid">.
function kpiTile({ label, value, sub = "", tone = "" }) {
  return `<div class="kpi${tone ? " kpi--" + tone : ""}"><span class="kpi__label">${esc(label)}</span><span class="kpi__value">${esc(value)}</span>${sub ? `<span class="kpi__sub">${esc(sub)}</span>` : ""}</div>`;
}
// Severity tag, always text. severity: critical | major | minor | pass. label overrides the word
// (for example "CRITICAL · Overpaid $5"); size "lg" is the bigger evidence-header version.
function severityTag(severity, label = "", size = "") {
  const sev = String(severity).toLowerCase();
  return `<span class="sev sev--${esc(sev)}${size ? " sev--" + esc(size) : ""}">${esc(label || sev.toUpperCase())}</span>`;
}
// Method badge in mono. method: rule (solid) | judge (outline) | estimate (dashed).
function methodBadge(method) {
  const m = String(method).toLowerCase();
  return `<span class="method method--${esc(m)}">${esc(m.charAt(0).toUpperCase() + m.slice(1))}</span>`;
}
// Fact chip (factChip; also available as chip). tone: match (green) | mismatch (red) | neutral (grey) | accent (blue, "Expected ...").
const factChip = (text, tone = "neutral") => `<span class="chip chip--${esc(tone)}">${esc(text)}</span>`;
// One finding group row (a link). severity as in severityTag. count/amount are shown as "214 · $3.1K".
// meta is the grey sub-line. selected marks the row open in the evidence panel (aria-current).
function findingRow({ severity, title, count = "", amount = "", meta = "", href = "#findings", selected = false, key = "" }) {
  const figures = [typeof count === "number" ? fmtInt(count) : count, amount].filter(Boolean).join(" · ");
  return `<a class="frow${selected ? " frow--on" : ""}" href="${esc(href)}"${selected ? ' aria-current="true"' : ""}${key ? ` data-key="${esc(key)}"` : ""}>${severityTag(severity)}<span class="frow__title">${esc(title)}</span>${figures ? `<span class="frow__fig">${esc(figures)}</span>` : ""}${meta ? `<span class="frow__meta">${esc(meta)}</span>` : ""}</a>`;
}
// Chat bubble. role: customer (grey, left) | agent (accent-soft, right). text is escaped here; claim is the
// substring to highlight in critical red (first occurrence). Put bubbles in <div class="chat">.
function chatBubble(role, text, claim = "") {
  const i = claim ? text.indexOf(claim) : -1;
  const body = i < 0 ? esc(text) : esc(text.slice(0, i)) + `<mark class="claim">${esc(claim)}</mark>` + esc(text.slice(i + claim.length));
  return `<p class="bubble bubble--${role === "agent" ? "agent" : "customer"}">${body}</p>`;
}
// Right / Real / Stuck strip (verdictTriplet; also available as rrsStrip). Each of right, real, stuck is {ok: true | false | null, text}.
// ok true = green check, false = red cross, null = grey ellipsis (not evaluated yet).
function verdictTriplet({ right, real, stuck }) {
  const cell = (name, r) =>
    `<div class="rrs__cell"><p class="rrs__name">${name}</p><p class="rrs__val rrs__val--${r.ok === true ? "ok" : r.ok === false ? "bad" : "none"}">${r.ok === true ? "✓" : r.ok === false ? "✕" : "…"} ${esc(r.text)}</p></div>`;
  return `<div class="rrs">${cell("Right", right)}${cell("Real", real)}${cell("Stuck", stuck)}</div>`;
}
// Filter pill / toggle. act = data-do key (register it), key = data-key. variant: filter (grey pill, used for
// "Severity: All") | toggle (bigger; pressed = filled ink). pressed sets aria-pressed.
function filterPill({ label, act = "", key = "", pressed = null, variant = "filter" }) {
  return `<button type="button" class="fpill fpill--${esc(variant)}"${act ? ` data-do="${esc(act)}"` : ""}${key ? ` data-key="${esc(key)}"` : ""}${pressed === null ? "" : ` aria-pressed="${pressed}"`}>${esc(label)}</button>`;
}
const chip = factChip;
const rrsStrip = verdictTriplet;

// KPI strip from workspace.js. keys: any of contacts | rrs | overpaid | underpaid | billedBack.
// variant "findings" uses the Findings-screen wording (for example the 6.1% rate instead of the 1,906 count).
const kpiStrip = (keys, variant = "overview") =>
  `<div class="kpi-grid">${keys.map((k) => kpiTile(kpiData(k, variant))).join("")}</div>`;
// The one reporting period as a non-interactive label (there is a single period in the sample workspace).
const periodChip = () => `<span class="period-chip">${esc(WORKSPACE.period.range)}</span>`;
// Honest status of a feature or setting. kind: working | sample | planned.
function statusTag(kind) {
  const label = { working: "Working", sample: "Sample data", planned: "Planned" }[kind] || kind;
  return `<span class="status status--${esc(kind)}">${esc(label)}</span>`;
}
// The footnote shown on every screen. suffix is plain text appended after the sample label.
const sampleNote = (suffix = "") => `<p class="sample-note">${esc(SAMPLE_LABEL + (suffix ? " · " + suffix : ""))}</p>`;
// Wide tables scroll inside this box (keyboard focusable) instead of scrolling the page. html is raw.
const scrollTable = (html, label) => `<div class="scroll-table" tabindex="0" role="region" aria-label="${esc(label)}">${html}</div>`;
