// Connections view. STUB from the foundation: replace the body of drawConnections() with the real screen.
// Owner: the Connections engineer. You own this file and styles/views-connections.css (class prefix .cx-).
// Preview: docs/product/design/preview/app-connections.html.
// Read data from workspace.js, build markup with the helpers in helpers.js, and register any
// data-do actions you add with registerActions() at the bottom of this file.
// Called by the router as drawConnections(id, query): the hash is #connections/<id>?k=v.
function drawConnections(id, query) {
  $("#app").innerHTML =
    auditTitleRow("Connections") +
    panel({
      title: "Connections",
      body: `<p>This screen is built by the <b>Connections</b> engineer in <span class="mono">source/ui/connections.js</span>.</p>`,
    });
}
