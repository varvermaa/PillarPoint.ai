// Findings view. STUB from the foundation: replace the body of drawFindings() with the real screen.
// Owner: the Findings engineer. You own this file and styles/views-findings.css (class prefix .fi-).
// Preview: docs/product/design/preview/app-findings.html.
// Read data from workspace.js, build markup with the helpers in helpers.js, and register any
// data-do actions you add with registerActions() at the bottom of this file.
// Called by the router as drawFindings(id, query): the hash is #findings/<id>?k=v.
function drawFindings(id, query) {
  $("#app").innerHTML =
    auditTitleRow("Findings") +
    panel({
      title: "Findings",
      body: `<p>This screen is built by the <b>Findings</b> engineer in <span class="mono">source/ui/findings.js</span>.</p>`,
    });
}
