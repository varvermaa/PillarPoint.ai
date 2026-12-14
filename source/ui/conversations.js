// Conversations view: a truthful list of the sample transcripts in WORKSPACE.conversations.
const cvPlanned = (label) => `<span class="cv-planned"><button type="button" disabled>${esc(label)}</button>${statusTag("planned")}</span>`;
const cvVerdict = (r) => `<span class="cv-v cv-v--${r.ok === true ? "ok" : r.ok === false ? "bad" : "none"}">${r.ok === true ? "✓" : r.ok === false ? "✕" : "…"} ${esc(r.text)}</span>`;
function cvRow(c) {
  // sub looks like "Refund · AI agent: Vendor A · Dec 12, 14:06"
  const parts = String(c.sub || "").split(" · ");
  const ok = parts.length === 3;
  return [
    { html: `<a href="#findings/${encodeURIComponent(c.conversationId)}">${esc(c.title)}</a>` },
    ok ? parts[0] : c.sub,
    ok ? parts[1].replace(/^AI agent:\s*/, "") : "—",
    ok ? parts[2] : "—",
    { html: cvVerdict(c.right) },
    { html: cvVerdict(c.real) },
    { html: cvVerdict(c.stuck) },
    { html: severityTag(c.severity) },
  ];
}
function drawConversations(id, query) {
  const n = Object.keys(WORKSPACE.conversations).length;
  $("#app").innerHTML =
    auditTitleRow("Conversations", periodChip()) +
    `<div class="cv-intro"><p>${statusTag("sample")} ${esc(n + " sample conversation" + (n === 1 ? "" : "s") + " with full transcripts.")}</p><p>${esc("Search across your help desk arrives with connectors (roadmap R7). The " + fmtInt(contactsTotal()) + " audited contacts aren't listable in this prototype.")}</p></div>` +
    panel({
      title: "Sample conversations",
      flush: true,
      body: dataTable({
        heads: ["Conversation", "Issue type", "AI agent", "Time", "Right", "Real", "Stuck", "Severity"],
        rows: Object.values(WORKSPACE.conversations).map(cvRow),
        minWidth: 760,
        label: "Sample conversations",
      }),
    });
}
