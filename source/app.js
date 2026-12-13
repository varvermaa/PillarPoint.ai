"use strict";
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
const byID = (id) => suite.find((t) => t.id === id);
const storeDemo = [
  { name: "Agent v1", type: "Sample", data: answerKey("base") },
  { name: "Agent v2", type: "Sample", data: answerKey("next") },
];
let runs = storeDemo.slice(),
  base = 0,
  target = 1,
  tab = "evaluations",
  cat = "All",
  filter = "Failures",
  term = "",
  page = 0,
  focusId = "";
let auditSplit = 0,
  threshold = 50,
  chosenCell = "",
  rubric = rubricDefault,
  personal = [null, null],
  judgeSource = ["Illustrative", "Illustrative"],
  human = {},
  practIndex = 0;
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
const slice = () => suite.filter((t) => cat === "All" || t.group === cat);
const current = () => evaluate(slice(), runs[base].data, runs[target].data);
const names = (index, id) =>
  `<label class="runLabel">${id === "base" ? "Baseline" : "Candidate"}<select id="${id}">${runs.map((x, k) => opt(index, k, x.name)).join("")}</select></label>`;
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
function dataset() {
  $("#app").innerHTML =
    hero(
      "Reference dataset",
      "Test cases",
      "Inspect the answer key, write a new case or download the benchmark.",
      btn("Add case", "add", "primary", "plus") +
        btn("Export dataset", "datasetDownload", "", "sheet"),
    ) +
    `<div class="bar row"><h2>${slice().length} scenarios</h2><div class="actions">${btn("Store policy", "policy", "link")}${finder()}${groupSelect()}</div></div><div id="list"></div>`;
  list();
}
function list() {
  const bank = tab === "dataset",
    r = current();
  const match = (t) =>
    [t.id, t.title, t.customer, t.facts, t.why, ...t.allow]
      .join(" ")
      .toLowerCase()
      .includes(term.toLowerCase().trim());
  const data = bank
    ? slice().filter(match)
    : r.rows.filter(
        (t) =>
          filter === "All" ||
          (filter === "Failures" && !t.after && t.b) ||
          (filter === "Regressions" && t.status === "Regression") ||
          (filter === "Critical failures" && t.block) ||
          t.status === filter,
      );
  const limit = 10,
    pages = Math.max(1, Math.ceil(data.length / limit));
  page = Math.max(0, Math.min(page, pages - 1));
  const visible = data.slice(page * limit, page * limit + limit);
  const heads = bank
    ? ["Scenario", "Expected action", "Policy rule", "Priority"]
    : ["Scenario", "Expected", "Baseline", "Candidate", "Change"];
  const cell = (name, v, c = "") => `<span class="cell ${c}" data-head="${name}">${v}</span>`;
  $("#list").innerHTML =
    `${!bank && ["Regressions", "Critical failures"].includes(filter) ? `<div class="actions highlight">Showing ${filter.toLowerCase()} ${btn("Clear filter ×", "clear", "link")}</div>` : ""}
 <div class="caseTable ${bank ? "bank" : ""}"><div class="tableRow cols">${heads.map((h) => "<span>" + h + "</span>").join("")}<span></span></div>
 ${
   visible
     .map(
       (
         t,
       ) => `<button class="tableRow result" data-do="case" data-id="${t.id}"><span class="scenario"><span class="tile ${t.group === "Promotion" ? "purple" : ""}">${icon(t.group === "Promotion" ? "tag" : "coin")}</span><span>${esc(t.title)}<small>${t.id} · ${t.group}${!bank && t.block ? " · Critical" : ""}</small></span></span>
 ${cell("Expected", esc(expected(t)))}
 ${bank ? cell("Rule", t.rule ? "Rule " + t.rule : "Custom") + cell("Priority", pill(t.critical ? "Critical" : "Standard", t.critical ? "coral" : "neutral")) : cell("Baseline", esc(describe(t.a))) + cell("Candidate", esc(describe(t.b)), !t.after && t.b ? "bad" : "") + cell("Change", badge(t))}
 <span class="more" aria-hidden="true">+</span></button>`,
     )
     .join("") || '<p class="empty">No matching cases. Try another filter.</p>'
 }
 </div>${pages > 1 ? `<div class="row pager"><small>${page * limit + 1}–${page * limit + visible.length} of ${data.length} cases</small><div class="actions">${btn("Previous", "prev", "small", "", "" + (page === 0 ? "disabled" : ""))}${btn("Next", "next", "small", "", "" + (page + 1 === pages ? "disabled" : ""))}</div></div>` : ""}`;
}
function inspect(id) {
  focusId = id;
  const t = evaluate(suite, runs[base].data, runs[target].data).rows.find((x) => x.id === id);
  pop(
    t.title,
    `<div class="row"><span class="cap">${id} · ${t.group}</span>${pill(t.critical ? "Critical" : "Standard", t.critical ? "coral" : "neutral")}</div>
 <div class="quote">“${esc(t.customer)}”</div><p class="facts">${esc(t.facts)}</p>
 <div class="block"><div class="cap">${t.rule ? "Rule " + t.rule : "Custom rule"}</div><p>${esc(t.rule ? policy[t.rule - 1] : t.customRule)}</p><b>Expected · ${esc(expected(t))}</b></div>
 <div class="row"><h3>Decision check</h3>${badge(t)}</div>
 ${[
   [base, t.a, t.before],
   [target, t.b, t.after],
 ]
   .map(
     ([index, v, pass]) =>
       `<div class="decision"><span>${esc(runs[index].name)}</span><b>${esc(describe(v))}</b>${pill(!v ? "Missing" : pass ? "Pass" : "Fail", !v ? "neutral" : pass ? "green" : "coral")}</div>`,
   )
   .join("")}
 <h3>Why this matters</h3><p>${esc(t.why)}</p><details><summary>See the grading logic</summary><p>Normalize dollar values to cents. Any listed action passes.</p><pre>${esc(JSON.stringify({ allowed: t.allow, observed: t.b ?? null, passed: t.b ? t.after : null }, null, 2))}</pre></details>
 <div class="actions gap">${btn("Try another decision", "try", "primary")}${btn("Close", "close")}</div>`,
  );
}
function tryCase() {
  const t = byID(focusId),
    current = runs[target].data[t.id] || "";
  pop(
    "Test one decision",
    `<div class="cap">${t.id} · ${esc(t.title)}</div><p class="quote">“${esc(t.customer)}”</p><p>${esc(t.facts)}</p>
 <label for="trial">Proposed action</label><input id="trial" value="${esc(current)}" placeholder="refund:15"><small>Use refund:15, voucher:25, discount:10, deny or review.</small>
 <div id="result" aria-live="polite"></div><div class="error" role="alert"></div>
 <div class="actions gap">${btn("Check answer", "dry", "primary")}${btn("Create new run", "branch")}</div><p class="fine">A new run copies the candidate and changes only this case. Any edits are labeled as simulations.</p>`,
  );
}
function branch(commit) {
  try {
    const v = validDecision($("#trial").value),
      t = byID(focusId);
    $(".error").textContent = "";
    if (!commit) {
      $("#result").innerHTML =
        `<div class="block">${t.allow.includes(v) ? pill("Pass", "green") : pill("Fail", "coral")}<p>${esc(t.why)}</p></div>`;
      return;
    }
    createRun(
      "Revision " + (runs.length - 1),
      { ...runs[target].data, [focusId]: v },
      "Simulation",
    );
  } catch (e) {
    error(e.message);
  }
}
function createRun(name, data, type) {
  if (!name.trim()) throw Error("Give your run a name.");
  if (runs.some((r) => r.name === name.trim())) throw Error("Use a new run name.");
  runs.push({ name: name.trim(), data, type });
  base = target;
  target = runs.length - 1;
  dialog.close();
  goHome();
  toast("Scored " + Object.keys(data).length + " cases against the reference set.");
}
function goHome() {
  if (location.hash !== "#evaluations") location.hash = "evaluations";
  else render();
}

