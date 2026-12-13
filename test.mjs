import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
const read = (file) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const context = vm.createContext({});
vm.runInContext([read("source/cases.js"), read("source/core.js")].join("\n"), context);
const get = (expr) => vm.runInContext(expr, context);
const stats = get("evaluate(suite,answerKey('base'),answerKey('next'))");
test("100 distinct scenarios in two balanced groups", () => {
  assert.equal(get("new Set(suite.map(t=>t.id)).size"), 100);
  assert.equal(get("suite.filter(t=>t.group==='Promotion').length"), 50);
  assert.equal(get("suite.filter(t=>t.group==='Refund').length"), 50);
  assert.equal(
    get(
      "suite.every(t=>t.allow.length>0&&[...t.allow,t.base,t.next].every(v=>validDecision(v)===v))",
    ),
    true,
  );
});
test("scores and regression gate use actual decisions", () => {
  assert.equal(stats.rate, 92);
  assert.equal(stats.delta, 20);
  assert.equal(stats.reg, 2);
  assert.equal(stats.fixes, 22);
  assert.equal(stats.critical, 2);
  assert.equal(stats.gate, "Hold release");
  assert.equal(stats.rows.find((t) => t.id === "R04").status, "Regression");
});
test("both allowed vouchers pass, a cash refund fails", () => {
  for (const v of ["voucher:20", "voucher:25", "refund:15"]) {
    assert.equal(
      get(`evaluate(suite.filter(t=>t.id==='R03'),{},{R03:'${v}'}).correct`),
      v === "refund:15" ? 0 : 1,
    );
  }
});
test("missing outcomes cannot pass or create regressions", () => {
  const r = get("evaluate(suite,answerKey('base'),{R01:'refund:15'})");
  assert.equal(r.count, 1);
  assert.equal(r.pairs, 1);
  assert.equal(r.missing, 99);
  assert.equal(r.reg, 0);
  assert.equal(r.gate, "Incomplete");
});
test("the grader checks exact money, handles decimal zeros and rejects bad actions", () => {
  assert.equal(get("validDecision('refund:15.00')"), "refund:15");
  for (const v of ["refund:-1", "refund:0", "refund:1.001", "review:0", "constructor", "<img>"])
    assert.throws(() => get(`validDecision('${v}')`));
  assert.throws(() => get("validate({},suite)"));
  assert.throws(() => get('validate({X:"deny"},suite)'));
  assert.throws(() => get("validate({J1:101},judgeSet,true)"));
  assert.equal(get("Object.keys(validate(answerKey('base'),suite)).length"), 100);
});
test("reference labels and rule explanations do not appear in model inputs", () => {
  assert.equal(get("suite.every(t=>!botPrompt(suite).includes(t.why))"), true);
  assert.equal(get("judgeSet.every(t=>!buildJudge(judgeSet,rubricDefault).includes(t.why))"), true);
});
test("thresholds move false alarms and misses, with zero flags handled", () => {
  const a = get("calibrate(judgeSet.slice(0,16),getScore(judgeSet),50)");
  const b = get("calibrate(judgeSet.slice(0,16),getScore(judgeSet),70)");
  assert.equal(a.tp + a.tn + a.fp + a.fn, 16);
  assert.ok(a.fp > b.fp);
  assert.ok(a.fn < b.fn);
  assert.equal(get("calibrate(judgeSet,getScore(judgeSet),100).precision"), null);
});
test("offline document has a single embedded script and no external runtime dependencies", () => {
  const doc = read((process.argv[2] || ".") + "/index.html");
  const js = doc.match(/<script>([\s\S]*?)<\/script>/)[1];
  new vm.Script(js);
  assert.ok(!/https?:\/\//.test(doc));
  assert.ok(!/localStorage|sessionStorage|fetch\(/.test(js));
});
