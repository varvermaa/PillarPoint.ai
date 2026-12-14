// Site sanity checks for the static export in out/. Plain Node, no dependencies.
// Usage: npm run build && node scripts/check-site.mjs   (exits 1 and lists problems on failure)
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, dirname, resolve } from "node:path";

const SITE = resolve("out");
const MAX_FILE_BYTES = 500 * 1024;
const problems = []; // each entry: "file: message"
const report = (file, msg) => problems.push(`${file}: ${msg}`);

if (!existsSync(SITE)) {
  console.error("FAIL  out/ directory not found: run `npm run build` first");
  process.exit(1);
}

// 1. List every file under out/ (recursive).
function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? listFiles(p) : [p];
  });
}
const files = listFiles(SITE);
const pages = files.filter((f) => f.endsWith(".html"));
if (pages.length === 0) report("out/", "no .html files found");

// Small regex helpers: all opening tags of a name, and one attribute's value.
const tagsOf = (html, name) =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || [];
function attr(tag, name) {
  const m = tag.match(
    new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"),
  );
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
}
const idsIn = (html) =>
  [...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
function stripHtmlComments(html) {
  let prev;
  let next = html;
  do {
    prev = next;
    next = prev.replace(/<!--[\s\S]*?-->/g, "");
  } while (next !== prev);
  return next;
}
const isExternal = (ref) => /^(https?:|mailto:|tel:|data:|\/\/)/i.test(ref);

// The eval app is copied to /app/ by ../scripts/build-pages.sh, not built into
// out/, so links to it are checked there (CI "Website QC"), not here.
const BASE_PATH = process.env.PAGES_BASE_PATH ?? "";
const isEvalApp = (ref) => ref.startsWith(`${BASE_PATH}/app/`);
// Strip the base path so "/PillarPoint.ai/hero.svg" maps to out/hero.svg.
function stripBase(p) {
  if (!BASE_PATH) return p;
  if (p === BASE_PATH) return "/";
  return p.startsWith(`${BASE_PATH}/`) ? p.slice(BASE_PATH.length) : p;
}

// 2. Per-page checks.
for (const file of pages) {
  const rel = relative(SITE, file);
  const html = stripHtmlComments(readFileSync(file, "utf8")); // ignore comments
  const metas = tagsOf(html, "meta");
  const findMeta = (key, val) =>
    metas.find((m) => attr(m, key)?.toLowerCase() === val);

  if (!attr(tagsOf(html, "html")[0] || "", "lang"))
    report(rel, "missing <html lang>");

  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim();
  if (!title) report(rel, "<title> missing or empty");
  else if (title.length > 60)
    report(rel, `<title> is ${title.length} chars (max 60)`);

  const desc = attr(findMeta("name", "description") || "", "content");
  if (desc === undefined) report(rel, "meta description missing");
  else if (desc.length < 50 || desc.length > 160)
    report(rel, `meta description is ${desc.length} chars (need 50-160)`);

  const h1Count = tagsOf(html, "h1").length;
  if (h1Count !== 1)
    report(rel, `found ${h1Count} <h1> elements (need exactly 1)`);

  for (const img of tagsOf(html, "img")) {
    const missing = ["alt", "width", "height"].filter(
      (a) => attr(img, a) === undefined,
    );
    if (missing.length)
      report(rel, `<img> missing ${missing.join(", ")}: ${img.slice(0, 80)}`);
  }

  const ids = idsIn(html);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) report(rel, `duplicate id "${id}"`);
    seen.add(id);
  }

  // Local href/src must resolve to a file; #fragments must match an id.
  const refs = [
    ...html.matchAll(/\s(?:href|src)\s*=\s*["']([^"']*)["']/gi),
  ].map((m) => m[1]);
  for (const ref of refs) {
    if (isExternal(ref) || isEvalApp(ref)) continue;
    const [path, frag] = ref.split("#");
    const cleanPath = stripBase(path.split("?")[0]);
    if (cleanPath === "") {
      if (frag && !seen.has(frag))
        report(rel, `link "${ref}" has no matching id`);
      continue;
    }
    let target = cleanPath.startsWith("/")
      ? join(SITE, cleanPath)
      : join(dirname(file), cleanPath);
    if (existsSync(target) && statSync(target).isDirectory())
      target = join(target, "index.html");
    if (!existsSync(target)) {
      report(rel, `"${ref}" points to a missing file`);
      continue;
    }
    if (
      frag &&
      target.endsWith(".html") &&
      !idsIn(readFileSync(target, "utf8")).includes(frag)
    ) {
      report(rel, `"${ref}": no id "${frag}" in ${relative(SITE, target)}`);
    }
  }

  if (!findMeta("property", "og:title"))
    report(rel, "missing <meta property=og:title>");
  if (!findMeta("property", "og:description"))
    report(rel, "missing <meta property=og:description>");
  if (!findMeta("name", "viewport"))
    report(rel, "missing <meta name=viewport>");
  const hasIcon = tagsOf(html, "link").some((l) =>
    (attr(l, "rel") || "").toLowerCase().split(/\s+/).includes("icon"),
  );
  if (!hasIcon) report(rel, "missing <link rel=icon>");
}

// 3. Site-wide checks.
for (const f of files) {
  const size = statSync(f).size;
  if (size > MAX_FILE_BYTES)
    report(
      relative(SITE, f),
      `${Math.round(size / 1024)} KB exceeds 500 KB limit`,
    );
}
if (!existsSync(join(SITE, "robots.txt"))) report("out/", "robots.txt missing");

// 4. Report.
if (problems.length) {
  console.error(`FAIL  check:site found ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `PASS  check:site: ${pages.length} page(s), ${files.length} file(s) checked; 0 problems.`,
);