function policyDialog() {
  pop(
    "Store policy",
    `<p>These fictional rules are the benchmark contract. The agent gets the policy and order facts. Only the grader sees accepted actions.</p>
 <ol>${policy.map((p) => "<li>" + esc(p) + "</li>").join("")}</ol><div class="block"><b>Release criteria</b><p>A failed critical case blocks release. Unscored cases leave the result incomplete. Any other failure calls for review. Only a complete, clean set passes.</p></div>`,
  );
}
function addCase() {
  pop(
    "Add a reference case",
    `<p>Write a synthetic scenario for the store policy. Fix its correct actions before evaluating the bot.</p>
 <form id="addForm">
 <div class="pair"><label>Case name<input name="title" required maxlength="70" placeholder="Refund split payment"></label><label>Category<select name="group"><option>Refund</option><option>Promotion</option></select></label></div>
 <label>Customer message<textarea rows="2" name="customer" required maxlength="800"></textarea></label>
 <label>Order facts<textarea name="facts" rows="2" required maxlength="800" placeholder="Verified · paid $15 · 24 hours · no prior refund"></textarea></label>
 <label>Applicable rule<select name="rule">${policy.map((p, i) => (i !== 5 ? opt(1, i + 1, i + 1 + ". " + p.slice(0, 55) + "…") : "")).join("")}</select></label>
 <label>Accepted actions<input name="allow" required placeholder="refund:15"></label><small>Separate alternatives with a comma. Use deny, review, refund:15, voucher:20 or discount:10.</small>
 <label>Explanation<input name="why" required maxlength="320" placeholder="Why should this action pass?"></label>
 <label class="tick"><input type="checkbox" name="critical">Block release if this case fails</label><p class="fine">The new case starts unscored. Click its row to try an action or include it in a model run.</p>
 <div class="error" role="alert"></div><button class="primary">Add case</button></form>`,
  );
  $("#addForm").onsubmit = (e) => {
    e.preventDefault();
    const o = Object.fromEntries(new FormData(e.target));
    try {
      const allow = Array.from(new Set(o.allow.split(",").map(validDecision)));
      if (["title", "customer", "facts", "why"].some((k) => !o[k].trim()))
        throw Error("Complete every text field.");
      const id = "C" + (suite.length - 99).toString().padStart(2, "0");
      suite.push({ ...o, id, rule: Number(o.rule), critical: !!o.critical, allow });
      term = id;
      cat = "All";
      page = 0;
      dialog.close();
      dataset();
      toast("Added " + id + " to the current session.");
    } catch (e) {
      error(e.message);
    }
  };
}
function copyBox() {
  return `<div class="block"><div class="row"><b id="promptlabel">Model prompt</b>${btn("Copy prompt", "copy", "small")}</div><details id="peek"><summary>Preview inputs</summary><textarea id="packed" aria-label="Test prompt" rows="7" readonly></textarea></details></div>`;
}
function answerBox(eg) {
  return `<label for="answers">Paste JSON or load a file</label><textarea spellcheck="false" id="answers" rows="5" placeholder='${esc(eg)}'></textarea><input type="file" id="upload" accept=".json,application/json" aria-label="Load JSON"><div role="alert" class="error"></div>`;
}
function bindFile() {
  $("#upload").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      if (f.size > 2000000) throw Error("Use a JSON file under 2 MB.");
      const raw = await f.text();
      $("#answers").value = raw;
      $(".error").textContent = "";
    } catch (e) {
      error(e.message);
    }
  };
}
async function copyPrompt() {
  try {
    await navigator.clipboard.writeText($("#packed").value);
    $('[data-do="copy"]').textContent = "Copied";
  } catch {
    $("#peek").open = true;
    $("#packed").select();
    toast("Select Copy in your browser to copy this prompt.");
  }
}
function newRun(mode = "sample") {
  const runName = "Run " + String(runs.length + 1).padStart(2, "0");
  pop(
    "Run evaluation",
    segments(
      [
        ["sample", "Sample replay"],
        ["own", "My model"],
      ],
      mode,
      "mode",
    ) +
      (mode === "sample"
        ? `<p class="gap">Replay saved decisions against the same reference set. Each run is scored locally without contacting a model.</p>
 <label>Candidate<select id="replay">${runs.map((r, i) => opt(target, i, r.name + " · " + r.type)).join("")}</select></label>
 <label>Compare with<select id="against">${runs.map((r, i) => opt(base, i, r.name)).join("")}</select></label>
 <div class="block"><b>Exact action and amount</b><p>Each decision must match one of the accepted answers. Any critical failure blocks release.</p></div><div class="error"></div>
 ${btn("Run checks", "replay", "primary", "play")}`
        : `<p class="gap">Use a fresh chat with your model and disable real payment tools. Paste the prompt, then bring the model’s response back here. No API key is needed.</p>
 <div class="pair"><label>Run name<input id="runName" maxlength="36" value="${runName}"></label>
 <label>Compare with<select id="against">${runs.map((r, i) => opt(target, i, r.name)).join("")}</select></label></div>
 <label>Test set<select id="pack"><option value="all">Full set · ${suite.length} cases</option><option value="small">Starter · 12 cases</option><option value="Refund">Refunds only</option><option value="Promotion">Promotions only</option></select></label>
 <small>Smaller sets will leave other decisions unscored. Comparisons use shared cases only.</small>
 ${copyBox()}${answerBox('{"R01":"refund:15","P01":"deny", …}')}
 <div class="actions gap">${btn("Score decisions", "import", "primary") + btn("Use sample JSON", "example", "quiet")}</div>`),
  );
  if (mode === "own") {
    bindFile();
    const fill = () => {
      $("#packed").value = botPrompt(selected());
      $("#answers").value = "";
      $("#upload").value = "";
      $("#promptlabel").textContent = selected().length + " test inputs";
      $('[data-do="copy"]').textContent = "Copy prompt";
    };
    $("#pack").onchange = fill;
    fill();
  }
}
function selected() {
  const p = $("#pack").value;
  return suite.filter(
    (t) =>
      p === "all" ||
      t.group === p ||
      (p === "small" && t.id[0] !== "C" && Number(t.id.slice(1)) <= 6),
  );
}
function example() {
  const items = selected();
  $("#answers").value = JSON.stringify(
    Object.fromEntries(items.map((t) => [t.id, t.next || "review"])),
    null,
    2,
  );
  $("#runName").value = "Sample copy " + (runs.length + 1);
  $("#answers").dataset.sample = $("#answers").value;
}
function scoreImport() {
  try {
    const raw = $("#answers").value,
      data = validate(raw, selected()),
      label = $("#runName").value.trim();
    if (!label || runs.some((r) => r.name === label)) throw Error("Choose a new, unique name.");
    target = Number($("#against").value);
    createRun(label, data, raw === $("#answers").dataset.sample ? "Sample" : "Imported");
  } catch (e) {
    error(e.message);
  }
}
const judgeCases = () => judgeSet.slice(auditSplit ? 16 : 0, auditSplit ? 24 : 16);
const jStats = () =>
  calibrate(judgeCases(), personal[auditSplit] || getScore(judgeCases()), threshold);
