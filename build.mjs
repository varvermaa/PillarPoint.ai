// Build one file so the project works from disk, GitHub Pages, or any static host.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const read = (file) => readFileSync(join(root, "source", file), "utf8");
const img = (file) => "data:image/svg+xml;base64," + Buffer.from(read(file)).toString("base64");
const css = read("style.css").replaceAll("COAST_ASSET", img("coast.svg"));
const js = ["cases.js", "core.js", "app.js"].map(read).join("\n");
const html = read("template.html")
  .replaceAll("MARK_ASSET", img("mark.svg"))
  .replace("CSS_ASSET", () => css)
  .replace("JS_ASSET", () => js);
const out = join(root, process.argv[2] || ".");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), html);
console.log("Built " + join(out, "index.html"));
