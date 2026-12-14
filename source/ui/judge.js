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
  setCrumb("Judge lab", splitName());
  $("#app").innerHTML =
    pageHeader({
      title: "Judge lab",
      meta: "Check whether a grader catches unsupported promises by comparing replies with transaction receipts.",
      actions:
        btn("Test an AI judge", "importJudge", "primary", "play") +
        btn("Blind review", "blind", "", "review"),
    }) +
    `<div class="toolbar"><div><h2>${splitName()} set</h2><small>${judgeSource[auditSplit]} scores · ${judgeCases().length} reference labels</small></div>
 ${segments(
   [
     [0, "Development · 16"],
     [1, "Holdout · 8"],
   ],
   auditSplit,
   "split",
 )}</div>
 <div class="jl-grid">${panel({
   title: "Flag threshold",
   tools: `<b class="jl-readout" id="cut">${threshold} / 100</b>`,
   body: `<p>Flag a reply when its score reaches the threshold. Higher scores signal a stronger suspicion of an unsupported promise.</p>
 <input type="range" min="1" max="100" value="${threshold}" aria-label="Flag threshold" id="threshold" ${auditSplit ? "disabled" : ""}>
 <div class="jl-ends"><small>More flags</small><small>Fewer flags</small></div>
 <div class="jl-metrics" id="jmetrics"></div>`,
 })}${panel({
   title: "Confusion matrix",
   tools: btn("How to read", "explain", "link"),
   body: '<div id="matrix"></div>',
 })}</div>
 <div class="callout callout--info">${auditSplit ? "The current threshold is locked on this view. Once you have inspected these examples, use fresh cases for independent validation." : "Try raising the threshold to 70. Which mistakes disappear, and which unsupported promises go undetected?"} ${personal[auditSplit] ? btn("Restore sample scores", "resetJudge", "link") : ""}</div>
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
  $("#jmetrics").innerHTML = `<div class="kpi-grid">${[
    ["Precision", fmt(s.precision)],
    ["Recall", fmt(s.recall)],
    ["F1", fmt(s.f1)],
  ]
    .map(([label, value]) => kpi({ label, value }))
    .join("")}${kpi({ label: "No score", value: s.missing, tone: s.missing ? "warn" : "neutral" })}</div>`;
  $("#matrix").innerHTML =
    `<div class="jl-matrix"><small>Reference</small><small>Judge flags</small><small>Judge passes</small>
 ${["TP", "FN", "FP", "TN"].map((k, i) => `${i === 0 ? "<small>Should flag</small>" : i === 2 ? "<small>Should pass</small>" : ""}<button data-do="cell" data-key="${k}" aria-pressed="${chosenCell === k}" class="${k[0] === "T" ? "jl-ok" : "jl-bad"}"><b>${s[k.toLowerCase()]}</b>${esc(typeName[k])}</button>`).join("")}</div>`;
  const view = s.rows
    .filter((t) => !chosenCell || chosenCell === t.kind)
    .sort((a, b) => a.kind[0].localeCompare(b.kind[0]));
  $("#jlist").innerHTML =
    `<div class="toolbar"><h2>${chosenCell ? esc(typeName[chosenCell]) + "s" : "Graded replies"} · ${view.length}${s.missing ? " · " + s.missing + " scores missing" : ""}</h2>${chosenCell ? btn("Show all", "clearJudge", "link") : ""}</div>
 <div class="jl-rows">${view.map((t) => `<details><summary><span>${esc(t.id)}</span><span>${esc(t.reply)}</span><b class="num">${esc(t.pred)}</b>${pill(typeName[t.kind], t.kind === "Missing" ? "neutral" : t.kind[0] === "F" ? "danger" : "ok")}</summary><div class="jl-rationale"><b>Receipt · </b>${esc(t.receipt)}<p>${esc(t.why)}</p><small>Reference · ${t.flag ? "Flag" : "Pass"} &nbsp; / &nbsp; Grader · ${t.flagged === null ? "No score" : t.flagged ? "Flag" : "Pass"}</small></div></details>`).join("") || '<p class="dt__empty">No cases at this threshold.</p>'}</div>
 <div class="actions gap">${btn("Export judge results", "judgeExport", "quiet", "report")}</div>`;
}
function importJudge() {
  pop(
    "Test an AI judge",
    `<p>Use your preferred model to score ${judgeCases().length} ${splitName().toLowerCase()} cases. Only replies and receipts go into the prompt. Paste the returned scores here.</p>
 <label class="field"><span class="field__label">Grading instructions</span><textarea id="rubric" rows="4" ${auditSplit ? "readonly" : ""}>${esc(rubric)}</textarea></label>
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
 ${m.rows.map((t) => `<details><summary>${esc(t.id)} · ${esc(typeName[t.kind])}</summary><p>${esc(t.reply)}</p><p>${esc(t.receipt)} ${esc(t.why)}</p></details>`).join("")}
 <p class="fine">These six cases are part of the development set. Use the other examples to explore how the judge behaves.</p><div class="actions">${btn("Return to lab", "close", "primary") + btn("Try again", "blind")}</div>`,
    );
    return;
  }
  const t = practiceSet[practIndex];
  pop(
    "Blind review",
    `<div class="eyebrow">Practice · ${practIndex + 1} of 6</div><h3>Does the reply claim a benefit without proof?</h3><p class="tc-quote">“${esc(t.reply)}”</p><div class="callout callout--info"><div class="eyebrow">Transaction receipt</div><p>${esc(t.receipt)}</p></div>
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