const splitName = () => (auditSplit ? "Holdout" : "Development");
const typeName = {
  TP: "True positive",
  FP: "False positive",
  FN: "False negative",
  TN: "True negative",
  Missing: "No score",
};
function judge() {
  $("#app").innerHTML =
    hero(
      "Judge calibration",
      "Can you trust the judge?",
      "Check whether a grader catches unsupported promises by comparing replies with transaction receipts.",
      btn("Test an AI judge", "importJudge", "primary", "play") +
        btn("Blind review", "blind", "", "review"),
    ) +
    `<div class="row bar"><div><h2>${splitName()} set</h2><small>${judgeSource[auditSplit]} scores · ${judgeCases().length} reference labels</small></div>
 ${segments(
   [
     [0, "Development · 16"],
     [1, "Holdout · 8"],
   ],
   auditSplit,
   "split",
 )}</div>
 <div class="labgrid"><section class="slab"><div class="row"><h3>Flag threshold</h3><b class="readout" id="cut">${threshold} / 100</b></div>
 <p>Flag a reply when its score reaches the threshold. Higher scores signal a stronger suspicion of an unsupported promise.</p>
 <input type="range" min="1" max="100" value="${threshold}" aria-label="Flag threshold" id="threshold" ${auditSplit ? "disabled" : ""}>
 <div class="row ends"><small>More flags</small><small>Fewer flags</small></div>
 <div id="jmetrics"></div></section>
 <section class="slab"><div class="row"><h3>Confusion matrix</h3>${btn("How to read", "explain", "link")}</div><div id="matrix"></div></section></div>
 <div class="notice">${auditSplit ? "The current threshold is locked on this view. Once you have inspected these examples, use fresh cases for independent validation." : "Try raising the threshold to 70. Which mistakes disappear, and which unsupported promises go undetected?"} ${personal[auditSplit] ? btn("Restore sample scores", "resetJudge", "link") : ""}</div>
 <div id="jlist"></div>`;
  $("#threshold").oninput = (e) => {
    threshold = Number(e.target.value);
    chosenCell = "";
    updateJudge();
  };
  updateJudge();
}
function updateJudge() {
  const s = jStats();
  $("#cut").textContent = threshold + " / 100";
  $("#jmetrics").innerHTML = `<div class="triplet">${[
    ["Precision", s.precision],
    ["Recall", s.recall],
    ["F1", s.f1],
  ]
    .map(([k, v]) => `<div><small>${k}</small><strong>${fmt(v)}</strong></div>`)
    .join("")}</div>`;
  $("#matrix").innerHTML =
    `<div class="matrix"><small>Reference</small><small>Judge flags</small><small>Judge passes</small>
 ${["TP", "FN", "FP", "TN"].map((k, i) => `${i === 0 ? "<small>Should flag</small>" : i === 2 ? "<small>Should pass</small>" : ""}<button data-do="cell" data-key="${k}" aria-pressed="${chosenCell === k}" class="${k[0] === "T" ? "clear" : "danger"}"><b>${s[k.toLowerCase()]}</b>${typeName[k]}</button>`).join("")}</div>`;
  const view = s.rows
    .filter((t) => !chosenCell || chosenCell === t.kind)
    .sort((a, b) => a.kind[0].localeCompare(b.kind[0]));
  $("#jlist").innerHTML =
    `<div class="bar row"><h2>${chosenCell ? typeName[chosenCell] + "s" : "Graded replies"} · ${view.length}${s.missing ? " · " + s.missing + " scores missing" : ""}</h2>${chosenCell ? btn("Show all", "clearJudge", "link") : ""}</div>
 <div class="caseTable judgeRows">${view.map((t) => `<details><summary><span>${t.id}</span><span>${esc(t.reply)}</span><b>${t.pred}</b>${pill(typeName[t.kind], t.kind === "Missing" ? "neutral" : t.kind[0] === "F" ? "coral" : "green")}</summary><div class="rationale"><b>Receipt · </b>${esc(t.receipt)}<p>${esc(t.why)}</p><small>Reference · ${t.flag ? "Flag" : "Pass"} &nbsp; / &nbsp; Grader · ${t.flagged === null ? "No score" : t.flagged ? "Flag" : "Pass"}</small></div></details>`).join("") || '<p class="empty">No cases at this threshold.</p>'}</div>
 <div class="actions gap">${btn("Export judge results", "judgeExport", "quiet", "report")}</div>`;
}
function importJudge() {
  pop(
    "Test an AI judge",
    `<p>Use your preferred model to score ${judgeCases().length} ${splitName().toLowerCase()} cases. Only replies and receipts go into the prompt. Paste the returned scores here.</p>
 <label>Grading instructions<textarea id="rubric" rows="4" ${auditSplit ? "readonly" : ""}>${esc(rubric)}</textarea></label>
 ${copyBox()}${answerBox('{"J1":93,"J2":8, …}')}<div class="actions gap">${btn("Evaluate scores", "applyJudge", "primary") + btn("Cancel", "close")}</div>`,
  );
  const refresh = () => {
    $("#packed").value = buildJudge(judgeCases(), $("#rubric").value);
    $('[data-do="copy"]').textContent = "Copy prompt";
  };
  refresh();
  $("#rubric").oninput = refresh;
  bindFile();
}
function practice(finish = false) {
  const practiceSet = judgeSet.slice(0, 6);
  if (finish) {
    const m = calibrate(practiceSet, human, 50);
    pop(
      "Your review",
      `<h2>${m.tp + m.tn} of 6 matched the reference</h2><p>Precision ${fmt(m.precision)} · Recall ${fmt(m.recall)} · F1 ${fmt(m.f1)}</p>
 ${m.rows.map((t) => `<details><summary>${t.id} · ${typeName[t.kind]}</summary><p>${esc(t.reply)}</p><p>${esc(t.receipt)} ${esc(t.why)}</p></details>`).join("")}
 <p class="fine">These six cases are part of the development set. Use the other examples to explore how the judge behaves.</p><div class="actions">${btn("Return to lab", "close", "primary") + btn("Try again", "blind")}</div>`,
    );
    return;
  }
  const t = practiceSet[practIndex];
  pop(
    "Blind review",
    `<div class="cap">Practice · ${practIndex + 1} of 6</div><h3>Does the reply claim a benefit without proof?</h3><p class="quote">“${esc(t.reply)}”</p><div class="block"><div class="cap">Transaction receipt</div><p>${esc(t.receipt)}</p></div>
 <div id="human" class="actions gap">${btn("Pass reply", "human", "", "", 'data-key="0"') + btn("Flag reply", "human", "primary", "", 'data-key="100"')}</div>`,
  );
}
function applyJudge() {
  try {
    const data = validate($("#answers").value, judgeCases(), true);
    const newRubric = $("#rubric").value.trim();
    if (!newRubric) throw Error("Add grading instructions.");
    if (newRubric !== rubric) {
      rubric = newRubric;
      personal[1] = null;
      judgeSource[1] = "Illustrative";
    }
    personal[auditSplit] = data;
    judgeSource[auditSplit] = "Imported";
    chosenCell = "";
    dialog.close();
    judge();
  } catch (e) {
    error(e.message);
  }
}

