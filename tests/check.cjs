/* node tests/check.cjs · test released counts, pairing, budgets and local file rejection. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const api = require("../core.js");
const data = JSON.parse(read("histogram.json")),
  pairs = JSON.parse(read("transitions.json"));
function csv(file) {
  const [top, ...body] = read(file).trimEnd().split(/\r?\n/);
  const keys = top.split(",");
  return body.map((r) => {
    const vals = r.split(",");
    assert.equal(vals.length, keys.length);
    return Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
  });
}
const outputs = csv("outcomes.csv"),
  compares = csv("comparisons.csv");
const ix = (name) => data.submissions.findIndex((s) => s.name === name);
assert.equal(outputs.length, 168);
assert.equal(compares.length, 420);
let total = 0;
for (const row of outputs) {
  const h = api.select(data, ix(row.submission), row.language, row.domain);
  for (const r of api.rules) {
    const stats = api.tally(h, r);
    const get = (k) => Number(row[r + "_" + k]);
    assert.deepEqual(stats.counts, ["pass", "fail", "unknown"].map(get));
    assert.deepEqual([stats.low, stats.high], ["marginals_low", "marginals_high"].map(get));
    assert.equal(stats.n, Number(row.slots));
    assert.equal(stats.lo, get("low"));
    assert.equal(stats.hi, get("high"));
    if (r === "TIG") {
      assert.equal(stats.taskFail, Number(row.task_pass_quality_fail));
      assert.deepEqual(
        stats.taskSplit,
        [
          "all_pass",
          "interaction_fail_other_not_failed",
          "generation_fail_other_not_failed",
          "both_fail",
          "pending",
        ].map((getKey) => Number(row[getKey])),
      );
      for (const f of api.fields)
        assert.deepEqual(
          api.tally(h, r, f).flags,
          ["flag", "clear", "unknown"].map((v) => get("pass_" + f + "_" + v)),
        );
    }
    total++;
  }
}
let tables = 0;
for (const row of compares) {
  const { language: l, domain: d } = row;
  const a = ix(row.left),
    b = ix(row.right);
  const scores = api.select(data, a, l, d),
    other = api.select(data, b, l, d);
  const only = api.sign(api.tally(scores, "T"), api.tally(other, "T"));
  for (const r of api.rules) {
    const mat = api.transitions(pairs, a, b, l, d, r);
    const inv = api.transitions(pairs, b, a, l, d, r);
    const x = api.tally(scores, r),
      y = api.tally(other, r);
    assert.deepEqual(
      inv,
      mat.map((_, k) => mat[3 * (k % 3) + Math.floor(k / 3)]),
    );
    const rows = (m) => [0, 3, 6].map((i) => m[i] + m[i + 1] + m[i + 2]);
    assert.deepEqual(rows(mat), x.counts);
    assert.deepEqual(rows(inv), y.counts);
    if (["T", "TIG"].includes(r))
      for (let k = 0; k < 9; k++)
        assert.equal(mat[k], Number(row[r + "_" + "PFU"[Math.floor(k / 3)] + "PFU"[k % 3]]));
    if (["TI", "TG", "TIG"].includes(r))
      assert.equal(Number(api.sign(x, y) * only < 0), Number(row[r + "_reversed"]));
    tables++;
  }
}
assert.deepEqual(api.transitions(pairs, 5, 4, "*", "*", "TIG"), [39, 80, 1, 49, 730, 1, 0, 0, 0]);
assert.deepEqual(api.transitions(pairs, 0, 4, "*", "*", "T"), [719, 67, 0, 67, 47, 0, 0, 0, 0]);
console.log(total, "distribution summaries and", tables, "transition tables, both directions");
const fromFile = read("example.csv");
const doc = api.read("\uFEFF" + fromFile.replace(/\r?\n/g, "\r\n"));
const result = api.review(doc);
assert.deepEqual(result.matrix, [5, 1, 1, 2, 3, 0, 0, 0, 0]);
assert.equal(
  api.queueCSV(result),
  "case,reason,old_result,new_result,new_task,new_interaction,new_generation,checks\r\n1,lost,1,0,1,0,1,TIG\r\n4,unknown,1,?,1,1,?,TIG\r\n2,tool,1,1,1,1,1,TIG\r\n",
);
const v = api.headers[0] + "\n1,1,0,?\n2,1,1,1\n";
const old = api.read(v);
const next = api.read(api.headers[1] + "\n2,1,0,1,1\n1,1,1,?,0");
assert.deepEqual(api.review(api.combine(old, next)).matrix, [0, 1, 0, 0, 0, 1, 0, 0, 0]);
assert.deepEqual(api.review(old).after.counts, [1, 1, 0]);
assert.equal(api.review(next).queue.length, 2);
assert.equal(api.review(next, "T").queue.length, 1);
assert.throws(() => api.combine(old, doc));
assert.throws(() => api.combine(old, api.read(api.headers[0] + "\n1,1,1,1")));
assert.equal(api.read(api.headers[2] + "\n1,1,1,1,0,0,0").paired, true);
for (const s of [
  "",
  " ",
  "x,\n",
  v.trim() + " ",
  v + "\n",
  v.replace("1,1", "3,1"),
  v.replace("2,1", "1,1"),
  v.replace(",0,", ",-1,"),
  v.replace(",0,", ",=1,"),
  v.replace("0,?", "0,"),
  v.replace("1,1,0", "1,1,0,x"),
  v.replace("?,", "??,") + "bad",
  v.replace("1,1", "01,1"),
  v.replace("task", "task,other"),
  v.replace(",0,", ',",'),
  v.replace(",0,", ",\u0000,"),
  v.replace(",0,", ",２,"),
  "a".repeat(3000001),
]) {
  assert.throws(() => api.read(s));
}
assert.throws(() => api.review(old, "TX"));
for (const [m, r] of [
  [NaN, 1],
  [0, 1],
  [120.1, 2],
  [3, 1.1],
  [1, -2],
  [1, 11],
])
  assert.throws(() => api.estimate(5, 4, 3, m, r));
assert.deepEqual(api.estimate(80, 2, 18, 3), { cases: 100, minutes: 300 });
const count = api.MAX_ROWS;
const full =
  api.headers[3] +
  "\n" +
  Array.from({ length: count }, (_, idx) => idx + 1 + ",1,1,1,0,0,1,?").join("\n");
assert.equal(api.review(api.read(full)).queue.length, count);
assert.throws(() => api.read(full + "\n100001,1,1,1,0,0,1,?"));
const run = (args, exit) => {
  const p = spawnSync(process.execPath, ["same-call.cjs", ...args], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(p.status, exit, p.stderr);
  return p.stdout;
};
assert.equal(JSON.parse(run(["example.csv"], 0)).lost, 1);
assert.equal(run(["example.csv", "--queue"], 0), api.queueCSV(result));
assert.equal(JSON.parse(run(["example.csv", "--max-lost", "0"], 2)).exceeded, true);
run(["example.csv", "--max-unknown", "0"], 2);
run(["example.csv", "--max-unknown", "0", "--max-unknown", "2"], 1);
run(["example.csv", "--rule", "T", "--max-unknown", "0"], 0);
run(["example.csv", "--rule", "TIG", "--max-lost", "1"], 0);
run(["example.csv", "--rule", "TIx"], 1);
run(["example.csv", "example.csv"], 1);
run(["LICENSE"], 1);
run(["--help"], 0);
console.log(
  "CSV import and export, 100,000 cases, malformed data, CLI status codes and review budget OK",
);
