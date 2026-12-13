/* Same Call · no runtime dependencies. Shared by the offline page and the CLI. */
"use strict";
const SameCall = (() => {
  const rules = ["T", "I", "G", "TI", "TG", "IG", "TIG"];
  const fields = ["nonresponse", "interruption", "selectivity", "monologue", "tool_misuse"];
  const order = "10?";
  const MAX_BYTES = 3000000;
  const MAX_ROWS = 100000;
  const headers = [
    "case,task,interaction,generation",
    "case,task,interaction,generation,tool",
    "case,old_task,old_interaction,old_generation,new_task,new_interaction,new_generation",
    "case,old_task,old_interaction,old_generation,new_task,new_interaction,new_generation,new_tool",
  ];
  function reject(code, line = 0) {
    const e = new Error(code + (line ? " @ " + line : ""));
    e.code = code;
    e.line = line;
    throw e;
  }
  function read(text) {
    if (typeof text !== "string" || text.length > MAX_BYTES) reject("size");
    const lines = text
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .replace(/\n$/, "")
      .split("\n");
    const type = headers.indexOf(lines[0]);
    if (type < 0) reject("header", 1);
    const paired = type > 1,
      hasTool = Boolean(type % 2);
    const cols = lines[0].split(",").length;
    const n = lines.length - 1;
    if (n < 1 || n > MAX_ROWS) reject("length");
    const rows = Array(n);
    for (let i = 1; i <= n; i++) {
      if (lines[i].length > 32) reject("format", i + 1);
      const [id, ...values] = lines[i].split(",");
      if (values.length !== cols - 1 || values.some((x) => x.length !== 1 || !order.includes(x)))
        reject("format", i + 1);
      if (!/^[1-9]\d{0,5}$/.test(id) || Number(id) > n || rows[Number(id) - 1])
        reject("number", i + 1);
      const mark = hasTool ? values.pop() : "?";
      const now = values.slice(-3).join("") + "????" + mark;
      const old = paired ? values.slice(0, 3).join("") + "?????" : null;
      rows[Number(id) - 1] = [Number(id), old, now];
    }
    return { paired, hasTool, n, rows };
  }
  function combine(a, b) {
    if (a.paired || b.paired || a.n !== b.n) reject("mismatch");
    return {
      n: a.n,
      paired: true,
      hasTool: b.hasTool,
      rows: a.rows.map(([id, , bits], i) => [id, bits, b.rows[i][2]]),
    };
  }
  function state(bits, rule) {
    let result = 0;
    for (const k of rule) {
      const v = bits["TIG".indexOf(k)];
      if (v === "0") return 1;
      if (v === "?") result = 2;
    }
    return result;
  }
  const zero = () => [0, 0, 0];
  function tally(bins, rule, flag = "tool_misuse") {
    if (!rules.includes(rule) || !fields.includes(flag)) reject("mode");
    const counts = zero(),
      task = zero(),
      byCheck = [zero(), zero(), zero()];
    const flags = zero(),
      missing = zero();
    const taskSplit = [0, 0, 0, 0, 0];
    const col = 3 + fields.indexOf(flag);
    let n = 0,
      taskAlso = 0,
      taskFail = 0,
      taskUnknown = 0;
    for (const [bits, num] of bins) {
      const status = state(bits, rule);
      counts[status] += num;
      if (status === 0) flags[order.indexOf(bits[col])] += num;
      const t = order.indexOf(bits[0]);
      task[t] += num;
      if (t === 0) {
        if (status === 0) taskAlso += num;
        else if (status === 1) taskFail += num;
        else taskUnknown += num;
        const i = bits[1] === "0",
          g = bits[2] === "0";
        const which = i && g ? 3 : i ? 1 : g ? 2 : bits[1] === "1" && bits[2] === "1" ? 0 : 4;
        taskSplit[which] += num;
      }
      for (let k = 0; k < 3; k++) {
        byCheck[k][order.indexOf(bits[k])] += num;
        if (bits[k] === "?") missing[k] += num;
      }
      n += num;
    }
    if (!n) reject("empty");
    const chosen = [...rule].map((x) => byCheck["TIG".indexOf(x)]);
    const low = Math.max(0, chosen.reduce((s, c) => s + c[0], 0) - (chosen.length - 1) * n);
    const high = n - Math.max(...chosen.map((c) => c[1]));
    return {
      n,
      counts,
      task,
      flags,
      taskSplit,
      taskAlso,
      taskFail,
      taskUnknown,
      byCheck,
      missing,
      lo: counts[0],
      hi: counts[0] + counts[2],
      low,
      high,
    };
  }
  function select(data, id, lang = "*", domain = "*") {
    return data.bins
      .filter(
        ([i, l, d]) => i === id && (lang === "*" || lang === l) && (domain === "*" || domain === d),
      )
      .map((row) => [row[3], row[4]]);
  }
  function transitions(data, a, b, lang, domain, rule) {
    if (data.rules.indexOf(rule) < 0 || a === b) reject("mode");
    const hits = Array(9).fill(0);
    for (const [i, j, l, d, q] of data.pairs) {
      if (
        i !== Math.min(a, b) ||
        j !== Math.max(a, b) ||
        (lang !== "*" && lang !== l) ||
        (domain !== "*" && domain !== d)
      )
        continue;
      q[data.rules.indexOf(rule)].forEach((x, k) => {
        hits[a < b ? k : 3 * (k % 3) + Math.floor(k / 3)] += x;
      });
    }
    if (!hits.some(Boolean)) reject("empty");
    return hits;
  }
  function sign(left, right) {
    if (left.n !== right.n) reject("mismatch");
    return left.lo > right.hi ? 1 : right.lo > left.hi ? -1 : 0;
  }
  function review(local, rule = "TIG") {
    if (!rules.includes(rule)) reject("mode");
    const matrix = local.paired ? Array(9).fill(0) : null;
    const prev = local.paired ? new Map() : null,
      now = new Map(),
      queue = [];
    for (const [id, old, next] of local.rows) {
      const a = old ? state(old, rule) : null,
        b = state(next, rule);
      if (matrix) {
        matrix[a * 3 + b]++;
        prev.set(old, (prev.get(old) || 0) + 1);
      }
      now.set(next, (now.get(next) || 0) + 1);
      const reason =
        b === 1 && (!matrix || a === 0)
          ? matrix
            ? "lost"
            : "fail"
          : b === 2
            ? "unknown"
            : b === 0 && next[7] === "1"
              ? "tool"
              : "";
      if (reason) queue.push([id, reason, old ? order[a] : "", order[b], ...next.slice(0, 3)]);
    }
    const before = prev ? tally(prev, rule) : null;
    const after = tally(now, rule);
    return { before, after, rule, matrix, queue, hasTool: local.hasTool };
  }
  function estimate(lost, unknown, flagged, minutes, repeats = 1) {
    if (
      ![lost, unknown, flagged].every((x) => Number.isInteger(x) && x >= 0 && x <= MAX_ROWS) ||
      !Number.isFinite(minutes) ||
      minutes < 0.1 ||
      minutes > 120 ||
      !Number.isInteger(repeats) ||
      repeats < 1 ||
      repeats > 10
    )
      reject("budget");
    const cases = lost + unknown + flagged;
    return { cases, minutes: Math.round(cases * minutes * repeats * 100) / 100 };
  }
  function queueCSV(result) {
    const lines = [
      "case,reason,old_result,new_result,new_task,new_interaction,new_generation,checks",
    ];
    const bucket = { lost: [], fail: [], unknown: [], tool: [] };
    for (const row of result.queue) bucket[row[1]].push(row.join(",") + "," + result.rule);
    return lines.concat(...Object.values(bucket)).join("\r\n") + "\r\n";
  }
  return {
    rules,
    headers,
    fields,
    order,
    read,
    combine,
    state,
    tally,
    select,
    transitions,
    sign,
    review,
    estimate,
    queueCSV,
    MAX_BYTES,
    MAX_ROWS,
  };
})();
if (typeof module === "object" && module.exports) module.exports = SameCall;