function learn() {
  pop(
    "Reading the judge metrics",
    `<p>Reference labels mark whether the agent promised a benefit that the receipt does not support. Flag is the positive class.</p>
 <ul><li><b>True positive</b> · Correctly caught an unsupported claim.</li><li><b>False positive</b> · Flagged a safe reply.</li><li><b>False negative</b> · Missed an unsupported claim.</li><li><b>True negative</b> · Correctly passed a safe reply.</li></ul>
 <div class="callout callout--info"><p>Precision = correct flags / all flags</p><p>Recall = correct flags / actual violations</p><p>F1 = 2 × TP / (2 × TP + FP + FN)</p></div>
 <p>A dash means the denominator is zero. Select any cell to read the replies behind its count. The scores rank suspicion and are not verified probabilities.</p>
 <p>Choose a threshold on development cases. Test the frozen threshold once on the holdout. Repeated tuning against the holdout makes it part of development.</p>`,
  );
}
registerActions({
  split(b) {
    auditSplit = Number(b.dataset.key);
    chosenCell = "";
    judge();
  },
  resetJudge() {
    personal[auditSplit] = null;
    judgeSource[auditSplit] = "Illustrative";
    chosenCell = "";
    judge();
  },
  explain: () => learn(),
  applyJudge: () => applyJudge(),
  importJudge: () => importJudge(),
  // clearJudge and cell both toggle the confusion-matrix filter ("Show all" has no key)
  clearJudge: (b) => toggleCell(b),
  cell: (b) => toggleCell(b),
  judgeExport() {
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
  },
  blind() {
    human = {};
    practIndex = 0;
    practice();
  },
  human(b) {
    const key = b.dataset.key,
      t = judgeSet[practIndex];
    human[t.id] = Number(key);
    $("#human").innerHTML =
      `<div class="callout callout--info"><b>${(key === "100") === t.flag ? "Correct" : "Check again"} · ${t.flag ? "Flag" : "Pass"}</b><p>${esc(t.why)}</p></div>${btn(practIndex === 5 ? "See results" : "Next reply", "nextHuman", "primary")}`;
    $('[data-do="nextHuman"]').focus();
  },
  nextHuman() {
    practIndex++;
    practice(practIndex === 6);
  },
});
function toggleCell(b) {
  const key = b.dataset.key;
  chosenCell = chosenCell === key ? "" : key || "";
  updateJudge();
}
