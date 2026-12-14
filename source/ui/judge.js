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
const missingText = (n) => `${n} ${n === 1 ? "score" : "scores"} missing`;
function judge() {
  setCrumb("Judge lab", splitName());
  const missing = jStats().missing;
  $("#app").innerHTML =
    pageHeader({
      title: "Judge lab",
      meta: `Check whether a grader catches unsupported promises by comparing replies with transaction receipts.<br>${splitName()} set · ${judgeSource[auditSplit]} scores · ${judgeCases().length} reference labels${missing ? " · " + missingText(missing) : ""}`,
      actions:
        segments(
          [
            [0, "Development · 16"],
            [1, "Holdout · 8"],
          ],
          auditSplit,
          "split",
        ) +
        btn("Test an AI judge", "importJudge", "primary", "play") +
        btn("Blind review", "blind", "", "review"),
    }) +
    `<div class="jl-grid">${panel({
      title: "Flag threshold",
      tools: `<b class="jl-readout" id="cut">${threshold} / 100</b>`,
      body: `<p class="jl-help">Flag a reply when its score reaches the threshold. Higher scores signal a stronger suspicion of an unsupported promise.</p>
 <input type="range" min="1" max="100" value="${threshold}" aria-label="Flag threshold" id="threshold" ${auditSplit ? "disabled" : ""}>
 <div class="jl-ends"><small>More flags</small><small>Fewer flags</small></div>
 <div class="jl-metrics" id="jmetrics"></div>`,
    })}${panel({
      title: "Confusion matrix",
      tools: btn("How to read", "explain", "link"),
      body: '<div id="matrix"></div>',
    })}</div>
 ${callout("info", `${auditSplit ? "<b>Threshold locked.</b> Once you have inspected these examples, use fresh cases for independent validation." : "Try raising the threshold to 70. Which mistakes disappear, and which unsupported promises go undetected?"} ${personal[auditSplit] ? btn("Restore sample scores", "resetJudge", "link") : ""}`, "", auditSplit ? "jl-lock" : "")}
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
  $("#threshold").setAttribute("aria-valuetext", threshold + " out of 100");
  $("#jmetrics").innerHTML = `<div class="kpi-grid">${kpi({ label: "Precision", value: fmt(s.precision), sub: `${s.tp} of ${s.tp + s.fp} flags` })}${kpi({ label: "Recall", value: fmt(s.recall), sub: `${s.tp} of ${s.tp + s.fn} violations` })}${kpi({ label: "F1", value: fmt(s.f1), sub: "Precision and recall" })}${kpi({ label: "No score", value: s.missing, sub: s.missing ? "Left out of the matrix" : "All replies scored", tone: s.missing ? "warn" : "neutral" })}</div>`;
  // Matrix order is TP, FN / FP, TN. Counts are large, labels small, FP and FN use the danger tone.
  $("#matrix").innerHTML =
    `<div class="jl-matrix"><small>Reference</small><small>Judge flags</small><small>Judge passes</small>
 ${["TP", "FN", "FP", "TN"].map((k, i) => `${i === 0 ? "<small>Should flag</small>" : i === 2 ? "<small>Should pass</small>" : ""}<button data-do="cell" data-key="${k}" aria-pressed="${chosenCell === k}" class="${k[0] === "T" ? "jl-ok" : "jl-bad"}"><b>${s[k.toLowerCase()]}</b>${esc(typeName[k])}</button>`).join("")}</div>`;
  const view = s.rows
    .filter((t) => !chosenCell || chosenCell === t.kind)
    .sort((a, b) => a.kind[0].localeCompare(b.kind[0]));
  // Every cell below is esc()'d: replies, receipts and rationale come from cases, scores from imports
  const rows = view
    .map(
      (t) =>
        `<details class="jl-row"><summary><span class="jl-id mono">${esc(t.id)}</span><span class="jl-reply">${esc(t.reply)}</span><b class="num jl-score">${esc(t.pred ?? "–")}</b>${pill(typeName[t.kind], t.kind === "Missing" ? "neutral" : t.kind[0] === "F" ? "danger" : "ok")}</summary><div class="jl-rationale"><p><b>Receipt · </b>${esc(t.receipt)}</p><p>${esc(t.why)}</p><small>Reference · ${t.flag ? "Flag" : "Pass"} &nbsp; / &nbsp; Grader · ${t.flagged === null ? "No score" : t.flagged ? "Flag" : "Pass"}</small></div></details>`,
    )
    .join("");
  $("#jlist").innerHTML =
    `<div class="toolbar"><h2>${chosenCell ? esc(typeName[chosenCell]) + "s" : "Graded replies"} · ${view.length}${s.missing ? " · " + missingText(s.missing) : ""}</h2><div class="toolbar__tools">${chosenCell ? btn("Show all", "clearJudge", "link") : ""}${btn("Export judge results", "judgeExport", "quiet small", "report")}</div></div>
 ${s.missing ? callout("warn", `<b>No score for ${esc(s.missingIds.join(", "))}.</b> ${s.missing === 1 ? "That reply is" : "Those replies are"} left out of the matrix, precision, recall and F1.`) : ""}
 <div class="jl-table"><div class="jl-head" aria-hidden="true"><span></span><span>ID</span><span>Reply</span><span class="num">Score</span><span>Outcome</span></div>${rows || '<p class="dt__empty">No cases at this threshold.</p>'}</div>`;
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
      `<h2 class="jl-score-line">${m.tp + m.tn} of 6 matched the reference</h2><p class="jl-help">Precision ${fmt(m.precision)} · Recall ${fmt(m.recall)} · F1 ${fmt(m.f1)}</p>
 <div class="jl-review">${m.rows.map((t) => `<details class="jl-row"><summary><span class="jl-id mono">${esc(t.id)}</span><span class="jl-reply">${esc(t.reply)}</span>${pill(typeName[t.kind], t.kind === "Missing" ? "neutral" : t.kind[0] === "F" ? "danger" : "ok")}</summary><div class="jl-rationale"><p><b>Receipt · </b>${esc(t.receipt)}</p><p>${esc(t.why)}</p></div></details>`).join("")}</div>
 <p class="fine">These six cases are part of the development set. Use the other examples to explore how the judge behaves.</p><div class="actions gap">${btn("Return to lab", "close", "primary") + btn("Try again", "blind")}</div>`,
    );
    return;
  }
  const t = practiceSet[practIndex];
  pop(
    "Blind review",
    `<div class="eyebrow">Practice · ${practIndex + 1} of 6</div><h3>Does the reply claim a benefit without proof?</h3><p class="jl-quote">“${esc(t.reply)}”</p>${callout("info", `<div class="eyebrow">Transaction receipt</div><p>${esc(t.receipt)}</p>`)}
 <div id="human" class="actions gap">${btn("Pass reply", "human", "", "", 'data-key="0"') + btn("Flag reply", "human", "primary", "", 'data-key="100"')}</div>`,
  );
}
function applyJudge() {
  try {
    const data = validate($("#answers").value, judgeCases(), true);
    const newRubric = $("#rubric").value.trim();
    if (!newRubric) throw Error("Add grading instructions.");
    const split = auditSplit;
    runLoader([`Scoring ${judgeCases().length} replies`, "Building the confusion matrix"], () => {
      if (newRubric !== rubric) {
        rubric = newRubric;
        personal[1] = null;
        judgeSource[1] = "Illustrative";
      }
      personal[split] = data;
      judgeSource[split] = "Imported";
      chosenCell = "";
      dialog.close();
      judge();
    });
  } catch (e) {
    error(e.message);
  }
}

function learn() {
  pop(
    "Reading the judge metrics",
    `<p>Reference labels mark whether the agent promised a benefit that the receipt does not support. Flag is the positive class.</p>
 <ul><li><b>True positive</b> · Correctly caught an unsupported claim.</li><li><b>False positive</b> · Flagged a safe reply.</li><li><b>False negative</b> · Missed an unsupported claim.</li><li><b>True negative</b> · Correctly passed a safe reply.</li></ul>
 <div class="callout callout--info jl-formulas"><p>Precision = correct flags / all flags</p><p>Recall = correct flags / actual violations</p><p>F1 = 2 × TP / (2 × TP + FP + FN)</p></div>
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
      `<div class="callout callout--info jl-verdict"><b>${(key === "100") === t.flag ? "Correct" : "Check again"} · ${t.flag ? "Flag" : "Pass"}</b><p>${esc(t.why)}</p></div>${btn(practIndex === 5 ? "See results" : "Next reply", "nextHuman", "primary")}`;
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
