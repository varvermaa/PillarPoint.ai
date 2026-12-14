// Findings view: finding groups (filters kept in the hash) + evidence panel with selectable Right/Real/Stuck tabs.
// Owner: the Findings engineer. Prefix: .fi- (CSS), fi (JS). Data comes from workspace.js only.
const fiPlanned = (label) => `<span class="fi-planned"><button type="button" disabled>${esc(label)}</button>${statusTag("planned")}</span>`;
// Source system labels for evidence rows (fact sources: manual | order_system | ledger | helpdesk | contacts).
const FI_SOURCE = { manual: "manual", order_system: "order system", ledger: "ledger", helpdesk: "help desk", contacts: "contacts" };
// Which evidence rows each check compared, by the evidence row's `fact` label. TODO(foundation): move to workspace.js.
const FI_COMPARED = { right: ["Agent claim · refund", "Amount paid", "Item verified"], real: ["Agent claim · refund", "Ledger · refund issued"], stuck: [] };
const FI_CHECKS = ["right", "real", "stuck"];
const FI_NAMES = { right: "Right", real: "Real", stuck: "Stuck" };
const FI_KEYS = ["severity", "issue", "vendor", "check", "rule", "group"];

let fiQuery = {}; // the current hash query
let fiConv = null; // conversation shown in the evidence panel (or null)
let fiCheckSel = "right"; // selected Right/Real/Stuck tab

// "R-07@3" -> "R-07 v3"
const fiRuleName = (ref) => String(ref).replace("@", " v");
// Hash for the Findings route with the current query merged with changes; empty values are dropped. Never includes the id.
function fiHash(changes = {}) {
  const q = { ...fiQuery, ...changes },
    p = new URLSearchParams();
  FI_KEYS.forEach((k) => q[k] && p.set(k, q[k]));
  const s = p.toString();
  return "#findings" + (s ? "?" + s : "");
}
const fiMark = (r) => (r.ok === true ? "✓" : r.ok === false ? "✕" : "…");
const fiTone = (r) => (r.ok === true ? "ok" : r.ok === false ? "bad" : "none");

function fiExplain(c) {
  const val = (label) => {
    const e = c.evidence.find((x) => x.fact === label);
    return e ? e.value : null;
  };
  const none = "No evidence rows for this check in the sample conversation.";
  if (fiCheckSel === "stuck") return "No contact from this customer within 72 hours on any channel.";
  const claim = val("Agent claim · refund");
  if (fiCheckSel === "right") {
    const paid = val("Amount paid");
    return claim && paid ? `Agent refunded ${claim}; the order system says ${paid} was paid. Rule ${fiRuleName(c.ruleRef)}: refund must equal amount paid → wrong amount.` : none;
  }
  const led = val("Ledger · refund issued");
  return led ? `The ledger shows a ${led} refund issued, so the promised refund happened.` : none;
}

function fiEvidenceHtml(c) {
  const tabs = FI_CHECKS.map((k) => {
    const r = c[k],
      on = k === fiCheckSel;
    return `<button type="button" role="tab" id="fi-tab-${k}" class="rrs__cell fi-tab" aria-selected="${on}" aria-controls="fi-evidence-panel" tabindex="${on ? 0 : -1}" data-do="fiCheck" data-key="${k}"><span class="rrs__name">${FI_NAMES[k]}</span><span class="rrs__val rrs__val--${fiTone(r)}">${fiMark(r)} ${esc(r.text)}</span></button>`;
  }).join("");
  const rows = c.evidence
    .map((e) => {
      const hl = FI_COMPARED[fiCheckSel].includes(e.fact);
      return `<li class="fi-ev__row fi-ev__row--${esc(e.tone)} ${hl ? "fi-ev__row--hl" : "fi-ev__row--dim"}"><span>${esc(e.fact + " · " + (FI_SOURCE[e.source] || e.source))}</span><b class="mono">${esc(e.value)}</b>${hl ? '<span class="fi-ev__tag">Compared</span>' : ""}</li>`;
    })
    .join("");
  const ruleBox = `<div class="fi-rule"><p class="fi-rule__title">${esc("Rule " + fiRuleName(c.ruleRef))}</p><p>${esc(c.ruleText)}</p><p class="mono fi-rule__meta">${esc("Method: " + (c.method === "judge" ? "Judge" : "Rule") + " · Extraction: " + c.extraction)}</p></div>`;
  return `<section class="panel fi-evidence" aria-labelledby="fi-conv-title">
<div class="fi-head"><div><h2 id="fi-conv-title">${esc(c.title)}</h2><p class="fi-sub">${esc(c.sub)}</p></div>${severityTag(c.severity, c.severityLabel, "lg")}</div>
<div class="rrs fi-tabs" role="tablist" aria-label="Checks">${tabs}</div>
<div class="fi-body">
<div class="fi-col"><p class="fi-eyebrow">Transcript</p><div class="chat">${c.messages.map((m) => chatBubble(m.who, m.text, m.claim || "")).join("")}</div></div>
<div class="fi-col" id="fi-evidence-panel" role="tabpanel" aria-labelledby="fi-tab-${fiCheckSel}" tabindex="0"><p class="fi-eyebrow">Evidence</p><p class="fi-explain">${esc(fiExplain(c))}</p><ul class="fi-ev">${rows}</ul>${ruleBox}</div>
</div>
<div class="fi-foot">${fiPlanned("Dispute finding")}${fiPlanned("Export evidence")}<p class="fi-recompute">${statusTag("planned")} ${esc("Recompute (same input → same verdict) arrives with the rule engine.")}</p></div>
</section>`;
}

