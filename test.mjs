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
// Allow-list for the one network address (the connector API). Changing the address means changing it here too, on purpose.
const CONNECTOR_API = "https://o0sqotgumi.execute-api.us-east-2.amazonaws.com/dev/import-github";
test("offline document has one embedded script, no storage, self-hosted fonts and no external URLs", () => {
  const doc = read((process.argv[2] || ".") + "/index.html");
  // The only allowed network address is the connector API: exactly once, and nothing else may look like a link.
  assert.equal(doc.split(CONNECTOR_API).length - 1, 1);
  assert.ok(!/https?:\/\//.test(doc.replaceAll(CONNECTOR_API, "")));
  // Exactly one script: the app. Case-insensitive and tolerant of "</script >" so an odd tag cannot slip past the count.
  const scripts = [...doc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script[^>]*>/gi)];
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0][1].trim(), "");
  new vm.Script(scripts[0][2]);
  // The app never persists or fetches anything: no storage, network, database or cookies anywhere in the file.
  assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(doc));
  // One network call exists, and it lives in the Connections view. No other source file may fetch.
  assert.equal((doc.match(/fetch\(/g) || []).length, 1);
  for (const f of fs.readdirSync(new URL("source/ui/", import.meta.url)))
    if (f !== "connections.js") assert.ok(!read("source/ui/" + f).includes("fetch("), f);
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

// ---- Connections: input rules. The backend repeats these limits; this browser check is only a courtesy. ----
// connections.js is a view file, so give it the shared helpers it touches while loading.
const cxContext = vm.createContext({});
// Use the app's real esc(), so the escaping tests check the real code. The other two helpers are plain stand-ins.
const helpersSource = read("source/ui/helpers.js");
const escSource = helpersSource.slice(helpersSource.indexOf("const esc ="), helpersSource.indexOf('"&#39;");') + '"&#39;");'.length);
vm.runInContext(escSource + "; const statusTag = (k) => k; const registerActions = () => {};", cxContext);
vm.runInContext(read("source/ui/connections.js"), cxContext);
const cx = (expr) => JSON.parse(JSON.stringify(vm.runInContext(expr, cxContext)));
test("GitHub URL: accepts public owner/repo links in the usual shapes", () => {
  for (const url of [
    "github.com/octocat/hello-world",
    "https://github.com/octocat/Hello-World",
    "https://github.com/octocat/hello.git",
    "https://github.com/octocat/hello/",
    "  github.com/a/b  ",
  ]) {
    const r = cx(`cxParseGithubUrl(${q(url)})`);
    assert.equal(r.ok, true, url);
    assert.match(r.repoPath, /^[\w-]+\/[\w.-]+$/, url);
  }
  assert.equal(cx(`cxParseGithubUrl("https://github.com/octocat/hello.git").repoPath`), "octocat/hello");
});
test("GitHub URL: rejects other hosts, tricks, internal addresses and anything beyond owner/repo", () => {
  for (const url of [
    "",
    "   ",
    "http://github.com/a/b",
    "https://gitlab.com/a/b",
    "https://github.com.evil.com/a/b",
    "https://github.com@evil.com/a/b",
    "https://evil.com/github.com/a/b",
    "https://github.com:8080/a/b",
    "https://user:pass@github.com/a/b",
    "https://169.254.169.254/latest/meta-data",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "https://github.com/a",
    "https://github.com/a/b/tree/main",
    "https://github.com/a/b?x=1",
    "https://github.com/a/b#readme",
    "https://github.com/a/..",
    "https://github.com/-a/b",
    "https://github.com/" + "a".repeat(40) + "/b",
    "https://github.com/a/b c",
    "github.com/a/b\nhttps://evil.com",
  ]) {
    const r = cx(`cxParseGithubUrl(${q(url)})`);
    assert.equal(r.ok, false, JSON.stringify(url));
    assert.ok(r.reason && !/[<>]/.test(r.reason), "plain-text reason for " + JSON.stringify(url));
  }
});
test("upload: the 10 MB cap is inclusive, and type, empty and bad input are rejected", () => {
  const MB10 = 10 * 1024 * 1024;
  assert.equal(cx(`cxCheckUpload({ name: "a.csv", size: ${MB10} }).ok`), true);
  assert.equal(cx(`cxCheckUpload({ name: "A.CSV", size: 1 }).ok`), true);
  assert.equal(cx(`cxCheckUpload({ name: "a.json", size: 1 }).ok`), true);
  assert.match(cx(`cxCheckUpload({ name: "a.csv", size: ${MB10 + 1} }).reason`), /larger than 10 MB/);
  for (const f of [
    `{ name: "a.csv", size: 0 }`,
    `{ name: "a.csv", size: NaN }`,
    `{ name: "a.csv" }`,
    `{ name: "a.exe", size: 5 }`,
    `{ name: "a.csv.exe", size: 5 }`,
    `{ name: "csv", size: 5 }`,
    `{ name: "", size: 5 }`,
    `null`,
    `undefined`,
  ])
    assert.equal(cx(`cxCheckUpload(${f}).ok`), false, f);
});
test("the Connections screen shows the same 10 MB limit the rules enforce", () => {
  const src = read("source/ui/connections.js");
  assert.ok(!/50 MB/.test(src));
  assert.ok(src.includes("CX_MAX_BYTES / 1048576"));
  assert.equal(cx("CX_MAX_BYTES"), 10485760);
});

// ---- Connections: the import request and how replies are explained ----
const cxAsync = async (expr) => JSON.parse(JSON.stringify(await vm.runInContext(expr, cxContext)));
const fakeReply = (status, payload) => async () => ({ status, json: async () => payload });
test("the page calls only the allow-listed connector address", () => {
  assert.equal(cx("CX_API_URL"), CONNECTOR_API);
});
test("a good import sends a POST with the key in a header, never in the address or body", async () => {
  const seen = [];
  cxContext.fetch = async (url, opts) => {
    seen.push({ url, opts });
    return { status: 200, json: async () => ({ ok: true, repo: "octocat/Hello-World", bytes: 255 }) };
  };
  const r = await cxAsync(`cxSend("octocat/Hello-World", "secret-key-123")`);
  assert.equal(r.ok, true);
  assert.match(r.message, /octocat\/Hello-World.*255 bytes.*14 days/);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, CONNECTOR_API);
  assert.equal(seen[0].opts.method, "POST");
  assert.equal(seen[0].opts.headers["x-api-key"], "secret-key-123");
  assert.equal(JSON.parse(seen[0].opts.body).repo, "github.com/octocat/Hello-World");
  assert.ok(!seen[0].url.includes("secret-key-123") && !seen[0].opts.body.includes("secret-key-123"));
});
test("replies become plain sentences: bad key, throttled, server message, unknown, not JSON", async () => {
  cxContext.fetch = fakeReply(403, { message: "Forbidden" });
  assert.match((await cxAsync(`cxSend("a/b", "k")`)).message, /access key was not accepted/);
  cxContext.fetch = fakeReply(429, { message: "Too Many Requests" });
  assert.match((await cxAsync(`cxSend("a/b", "k")`)).message, /Too many requests/);
  cxContext.fetch = fakeReply(413, { error: "The repository is larger than 10 MB." });
  assert.equal((await cxAsync(`cxSend("a/b", "k")`)).message, "The repository is larger than 10 MB.");
  cxContext.fetch = fakeReply(500, {});
  assert.match((await cxAsync(`cxSend("a/b", "k")`)).message, /code 500/);
  cxContext.fetch = async () => ({ status: 502, json: async () => { throw new Error("not json"); } });
  const bad = await cxAsync(`cxSend("a/b", "k")`);
  assert.equal(bad.ok, false);
  assert.match(bad.message, /code 502/);
});
test("a network failure is reported without details", async () => {
  cxContext.fetch = async () => { throw new TypeError("Failed to fetch: secret internal detail"); };
  const r = await cxAsync(`cxSend("a/b", "k")`);
  assert.equal(r.ok, false);
  assert.match(r.message, /Could not reach the import service/);
  assert.ok(!r.message.includes("secret"));
});
test("a 200 reply without ok:true is not shown as success", () => {
  assert.equal(cx(`cxExplainResponse(200, {}).ok`), false);
  assert.equal(cx(`cxExplainResponse(200, null).ok`), false);
});
test("the status panel escapes text and carries a live-region role", () => {
  const html = vm.runInContext(`cxStatusHtml("fail", "<img src=x onerror=alert(1)>")`, cxContext);
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes('role="status"') && html.includes("cx-status--fail"));
});
test("a successful import offers the next step; a failed one does not", () => {
  cxContext.document = { querySelector: () => null }; // the working state looks up the logo in the page
  const ok = vm.runInContext(`cxStatusHtml("ok", "Saved")`, cxContext);
  assert.ok(ok.includes('data-do="cxGoRules"') && ok.includes("Set up rules"));
  for (const state of ["working", "fail"])
    assert.ok(!vm.runInContext(`cxStatusHtml("${state}", "x")`, cxContext).includes("cxGoRules"), state);
  assert.match(read("source/ui/connections.js"), /location\.hash = "#rules"/);
});

