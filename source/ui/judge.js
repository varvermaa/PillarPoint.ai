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
