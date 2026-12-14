const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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
const pill = (word, tone = "neutral") => `<span class="pill ${tone}">${esc(word)}</span>`;
const badge = (r) =>
  pill(
    r.status,
    r.status === "Regression" ? "coral" : r.after ? "green" : r.b ? "ochre" : "neutral",
  );
const dialog = $("#panel"),
  article = $("article");
let notify;
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").hidden = false;
  clearTimeout(notify);
  notify = setTimeout(() => ($("#toast").hidden = true), 3500);
}
function pop(title, html, wide = false) {
  $("#dialogTitle").textContent = title;
  article.innerHTML = html;
  dialog.classList.toggle("wide", wide);
  if (!dialog.open) dialog.showModal();
  else $("#panel .close").focus();
  dialog.scrollTop = 0;
}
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
function hero(kicker, title, sub, actions) {
  return `<section class="hero"><div class="cap">${kicker}</div><h1>${title}</h1><p>${sub}</p><div class="actions">${actions}</div></section>`;
}
function segments(values, v, act) {
  return `<div class="tabs">${values.map(([k, label]) => btn(label, act, "", "", `data-key="${esc(k)}" aria-pressed="${k == v}"`)).join("")}</div>`;
}
const finder = () =>
  `<div class="finder">${icon("search")}<input type="search" id="find" placeholder="Search cases" aria-label="Search cases" value="${esc(term)}"></div>`;
const groupSelect = () =>
  `<select id="cat" aria-label="Case group">${[
    ["All", "All cases"],
    ["Refund", "Refunds"],
    ["Promotion", "Promotions"],
  ]
    .map(([v, l]) => opt(cat, v, l))
    .join("")}</select>`;
