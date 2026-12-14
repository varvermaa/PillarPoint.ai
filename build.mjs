// Build one file so the project works from disk, GitHub Pages, or any static host.
// Files are concatenated in the explicit order below. Order matters: later CSS wins ties,
// and ui/shell.js must stay last because it boots the app. See source/ui/README.md.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const read = (file) => readFileSync(join(root, "source", file), "utf8");
const img = (file) => "data:image/svg+xml;base64," + Buffer.from(read(file)).toString("base64");
const styleFiles = [
  "tokens.css",
  "base.css",
  "shell.css",
  "components.css",
  "views-evaluations.css",
  "views-cases.css",
  "views-judge.css",
  "dialogs-runs.css",
].map((f) => "styles/" + f);
const scriptFiles = [
  "cases.js",
  "core.js",
  "ui/helpers.js",
  "ui/state.js",
  "ui/evaluations.js",
  "ui/test-cases.js",
  "ui/judge.js",
  "ui/runs.js",
  "ui/shell.js",
];
const css = styleFiles.map(read).join("\n").replaceAll("COAST_ASSET", img("coast.svg"));
const js = scriptFiles.map(read).join("\n");
const html = read("template.html")
  .replaceAll("MARK_ASSET", img("mark.svg"))
  .replace("CSS_ASSET", () => css)
  .replace("JS_ASSET", () => js);
const out = join(root, process.argv[2] || ".");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), html);
console.log("Built " + join(out, "index.html"));
