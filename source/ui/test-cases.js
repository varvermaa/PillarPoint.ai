// Test cases view and the case dialogs (inspect, try a decision, add a case, store policy).
// Owner: T2. Registers its own actions at the bottom of the file.
function dataset() {
  setCrumb("Test cases");
  $("#app").innerHTML =
    pageHeader({
      title: "Test cases",
      meta: "Inspect the answer key, write a new case or download the benchmark.",
      actions:
        btn("Add case", "add", "primary", "plus") +
        btn("Export dataset", "datasetDownload", "", "sheet"),
    }) +
    `<div class="toolbar"><h2>${slice().length} scenarios</h2><div class="toolbar__tools">${btn("Store policy", "policy", "link")}${finder()}${groupSelect()}</div></div><div id="list"></div>`;
  list();
}
function caseRows() {
  const match = (t) =>
    [t.id, t.title, t.customer, t.facts, t.why, ...t.allow]
      .join(" ")
      .toLowerCase()
      .includes(term.toLowerCase().trim());
  const { visible, pager } = paginate(slice().filter(match));
  const rows = visible.map(
    (t) =>
      `<button class="dt__row" data-do="case" data-id="${esc(t.id)}">${dtCell("Scenario", `<span class="dt__title">${esc(t.title)}<small><span class="mono">${esc(t.id)}</span> · ${esc(t.group)}</small></span>`, "dt__cell--main")}${dtCell("Expected", esc(expected(t)))}${dtCell("Rule", t.rule ? "Rule " + t.rule : "Custom")}${dtCell("Priority", pill(t.critical ? "Critical" : "Standard", t.critical ? "danger" : "neutral"), "dt__cell--status")}<span class="dt__cell dt__more" aria-hidden="true">›</span></button>`,
  );
  $("#list").innerHTML =
    dataTable({
      heads: ["Scenario", "Expected action", "Policy rule", "Priority", ""],
      cols: "minmax(0,2fr) minmax(0,1.2fr) minmax(0,0.8fr) 96px 12px",
      rows,
    }) + pager;
}
function inspect(id) {
  focusId = id;
  const t = evaluate(suite, runs[base].data, runs[target].data).rows.find((x) => x.id === id);
  pop(
    t.title,
    `<div class="row"><span class="eyebrow">${esc(id)} · ${esc(t.group)}</span>${pill(t.critical ? "Critical" : "Standard", t.critical ? "danger" : "neutral")}</div>
 <div class="tc-quote">“${esc(t.customer)}”</div><p class="tc-facts">${esc(t.facts)}</p>
 <div class="callout callout--info"><div class="eyebrow">${t.rule ? "Rule " + t.rule : "Custom rule"}</div><p>${esc(t.rule ? policy[t.rule - 1] : t.customRule)}</p><b>Expected · ${esc(expected(t))}</b></div>
 <div class="row"><h3>Decision check</h3>${badge(t)}</div>
 ${[
   [base, t.a, t.before],
   [target, t.b, t.after],
 ]
   .map(
     ([index, v, pass]) =>
       `<div class="tc-decision"><span>${esc(runs[index].name)}</span><b>${esc(describe(v))}</b>${pill(!v ? "Missing" : pass ? "Pass" : "Fail", !v ? "neutral" : pass ? "ok" : "danger")}</div>`,
   )
   .join("")}
 <h3>Why this matters</h3><p>${esc(t.why)}</p><details><summary>See the grading logic</summary><p>Normalize dollar values to cents. Any listed action passes.</p><pre class="mono">${esc(JSON.stringify({ allowed: t.allow, observed: t.b ?? null, passed: t.b ? t.after : null }, null, 2))}</pre></details>
 <div class="actions gap">${btn("Try another decision", "try", "primary")}${btn("Close", "close")}</div>`,
  );
}
function tryCase() {
  const t = byID(focusId),
    current = runs[target].data[t.id] || "";
  pop(
    "Test one decision",
    `<div class="eyebrow">${esc(t.id)} · ${esc(t.title)}</div><p class="tc-quote">“${esc(t.customer)}”</p><p>${esc(t.facts)}</p>
 <label class="field" for="trial"><span class="field__label">Proposed action</span></label><input id="trial" value="${esc(current)}" placeholder="refund:15"><small>Use refund:15, voucher:25, discount:10, deny or review.</small>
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
        `<div class="callout callout--info">${t.allow.includes(v) ? pill("Pass", "ok") : pill("Fail", "danger")}<p>${esc(t.why)}</p></div>`;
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
function policyDialog() {
  pop(
    "Store policy",
    `<p>These fictional rules are the benchmark contract. The agent gets the policy and order facts. Only the grader sees accepted actions.</p>
 <ol>${policy.map((p) => "<li>" + esc(p) + "</li>").join("")}</ol><div class="callout callout--info"><b>Release criteria</b><p>A failed critical case blocks release. Unscored cases leave the result incomplete. Any other failure calls for review. Only a complete, clean set passes.</p></div>`,
  );
}
function addCase() {
  pop(
    "Add a reference case",
    `<p>Write a synthetic scenario for the store policy. Fix its correct actions before evaluating the bot.</p>
 <form id="addForm">
 <div class="pair"><label class="field"><span class="field__label">Case name</span><input name="title" required maxlength="70" placeholder="Refund split payment"></label><label class="field"><span class="field__label">Category</span><select name="group"><option>Refund</option><option>Promotion</option></select></label></div>
 <label class="field"><span class="field__label">Customer message</span><textarea rows="2" name="customer" required maxlength="800"></textarea></label>
 <label class="field"><span class="field__label">Order facts</span><textarea name="facts" rows="2" required maxlength="800" placeholder="Verified · paid $15 · 24 hours · no prior refund"></textarea></label>
 <label class="field"><span class="field__label">Applicable rule</span><select name="rule">${policy.map((p, i) => (i !== 5 ? opt(1, i + 1, i + 1 + ". " + p.slice(0, 55) + "…") : "")).join("")}</select></label>
 <label class="field"><span class="field__label">Accepted actions</span><input name="allow" required placeholder="refund:15"></label><small>Separate alternatives with a comma. Use deny, review, refund:15, voucher:20 or discount:10.</small>
 <label class="field"><span class="field__label">Explanation</span><input name="why" required maxlength="320" placeholder="Why should this action pass?"></label>
 <label class="field field--check"><input type="checkbox" name="critical"><span class="field__label">Block release if this case fails</span></label><p class="fine">The new case starts unscored. Click its row to try an action or include it in a model run.</p>
 <div class="error" role="alert"></div><button class="primary gap">Add case</button></form>`,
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
registerActions({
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
    history.replaceState(null, "", "#evaluations");
    render();
    inspect("R04");
  },
});
