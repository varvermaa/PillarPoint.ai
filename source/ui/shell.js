// App shell: routing, theme toggle, global listeners and boot. Owned by the foundation.
// This file must stay last in build.mjs: it captures cleanCopy and then calls render().
const views = {
  evaluations: { title: "Evaluations", draw: () => home() },
  dataset: { title: "Test cases", draw: () => dataset() },
  judge: { title: "Judge lab", draw: () => judge() },
};
function render() {
  tab = location.hash.slice(1) in views ? location.hash.slice(1) : "evaluations";
  dialog.close();
  resetFilters();
  document
    .querySelectorAll(".sidebar__nav a.nav-item")
    .forEach((a) =>
      a.hash === "#" + tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"),
    );
  document.title = views[tab].title + " · PillarPoint.ai";
  setCrumb(views[tab].title); // views refine the crumb when they draw
  views[tab].draw();
  window.scrollTo(0, 0);
}
// ---- Theme: dark by default, the choice is saved as "pp-theme" by ppSaveTheme() in the <head> snippet ----
function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  ppSaveTheme(theme); // defined in the <head> snippet in template.html
  syncThemeButton();
}
function syncThemeButton() {
  const toLight = document.documentElement.getAttribute("data-theme") !== "light";
  const label = toLight ? "Switch to light theme" : "Switch to dark theme";
  const b = $("#themeToggle");
  b.innerHTML = icon(toLight ? "sun" : "moon");
  b.setAttribute("aria-label", label);
  b.title = label;
}
registerActions({
  close: () => dialog.close(),
  theme: () =>
    setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light"),
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-do]");
  if (b) {
    const run = actions[b.dataset.do];
    if (run) run(b);
    else console.warn("No action registered for data-do=" + b.dataset.do);
  }
  if (e.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close();
  }
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "base" || el.id === "target") {
    const idx = Number(el.value);
    if (el.id === "base") {
      if (idx === target) target = base;
      base = idx;
    } else {
      if (idx === base) base = target;
      target = idx;
    }
    page = 0;
    filter = "Failures";
    comparison();
  }
  if (el.id === "cat") {
    cat = el.value;
    page = 0;
    filter = "Failures";
    if (tab === "dataset") dataset();
    else comparison();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "find") {
    term = e.target.value;
    page = 0;
    list();
  }
});
window.addEventListener("hashchange", render);
syncThemeButton();
const cleanCopy = "<!doctype html>\n" + document.documentElement.outerHTML;
render();
