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
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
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

// ---- Top bar breadcrumb: the view name, then optional context (the brand is in the sidebar) ----
function setCrumb(...parts) {
  $("#crumb").innerHTML = parts
    .map(
      (p, i) =>
        (i ? '<span class="sep" aria-hidden="true">/</span>' : "") +
        `<span${i === parts.length - 1 ? ' aria-current="page"' : ""}>${esc(p)}</span>`,
    )
    .join("");
}

// ---- Shared page pieces. Arguments marked html are inserted as-is: escape user text first ----
function pageHeader({ title, meta = "", actions = "" }) {
  return `<header class="page-header"><div><h1 class="page-header__title">${esc(title)}</h1>${meta ? `<p class="page-header__meta">${meta}</p>` : ""}</div><div class="page-header__actions">${actions}</div></header>`;
}
// A KPI card. `act` makes it a button (data-do=act, data-key=key); tone: ok | warn | danger | neutral.
function kpi({ label, value, sub = "", tone = "", act = "", key = label }) {
  const inner = `<span class="kpi__label">${esc(label)}</span><span class="kpi__value">${value}</span>${sub ? `<span class="kpi__sub">${sub}</span>` : ""}`;
  const cls = "kpi" + (tone ? " kpi--" + tone : "");
  return act
    ? `<button class="${cls}" data-do="${act}" data-key="${esc(key)}">${inner}</button>`
    : `<div class="${cls}">${inner}</div>`;
}
function panel({ title, tools = "", body = "" }) {
  return `<section class="panel"><div class="panel__head"><h2>${esc(title)}</h2><div class="actions">${tools}</div></div><div class="panel__body">${body}</div></section>`;
}
// A message box. tone: ok | warn | danger | info; ic: optional icon name.
function callout(tone, html, ic = "", extra = "") {
  return `<div class="callout callout--${tone}${ic ? " callout--icon" : ""}${extra ? " " + extra : ""}">${ic ? icon(ic) : ""}<div class="callout__body">${html}</div></div>`;
}
function segments(values, v, act) {
  return `<div class="seg" role="group">${values.map(([k, label]) => btn(label, act, "", "", `data-key="${esc(k)}" aria-pressed="${k == v}"`)).join("")}</div>`;
}
// Data table. heads: column titles; rows: html strings from dtRow(); cols: CSS grid columns.
function dataTable({ heads, rows, cols = "", empty = "No matching cases. Try another filter." }) {
  return `<div class="dt" style="${cols ? "--dt-cols:" + cols : ""}"><div class="dt__head">${heads.map((h) => `<span>${h}</span>`).join("")}</div>${rows.join("") || `<p class="dt__empty">${empty}</p>`}</div>`;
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
