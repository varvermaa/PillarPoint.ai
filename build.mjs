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
  "views-overview.css",
  "views-findings.css",
  "views-conversations.css",
  "views-connections.css",
  "views-evaluations.css",
  "views-cases.css",
  "views-judge.css",
  "dialogs-runs.css",
].map((f) => "styles/" + f);
// Self-hosted fonts (IBM Plex, latin subset, OFL; see source/fonts/OFL.txt). Each woff2 is inlined as
// base64 so the app stays one offline file. [family, weight, file] in this fixed order.
const fontFiles = [
  ["IBM Plex Sans", 400, "ibm-plex-sans-latin-400-normal.woff2"],
  ["IBM Plex Sans", 500, "ibm-plex-sans-latin-500-normal.woff2"],
  ["IBM Plex Sans", 600, "ibm-plex-sans-latin-600-normal.woff2"],
  ["IBM Plex Sans", 700, "ibm-plex-sans-latin-700-normal.woff2"],
  ["IBM Plex Mono", 400, "ibm-plex-mono-latin-400-normal.woff2"],
  ["IBM Plex Mono", 500, "ibm-plex-mono-latin-500-normal.woff2"],
];
const fontCss = fontFiles
  .map(
    ([family, weight, file]) =>
      `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(root, "source/fonts", file)).toString("base64")}) format("woff2")}`,
  )
  .join("\n");
const scriptFiles = [
  "cases.js",
  "core.js",
  "ui/workspace.js",
  "ui/helpers.js",
  "ui/state.js",
  "ui/policy.js",
  "ui/overview.js",
  "ui/findings.js",
  "ui/conversations.js",
  "ui/connections.js",
  "ui/evaluations.js",
  "ui/test-cases.js",
  "ui/judge.js",
  "ui/runs.js",
  "ui/shell.js",
];
const css = fontCss + "\n" + styleFiles.map(read).join("\n");
const js = scriptFiles.map(read).join("\n");
const html = read("template.html")
  .replaceAll("MARK_ASSET", img("mark.svg"))
  .replace("CSS_ASSET", () => css)
  .replace("JS_ASSET", () => js);
const out = join(root, process.argv[2] || ".");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), html);
console.log("Built " + join(out, "index.html"));
