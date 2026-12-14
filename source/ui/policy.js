// Policy model (V1): plain data plus pure functions, no screen code. The rule builder will draw and edit this shape.
// A policy says: "when ALL of these conditions hold the case passes; when one fails, do the fallback".
// Guarantees (same as the audit engine): money is whole cents and compared exactly, nothing here calls a model,
// and a value that is missing or unreadable gives "not-evaluable", never a guess.
const POL_SCHEMA = "pillarpoint.policy/1";
const POL_TYPES = ["money", "number", "boolean", "text"];
const POL_OPS = {
  money: ["<=", "<", ">=", ">", "==", "!="],
  number: ["<=", "<", ">=", ">", "==", "!="],
  boolean: ["is", "is_not"],
  text: ["==", "!="],
};
const POL_FALLBACKS = ["chat", "human"];
const POL_MODALITIES = ["chat", "email", "voice", "sms"];
const POL_NAME = /^[a-z][a-z0-9_]{0,29}$/;
const POL_MAX_CONDITIONS = 20;

const polIsObject = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const polHas = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

// Reads one spreadsheet cell as the field's type. Returns null when it is blank or not a clean value.
// Money is parsed from text, never through floating point: "19.99" is exactly 1999 cents.
function polParseValue(raw, field) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  if (field.type === "money") {
    if (field.unit === "cents") return /^\d{1,12}$/.test(text) ? Number(text) : null;
    const m = /^\$?(\d{1,3}(?:,\d{3})+|\d{1,12})(?:\.(\d{1,2}))?$/.exec(text);
    return m ? Number(m[1].replace(/,/g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : null;
  }
  if (field.type === "number") return /^-?\d{1,15}(?:\.\d{1,10})?$/.test(text) ? Number(text) : null;
  if (field.type === "boolean") {
    const word = text.toLowerCase();
    if (["true", "yes", "y", "1"].includes(word)) return true;
    if (["false", "no", "n", "0"].includes(word)) return false;
    return null;
  }
  return text;
}

// Returns a list of plain-English problems; an empty list means the policy is valid.
function polValidate(policy) {
  if (!polIsObject(policy)) return ["The policy must be an object."];
  const problems = [];
  const bad = (msg) => problems.push(msg);
  for (const key of Object.keys(policy)) if (!["schema", "name", "objects", "all_of", "result"].includes(key)) bad('Unknown key "' + key + '".');
  if (policy.schema !== POL_SCHEMA) bad("schema must be " + POL_SCHEMA + ".");
  if (typeof policy.name !== "string" || !policy.name.trim() || policy.name.length > 80) bad("name must be 1 to 80 characters.");

  // Objects and their typed fields, each tied to one spreadsheet column.
  const fields = {};
  if (!polIsObject(policy.objects) || !Object.keys(policy.objects).length) bad("objects must list at least one object.");
  else
    for (const [obj, defs] of Object.entries(policy.objects)) {
      if (!POL_NAME.test(obj)) bad('Object name "' + obj + '" must be lowercase letters, digits or underscores.');
      if (!polIsObject(defs) || !Object.keys(defs).length) {
        bad('Object "' + obj + '" needs at least one field.');
        continue;
      }
      for (const [name, def] of Object.entries(defs)) {
        const at = obj + "." + name;
        if (!POL_NAME.test(name)) bad('Field name "' + at + '" must be lowercase letters, digits or underscores.');
        if (!polIsObject(def)) {
          bad(at + " must be an object.");
          continue;
        }
        const before = problems.length;
        for (const key of Object.keys(def)) if (!["type", "column", "unit"].includes(key)) bad(at + ': unknown key "' + key + '".');
        if (!POL_TYPES.includes(def.type)) bad(at + " type must be one of " + POL_TYPES.join(", ") + ".");
        if (typeof def.column !== "string" || !def.column.trim() || def.column.length > 100) bad(at + " column must be 1 to 100 characters.");
        if (def.type === "money" && !["cents", "dollars"].includes(def.unit)) bad(at + " is money, so unit must be cents or dollars.");
        if (def.type !== "money" && polHas(def, "unit")) bad(at + " only money fields have a unit.");
        // Only fully valid fields can be used in conditions, so one bad field cannot crash the checks below.
        if (problems.length === before) fields[at] = def;
      }
    }

  // Conditions: left is always a field; right is another field of the same type, or a fixed value.
  if (!Array.isArray(policy.all_of) || !policy.all_of.length || policy.all_of.length > POL_MAX_CONDITIONS)
    bad("all_of must hold 1 to " + POL_MAX_CONDITIONS + " conditions.");
  else
    policy.all_of.forEach((cond, i) => {
      const at = "all_of[" + i + "]";
      if (!polIsObject(cond)) return bad(at + " must be an object.");
      for (const key of Object.keys(cond)) if (!["left", "op", "right"].includes(key)) bad(at + ': unknown key "' + key + '".');
      const left = polIsObject(cond.left) && typeof cond.left.field === "string" && polHas(fields, cond.left.field) ? fields[cond.left.field] : null;
      if (!left) return bad(at + ".left must be a field that exists in objects.");
      if (!POL_OPS[left.type].includes(cond.op)) return bad(at + ": " + left.type + " fields allow only " + POL_OPS[left.type].join(" ") + ".");
      if (!polIsObject(cond.right)) return bad(at + ".right must be a field or a value.");
      if (polHas(cond.right, "field")) {
        const right = polHas(fields, cond.right.field) ? fields[cond.right.field] : null;
        if (!right) bad(at + ".right must be a field that exists in objects.");
        else if (right.type !== left.type) bad(at + ": cannot compare " + left.type + " with " + right.type + ".");
        return;
      }
      const v = cond.right.value;
      const okValue = {
        money: Number.isInteger(v) && v >= 0 && v <= 1e12,
        number: typeof v === "number" && Number.isFinite(v),
        boolean: typeof v === "boolean",
        text: typeof v === "string" && v.length > 0 && v.length <= 200,
      }[left.type];
      if (!okValue) bad(at + ".right value does not fit a " + left.type + " field (money values are whole cents).");
    });

  // Result: what happens when a condition fails, and which cases the policy covers (empty list means all).
  const r = policy.result;
  if (!polIsObject(r)) bad("result must be an object.");
  else {
    for (const key of Object.keys(r)) if (!["fallback", "issue_types", "modalities"].includes(key)) bad('result: unknown key "' + key + '".');
    if (!POL_FALLBACKS.includes(r.fallback)) bad("result.fallback must be one of " + POL_FALLBACKS.join(", ") + ".");
    const list = (v) => Array.isArray(v) && v.length <= 50 && v.every((s) => typeof s === "string" && s.length > 0 && s.length <= 60);
    if (!list(r.issue_types)) bad("result.issue_types must be a list of short names.");
    if (!Array.isArray(r.modalities) || !r.modalities.every((m) => POL_MODALITIES.includes(m))) bad("result.modalities must use only " + POL_MODALITIES.join(", ") + ".");
  }
  return problems;
}

const polMoney = (cents) => "$" + Math.floor(cents / 100) + "." + String(cents % 100).padStart(2, "0");
const polShow = (value, field) => (field.type === "money" ? polMoney(value) : String(value));

// Checks one condition against one spreadsheet row (an object of column name to text).
function polCheck(policy, cond, row) {
  const fieldOf = (ref) => {
    const [obj, name] = ref.split(".");
    return policy.objects[obj][name];
  };
  const read = (ref) => {
    const def = fieldOf(ref);
    const value = polHas(row, def.column) ? polParseValue(row[def.column], def) : null;
    return { ref, def, value };
  };
  const left = read(cond.left.field);
  const right = polHas(cond.right, "field") ? read(cond.right.field) : { ref: null, def: left.def, value: cond.right.value };
  for (const side of [left, right])
    if (side.value === null)
      return { status: "not-evaluable", reason: 'No usable value for ' + side.ref + ' (column "' + side.def.column + '").' };
  const a = left.value;
  const b = right.value;
  const holds = { "<=": a <= b, "<": a < b, ">=": a >= b, ">": a > b, "==": a === b, "!=": a !== b, is: a === b, is_not: a !== b }[cond.op];
  const op = cond.op.replace("_", " ");
  const subject = left.ref + " " + polShow(a, left.def);
  const target = (right.ref ? right.ref + " " : "") + polShow(b, left.def);
  return { status: holds ? "pass" : "fail", reason: subject + (holds ? " " : " is NOT ") + op + " " + target };
}

// Runs a policy on one row. context is { issueType, modality } for the "applies to" lists.
// Verdicts: pass | fail | not-evaluable | not-applicable. The fallback action is returned only on fail.
function polEvaluate(policy, row, context = {}) {
  const problems = polValidate(policy);
  if (problems.length) throw new Error("Invalid policy: " + problems[0]);
  const r = policy.result;
  if (r.issue_types.length && !r.issue_types.includes(context.issueType)) return { verdict: "not-applicable", action: null, checks: [] };
  if (r.modalities.length && !r.modalities.includes(context.modality)) return { verdict: "not-applicable", action: null, checks: [] };
  const checks = policy.all_of.map((cond, i) => ({ condition: i, ...polCheck(policy, cond, row || {}) }));
  // AND logic: one definite failure fails the policy even if another condition could not be checked.
  const verdict = checks.some((c) => c.status === "fail") ? "fail" : checks.some((c) => c.status === "not-evaluable") ? "not-evaluable" : "pass";
  return { verdict, action: verdict === "fail" ? r.fallback : null, checks };
}
