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
const slice = () => suite.filter((t) => cat === "All" || t.group === cat);
const current = () => evaluate(slice(), runs[base].data, runs[target].data);
const names = (index, id) =>
  `<label class="runLabel">${id === "base" ? "Baseline" : "Candidate"}<select id="${id}">${runs.map((x, k) => opt(index, k, x.name)).join("")}</select></label>`;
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

function resetFilters() {
  page = 0;
  term = "";
  filter = "Failures";
  cat = "All";
  chosenCell = "";
}
