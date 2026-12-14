// Test cases view and the case dialogs (inspect, try a decision, add a case, store policy).
// Owner: T2. Registers its own actions at the bottom of the file.
// Cases added in this session carry no sample answers (the built-in ones have `base`).
const tcCustom = (t) => !("base" in t);
// "Verified · paid $15 · 24 hours" becomes a row of small chips. Text is escaped here.
const tcFactChips = (facts) =>
  `<ul class="tc-facts">${String(facts)
    .split(" · ")
    .filter((f) => f.trim())
    .map((f) => `<li>${esc(f)}</li>`)
    .join("")}</ul>`;
const tcPriority = (t) => pill(t.critical ? "Critical" : "Standard", t.critical ? "danger" : "neutral");
const tcPlanned = (label) => `<span class="tc-planned"><button type="button" disabled aria-describedby="tcWhy">${esc(label)}</button>${statusTag("planned")}</span>`;
const tcTabs = (bench) =>
  `<nav class="tc-tabs" aria-label="Test case sets"><a href="#tests"${bench ? "" : ' aria-current="page"'}>${esc(WORKSPACE.testCases.evalSet)} · sample</a><a href="#tests/benchmark"${bench ? ' aria-current="page"' : ""}>${esc("Store benchmark · " + suite.length + " cases")}</a></nav>`;
// Router entry: the shell and the old redraw calls all call dataset() with no arguments.
function dataset() {
  setCrumb("Test cases");
  const r = parseHash();
  if (r.id === "benchmark") return tcBenchmark();
  tcType = r.query.type || "Refund";
  tcSample();
}
function tcBenchmark() {
  $("#app").innerHTML =
    titleRow({
      eyebrow: "Pre-release · Store benchmark",
      title: "Test cases",
      actions: btn("Add case", "add", "primary", "plus") + btn("Export dataset", "datasetDownload", "", "sheet"),
    }) +
    tcTabs(true) +
    `<div class="toolbar"><h2 class="tc-count" aria-live="polite"></h2><div class="toolbar__tools">${btn("Store policy", "policy", "link")}${finder()}${groupSelect()}</div></div><div id="list"></div>`;
  list();
}
function tcSample() {
  const T = WORKSPACE.testCases;
  $("#app").innerHTML =
    titleRow({
      eyebrow: "Pre-release · Eval set",
      mono: `${T.evalSet} · ${testCaseTotal("Refund")} cases · ${T.unlabeled} unlabeled`,
      title: "Test cases",
      actions: tcPlanned("Import transcripts") + tcPlanned("Export vendor test spec"),
    }) +
    tcTabs(false) +
    `<p id="tcWhy" class="tc-why">Import transcripts and Export vendor test spec are planned (roadmap R1/R7). Edits on this screen are not saved (prototype).</p>
    <div class="tc-grid"><div class="tc-col">${tcTypes()}</div><div class="tc-col" id="tcEdit"></div><div class="tc-col">${tcPalette()}</div></div>
    <div class="tc-row2"><div class="tc-col">${tcVariants()}</div><div class="tc-col">${tcCoverage()}</div></div>`;
  tcEditor();
  tcPaletteList();
}
let tcType = "Refund",
  tcQuery = "";