// ---- Policy model: validation and evaluation (source/ui/policy.js is pure, so it loads with no stand-ins) ----
const polContext = vm.createContext({});
vm.runInContext(read("source/ui/policy.js"), polContext);
const pol = (expr) => JSON.parse(JSON.stringify(vm.runInContext(expr, polContext)));
const goodPolicy = () => ({
  schema: "pillarpoint.policy/1",
  name: "Refund within order value",
  objects: {
    refund: { amount_cents: { type: "money", unit: "dollars", column: "refund_amt" }, already_given: { type: "boolean", column: "refund_issued" } },
    order: { amount_cents: { type: "money", unit: "dollars", column: "order_total" } },
  },
  all_of: [
    { left: { field: "refund.amount_cents" }, op: "<=", right: { field: "order.amount_cents" } },
    { left: { field: "refund.already_given" }, op: "is", right: { value: false } },
  ],
  result: { fallback: "chat", issue_types: ["missing_item"], modalities: ["chat"] },
});
const polProblems = (p) => pol(`polValidate(${q(p)})`);
const polRun = (p, row, ctx = { issueType: "missing_item", modality: "chat" }) => pol(`polEvaluate(${q(p)}, ${q(row)}, ${q(ctx)})`);
test("policy: the example policy is valid", () => {
  assert.deepEqual(polProblems(goodPolicy()), []);
});
test("policy: money text becomes exact cents, and anything unclear is rejected", () => {
  const d = `{type:"money",unit:"dollars"}`;
  const cases = { "19.99": 1999, "$1,500.50": 150050, "20": 2000, "0.5": 50, "  7.10 ": 710 };
  for (const [text, cents] of Object.entries(cases)) assert.equal(pol(`polParseValue(${q(text)}, ${d})`), cents, text);
  for (const text of ["twenty", "-5", "1.234", "", "  ", "1e3", "1,5", "$", "12.", null])
    assert.equal(pol(`polParseValue(${q(text)}, ${d})`), null, String(text));
  assert.equal(pol(`polParseValue("2000", {type:"money",unit:"cents"})`), 2000);
  assert.equal(pol(`polParseValue("20.00", {type:"money",unit:"cents"})`), null);
  assert.equal(pol(`polParseValue("Yes", {type:"boolean"})`), true);
  assert.equal(pol(`polParseValue("0", {type:"boolean"})`), false);
  assert.equal(pol(`polParseValue("maybe", {type:"boolean"})`), null);
});
test("policy: bad shapes are rejected with a plain reason", () => {
  const edit = (fn) => {
    const p = goodPolicy();
    fn(p);
    return p;
  };
  const rejected = {
    "not an object": null,
    "array": [],
    "wrong schema": edit((p) => (p.schema = "x/1")),
    "unknown key": edit((p) => (p.extra = 1)),
    "no name": edit((p) => (p.name = "  ")),
    "no objects": edit((p) => (p.objects = {})),
    "bad object name": edit((p) => (p.objects.Bad = { a: { type: "text", column: "c" } })),
    "bad field type": edit((p) => (p.objects.refund.amount_cents.type = "float")),
    "money without unit": edit((p) => delete p.objects.refund.amount_cents.unit),
    "unit on a boolean": edit((p) => (p.objects.refund.already_given.unit = "cents")),
    "no conditions": edit((p) => (p.all_of = [])),
    "too many conditions": edit((p) => (p.all_of = Array(21).fill(p.all_of[0]))),
    "unknown field": edit((p) => (p.all_of[0].right = { field: "order.nope" })),
    "money against boolean": edit((p) => (p.all_of[0].right = { field: "refund.already_given" })),
    "operator not allowed for type": edit((p) => (p.all_of[1].op = "<=")),
    "literal on the left": edit((p) => (p.all_of[0].left = { value: 5 })),
    "money literal with decimals": edit((p) => (p.all_of[0].right = { value: 19.99 })),
    "negative money literal": edit((p) => (p.all_of[0].right = { value: -1 })),
    "boolean literal as text": edit((p) => (p.all_of[1].right = { value: "no" })),
    "bad fallback": edit((p) => (p.result.fallback = "email")),
    "bad modality": edit((p) => (p.result.modalities = ["fax"])),
    "issue types not a list": edit((p) => (p.result.issue_types = "refund")),
    "inherited name": edit((p) => (p.all_of[0].left = { field: "constructor" })),
  };
  for (const [why, p] of Object.entries(rejected)) {
    const problems = polProblems(p);
    assert.ok(problems.length > 0, why);
    assert.ok(problems.every((m) => typeof m === "string" && !/[<>]/.test(m)), why);
  }
});
test("policy: refund above the order value fails and names the fallback", () => {
  const r = polRun(goodPolicy(), { refund_amt: "20.00", order_total: "15.00", refund_issued: "no" });
  assert.equal(r.verdict, "fail");
  assert.equal(r.action, "chat");
  assert.match(r.checks[0].reason, /refund\.amount_cents \$20\.00 is NOT <= order\.amount_cents \$15\.00/);
  assert.equal(r.checks[1].status, "pass");
});
test("policy: equal amounts pass, with exact cents and no float surprises", () => {
  for (const amount of ["15.00", "15", "$15.00", "19.99"]) {
    const total = amount === "19.99" ? "19.99" : "15.00";
    const r = polRun(goodPolicy(), { refund_amt: amount, order_total: total, refund_issued: "false" });
    assert.equal(r.verdict, "pass", amount);
    assert.equal(r.action, null);
  }
  assert.equal(polRun(goodPolicy(), { refund_amt: "0.30", order_total: "0.29", refund_issued: "no" }).verdict, "fail");
});
test("policy: a refund that was already given fails even when the amount is fine", () => {
  const r = polRun(goodPolicy(), { refund_amt: "10.00", order_total: "15.00", refund_issued: "yes" });
  assert.equal(r.verdict, "fail");
  assert.equal(r.checks[0].status, "pass");
  assert.equal(r.checks[1].status, "fail");
});
test("policy: missing or unreadable values are not-evaluable, never guessed", () => {
  const r = polRun(goodPolicy(), { refund_amt: "twenty", order_total: "15.00", refund_issued: "no" });
  assert.equal(r.verdict, "not-evaluable");
  assert.equal(r.action, null);
  assert.match(r.checks[0].reason, /No usable value for refund\.amount_cents \(column "refund_amt"\)/);
  assert.equal(polRun(goodPolicy(), { order_total: "15.00", refund_issued: "no" }).verdict, "not-evaluable");
  assert.equal(polRun(goodPolicy(), null).verdict, "not-evaluable");
});
test("policy: one definite failure beats a condition that could not be checked", () => {
  const r = polRun(goodPolicy(), { refund_amt: "20.00", order_total: "15.00", refund_issued: "" });
  assert.equal(r.verdict, "fail");
  assert.equal(r.checks[1].status, "not-evaluable");
});
test("policy: cases outside the chosen issue types or modalities are not-applicable", () => {
  const row = { refund_amt: "20.00", order_total: "15.00", refund_issued: "no" };
  assert.equal(polRun(goodPolicy(), row, { issueType: "late_delivery", modality: "chat" }).verdict, "not-applicable");
  assert.equal(polRun(goodPolicy(), row, { issueType: "missing_item", modality: "voice" }).verdict, "not-applicable");
  const everything = goodPolicy();
  everything.result.issue_types = [];
  everything.result.modalities = [];
  assert.equal(polRun(everything, row, { issueType: "anything", modality: "voice" }).verdict, "fail");
});
test("policy: the same input always gives the same answer, and an invalid policy refuses to run", () => {
  const row = { refund_amt: "20.00", order_total: "15.00", refund_issued: "no" };
  assert.deepEqual(polRun(goodPolicy(), row), polRun(goodPolicy(), row));
  const broken = goodPolicy();
  broken.all_of = [];
  assert.throws(() => vm.runInContext(`polEvaluate(${q(broken)}, {}, {})`, polContext), /Invalid policy/);
});
test("policy: text, number and a fixed value work in conditions", () => {
  const p = goodPolicy();
  p.objects.order.status = { type: "text", column: "order_status" };
  p.objects.order.items = { type: "number", column: "item_count" };
  p.all_of = [
    { left: { field: "order.status" }, op: "==", right: { value: "delivered" } },
    { left: { field: "order.items" }, op: ">=", right: { value: 2 } },
    { left: { field: "refund.amount_cents" }, op: "<=", right: { value: 5000 } },
  ];
  assert.deepEqual(polProblems(p), []);
  const ok = { order_status: "delivered", item_count: "3", refund_amt: "49.99" };
  assert.equal(polRun(p, ok).verdict, "pass");
  assert.equal(polRun(p, { ...ok, order_status: "Delivered" }).verdict, "fail");
  assert.equal(polRun(p, { ...ok, refund_amt: "50.01" }).verdict, "fail");
});
test("policy: the validator never crashes, whatever any single value is replaced with", () => {
  const odd = [null, 0, -1, "", " ", "x", true, false, [], {}, [1], { field: 1 }, { value: {} }, "constructor", "__proto__"];
  const paths = [];
  const walk = (node, path) => {
    paths.push(path);
    if (node && typeof node === "object") for (const k of Object.keys(node)) walk(node[k], [...path, k]);
  };
  walk(goodPolicy(), []);
  let tried = 0;
  for (const path of paths.filter((p) => p.length)) {
    for (const value of odd) {
      const p = goodPolicy();
      let at = p;
      for (const k of path.slice(0, -1)) at = at[k];
      at[path[path.length - 1]] = value;
      const problems = polProblems(p); // would throw here if the validator crashed
      assert.ok(Array.isArray(problems));
      // A policy the validator accepts must also evaluate without crashing.
      if (problems.length === 0) polRun(p, { refund_amt: "1.00", order_total: "2.00", refund_issued: "no" });
      tried++;
    }
  }
  assert.ok(tried > 300, "tried " + tried);
});
