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
