#!/usr/bin/env node
/* Read local, previously scored cases. No network or persistent state. */
"use strict";
const fs = require("node:fs");
const api = require("./core.js");
const help =
  "node same-call.cjs pairs.csv [--rule TIG] [--queue] [--max-lost 0] [--max-unknown 0]\n" +
  "node same-call.cjs before.csv after.csv [same options]\n" +
  "node same-call.cjs single.csv [--rule TIG] [--queue] [--max-unknown 0]\n" +
  "Choose T, I, G, TI, TG, IG or TIG. No limits by default. Status 0 = computed, 1 = input error, 2 = limit exceeded.\n" +
  "Order checks from the same scenario by an anonymous sequence number 1..N. Never include actual call IDs.\n" +
  api.headers.join("\n") +
  "\n";
function load(path) {
  const meta = fs.statSync(path);
  if (!meta.isFile() || meta.size > api.MAX_BYTES) throw new Error("file");
  return api.read(fs.readFileSync(path, "utf8"));
}
function cli(args) {
  if (args.includes("--help")) {
    process.stdout.write(help);
    return;
  }
  let limitLost = Infinity,
    limitUnknown = Infinity,
    rule = "TIG",
    queue = false;
  const inputs = [],
    seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (!token.startsWith("-")) {
      inputs.push(token);
      continue;
    }
    if (seen.has(token)) throw new Error("duplicate");
    seen.add(token);
    if (token === "--queue") {
      queue = true;
      continue;
    }
    const val = args[++i];
    if (token === "--rule" && api.rules.includes(val)) {
      rule = val;
      continue;
    }
    if (!/^(0|[1-9]\d{0,5})$/.test(val)) throw new Error("integer");
    if (token === "--max-lost") limitLost = Number(val);
    else if (token === "--max-unknown") limitUnknown = Number(val);
    else throw new Error("option");
  }
  if (inputs.length < 1 || inputs.length > 2) throw new Error("inputs");
  const parsed = inputs.map(load);
  const local = parsed.length === 1 ? parsed[0] : api.combine(...parsed);
  if (!local.paired && Number.isFinite(limitLost)) throw new Error("paired");
  const r = api.review(local, rule);
  const lost = r.matrix ? r.matrix[1] : null;
  const failLimit = lost > limitLost || r.after.counts[2] > limitUnknown;
  const stats = (x) =>
    x && { pass: x.lo, fail: x.counts[1], unknown: x.counts[2], possiblePass: x.hi };
  const out = {
    cases: r.after.n,
    rule,
    before: stats(r.before),
    after: stats(r.after),
    statusOrder: ["pass", "fail", "unknown"],
    transitionRows: r.matrix ? [0, 3, 6].map((i) => r.matrix.slice(i, i + 3)) : null,
    lost,
    gained: r.matrix ? r.matrix[3] : null,
    toolFlaggedPasses: r.hasTool ? r.after.flags[0] : null,
    queueSize: r.queue.length,
    exceeded: failLimit,
  };
  process.stdout.write(queue ? api.queueCSV(r) : JSON.stringify(out, null, 2) + "\n");
  if (failLimit) process.exitCode = 2;
}
try {
  cli(process.argv.slice(2));
} catch (e) {
  const tag = ["header", "number", "length", "size", "format", "mismatch", "mode"].includes(e.code)
    ? e.code
    : "arguments or file";
  process.stderr.write(
    "Cannot read input (" +
      tag +
      (e.line ? ", line " + e.line : "") +
      "). Use --help for formats.\n",
  );
  process.exitCode = 1;
}
