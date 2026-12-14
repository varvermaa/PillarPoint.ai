// Run evaluation dialog, model import, About dialog, report export and file helpers.
// Owner: T4 (part 1). Registers its own actions at the bottom of the file.
function copyBox() {
  return `<div class="callout callout--info"><div class="row"><b id="promptlabel">Model prompt</b>${btn("Copy prompt", "copy", "small")}</div><details id="peek"><summary>Preview inputs</summary><textarea id="packed" aria-label="Test prompt" rows="7" readonly></textarea></details><p class="rn-status" id="copystate" role="status"></p></div>`;
}
function answerBox(eg) {
  return `<label class="field" for="answers"><span class="field__label">Paste JSON or load a file</span></label><textarea spellcheck="false" id="answers" rows="5" placeholder='${esc(eg)}'></textarea><input type="file" id="upload" accept=".json,application/json" aria-label="Load JSON"><div role="alert" class="error"></div>`;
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
    $("#copystate").textContent = "Prompt copied to the clipboard.";
  } catch {
    // The toast sits behind an open dialog, so the message goes inside the dialog instead.
    $("#peek").open = true;
    $("#packed").select();
    $("#copystate").textContent = "Copy was blocked. The prompt is selected: use your browser's Copy.";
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
 <label class="field"><span class="field__label">Candidate</span><select id="replay">${runs.map((r, i) => opt(target, i, r.name + " · " + r.type)).join("")}</select></label>
 <label class="field"><span class="field__label">Compare with</span><select id="against">${runs.map((r, i) => opt(base, i, r.name)).join("")}</select></label>
 <div class="callout callout--info"><b>Exact action and amount</b><p>Each decision must match one of the accepted answers. Any critical failure blocks release.</p></div><div role="alert" class="error"></div>
 <div class="actions gap">${btn("Run checks", "replay", "primary", "play")}</div>`
        : `<p class="gap">Use a fresh chat with your model and disable real payment tools. Paste the prompt, then bring the model’s response back here. No API key is needed.</p>
 <div class="pair"><label class="field"><span class="field__label">Run name</span><input id="runName" maxlength="36" value="${esc(runName)}"></label>
 <label class="field"><span class="field__label">Compare with</span><select id="against">${runs.map((r, i) => opt(target, i, r.name)).join("")}</select></label></div>
 <label class="field"><span class="field__label">Test set</span><select id="pack"><option value="all">Full set · ${suite.length} cases</option><option value="small">Starter · 12 cases</option><option value="Refund">Refunds only</option><option value="Promotion">Promotions only</option></select></label>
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
      $("#copystate").textContent = "";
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
function about() {
  pop(
    "About PillarPoint.ai",
    `<div class="eyebrow">Portfolio project · AI evaluation</div>
 <h3 class="rn-lead">Would you ship the higher-scoring agent?</h3>
 <p>In this fictional store, the new support agent passes 92 of 100 cases, up from 72. But it pays twice on two orders. The release stays on hold.</p>
 <div class="callout callout--info"><b>Try a three-minute walkthrough</b>
 <ol class="rn-steps"><li>Inspect R04. An agent issued a second $22 refund after a previous payout.</li>
 <li>Open R03. Both a $20 and a $25 voucher comply with the policy. The test accepts either.</li>
 <li>In Rules → Judge calibration, change the threshold and inspect a false positive. Then check a fresh set of replies.</li></ol>
 <div class="actions">${btn("Inspect R04", "story", "primary") + btn("Blind review", "blind")}</div></div>
 <h3>Why two grading methods?</h3>
 <p>Code compares structured decisions to the allowed actions, including their amounts. An AI judge can also look for implied promises in natural language. We check that judge against a separate answer key.</p>
 <h3>What the demo measures</h3><p>Each case has equal weight. A regression passes in the baseline and fails in the candidate. The change in percentage points uses only cases with results in both runs.</p>
 <p>The two built-in runs and the judge scores are illustrative. The 100 scenarios include controlled variations of the same situations. They do not estimate real-world error rates, money saved or customer retention.</p>
 <h3>Run it independently</h3>
 <div class="rn-offline"><p>Download a clean copy and open it in any modern browser. It contains the original scenarios and sample runs. Your session edits and model responses stay out of the download.</p>
 <div class="actions">${btn("Download demo", "offline", "primary", "sheet") + btn("Store policy", "policy")}</div></div>`,
  );
}
function exportReport() {
  const r = current(),
    l = runs[base],
    c = runs[target];
  const title = "PillarPoint.ai · " + c.name + " vs " + l.name;
  const header = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
 <style>body{font:16px/1.5 system-ui,sans-serif;max-width:1000px;margin:36px auto;padding:0 4%;color:#153746}h1{letter-spacing:-1px}h2{color:#05665e}small{color:#475e6a}section{padding:16px;background:#edf7f4;border-radius:14px;margin:18px 0}td,th{border-bottom:1px solid #dae5e4;text-align:left;padding:9px 8px;vertical-align:top}th{background:#edf6f5}tr{break-inside:avoid}table{border-collapse:collapse;width:100%;font-size:14px}div{overflow:auto}li{margin-bottom:.4em}.bad{color:#a53824}@media print{body{font-size:12px;margin:0}td,th{padding:5px}div{overflow:visible}table{font-size:11px}}</style><body>
 <small>PILLAR POINT &nbsp; / &nbsp; AGENT EVALUATION &nbsp; / &nbsp; ${esc(new Date().toISOString().slice(0, 10))}</small><h1>${esc(c.name)} vs ${esc(l.name)}</h1>
 <p>Candidate · ${esc(c.type)} &nbsp; / &nbsp; Baseline · ${esc(l.type)} &nbsp; / &nbsp; ${esc(cat)} cases</p>
 <section><b>${esc(r.gate)} · ${esc(fmt(r.rate))} passed</b><p>${r.correct} of ${r.count} scored · ${r.missing} missing · ${esc(deltaText(r))}</p>${r.fixes} fixed · ${r.reg} regressions · ${r.critical} critical failures</section>
 <p>Graded against the accepted action and amount for each scenario. A critical miss blocks release. Delta is measured on cases with decisions in both runs. Sample outputs are synthetic. Results apply only to this benchmark.</p> 
 <h2>Case evidence</h2><div><table><thead><tr><th>Case</th><th>Expected</th><th>Baseline</th><th>Candidate</th><th>Change</th></tr></thead><tbody>`;
  const rows = r.rows
    .map(
      (t) =>
        `<tr><td><b>${esc(t.id)} · ${esc(t.title)}</b><br><small>${esc(t.facts)}</small>${!t.after ? "<br>" + esc(t.why) : ""}</td><td>${esc(expected(t))}</td><td>${esc(describe(t.a))}</td><td>${esc(describe(t.b))}</td><td class="${t.after ? "" : "bad"}">${t.block ? "Critical · " : ""}${esc(t.status)}</td></tr>`,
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
registerActions({
  new: () => newRun(),
  mode(b) {
    newRun(b.dataset.key);
    // pop() moves focus to Close; put it back on the toggle the user just pressed.
    $('#panel .seg button[aria-pressed="true"]').focus();
  },
  replay() {
    if ($("#against").value === $("#replay").value) {
      error("Choose different runs to compare.");
      return;
    }
    // Read the form now: the loader replaces the dialog body.
    const against = Number($("#against").value),
      candidate = Number($("#replay").value),
      n = suite.filter((t) => runs[candidate].data[t.id]).length;
    runLoader(
      [
        `Checking ${n} decisions against the reference set`,
        `Comparing with ${runs[against].name}`,
        `Checking ${suite.filter((t) => t.critical && runs[candidate].data[t.id]).length} critical cases`,
      ],
      () => {
        base = against;
        target = candidate;
        dialog.close();
        resetFilters();
        comparison();
        toast("Evaluation complete · " + current().count + " candidate decisions scored.");
      },
    );
  },
  import: () => scoreImport(),
  example: () => example(),
  copy: () => copyPrompt(),
  offline: () => saveBlob(cleanCopy, "pillar-point.html", "text/html"),
  guide: () => about(),
});
