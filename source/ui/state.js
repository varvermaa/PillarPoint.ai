const byID = (id) => suite.find((t) => t.id === id);
const storeDemo = [
  { name: "Agent v1", type: "Sample", data: answerKey("base") },
  { name: "Agent v2", type: "Sample", data: answerKey("next") },
];
let runs = storeDemo.slice(),
  base = 0,
  target = 1,
  tab = "compare",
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
// Shared pagination for both tables. Page size is 10. Returns the visible slice and the pager html.
function paginate(data, noun = "cases") {
  const limit = 10,
    pages = Math.max(1, Math.ceil(data.length / limit));
  page = Math.max(0, Math.min(page, pages - 1));
  const visible = data.slice(page * limit, page * limit + limit);
  const pager =
    pages > 1
      ? `<div class="row pager"><small>${page * limit + 1}–${page * limit + visible.length} of ${data.length} ${noun}</small><div class="actions">${btn("Previous", "prev", "small", "", "" + (page === 0 ? "disabled" : ""))}${btn("Next", "next", "small", "", "" + (page + 1 === pages ? "disabled" : ""))}</div></div>`
      : "";
  return { visible, pager };
}
// Fills #list. Evaluations rows live in evaluations.js, the dataset rows in test-cases.js.
function list() {
  if (tab === "tests") caseRows();
  else resultRows();
}
function createRun(name, data, type) {
  if (!name.trim()) throw Error("Give your run a name.");
  if (runs.some((r) => r.name === name.trim())) throw Error("Use a new run name.");
  // Input is valid from here on. The loader is presentational; the commit below is the real work.
  const label = name.trim(),
    n = Object.keys(data).length;
  runLoader(
    [
      `Checking ${n} decisions against the reference set`,
      `Comparing with ${runs[target].name}`,
      `Checking ${suite.filter((t) => t.critical && data[t.id]).length} critical cases`,
    ],
    () => {
      runs.push({ name: label, data, type });
      base = target;
      target = runs.length - 1;
      dialog.close();
      goHome();
      toast("Scored " + n + " cases against the reference set.");
    },
  );
}
function goHome() {
  if (!location.hash.startsWith("#compare")) location.hash = "compare/pre-release";
  else render();
}

function resetFilters() {
  page = 0;
  term = "";
  filter = "Failures";
  cat = "All";
  chosenCell = "";
}
