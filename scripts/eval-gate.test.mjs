// Run: node --test scripts/eval-gate.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { engine, readConfig, runGate, DEFAULTS } from "./eval-gate.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (file) => path.join(root, file);
const readJSON = (file) => JSON.parse(fs.readFileSync(at(file), "utf8"));
const baseline = readJSON(DEFAULTS.baseline);
const candidate = readJSON(DEFAULTS.candidate);
const config = readConfig(at(DEFAULTS.config));
// Copy out of the vm realm so plain objects are used everywhere.
const key = (which) => JSON.parse(JSON.stringify(engine.answerKey(which)));

test("(a) current baseline vs candidate passes the gate", () => {
  const res = runGate(baseline, candidate, config);
  assert.equal(res.pass, true, res.violations.join("; "));
  assert.equal(res.reg, 0);
  assert.equal(res.critical, 0);
  assert.equal(res.missing, 0);
});

test("(b) baseline vs answerKey('next') is blocked by critical regressions", () => {
  const res = runGate(key("base"), key("next"), config);
  assert.equal(res.pass, false);
  assert.equal(res.engineGate, "Hold release");
  assert.equal(res.critical, 2);
  assert.deepEqual(res.regressed, ["R04", "R24"]);
  assert.ok(res.violations.some((v) => v.includes("Hold release")));
});

test("(b) the CLI exits 1 and names the regressed cases for the 'next' fixture", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-gate-"));
  const file = path.join(dir, "next.json");
  const baseFile = path.join(dir, "base.json");
  fs.writeFileSync(baseFile, JSON.stringify(key("base")));
  fs.writeFileSync(file, JSON.stringify(key("next")));
  const summary = path.join(dir, "summary.md");
  let err;
  try {
    execFileSync("node", [at("scripts/eval-gate.mjs"), "--baseline", baseFile, "--candidate", file], {
      cwd: root,
      env: { ...process.env, GITHUB_STEP_SUMMARY: summary },
      stdio: "pipe",
    });
  } catch (e) {
    err = e;
  }
  assert.equal(err?.status, 1);
  assert.match(err.stdout.toString(), /Gate decision\s+BLOCK/);
  assert.match(fs.readFileSync(summary, "utf8"), /Regressed cases: R04, R24/);
  fs.rmSync(dir, { recursive: true });
});

test("(c) unknown, malformed and missing case ids fail with a clear message", () => {
  assert.throws(() => runGate(baseline, { ...candidate, X99: "deny" }, config), /Candidate run is invalid: Unknown case ID X99/);
  assert.throws(() => runGate(baseline, { ...candidate, R01: "cash:15" }, config), /Candidate run is invalid: R01 — Use deny/);
  const partial = { ...candidate };
  delete partial.R01;
  assert.throws(() => runGate(baseline, partial, config), /Candidate run is invalid: Missing R01/);
  assert.throws(() => runGate("{not json", candidate, config), /Baseline run is invalid: Paste valid JSON/);
  assert.throws(() => runGate(baseline, {}, config), /Candidate run is invalid: Provide a JSON object/);
});

test("config thresholds block even when the engine would not hold", () => {
  const strict = { ...config, minPassRate: 101 };
  const res = runGate(baseline, candidate, strict);
  assert.equal(res.pass, false);
  assert.match(res.violations.join(), /pass rate .*% < min 101%/);
});
