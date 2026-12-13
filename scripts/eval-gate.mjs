// Eval regression gate: score a candidate agent run against the released
// baseline with PillarPoint's own engine (source/core.js) and fail CI when
// the release should be held.
//
//   node scripts/eval-gate.mjs [--baseline F] [--candidate F] [--config F]
//
// Exit 0 = merge allowed, exit 1 = blocked (engine says "Hold release",
// a config threshold is violated, or an input file is invalid).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const DEFAULTS = {
  baseline: "evals/runs/baseline.json",
  candidate: "evals/runs/candidate.json",
  config: "evals/gate.config.json",
};

// Load cases.js + core.js into a sandbox, exactly like test.mjs does.
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const context = vm.createContext({});
vm.runInContext([read("source/cases.js"), read("source/core.js")].join("\n"), context);
const suite = vm.runInContext("suite", context);
const engine = {
  validate: vm.runInContext("validate", context),
  evaluate: vm.runInContext("evaluate", context),
  answerKey: vm.runInContext("answerKey", context),
};
export { engine };

// Parse CLI flags such as --candidate path/to/file.json.
export function parseArgs(argv) {
  const args = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].replace(/^--/, "");
    if (!(name in DEFAULTS) || argv[i + 1] === undefined)
      throw Error(`Unknown or incomplete argument: ${argv[i]}. Use --baseline, --candidate or --config.`);
    args[name] = argv[++i];
  }
  return args;
}

// Turn a run (JSON text or object) into engine-validated decisions.
// validate() rejects unknown ids, bad decisions and missing ids.
function checkRun(label, run) {
  try {
    return engine.validate(run, suite);
  } catch (e) {
    throw Error(`${label} run is invalid: ${e.message}`);
  }
}

// Core gate logic. Pure: takes runs + config, returns a result object.
export function runGate(baselineRun, candidateRun, config) {
  const baseline = checkRun("Baseline", baselineRun);
  const candidate = checkRun("Candidate", candidateRun);

  const before = engine.evaluate(suite, {}, baseline); // baseline's own pass rate
  const r = engine.evaluate(suite, baseline, candidate);

  // Spread into plain arrays: engine objects come from the vm realm.
  const regressed = [...r.rows.filter((x) => x.status === "Regression").map((x) => x.id)];
  const criticalIds = [...r.rows.filter((x) => x.block).map((x) => x.id)];

  // Config thresholds on top of the engine's own release decision.
  const violations = [];
  if (r.gate === "Hold release")
    violations.push(`engine gate is "Hold release" (${r.critical} critical failure(s))`);
  if (r.critical > config.maxCriticalFailures)
    violations.push(`critical failures ${r.critical} > max ${config.maxCriticalFailures}`);
  if (r.reg > config.maxRegressions)
    violations.push(`regressions ${r.reg} > max ${config.maxRegressions}`);
  if (r.rate < config.minPassRate)
    violations.push(`pass rate ${r.rate.toFixed(1)}% < min ${config.minPassRate}%`);
  if (config.requireFullCoverage && r.missing > 0)
    violations.push(`${r.missing} case(s) missing, full coverage required`);

  return {
    baseRate: before.rate,
    rate: r.rate,
    delta: r.delta,
    fixes: r.fixes,
    reg: r.reg,
    critical: r.critical,
    missing: r.missing,
    engineGate: r.gate,
    regressed,
    criticalIds,
    violations,
    pass: violations.length === 0,
  };
}

export function readConfig(file) {
  const config = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const key of ["minPassRate", "maxRegressions", "maxCriticalFailures"])
    if (typeof config[key] !== "number") throw Error(`${file}: "${key}" must be a number.`);
  if (typeof config.requireFullCoverage !== "boolean")
    throw Error(`${file}: "requireFullCoverage" must be true or false.`);
  return config;
}

const pct = (n) => (n === null ? "n/a" : n.toFixed(1) + "%");
const pp = (n) => (n === null ? "n/a" : (n >= 0 ? "+" : "") + n.toFixed(1) + " pp");

export function formatTable(res) {
  const lines = [
    ["Pass rate", `${pct(res.baseRate)} -> ${pct(res.rate)}`],
    ["Delta (paired)", pp(res.delta)],
    ["Fixes", res.fixes],
    ["Regressions", res.reg + (res.regressed.length ? ` (${res.regressed.join(", ")})` : "")],
    ["Critical failures", res.critical + (res.criticalIds.length ? ` (${res.criticalIds.join(", ")})` : "")],
    ["Missing", res.missing],
    ["Engine gate", res.engineGate],
    ["Gate decision", res.pass ? "PASS" : "BLOCK"],
  ].map(([k, v]) => `  ${k.padEnd(18)} ${v}`);
  for (const v of res.violations) lines.push(`  - ${v}`);
  return lines.join("\n");
}

export function formatMarkdown(res) {
  const out = [
    `## Eval regression gate: ${res.pass ? "PASS" : "BLOCK"}`,
    "",
    "| Metric | Value |",
    "| --- | --- |",
    `| Pass rate | ${pct(res.baseRate)} -> ${pct(res.rate)} |`,
    `| Delta (paired) | ${pp(res.delta)} |`,
    `| Fixes | ${res.fixes} |`,
    `| Regressions | ${res.reg} |`,
    `| Critical failures | ${res.critical} |`,
    `| Missing | ${res.missing} |`,
    `| Engine gate | ${res.engineGate} |`,
    "",
  ];
  if (res.regressed.length) out.push(`Regressed cases: ${res.regressed.join(", ")}`, "");
  if (res.criticalIds.length) out.push(`Critical failures: ${res.criticalIds.join(", ")}`, "");
  for (const v of res.violations) out.push(`- ${v}`);
  return out.join("\n") + "\n";
}

function main() {
  let res;
  try {
    const args = parseArgs(process.argv.slice(2));
    const config = readConfig(path.resolve(args.config));
    const baselineText = fs.readFileSync(path.resolve(args.baseline), "utf8");
    const candidateText = fs.readFileSync(path.resolve(args.candidate), "utf8");
    console.log(`Eval gate: ${args.baseline} -> ${args.candidate}`);
    res = runGate(baselineText, candidateText, config);
  } catch (e) {
    console.error(`Eval gate error: ${e.message}`);
    process.exit(1);
  }
  console.log(formatTable(res));
  if (process.env.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, formatMarkdown(res));
  process.exit(res.pass ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
