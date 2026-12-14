// Overview view. STUB from the foundation: replace the body of drawOverview() with the real screen.
// Owner: the Overview engineer. You own this file and styles/views-overview.css (class prefix .ov-).
// Preview: docs/product/design/preview/app-overview.html.
// Read data from workspace.js, build markup with the helpers in helpers.js, and register any
// data-do actions you add with registerActions() at the bottom of this file.
// Called by the router as drawOverview(id, query): the hash is #overview/<id>?k=v.
function drawOverview(id, query) {
  $("#app").innerHTML =
    auditTitleRow("Overview") +
    panel({
      title: "Overview",
      body: `<p>This screen is built by the <b>Overview</b> engineer in <span class="mono">source/ui/overview.js</span>.</p>`,
    });
}
