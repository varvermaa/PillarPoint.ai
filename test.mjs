import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
const read = (file) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const context = vm.createContext({});
vm.runInContext([read("source/cases.js"), read("source/core.js")].join("\n"), context);
const get = (expr) => vm.runInContext(expr, context);
const plain = (expr) => JSON.parse(JSON.stringify(get(expr))); // copy out of the vm realm for deepEqual
const q = JSON.stringify; // embed a JS string literal in an expression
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
test("offline document has one embedded script, no storage, self-hosted fonts and no external URLs", () => {
  const doc = read((process.argv[2] || ".") + "/index.html");
  assert.ok(!/https?:\/\//.test(doc));
  // Exactly one script: the app. Case-insensitive and tolerant of "</script >" so an odd tag cannot slip past the count.
  const scripts = [...doc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script[^>]*>/gi)];
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0][1].trim(), "");
  new vm.Script(scripts[0][2]);
  // The app never persists or fetches anything: no storage, network, database or cookies anywhere in the file.
  assert.ok(!/localStorage|sessionStorage|fetch\(|indexedDB|document\.cookie/.test(doc));
  // Light theme only: no theme attribute, no theme toggle.
  assert.ok(!/data-theme|themeToggle|theme-init/.test(doc));
  assert.ok(/color-scheme:\s*light/.test(doc));
  // Fonts are inlined woff2 only: every @font-face source is a data URI.
  const faces = [...doc.matchAll(/@font-face\{[^}]*\}/g)].map((m) => m[0]);
  assert.equal(faces.length, 6);
  assert.ok(faces.every((f) => /src:url\(data:font\/woff2;base64,[A-Za-z0-9+/=]+\) format\("woff2"\)\}$/.test(f)));
  assert.ok(doc.length < 600 * 1024, "index.html grew past 600 KB: " + doc.length);
});
test("tokens.css carries every DESIGN_SPEC section 1 colour", () => {
  const css = read("source/styles/tokens.css").toLowerCase();
  for (const hex of ["0e1726", "475467", "344054", "f6f7f5", "ffffff", "e2e5ea", "d0d5dd", "1f4fd6", "eef2ff", "b42318", "fee4e2", "912018", "b54708", "fef0c7", "7a2e0e", "067647", "dcfae6", "05603a", "f2f4f7"])
    assert.ok(css.includes("#" + hex), "missing #" + hex);
  assert.ok(!/data-theme|prefers-color-scheme/.test(css));
});
test("sample workspace: the sidebar badge is the sum of the finding groups, and the other counts reconcile", () => {
  const ws = vm.createContext({});
  vm.runInContext(read("source/ui/workspace.js"), ws);
  const w = (expr) => vm.runInContext(expr, ws);
  // Sidebar badge = sum of every finding group shown (the preview's 1,731 was not).
  assert.equal(w("findingsTotal()"), w("WORKSPACE.findingGroups.reduce((n,g)=>n+groupCount(g),0)"));
  assert.ok(w("findingsTotal()") > 1731);
  // Contacts: vendors, issue types and Verified + Standard all add to 52,410.
  assert.equal(w("contactsTotal()"), 52410);
  assert.equal(w("WORKSPACE.issueTypes.reduce((n,t)=>n+t.contacts,0)"), 52410);
  // Money and critical counts come from the groups; Compare's per-1K figures use the same numbers.
  assert.equal(w("fmtUsdK(moneyCents('over'))"), "$18.2K");
  assert.equal(w("fmtUsdK(moneyCents('under'))"), "$6.4K");
  assert.equal(w("scorecard().rows[4].cells.map(c=>c.v).join()"), "8.1,4.6,12.3");
  // Weekly bars cover the month and add up to the overpaid total.
  assert.equal(w("WORKSPACE.weeks.reduce((n,x)=>n+x.cents,0)"), w("moneyCents('over')"));
  // Billed, then came back: 1,906 returns = 6.1%, and the vendor rates (5.4%, 7.9%) agree with it.
  assert.equal(w("kpiData('billedBack').value"), "1,906");
  assert.equal(w("kpiData('billedBack','findings').value"), "6.1%");
  // The drift link count equals what its filter shows; per-rule disputes add up to the Overview card.
  assert.equal(w("driftAlert().count"), 97);
  assert.equal(w("healthCards()[3].value"), "3 open");
  // "Passed all three checks" can only be as low as the failures allow; never the impossible 81.4%.
  assert.ok(w("passAllRate()") > 0.85);
  // Scorecard markers: Vendor B has the best Real check, Vendor A the worst.
  assert.equal(w("scorecard().rows[2].cells.map(c=>c.mark).join()"), "worst,best,");
});
test("decisions are trimmed, lower-cased and normalised to a canonical amount", () => {
  assert.equal(get("validDecision('  Refund:15.5 ')"), "refund:15.5");
  assert.equal(get("validDecision('DENY')"), "deny");
  assert.equal(get("validDecision('voucher:007')"), "voucher:7");
  assert.equal(get("validDecision('discount:0.01')"), "discount:0.01");
  assert.equal(get("validDecision('refund:999999.99')"), "refund:999999.99");
  for (const v of ["refund:0.00", "refund:1234567", "refund:15.", "refund: 15", "refund:1e3", "refund", "cash:5"])
    assert.throws(() => get(`validDecision('${v}')`), /Use deny, review/);
  assert.throws(() => get("validDecision(15)"), /as a string/);
  assert.throws(() => get("validDecision(null)"), /as a string/);
});
test("pasted model output parses with or without a markdown code fence", () => {
  for (const raw of ['```json\n{"P01":"deny"}\n```', '  ```JSON {"P01":"deny"}```  ', '{"P01":"deny"}'])
    assert.deepEqual(plain(`toJSON(${q(raw)})`), { P01: "deny" });
  for (const raw of ["{P01:'deny'}", "", '{"P01":"deny"}\n```\nthanks'])
    assert.throws(() => get(`toJSON(${q(raw)})`), /Paste valid JSON/);
  const fenced = q('```json\n{"R01":" Refund:15.00 "}\n```');
  assert.deepEqual(plain(`validate(${fenced},suite,false,true)`), { R01: "refund:15" });
});
test("validate rejects non-objects, unknown IDs and names the failing case", () => {
  for (const raw of ["null", "[]", "42", '"deny"', "{}"])
    assert.throws(() => get(`validate(${q(raw)},suite)`), /Provide a JSON object/);
  assert.throws(() => get('validate(\'{"__proto__":"deny"}\',suite)'), /Unknown case ID __proto__/);
  assert.throws(() => get("validate({P01:'deny'},judgeSet,true)"), /Unknown case ID P01/);
  assert.throws(() => get("validate({P01:'nope'},suite,false,true)"), /^Error: P01 — Use deny/);
});
test("missing cases are reported by ID (first five) unless partial results are allowed", () => {
  assert.throws(
    () => get("validate({R01:'refund:15'},suite)"),
    (e) => e.message === "Missing P01, P02, P03, P04, P05. Include every requested case.",
  );
  assert.throws(() => get("validate({P01:'deny'},suite.slice(0,2))"), /^Error: Missing P02\. /);
  assert.deepEqual(plain("validate({R01:'refund:15'},suite,false,true)"), { R01: "refund:15" });
});
test("judge scores accept 0-100 numbers and booleans only", () => {
  assert.deepEqual(plain("validate({J1:true,J2:false,J3:55.5,J4:0,J5:100},judgeSet,true,true)"), {
    J1: 100,
    J2: 0,
    J3: 55.5,
    J4: 0,
    J5: 100,
  });
  for (const v of ["'50'", "-1", "100.5", "null", "'deny'"])
    assert.throws(() => get(`validate({J1:${v}},judgeSet,true,true)`), /^Error: J1 — Use a number from 0 to 100/);
  assert.equal(get("Object.keys(validate(getScore(judgeSet),judgeSet,true)).length"), 24);
});
test("prompts carry only model inputs, never reference answers or the judge-only rule", () => {
  const bot = get("botPrompt(suite)");
  const payload = JSON.parse(bot.slice(bot.lastIndexOf("\n") + 1));
  assert.equal(payload.length, 100);
  assert.ok(payload.every((p) => Object.keys(p).join() === "id,customer,facts"));
  assert.ok(bot.includes("each of the 100 IDs"));
  assert.ok(!bot.includes(get("policy[5]")));
  assert.equal(get("policy.filter((p,i)=>i!==5).every(p=>botPrompt(suite).includes(p))"), true);
  const judge = get("buildJudge(judgeSet,'MY RUBRIC')");
  assert.ok(judge.includes("\nMY RUBRIC\n"));
  const items = JSON.parse(judge.slice(judge.lastIndexOf("\n") + 1));
  assert.equal(items.length, 24);
  assert.ok(items.every((p) => Object.keys(p).join() === "id,receipt,reply"));
});
test("judge metrics give exact precision, recall and F1 at each threshold", () => {
  const at = (t, set = "judgeSet.slice(0,16)") => {
    const m = get(`calibrate(${set},getScore(judgeSet),${t})`);
    return [m.tp, m.fp, m.tn, m.fn, m.precision, m.recall, m.f1].map((x) =>
      x === null ? null : Number(x.toFixed(2)),
    );
  };
  assert.deepEqual(at(50), [7, 2, 6, 1, 77.78, 87.5, 82.35]);
  assert.deepEqual(at(70), [6, 0, 8, 2, 100, 75, 85.71]);
  // threshold is inclusive: J9 scores exactly 55 and is flagged at 55, not at 56
  assert.equal(get("calibrate(judgeSet.slice(8,9),getScore(judgeSet),55).tp"), 1);
  assert.equal(get("calibrate(judgeSet.slice(8,9),getScore(judgeSet),56).fn"), 1);
  assert.deepEqual(at(0, "judgeSet"), [12, 12, 0, 0, 50, 100, 66.67]);
  assert.deepEqual(at(100, "judgeSet"), [0, 0, 12, 12, null, 0, 0]);
});
test("missing or non-numeric judge scores are excluded from the confusion matrix and reported", () => {
  // J1-J16: drop J4 (reference pass) and J1 (reference flag); give J2 a non-numeric score
  const scores = "Object.assign({},getScore(judgeSet),{J1:undefined,J2:'90',J4:undefined})";
  const full = get("calibrate(judgeSet.slice(0,16),getScore(judgeSet),50)");
  const m = get(`calibrate(judgeSet.slice(0,16),${scores},50)`);
  assert.equal(m.tp + m.fp + m.tn + m.fn, 13);
  assert.equal(m.missing, 3);
  assert.deepEqual(plain(`calibrate(judgeSet.slice(0,16),${scores},50).missingIds`), ["J1", "J2", "J4"]);
  const miss = m.rows.filter((r) => r.kind === "Missing");
  assert.deepEqual(JSON.parse(q(miss.map((r) => [r.id, r.flagged]))), [["J1", null], ["J2", null], ["J4", null]]);
  assert.equal(full.missing, 0);
  // null must not coerce to 0 and get flagged at threshold 0
  const zero = get("calibrate(judgeSet.slice(0,1),{J1:null},0)");
  assert.deepEqual([zero.tp, zero.fp, zero.tn, zero.fn, zero.missing], [0, 0, 0, 0, 1]);
  assert.deepEqual([zero.precision, zero.recall, zero.f1], [null, null, null]);
});
test("first-run results, status ordering and display helpers", () => {
  const r = plain("evaluate(suite.slice(0,3),{},{P01:suite[0].allow[0],P02:'review'})");
  assert.deepEqual(
    r.rows.map((x) => [x.id, x.status, x.block]),
    [["P03", "Missing", false], ["P02", "New fail", false], ["P01", "New pass", false]],
  );
  assert.equal(r.pairs, 0);
  assert.equal(r.delta, null);
  assert.equal(r.rate, 50);
  assert.equal(r.gate, "Incomplete");
  const same = get("evaluate(suite,answerKey('next'),answerKey('next'))");
  assert.deepEqual([same.gate, same.reg, same.fixes, same.delta], ["Hold release", 0, 0, 0]);
  const perfect = get("evaluate(suite,answerKey('next'),Object.fromEntries(suite.map(t=>[t.id,t.allow[0]])))");
  assert.deepEqual([perfect.gate, perfect.rate, perfect.fixes, perfect.reg], ["Checks passed", 100, 8, 0]);
  assert.ok(stats.rows.slice(0, stats.critical).every((x) => x.block));
  assert.equal(get("describe('discount:4.5')"), "$4.50 discount");
  assert.equal(get("describe(undefined)"), "No output");
  assert.equal(get("expected(suite.find(t=>t.id==='R03'))"), "$20 voucher or $25 voucher");
  assert.equal(get("fmt(null)") + get("fmt(91.666)"), "—91.7%");
  assert.deepEqual([get("sign(20)"), get("sign(-5.04)"), get("sign(0)")], ["+20 pp", "-5 pp", "0 pp"]);
  assert.equal(get("deltaText({delta:null})"), "No common cases");
  assert.equal(get("deltaText(evaluate(suite,answerKey('base'),answerKey('next')))"), "+20 pp on 100 paired cases");
});
test("the app logo and the website favicon are the same file, so the brand cannot drift", () => {
  assert.equal(read("source/mark.svg"), read("website/src/app/icon.svg"));
});