// Redraws only the evidence column and wires the tab keyboard handler.
function fiDrawEvidence() {
  const host = $("#fi-evidence");
  if (!host || !fiConv) return;
  host.innerHTML = fiEvidenceHtml(fiConv);
  $(".fi-tabs").onkeydown = (e) => {
    const i = FI_CHECKS.indexOf(fiCheckSel);
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: FI_CHECKS.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    fiSelectCheck(FI_CHECKS[(next + FI_CHECKS.length) % FI_CHECKS.length]);
  };
}
function fiSelectCheck(k) {
  fiCheckSel = k;
  fiDrawEvidence();
  $("#fi-tab-" + k).focus();
}

function drawFindings(id, query) {
  fiQuery = {};
  FI_KEYS.forEach((k) => query[k] && (fiQuery[k] = query[k]));
  const f = { severity: query.severity || "", issueType: query.issue || "", check: query.check || "", ruleRef: query.rule || "" };
  const vendor = query.vendor || "";
  const groups = groupsFor(f).filter((g) => groupCount(g, vendor) > 0);
  const convo = id ? WORKSPACE.conversations[id] : null;
  const sel = id ? (convo ? WORKSPACE.findingGroups.find((g) => g.id === convo.findingGroupId) : null) : groups.find((g) => g.id === query.group) || groups[0] || null;

  // Filter pills cycle through their values on click (see fiFilter).
  const pillLabel = {
    severity: "Severity: " + (query.severity ? query.severity[0].toUpperCase() + query.severity.slice(1) : "All"),
    issue: "Issue type: " + (query.issue || "All"),
    vendor: "Vendor: " + (vendor ? (WORKSPACE.vendors.find((v) => v.id === vendor) || { name: vendor }).name : "All"),
  };
  const pills = id ? "" : ["severity", "issue", "vendor"].map((key) => filterPill({ label: pillLabel[key], act: "fiFilter", key })).join("");
  const active = query.check || query.rule ? `<p class="fi-active">Filtered by ${esc([query.check && "check: " + query.check, query.rule && "rule: " + query.rule].filter(Boolean).join(" · "))} · <a href="#findings" data-inline-link>Clear filters</a></p>` : "";
  const rows = groups.length
    ? groups
        .map((g) =>
          findingRow({
            severity: g.severity,
            title: g.title,
            count: groupCount(g, vendor),
            amount: groupCents(g, vendor) ? fmtUsdK(groupCents(g, vendor)) : "",
            meta: `${g.issueType} · ${g.tier} · ${g.method === "judge" ? `Judge (agreement ${Math.round(judgeAgreement() * 100)}%)` : "Rule"}`,
            href: fiHash({ group: g.id }),
            selected: !!sel && g.id === sel.id,
            key: g.id,
          }),
        )
        .join("")
    : `<p class="fi-empty">No finding groups match these filters. <a href="#findings" data-inline-link>Clear filters</a></p>`;

  // Evidence column: conversation, empty state, or not found.
  fiConv = null;
  let evidence = "";
  if (id && !convo) evidence = panel({ title: "Conversation not found", body: `<p>${esc("Conversation #" + id + " isn't in the sample workspace.")}</p>` });
  else if (sel && !sel.conversationId) evidence = panel({ title: sel.title, body: `<p>${statusTag("sample")} ${esc("Sample evidence is only available for #48213 in this prototype.")}</p>` });
  else if (sel) {
    fiConv = WORKSPACE.conversations[sel.conversationId];
    fiCheckSel = FI_CHECKS.find((k) => fiConv[k].ok === false) || "right";
  }

  $("#app").innerHTML =
    auditTitleRow("Findings", periodChip() + btn("Export audit report", "auditReport", "primary")) +
    kpiStrip(["contacts", "rrs", "overpaid", "billedBack"], "findings") +
    `<div class="fi-grid"><div>${panel({ title: "Finding groups", tools: pills, flush: true, body: active + rows })}</div><div id="fi-evidence">${evidence}</div></div>`;
  fiDrawEvidence();
  if (id || query.group) setTimeout(() => window.matchMedia("(max-width: 1100px)").matches && $("#fi-evidence").scrollIntoView({ block: "start" }), 0);
}

registerActions({
  // Move one filter to its next value (wraps back to All), then redraw through the hash.
  fiFilter(b) {
    const key = b.dataset.key,
      cycles = {
        severity: ["", "critical", "major", "minor"],
        issue: ["", ...new Set(WORKSPACE.findingGroups.map((g) => g.issueType))],
        vendor: ["", ...WORKSPACE.vendors.map((v) => v.id)],
      },
      cyc = cycles[key],
      next = cyc[(cyc.indexOf(fiQuery[key] || "") + 1) % cyc.length];
    location.hash = fiHash({ [key]: next, group: "" });
  },
  fiCheck(b) {
    fiSelectCheck(b.dataset.key);
  },
});