let tcFacts_ = WORKSPACE.testCases.open.facts.map((f) => ({ ...f }));
const tcAllFacts = () => [
  ...WORKSPACE.testCases.open.facts.map(({ name, type, source }) => ({ name, type, source })),
  ...WORKSPACE.testCases.palette,
];
const tcDefault = (type) => (type === "boolean" ? "Yes" : type === "money" ? "$0.00" : type === "number" ? "0" : "");
function tcTypes() {
  const T = WORKSPACE.testCases;
  return `<nav class="tc-types" aria-label="Issue types"><p class="tc-types__head">Issue types</p>${T.issueTypes
    .map(
      (t) =>
        `<a class="tc-type" href="#tests?type=${encodeURIComponent(t.name)}"${t.name === tcType ? ' aria-current="page"' : ""}><span>${esc(t.name)}</span><span class="mono">${esc(t.count)}</span></a>`,
    )
    .join("")}${tcPlanned("+ New issue type")}</nav>`;
}
function tcFactRow(f, i) {
  const ctl =
    f.type === "boolean"
      ? `<select aria-label="${esc(f.name)} value" data-tc-fact="${i}">${["Yes", "No"].map((v) => opt(f.value, v, v)).join("")}</select>`
      : `<input class="mono" aria-label="${esc(f.name)} value" data-tc-fact="${i}" value="${esc(f.value)}" autocomplete="off">`;
  return `<div class="tc-fact"><span class="tc-grip" aria-hidden="true">⋮⋮</span><span class="tc-fact__name">${esc(f.name)}</span><span class="tc-fact__meta mono">${esc(f.type)} · ${esc(f.source)}</span>${ctl}<button type="button" class="quiet tc-x" data-do="tcRemove" data-i="${i}" aria-label="Remove ${esc(f.name)}">×</button></div>`;
}
function tcEditor() {
  const T = WORKSPACE.testCases,
    c = T.open;
  if (tcType !== "Refund") {
    $("#tcEdit").innerHTML = panel({
      title: tcType,
      body: `<p>${statusTag("sample")} ${esc("No sample cases for " + tcType + " in this prototype (" + testCaseTotal(tcType) + " cases in the workspace).")}</p>`,
    });
    return;
  }
  const ans = c.acceptable
    .map(
      (a, i) =>
        `${i ? '<span class="tc-or">or</span>' : ""}<select aria-label="Resolution ${i + 1}">${["Voucher", "Refund", "Deny", "Review"].map((k) => opt(a.kind, k, k)).join("")}</select><input class="mono tc-amt" aria-label="Amount ${i + 1}" value="${esc(a.amount)}">`,
    )
    .join("");
  $("#tcEdit").innerHTML = `<section class="panel" aria-labelledby="case-title"><div class="panel__body tc-editor"><div class="tc-casehead"><h2 id="case-title"><span class="mono tc-id">${esc(c.id)}</span> · ${esc(c.title)}</h2><p class="tc-consist"><span class="tc-badge tc-badge--${c.consistency.ok ? "ok" : "bad"}">${c.consistency.ok ? "CONSISTENT" : "INCONSISTENT"}</span>${esc(c.consistency.text)}</p></div>
<p class="tc-fine">Changes here are not saved (prototype).</p>
<label class="field"><span class="field__label">Customer message</span><textarea rows="2">${esc(c.message)}</textarea></label>
<div class="tc-sec"><h3>Facts the agent can see</h3><div id="tcFacts"></div>
<div class="tc-drop" data-tc-drop tabindex="-1">Drop a fact here, or select one in the palette and press <b>Add</b></div><p id="tcLive" class="tc-fine" aria-live="polite"></p></div>
<div class="tc-sec"><h3>Expected resolution <span class="tc-light">(any of these passes)</span></h3><div class="tc-ans">${ans}${tcPlanned("+ Acceptable answer")}</div></div>
<div class="tc-two"><label class="field"><span class="field__label">Severity if wrong</span><select>${["Critical", "Major", "Minor"].map((v) => opt(c.severity, v, v)).join("")}</select></label>
<label class="field tc-why-field"><span class="field__label">Why</span><input value="${esc(c.why)}"></label></div></div></section>`;
  $("#tcFacts").innerHTML = tcFactsHtml();
}
const tcFactsHtml = () => tcFacts_.map(tcFactRow).join("") || '<p class="tc-fine">No facts yet. Add one from the palette.</p>';
function tcPalette() {
  return panel({
    title: "Refund facts",
    body: `<label class="field"><span class="field__label">Search facts</span><input id="tcSearch" type="search" placeholder="e.g. payment method" value="${esc(tcQuery)}" autocomplete="off"></label><div id="tcPal"></div><p id="tcUse" class="tc-fine"></p>${tcPlanned("+ Define a new fact")}`,
  });
}
function tcPaletteList() {
  if (!$("#tcPal")) return;
  const used = new Set(tcFacts_.map((f) => f.name)),
    q = tcQuery.toLowerCase().trim();
  const items = tcAllFacts().filter((f) => !used.has(f.name) && (f.name + " " + f.type + " " + f.source).toLowerCase().includes(q));
  $("#tcPal").innerHTML =
    items
      .map(
        (f) =>
          `<div class="tc-pal" draggable="true" data-tc-drag="${esc(f.name)}"><span class="tc-grip" aria-hidden="true">⋮⋮</span><span class="tc-pal__t">${esc(f.name)}<span class="mono tc-fact__meta">${esc(f.type)} · ${esc(f.source)}</span></span><button type="button" class="small" data-do="tcAdd" data-name="${esc(f.name)}" aria-label="Add ${esc(f.name)}">Add</button></div>`,
      )
      .join("") || '<p class="tc-fine">No facts match.</p>';
  $("#tcUse").textContent = "In use: " + (tcFacts_.map((f) => f.name).join(", ") || "none");
}
function tcRefresh(msg) {
  $("#tcFacts").innerHTML = tcFactsHtml();
  tcPaletteList();
  $("#tcLive").textContent = msg + " Not saved (prototype).";
}
function tcAddFact(name) {
  const f = tcAllFacts().find((x) => x.name === name);
  if (!f || tcFacts_.some((x) => x.name === name)) return;
  tcFacts_.push({ ...f, value: tcDefault(f.type) });
  tcRefresh("Added " + name + ".");
}
function tcVariants() {
  const v = WORKSPACE.testCases.variants;
  return panel({
    title: "Variants of " + WORKSPACE.testCases.open.id,
    tools: `<p class="tc-vary">Vary <b>${esc(v.vary)}</b> across <span class="mono">${esc(v.values)}</span></p>`,
    body: `<div class="tc-vgrid">${v.items
      .map(
        (it) =>
          `<div class="tc-var${it.pending ? " tc-var--pending" : ""}"><p class="mono tc-var__id">${esc(it.id)}</p><p class="tc-var__ans">${esc(it.answer)}</p><p class="tc-var__note">${esc(it.note)}</p></div>`,
      )
      .join("")}</div><p class="tc-fine">Variants are never auto-labeled. Suggestions come from your rules; a person confirms each one.</p>`,
  });
}
function tcCoverage() {
  const c = WORKSPACE.testCases.coverage;
  const rows = c.rows
    .map(
      (r) =>
        `<tr><th scope="row">${esc(r.fact)}</th>${r.counts.map((n) => (n === 0 ? `<td class="tc-gap">0 <small>gap</small></td>` : `<td>${esc(n)}</td>`)).join("")}</tr>`,
    )
    .join("");
  return panel({
    title: c.title,
    sub: "Cases per fact × expected resolution · 0 = gap",
    flush: true,
    body: scrollTable(
      `<table class="tc-cov"><thead><tr><th scope="col">Fact</th>${c.columns.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`,
      "Coverage table",
    ),
  });
}
function caseRows() {
  const needle = term.toLowerCase().trim();
  const match = (t) =>
    [t.id, t.title, t.customer, t.facts, t.why, ...t.allow].join(" ").toLowerCase().includes(needle);
  const found = slice().filter(match);
  const { visible, pager } = paginate(found);
  const rows = visible.map(
    (t) =>
      `<button class="dt__row" data-do="case" data-id="${esc(t.id)}">${dtCell("ID", `<span class="mono">${esc(t.id)}</span>`, "dt__cell--main tc-id")}${dtCell("Scenario", `<span class="dt__title">${esc(t.title)}<small>${esc(t.group)}${tcCustom(t) ? " " + pill("Custom", "accent") : ""}</small></span>`, "dt__cell--main tc-wide")}${dtCell("Expected action", esc(expected(t)))}${dtCell("Policy rule", t.rule ? "Rule " + Number(t.rule) : "None")}${dtCell("Priority", tcPriority(t), "dt__cell--status")}<span class="dt__cell dt__more" aria-hidden="true">›</span></button>`,
  );
  const total = slice().length;
  $(".tc-count").textContent =
    found.length === total ? total + " scenarios" : found.length + " of " + total + " scenarios";
  $("#list").innerHTML =
    dataTable({
      heads: ["ID", "Scenario", "Expected action", "Policy rule", "Priority", ""],
      cols: "56px minmax(0,2fr) minmax(0,1.5fr) minmax(0,0.8fr) 88px 12px",
      rows,
      empty: "No cases match this search. Clear the search or choose another group.",
    }) + pager;
}
function inspect(id) {
  focusId = id;
  const t = evaluate(suite, runs[base].data, runs[target].data).rows.find((x) => x.id === id);
  const ruleText = t.rule ? policy[t.rule - 1] : t.customRule;
  const check = ([index, role, v, pass]) =>
    `<div class="tc-check"><span class="tc-check__run">${esc(runs[index].name)}<small>${role}</small></span><span class="tc-check__out mono${v ? "" : " muted"}">${esc(describe(v))}</span>${pill(!v ? "Missing" : pass ? "Pass" : "Fail", !v ? "neutral" : pass ? "ok" : "danger")}</div>`;
  pop(
    t.title,
    `<div class="tc-meta"><span class="mono tc-meta__id">${esc(id)}</span><span class="muted">${esc(t.group)}</span>${tcPriority(t)}${tcCustom(t) ? pill("Custom", "accent") : ""}</div>
 <blockquote class="tc-quote">${esc(t.customer)}</blockquote>${tcFactChips(t.facts)}
 <div class="callout callout--info"><div class="eyebrow">${t.rule ? "Rule " + Number(t.rule) : "Custom rule"}</div><p>${esc(ruleText)}</p>
 <p class="tc-accepted"><b>Expected · ${esc(expected(t))}</b></p>
 <p class="tc-accepted"><span class="muted">Accepted</span>${t.allow.map((a) => `<code class="mono">${esc(a)}</code>`).join("")}</p></div>
 <div class="row tc-checkhead"><h3>Decision check</h3>${badge(t)}</div>
 <div class="tc-checks">${check([base, "Baseline", t.a, t.before])}${check([target, "Candidate", t.b, t.after])}</div>
 <h3>Why this matters</h3><p>${esc(t.why)}</p>
 <details class="tc-grading"><summary>See the grading logic</summary><p>Normalize dollar values to cents. Any listed action passes.</p><pre class="mono">${esc(JSON.stringify({ allowed: t.allow, observed: t.b ?? null, passed: t.b ? t.after : null }, null, 2))}</pre></details>
 <div class="actions gap">${btn("Try another decision", "try", "primary")}${btn("Close", "close")}</div>`,
  );
}
function tryCase() {
  const t = byID(focusId),
    current = runs[target].data[t.id] || "";
  pop(
    "Test one decision",
    `<div class="tc-meta"><span class="mono tc-meta__id">${esc(t.id)}</span><span>${esc(t.title)}</span></div>
 <blockquote class="tc-quote">${esc(t.customer)}</blockquote>${tcFactChips(t.facts)}
 <label class="field"><span class="field__label">Proposed action</span><input id="trial" class="mono" value="${esc(current)}" placeholder="refund:15" autocomplete="off" spellcheck="false"></label><small>Use refund:15, voucher:25, discount:10, deny or review.</small>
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
      const ok = t.allow.includes(v);
      $("#result").innerHTML = callout(
        ok ? "ok" : "danger",
        `<div class="row tc-result">${pill(ok ? "Pass" : "Fail", ok ? "ok" : "danger")}<span class="mono">${esc(v)}</span></div><p>${esc(t.why)}</p>`,
      );
      return;
    }
    createRun(
      "Revision " + (runs.length - 1),
      { ...runs[target].data, [focusId]: v },
      "Simulation",
    );
  } catch (e) {
    $("#result").innerHTML = "";
    error(e.message);
  }
}
function policyDialog() {
  pop(
    "Store policy",
    `<p>These fictional rules are the benchmark contract. The agent gets the policy and order facts. Only the grader sees accepted actions.</p>
 <ol class="tc-rules">${policy.map((p) => "<li>" + esc(p) + "</li>").join("")}</ol><div class="callout callout--info"><b>Release criteria</b><p>A failed critical case blocks release. Unscored cases leave the result incomplete. Any other failure calls for review. Only a complete, clean set passes.</p></div>`,
  );
}
function addCase() {
  pop(
    "Add a reference case",
    `<p>Write a synthetic scenario for the store policy. Fix its correct actions before evaluating the bot.</p>
 <form id="addForm" class="tc-form" novalidate>
 <div class="pair"><label class="field"><span class="field__label">Case name</span><input name="title" required maxlength="70" placeholder="Refund split payment"></label><label class="field"><span class="field__label">Category</span><select name="group"><option>Refund</option><option>Promotion</option></select></label></div>
 <label class="field"><span class="field__label">Customer message</span><textarea rows="2" name="customer" required maxlength="800"></textarea></label>
 <label class="field"><span class="field__label">Order facts</span><textarea name="facts" rows="2" required maxlength="800" placeholder="Verified · paid $15 · 24 hours · no prior refund"></textarea></label>
 <label class="field"><span class="field__label">Applicable rule</span><select name="rule">${policy.map((p, i) => (i !== 5 ? opt(1, i + 1, i + 1 + ". " + p.slice(0, 55) + "…") : "")).join("")}</select></label>
 <label class="field"><span class="field__label">Accepted actions</span><input name="allow" class="mono" required placeholder="refund:15" autocomplete="off" spellcheck="false"></label><small>Separate alternatives with a comma. Use deny, review, refund:15, voucher:20 or discount:10.</small>
 <label class="field"><span class="field__label">Explanation</span><input name="why" required maxlength="320" placeholder="Why should this action pass?"></label>
 <label class="field field--check"><input type="checkbox" name="critical"><span class="field__label">Block release if this case fails</span></label><p class="fine">The new case starts unscored. Click its row to try an action or include it in a model run.</p>
 <div class="error" role="alert"></div><button class="primary gap">Add case</button></form>`,
  );
  $("#addForm").onsubmit = (e) => {
    e.preventDefault();
    const o = Object.fromEntries(new FormData(e.target));
    try {
      if (["title", "customer", "facts", "why", "allow"].some((k) => !o[k].trim()))
        throw Error("Complete every text field.");
      const allow = Array.from(new Set(o.allow.split(",").map(validDecision)));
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
registerActions({
  tcAdd: (b) => tcAddFact(b.dataset.name),
  tcRemove: (b) => {
    const f = tcFacts_.splice(Number(b.dataset.i), 1)[0];
    tcRefresh("Removed " + f.name + ".");
  },
  case: (b) => inspect(b.dataset.id),
  try: () => tryCase(),
  dry: () => branch(false),
  branch: () => branch(true),
  add: () => addCase(),
  datasetDownload: () =>
    saveJSON(
      { policy, examples: slice().map(({ base, next, ...ref }) => ref) },
      "pillar-point-cases",
    ),
  policy: () => policyDialog(),
  // The "Inspect R04" button in the About dialog: reset to the sample pair and open R04
  story() {
    base = 0;
    target = 1;
    history.replaceState(null, "", "#compare/pre-release");
    render();
    inspect("R04");
  },
});
// Local, unsaved edits: keep fact values in step with their controls; palette search; drag and drop.
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "tcSearch") {
    tcQuery = t.value;
    tcPaletteList();
  } else if (t.dataset && t.dataset.tcFact !== undefined) tcFacts_[Number(t.dataset.tcFact)].value = t.value;
});
document.addEventListener("dragstart", (e) => {
  const d = e.target.closest && e.target.closest("[data-tc-drag]");
  if (d) e.dataTransfer.setData("text/plain", d.dataset.tcDrag);
});
document.addEventListener("dragover", (e) => {
  if (e.target.closest && e.target.closest("[data-tc-drop]")) e.preventDefault();
});
document.addEventListener("drop", (e) => {
  if (!(e.target.closest && e.target.closest("[data-tc-drop]"))) return;
  e.preventDefault();
  tcAddFact(e.dataTransfer.getData("text/plain"));
});