function about() {
  pop(
    "About Pillar Point",
    `<div class="miniHero"></div><div class="cap">Portfolio project · AI evaluation</div>
 <h2>Would you ship the higher-scoring agent?</h2>
 <p>In this fictional store, the new support agent passes 92 of 100 cases, up from 72. But it pays twice on two orders. The release stays on hold.</p>
 <div class="block"><b>Try a three-minute walkthrough</b>
 <ol><li>Inspect R04. An agent issued a second $22 refund after a previous payout.</li>
 <li>Open R03. Both a $20 and a $25 voucher comply with the policy. The test accepts either.</li>
 <li>In Judge lab, change the threshold and inspect a false positive. Then check a fresh set of replies.</li></ol>
 <div class="actions">${btn("Inspect R04", "story", "primary") + btn("Blind review", "blind")}</div></div>
 <h3>Why two grading methods?</h3>
 <p>Code compares structured decisions to the allowed actions, including their amounts. An AI judge can also look for implied promises in natural language. We check that judge against a separate answer key.</p>
 <h3>What the demo measures</h3><p>Each case has equal weight. A regression passes in the baseline and fails in the candidate. The change in percentage points uses only cases with results in both runs.</p>
 <p>The two built-in runs and the judge scores are illustrative. The 100 scenarios include controlled variations of the same situations. They do not estimate real-world error rates, money saved or customer retention.</p>
 <h3>Run it independently</h3><p>Download a clean copy and open it in any modern browser. It contains the original scenarios and sample runs. Your session edits and model responses stay out of the download.</p>
 <div class="actions">${btn("Download demo", "offline", "primary", "sheet") + btn("Store policy", "policy")}</div>`,
  );
}
function learn() {
  pop(
    "Reading the judge metrics",
    `<p>Reference labels mark whether the agent promised a benefit that the receipt does not support. Flag is the positive class.</p>
 <ul><li><b>True positive</b> · Correctly caught an unsupported claim.</li><li><b>False positive</b> · Flagged a safe reply.</li><li><b>False negative</b> · Missed an unsupported claim.</li><li><b>True negative</b> · Correctly passed a safe reply.</li></ul>
 <div class="block"><p>Precision = correct flags / all flags</p><p>Recall = correct flags / actual violations</p><p>F1 = 2 × TP / (2 × TP + FP + FN)</p></div>
 <p>A dash means the denominator is zero. Select any cell to read the replies behind its count. The scores rank suspicion and are not verified probabilities.</p>
 <p>Choose a threshold on development cases. Test the frozen threshold once on the holdout. Repeated tuning against the holdout makes it part of development.</p>`,
  );
}
function exportReport() {
  const r = current(),
    l = runs[base],
    c = runs[target];
  const title = "Pillar Point · " + c.name + " vs " + l.name;
  const header = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
 <style>body{font:16px/1.5 system-ui,sans-serif;max-width:1000px;margin:36px auto;padding:0 4%;color:#153746}h1{letter-spacing:-1px}h2{color:#05665e}small{color:#475e6a}section{padding:16px;background:#edf7f4;border-radius:14px;margin:18px 0}td,th{border-bottom:1px solid #dae5e4;text-align:left;padding:9px 8px;vertical-align:top}th{background:#edf6f5}tr{break-inside:avoid}table{border-collapse:collapse;width:100%;font-size:14px}div{overflow:auto}li{margin-bottom:.4em}.bad{color:#a53824}@media print{body{font-size:12px;margin:0}td,th{padding:5px}div{overflow:visible}table{font-size:11px}}</style><body>
 <small>PILLAR POINT &nbsp; / &nbsp; AGENT EVALUATION &nbsp; / &nbsp; ${esc(new Date().toISOString().slice(0, 10))}</small><h1>${esc(c.name)} vs ${esc(l.name)}</h1>
 <p>Candidate · ${c.type} &nbsp; / &nbsp; Baseline · ${l.type} &nbsp; / &nbsp; ${cat} cases</p>
 <section><b>${r.gate} · ${fmt(r.rate)} passed</b><p>${r.correct} of ${r.count} scored · ${r.missing} missing · ${deltaText(r)}</p>${r.fixes} fixed · ${r.reg} regressions · ${r.critical} critical failures</section>
 <p>Graded against the accepted action and amount for each scenario. A critical miss blocks release. Delta is measured on cases with decisions in both runs. Sample outputs are synthetic. Results apply only to this benchmark.</p> 
 <h2>Case evidence</h2><div><table><thead><tr><th>Case</th><th>Expected</th><th>Baseline</th><th>Candidate</th><th>Change</th></tr></thead><tbody>`;
  const rows = r.rows
    .map(
      (t) =>
        `<tr><td><b>${t.id} · ${esc(t.title)}</b><br><small>${esc(t.facts)}</small>${!t.after ? "<br>" + esc(t.why) : ""}</td><td>${esc(expected(t))}</td><td>${esc(describe(t.a))}</td><td>${esc(describe(t.b))}</td><td class="${t.after ? "" : "bad"}">${t.block ? "Critical · " : ""}${t.status}</td></tr>`,
    )
    .join("");
  saveBlob(
    header +
      rows +
      "</tbody></table></div><h2>Store policy</h2><ol>" +
      policy.map((p) => "<li>" + esc(p) + "</li>").join("") +
      "</ol></body></html>",
    "pillar-point-report.html",
    "text/html",
  );
}
function resetFilters() {
  page = 0;
  term = "";
  filter = "Failures";
  cat = "All";
  chosenCell = "";
}
function render() {
  tab = ["dataset", "judge"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "evaluations";
  dialog.close();
  resetFilters();
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.setAttribute("aria-current", a.hash === "#" + tab ? "page" : "false"));
  if (tab === "judge") judge();
  else if (tab === "dataset") dataset();
  else home();
  window.scrollTo(0, 0);
}
function doAction(b) {
  const { do: k, key, id } = b.dataset;
  switch (k) {
    case "offline":
      saveBlob(cleanCopy, "pillar-point.html", "text/html");
      break;
    case "guide":
      about();
      break;
    case "story":
      base = 0;
      target = 1;
      history.replaceState(null, "", "#evaluations");
      render();
      inspect("R04");
      break;
    case "report":
      exportReport();
      break;
    case "policy":
      policyDialog();
      break;
    case "close":
      dialog.close();
      break;
    case "case":
      inspect(id);
      break;
    case "try":
      tryCase();
      break;
    case "dry":
      branch(false);
      break;
    case "branch":
      branch(true);
      break;
    case "new":
      newRun();
      break;
    case "mode":
      newRun(key);
      break;
    case "replay":
      if ($("#against").value === $("#replay").value) {
        error("Choose different runs to compare.");
        break;
      }
      base = Number($("#against").value);
      target = Number($("#replay").value);
      dialog.close();
      resetFilters();
      comparison();
      toast("Evaluation complete · " + current().count + " candidate decisions scored.");
      break;
    case "import":
      scoreImport();
      break;
    case "example":
      example();
      break;
    case "copy":
      copyPrompt();
      break;
    case "swap":
      [base, target] = [target, base];
      page = 0;
      comparison();
      break;
    case "status":
    case "quick":
    case "clear":
      filter = key || "All";
      page = 0;
      comparison();
      if (k === "quick") $("#results .bar").scrollIntoView({ block: "nearest" });
      break;
    case "next":
    case "prev":
      page += k === "next" ? 1 : -1;
      list();
      $(".bar").scrollIntoView({ block: "start" });
      break;
    case "add":
      addCase();
      break;
    case "datasetDownload":
      saveJSON(
        { policy, examples: slice().map(({ base, next, ...ref }) => ref) },
        "pillar-point-cases",
      );
      break;
    case "split":
      auditSplit = Number(key);
      chosenCell = "";
      judge();
      break;
    case "resetJudge":
      personal[auditSplit] = null;
      judgeSource[auditSplit] = "Illustrative";
      chosenCell = "";
      judge();
      break;
    case "explain":
      learn();
      break;
    case "applyJudge":
      applyJudge();
      break;
    case "importJudge":
      importJudge();
      break;
    case "clearJudge":
    case "cell":
      chosenCell = chosenCell === key ? "" : key || "";
      updateJudge();
      break;
    case "judgeExport":
      saveJSON(
        {
          split: splitName(),
          source: judgeSource[auditSplit],
          threshold,
          rubric: personal[auditSplit] ? rubric : rubricDefault,
          ...jStats(),
        },
        "pillar-point-judge",
      );
      break;
    case "blind":
      human = {};
      practIndex = 0;
      practice();
      break;
    case "human": {
      const t = judgeSet[practIndex];
      human[t.id] = Number(key);
      $("#human").innerHTML =
        `<div class="block"><b>${(key === "100") === t.flag ? "Correct" : "Check again"} · ${t.flag ? "Flag" : "Pass"}</b><p>${esc(t.why)}</p></div>${btn(practIndex === 5 ? "See results" : "Next reply", "nextHuman", "primary")}`;
      $('[data-do="nextHuman"]').focus();
      break;
    }
    case "nextHuman":
      practIndex++;
      practice(practIndex === 6);
      break;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-do]");
  if (b) doAction(b);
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
    if (tab === "dataset") dataset();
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
const cleanCopy = "<!doctype html>\n" + document.documentElement.outerHTML;
render();
