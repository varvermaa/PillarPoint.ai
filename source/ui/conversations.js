// Conversations view. STUB from the foundation: replace the body of drawConversations() with the real screen.
// Owner: the Conversations engineer. You own this file and styles/views-conversations.css (class prefix .cv-).
// There is no preview for this screen yet; it is not one of the six designed screens.
// Read data from workspace.js, build markup with the helpers in helpers.js, and register any
// data-do actions you add with registerActions() at the bottom of this file.
// Called by the router as drawConversations(id, query): the hash is #conversations/<id>?k=v.
function drawConversations(id, query) {
  $("#app").innerHTML =
    auditTitleRow("Conversations") +
    panel({
      title: "Conversations",
      body: `<p>This screen is built by the <b>Conversations</b> engineer in <span class="mono">source/ui/conversations.js</span>.</p>`,
    });
}
