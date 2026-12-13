/* Visible controls affect only this open document. */
"use strict";
(() => {
  const C = SameCall;
  const $ = (name) => document.getElementById(name);
  const { hist, pairs, sample } = JSON.parse($("assets").textContent);
  const product = hist.submissions;
  const vg = (id) => product[id].name;
  const labels = [
    "Ava Zero",
    "Gemini 3.8 Live · Extended",
    "GPT Live 1",
    "Grok Voice Think Fast 2.0",
    "Phonic 1.1",
    "Phonic 1",
  ];
  const short = ["Ava Zero", "Gemini", "GPT Live 1", "Grok", "Phonic 1.1", "Phonic 1"];
  const locales = {
    "*": ["6 languages", "全部六种语言"],
    en: ["English", "英语"],
    es: ["Spanish", "西班牙语"],
    pt: ["Portuguese", "葡萄牙语"],
    hi: ["Hindi", "印地语"],
    ko: ["Korean", "韩语"],
    zh: ["Mandarin", "普通话"],
  };
  const areas = {
    "*": ["3 domains", "全部三个领域"],
    airline: ["Airline", "航空"],
    retail: ["Retail", "零售"],
    telecom: ["Telecom", "电信"],
  };
  const req = {
    TIG: ["All three checks", "三项都过"],
    T: ["Task only", "只看任务"],
    TI: ["Task + interaction", "任务和交互"],
    TG: ["Task + generation", "任务和语音生成"],
    I: ["Interaction only", "只看交互"],
    G: ["Generation only", "只看语音生成"],
    IG: ["Interaction + generation", "交互和语音生成"],
  };
  const signals = {
    tool_misuse: ["Tool use", "工具使用"],
    nonresponse: ["Response", "响应"],
    interruption: ["Interruptions", "抢话"],
    selectivity: ["Selectivity", "辨别插话"],
    monologue: ["Monologue", "独白"],
  };
  const pairedHeaders = C.headers;
  let zh = /(^#|-)zh(?:-|$)/.test(location.hash);
  let joint = true,
    local = null,
    localKind = "",
    result = null,
    error = "",
    line = 0,
    serial = 0;
  const t = (en, cn) => (zh ? cn : en);
  const text = (id, s) => ($(id).textContent = s);
  const html = (id, s) => ($(id).innerHTML = s);
  const val = (id) => $(id).value;
  const per = (x, n, d = 1) => (n ? ((100 * x) / n).toFixed(d) + "%" : "—");
  const rowscore = (i, l, d, r, f) => C.tally(C.select(hist, i, l, d), r, f);
  const dict = (d, key) => t(...d[key]);
  const status = () => [t("Pass", "通过"), t("Fail", "失败"), t("Open", "待定")];
  const sw = (id, on) => $(id).setAttribute("aria-pressed", String(on));
  function options(id, map, defaultValue) {
    const previous = val(id) || defaultValue;
    $(id).replaceChildren(...Object.entries(map).map(([k, n]) => new Option(t(...n), k)));
    $(id).value = previous;
  }
  const named = () => Object.fromEntries(labels.map((name, i) => [i, [name, name]]));
  const filters = () => [val("locale"), val("area"), val("rule")];
  function plot(i) {
    const r = rowscore(i, "*", "*", "TIG"),
      [yes, , , , open] = r.taskSplit;
    const n = joint ? yes : r.task[0],
      miss = joint ? r.taskFail : 0,
      u = joint ? open : 0;
    const cells = [n, miss, u, r.n - r.task[0]];
    const colors = ["var(--dot)", "var(--coral)", "var(--amber)", "var(--fog)"];
    let start = 0,
      grid = "";
    cells.forEach((count, k) => {
      // Short paths, arranged by outcome. No cell corresponds to an identified record.
      let path = "";
      for (let h = 0; h < count; h++) {
        const p = start + h;
        path += "M" + ((p % 30) * 10 + 1) + " " + (Math.floor(p / 30) * 10 + 1) + "h8v8h-8Z";
      }
      grid += '<path fill="' + colors[k] + '" d="' + path + '"/>';
      start += count;
    });
    const s = joint
      ? t(miss + " quality misses", miss + " 次质量未过")
      : t(r.n - n + " task misses", r.n - n + " 次任务未过");
    const hint = joint ? t(u + " open", u + " 次待定") : per(n, r.n);
    return (
      "<figure><figcaption>" +
      labels[i] +
      '</figcaption><div class="num">' +
      n +
      "<small>/ 900</small></div>" +
      '<svg class="dots" viewBox="0 0 300 300" aria-hidden="true">' +
      grid +
      '</svg><div class="miniCount"><b>' +
      s +
      "</b><span>" +
      hint +
      "</span></div></figure>"
    );
  }
  function hero() {
    sw("joint", joint);
    sw("solo", !joint);
    html("gallery", plot(0) + plot(4));
    const keys = [["dot", joint ? t("All passed", "三项都过") : t("Task passed", "任务通过")]];
    if (joint)
      keys.push(
        ["coral", t("Task passed, quality failed", "任务过，质量未过")],
        ["amber", t("Open", "待定")],
      );
    keys.push(["fog", t("Task failed", "任务失败")]);
    html(
      "key",
      keys.map(([c, s]) => '<span style="--color:var(--' + c + ')">' + s + "</span>").join(""),
    );
    text(
      "explain",
      joint
        ? t(
            "Sorted by outcome in each panel. Even if all open cases passed, the counts would be 348 and 90.",
            "每张图各自按结果排列。即使待定全部通过，两边也分别是 348 和 90 次。",
          )
        : t(
            "Same totals. But 67 scenarios passed only on the left and 67 only on the right.",
            "总数相同。左侧独有的通过题有 67 道，右侧也有 67 道。",
          ),
    );
  }
  function cellText(c, i) {
    return (
      '<div class="cells ' +
      ["ok", "bad", ""][i] +
      '"><small>' +
      status()[i] +
      "</small>" +
      c +
      "</div>"
    );
  }
  function bars(x) {
    const w = (r) => (100 * r) / x.n + "%";
    const s = x.lo === x.hi ? per(x.lo, x.n) : per(x.lo, x.n) + " – " + per(x.hi, x.n);
    return (
      '<div class="stack"><div class="base" aria-hidden="true">' +
      [0, 2, 1]
        .map(
          (ix) =>
            '<div style="background:var(--' +
            ["dot", "coral", "amber"][ix] +
            ");width:" +
            w(x.counts[ix]) +
            '"></div>',
        )
        .join("") +
      "</div><span>" +
      s +
      "</span></div>"
    );
  }
  function renderResults() {
    const [l, d, r] = filters();
    const set = product.map((_, i) => rowscore(i, l, d, r));
    const n = set[0].n;
    let flips = 0,
      substantial = 0;
    const buttons = [];
    for (let a = 0; a < set.length; a++)
      for (let b = a + 1; b < set.length; b++) {
        const s = set[a],
          u = set[b];
        const gap = (x, y) =>
          x[0] > y[0] + y[2] ? x[0] - y[0] - y[2] : x[0] + x[2] < y[0] ? x[0] + x[2] - y[0] : 0;
        const task = gap(s.task, u.task);
        const score = gap(s.counts, u.counts);
        const opposite = task * score < 0;
        const strong = opposite && Math.min(Math.abs(task), Math.abs(score)) * 50 >= n;
        if (opposite) flips++;
        if (strong) substantial++;
        const desc = opposite
          ? t(strong ? "Reversal · ≥2 pp" : "Reversal", strong ? "反转 · ≥2 个百分点" : "反转")
          : !task || !score
            ? t("Tie or overlap", "持平或重叠")
            : t("Same order", "顺序不变");
        buttons.push(
          '<button data-choice="' +
            a +
            "," +
            b +
            '" class="' +
            (opposite ? "warn" : "") +
            '">' +
            short[a] +
            " / " +
            short[b] +
            "<span>" +
            desc +
            " ↘</span></button>",
        );
      }
    const intro = t(
      "<b>" +
        n +
        "</b> slots each. Compared with task alone, <b>" +
        flips +
        " of 15</b> pairs reverse order. " +
        substantial +
        " clear a two-point gap in both directions.",
      "每套系统 <b>" +
        n +
        "</b> 题。与只看任务相比，15 对中有 <b>" +
        flips +
        " 对</b>顺序反转，其中 " +
        substantial +
        " 对在两个方向上都至少相差 2 个百分点。",
    );
    html("scope", intro + (n === 50 ? t(" Exploratory sample.", " 单一小组，结果仅供探索。") : ""));
    const headers = [
      t("Submission", "公开提交"),
      t("Possible pass rate", "可能通过率范围"),
      ...status(),
    ];
    html(
      "grid",
      '<div class="rrow hd">' +
        headers
          .map((x, j) => '<div class="' + ["product", "stack", "", "", ""][j] + '">' + x + "</div>")
          .join("") +
        "</div>" +
        set
          .map(
            (x, i) =>
              '<div class="rrow data"><div class="product"><b>' +
              labels[i] +
              "</b><span>" +
              product[i].vendor +
              " · " +
              product[i].date.slice(5) +
              "</span></div>" +
              bars(x) +
              x.counts.map(cellText).join("") +
              "</div>",
          )
          .join(""),
    );
    text(
      "unknown",
      t(
        "Green = confirmed pass. Orange = at least one required check failed. Yellow = open. The range puts open cases at either extreme. It does not measure sampling variation. Dates show month and day in 2026.",
        "绿色代表确认通过，橙色代表至少一项必选检查失败，黄色代表待定。区间用待定全部失败和全部通过计算，不包含抽样波动。日期为 2026 年提交月日。",
      ),
    );
    const columns = [
      t("Entry", "原始名称"),
      t("Task", "任务"),
      t("Interaction", "交互"),
      t("Generation", "语音生成"),
      t("Separate bounds", "只知单项时"),
      t("Same call", "对齐后"),
    ];
    html(
      "singles",
      "<table><thead><tr>" +
        columns.map((x) => "<th>" + x + "</th>").join("") +
        "</tr></thead><tbody>" +
        set
          .map(
            (x, i) =>
              "<tr><td>" +
              vg(i) +
              "</td>" +
              x.byCheck.map(([p, f]) => "<td>" + p + "/" + (p + f) + "</td>").join("") +
              "<td>" +
              x.low +
              "–" +
              x.high +
              "</td><td>" +
              x.lo +
              "–" +
              x.hi +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table>",
    );
    text(
      "denoms",
      t(
        "Each single check uses passes / known verdicts. The last columns bound the count for the selected rule, first from separate totals, then from aligned calls, out of all " +
          n +
          " slots.",
        "单项列是通过数 / 有明确结果的题数。后两列针对选定规则，分别给出只知道单项总数、按通话对齐后的可能通过数范围，分母均为 " +
          n +
          "。",
      ),
    );
    html("vs", buttons.join(""));
    text(
      "opposite",
      t(
        "Select a pair to see the aligned attempts. A reversal requires non-overlapping ranges in opposite directions. No significance tests.",
        "点击任一对查看逐题变化。反转要求两边区间严格错开且方向相反。未做显著性检验。",
      ),
    );
  }

  function boxes(arr) {
    return (
      '<div class="miniGrid">' +
      arr
        .map(([v, s, css]) => '<div class="' + (css || "") + '"><b>' + v + "</b>" + s + "</div>")
        .join("") +
      "</div>"
    );
  }
  function renderMatrix(id, a, b, m, la, lb) {
    const n = b.n;
    if (!a) {
      html(
        id,
        '<div><div class="mini">' +
          t("SINGLE RUN", "单组结果") +
          '</div><div class="bigLine">' +
          b.lo +
          " / " +
          n +
          "</div>" +
          t("Confirmed passes", "确认通过") +
          "</div>" +
          boxes(b.counts.map((v, i) => [v, status()[i], ["won", "lost", ""][i]])),
      );
      return;
    }
    const head = '<div class="mini">' + t("CONFIRMED PASSES  /  ", "确认通过  /  ") + n + "</div>";
    const summary =
      "<div>" +
      head +
      '<div class="bigLine">' +
      a.lo +
      " <b>→</b> " +
      b.lo +
      "</div><b>" +
      la +
      " → " +
      lb +
      "</b>" +
      boxes([
        [m[1], t("Pass → fail", "过 → 未过"), "lost"],
        [m[3], t("Fail → pass", "未过 → 过"), "won"],
        [m[0], t("Both pass", "两边都过"), ""],
      ]) +
      "</div>";
    const h = status();
    const box =
      '<div class="matrix"><p class="note">' +
      t("A in rows · B in columns", "行是 A，列是 B") +
      "</p><table><thead><tr><th>A ↓ B →</th>" +
      h.map((v) => '<th scope="col">' + v + "</th>").join("") +
      "</tr></thead><tbody>" +
      h
        .map(
          (s, j) =>
            '<tr><th scope="row">' +
            s +
            "</th>" +
            h
              .map(
                (_, i) =>
                  '<td class="' +
                  (i === 2 || j === 2 ? "caution" : i === j ? "" : j === 0 ? "lost" : "won") +
                  '">' +
                  m[3 * j + i] +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>";
    html(id, summary + box);
  }
  function renderMix() {
    const focus = val("focus"),
      w = Number(val("share")),
      a = Number(val("old")),
      b = Number(val("new"));
    text("percent", w + "%");
    function parts(i, rule) {
      const base = rowscore(i, "*", "*", rule),
        main = rowscore(i, focus, "*", rule);
      const rate = (k) => 5 * w * main[k] + (100 - w) * (base[k] - main[k]);
      return { lo: rate("lo"), hi: rate("hi"), n: 75000, source: main };
    }
    const percent = (x) => per(x, 75000, 2);
    const fmt = (o) => (o.lo === o.hi ? percent(o.lo) : percent(o.lo) + "–" + percent(o.hi));
    const raw = (o) => o.source.lo + (o.source.hi > o.source.lo ? "–" + o.source.hi : "") + "/150";
    const cards = ["T", "TIG"].map((rule) => {
      const x = parts(a, rule),
        y = parts(b, rule);
      const dir = C.sign(x, y);
      return (
        "<div>" +
        dict(req, rule) +
        "<b>" +
        fmt(x) +
        " → " +
        fmt(y) +
        "</b><i>" +
        t("Higher", "较高") +
        " · " +
        (dir === 1 ? "A" : dir === -1 ? "B" : t("Tie or overlap", "持平或重叠")) +
        "</i><p>" +
        dict(locales, focus) +
        " · " +
        raw(x) +
        " → " +
        raw(y) +
        "</p></div>"
      );
    });
    html("blended", cards.join(""));
    text(
      "tipping",
      t(
        "This post-hoc scenario reweights existing results. It adds no trials. A small difference may disappear on a rerun. The two raw ranges use only the focus language.",
        "这是看过结果后的试算，调整权重不会增加样本量。微小差距可能在复测时消失。卡片下方为主要语言的原始通过数范围。",
      ),
    );
  }
  let liveReview = null;
  function makeControls(id, localMode) {
    const p = id + "-";
    const last = $(p + "flag")
      ? [val(p + "flag"), val(p + "min"), val(p + "times")]
      : ["tool_misuse", "3", "1"];
    html(
      id,
      '<div class="work"><div class="settings"><div class="filters cost"><label><span>' +
        t("Flag on passes", "通过后复查") +
        '</span><select id="' +
        p +
        'flag"></select></label>' +
        "<label><span>" +
        t("Minutes", "每题分钟") +
        '</span><input id="' +
        p +
        'min" type="number" min="0.1" max="120" step="0.1"></label>' +
        "<label><span>" +
        t("Repeats", "重复次数") +
        '</span><input id="' +
        p +
        'times" type="number" min="1" max="10" step="1"></label></div><div id="' +
        p +
        'list"></div></div>' +
        '<div class="answer" id="' +
        p +
        'answer" aria-live="polite"></div></div>',
    );
    options(p + "flag", localMode ? { tool_misuse: signals.tool_misuse } : signals, last[0]);
    $(p + "flag").disabled = localMode;
    $(p + "min").value = last[1];
    $(p + "times").value = last[2];
    $(p + "min").oninput = $(p + "times").oninput = () => cost(id);
    if (!localMode) $(p + "flag").onchange = renderPair;
  }
  function cost(id) {
    const localMode = id === "localReview",
      v = localMode ? result : liveReview;
    if (!v) return;
    const p = id + "-",
      a = $(p + "answer");
    const lost = v.before ? v.matrix[1] : v.after.counts[1],
      u = v.after.counts[2],
      f = v.after.flags[0];
    const data = [
      [lost, v.before ? t("Lost", "从过到未过") : t("Failed", "未过"), "lost"],
      [u, t("Open", "待定")],
      [v.hasTool ? f : "—", t("Flagged pass", "过但有标记")],
    ];
    html(p + "list", boxes(data));
    const minutes = Number(val(p + "min")),
      times = Number(val(p + "times"));
    let effort;
    try {
      if (!$(p + "min").validity.valid) throw new Error("minutes");
      effort = C.estimate(lost, u, f, minutes, times);
    } catch {
      a.classList.add("invalid");
      a.textContent = t(
        "Use 0.1–120 minutes in tenths and 1–10 whole repeats.",
        "每题 0.1 至 120 分钟，保留一位小数。重复 1 至 10 次，填整数。",
      );
      return;
    }
    a.classList.remove("invalid");
    html(
      p + "answer",
      "<b>" +
        t(effort.cases + " cases", "复查 " + effort.cases + " 题") +
        " · <strong>" +
        t((effort.minutes / 60).toFixed(1) + " h", (effort.minutes / 60).toFixed(1) + " 小时") +
        "</strong></b><p>" +
        t(
          effort.cases +
            " × " +
            minutes +
            " min × " +
            times +
            " = " +
            effort.minutes +
            " min. Planning example only.",
          effort.cases +
            " × " +
            minutes +
            " 分钟 × " +
            times +
            " 次 = " +
            effort.minutes +
            " 分钟。工时为假设。",
        ) +
        "</p>",
    );
  }
  function renderPair() {
    const [l, d, r] = filters(),
      a = Number(val("old")),
      b = Number(val("new"));
    const flag = val("review-flag"),
      before = rowscore(a, l, d, r),
      after = rowscore(b, l, d, r, flag);
    const matrix = C.transitions(pairs, a, b, l, d, r);
    liveReview = { before, after, matrix, hasTool: true };
    renderMatrix("duo", before, after, matrix, short[a], short[b]);
    text(
      "setting",
      dict(locales, l) +
        " · " +
        dict(areas, d) +
        " · " +
        dict(req, r) +
        t("  Change ↑", "  调整 ↑"),
    );
    text(
      "matrixNote",
      t(
        "Of " +
          before.lo +
          " scenarios that passed in A, " +
          matrix[0] +
          " passed in B, " +
          matrix[1] +
          " failed and " +
          matrix[2] +
          " are unresolved. One try each. These are observations under different conditions.",
        "A 通过的 " +
          before.lo +
          " 题里，B 仍然通过 " +
          matrix[0] +
          " 题，失败 " +
          matrix[1] +
          " 题，待定 " +
          matrix[2] +
          " 题。每题只试一次，两次测试条件有差别。",
      ),
    );
    renderMix();
    cost("review");
    const [f, c, u] = after.flags;
    text(
      "flagNote",
      t(
        "Among B passes, " +
          f +
          " flagged, " +
          c +
          " clear, " +
          u +
          " unknown. A single flag can coexist with an interaction pass. A flag requests review. It does not prove a business error.",
        "B 通过的题中，所选标记有 " +
          f +
          " 次触发、" +
          c +
          " 次未触发、" +
          u +
          " 次未知。交互规则允许只触发一项标记。标记提示复核，不能证明发生了实际业务差错。",
      ),
    );
  }

  function download(name, data) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([data], { type: "text/csv;charset=UTF-8" }));
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  const errors = {
    header: [
      "Use exactly one supported header. Extra columns are rejected.",
      "使用指定表头。为保护隐私，不接受多余列。",
    ],
    size: ["The file exceeds 3 MB.", "文件超过 3 MB。"],
    length: ["Use 1 to 100,000 data rows.", "需要 1 至 100,000 行数据。"],
    format: [
      "Use only 1, 0, ? in score columns. Check the number of columns.",
      "分数只允许 1、0、?。请检查列数。",
    ],
    number: [
      "Case numbers must run from 1 to N without gaps or duplicates.",
      "临时题号必须覆盖 1 到 N，不可重复或缺失。",
    ],
    read: ["Could not read the file.", "读取失败。"],
  };
  function localView() {
    const empty = !local;
    $("localResult").hidden = empty;
    $("status").classList.toggle("caution", Boolean(error));
    result = null;
    if (empty) {
      text(
        "status",
        error
          ? (line ? t("Line " + line + ". ", "第 " + line + " 行。") : "") + dict(errors, error)
          : localKind === "busy"
            ? t("Reading file…", "读取中…")
            : t("No scores loaded.", "尚未载入任何分数。"),
      );
      html("localMatrix", "");
      html("localReview", "");
      $("queue").disabled = true;
      text("listNote", "");
      return;
    }
    if (!$("localReview-min")) makeControls("localReview", true);
    result = C.review(local, val("mine"));
    const { before, after, matrix, queue } = result;
    const mode =
      localKind === "example"
        ? t("Fictional example", "虚构示例")
        : t("Your local data", "本地数据");
    text(
      "status",
      mode +
        " · " +
        local.n +
        t(" cases · ", " 题 · ") +
        (before ? t("Paired", "两版对比") : t("Single run", "单版")) +
        " · " +
        (local.hasTool ? t("Tool flag included", "含工具标记") : t("No tool column", "没有工具列")),
    );
    renderMatrix(
      "localMatrix",
      before,
      after,
      matrix,
      t("Reference", "参照版"),
      t("Candidate", "候选版"),
    );
    cost("localReview");
    $("queue").disabled = !queue.length;
    const n = queue.length;
    text(
      "listNote",
      t(
        n +
          " cases for review. " +
          (before
            ? "New failures are listed only for confirmed prior passes."
            : "All failures included."),
        "需复查 " +
          n +
          " 题。" +
          (before ? "没有计入 A 未确认通过且 B 明确失败的题。" : "已计入全部失败题。"),
      ),
    );
  }
  function clearData() {
    serial++;
    local = null;
    localKind = "";
    error = "";
    line = 0;
    $("file").value = "";
    localView();
  }
  function loadScore(csv, kind) {
    try {
      local = C.read(csv);
      localKind = kind;
      error = "";
      line = 0;
    } catch (e) {
      local = null;
      localKind = "";
      error = Object.hasOwn(errors, e.code) ? e.code : "read";
      line = e.line || 0;
    }
    localView();
  }
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    clearData();
    const stamp = serial;
    if (f.size > C.MAX_BYTES) {
      error = "size";
      localView();
      return;
    }
    localKind = "busy";
    localView();
    try {
      const csv = await f.text();
      if (stamp === serial) loadScore(csv, "file");
    } catch {
      if (stamp === serial) {
        error = "read";
        localView();
      }
    }
  };
  $("clear").onclick = clearData;
  $("example").onclick = () => {
    clearData();
    loadScore(sample, "example");
  };
  $("download").onclick = () => download("same-call-example.csv", sample);
  $("queue").onclick = () => {
    if (result && result.queue.length) download("same-call-review.csv", C.queueCSV(result));
  };
  $("mine").onchange = localView;
  window.addEventListener("pagehide", clearData);
  function notes() {
    const blocks = zh
      ? [
          [
            "怎样对齐一通电话？",
            "用公开的模拟编号把任务得分与两项质量判断连起来。范围是 6 份标准提交、6 种语言、3 个领域，每格 50 题。13 次基础设施故障保留为未知。跨提交只按同一题配对，对话各自生成。",
          ],
          [
            "为什么和原榜有差别？",
            "原榜的任务分数对各格已判分的成功率求平均，质量分数各自用已判的通话。这里把每次计划测试都算进分母。必选项全过才过，任一失败就失败，其余待定。区间表示缺测的可能影响。",
          ],
          [
            "交互和生成怎样判分？",
            "沿用发布者的规则。响应、抢话、辨别插话、独白和工具使用五项中，至少两项触发则交互失败。即使未知都触发也不足两项才通过。参与判定的语音片段中，问题比例超过四分之一则生成失败，判定不完整时可能待定。",
          ],
          [
            "还缺什么证据？",
            "一次模拟难以估计重复使用时的波动。日期、音色、运行条件和系统配置各有差异。分数不能保证真实订单状态或收入。跨版本配对和语言试算是在看过总表后追加的探索。",
          ],
        ]
      : [
          [
            "How did we align calls?",
            "A public simulation ID links the task reward to the two quality verdicts. Six standard submissions cover six languages and three domains, 50 tasks per cell. Thirteen infrastructure errors remain unknown. Across systems we align assigned scenarios. The conversations differ.",
          ],
          [
            "Why can these rates differ?",
            "The source averages task rates across cells and pools known verdicts for each quality measure. Here each scheduled slot counts. A required failure settles a miss. All selected checks must pass for a pass. The rest stay open. Ranges show missing data only.",
          ],
          [
            "How is quality judged?",
            "We keep the published verdicts. Interaction fails on two or more of five flags covering response, interruptions, selectivity, monologues and tool use. It passes only if even all unknown flags cannot bring it to two. Generation fails above 25% problematic eligible utterances. Incomplete judging can leave it open.",
          ],
          [
            "What can change?",
            "Each task was attempted once. Dates, voices, settings and runtime conditions vary. Scores cannot establish real bookings, repeatability or revenue. Cross-system pairing and language weighting were added after inspecting overall counts.",
          ],
        ];
    html(
      "notes",
      blocks.map(([h, p]) => "<article><h3>" + h + "</h3><p>" + p + "</p></article>").join(""),
    );
  }
  function language() {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = t(
      "Same Call · Did the same call pass all three checks?",
      "Same Call · 同一通电话，三项都过了吗？",
    );
    for (const e of document.querySelectorAll("[data-en]"))
      e.textContent = zh ? e.dataset.zh : e.dataset.en;
    sw("langZh", zh);
    sw("langEn", !zh);
    $("logo").href = zh ? "#zh" : "#en";
    for (const l of document.querySelectorAll("[data-dest]"))
      l.href = "#" + l.dataset.dest + (zh ? "-zh" : "-en");
    options("locale", locales, "*");
    options("area", areas, "*");
    options("focus", Object.fromEntries(Object.entries(locales).slice(1)), "zh");
    options("rule", req, "TIG");
    options("mine", req, "TIG");
    options("old", named(), "5");
    options("new", named(), "4");
    makeControls("review", false);
    if (local) makeControls("localReview", true);
    hero();
    renderResults();
    renderPair();
    localView();
    notes();
    text("templates", pairedHeaders.join("\n"));
  }
  function localeChange(next) {
    zh = next;
    const section = location.hash.match(/^#(all|moves|own|method)-(en|zh)$/);
    const hash = "#" + (section ? section[1] + "-" : "") + (zh ? "zh" : "en");
    try {
      history.replaceState(null, "", hash);
    } catch {
      location.hash = hash;
    }
    language();
  }
  $("langZh").onclick = () => localeChange(true);
  $("langEn").onclick = () => localeChange(false);
  $("logo").onclick = () => window.scrollTo(0, 0);
  $("joint").onclick = () => {
    joint = true;
    hero();
  };
  $("solo").onclick = () => {
    joint = false;
    hero();
  };
  $("focus").onchange = $("share").oninput = renderMix;
  $("locale").onchange =
    $("area").onchange =
    $("rule").onchange =
      () => {
        renderResults();
        renderPair();
      };
  function defaults() {
    $("locale").value = "*";
    $("area").value = "*";
    $("rule").value = "TIG";
    renderResults();
    renderPair();
  }
  $("reset").onclick = defaults;
  $("back").onclick = () => {
    $("old").value = "5";
    $("new").value = "4";
    $("focus").value = "zh";
    $("share").value = 60;
    $("review-flag").value = "tool_misuse";
    defaults();
  };
  $("vs").onclick = (e) => {
    const button = e.target.closest("[data-choice]");
    if (!button) return;
    const [a, b] = button.dataset.choice.split(",");
    $("old").value = a;
    $("new").value = b;
    renderPair();
    $("moves").scrollIntoView();
  };
  $("flip").onclick = () => {
    const tmp = val("old");
    $("old").value = val("new");
    $("new").value = tmp;
    renderPair();
  };
  for (const k of ["old", "new"])
    $(k).onchange = () => {
      const other = k === "old" ? "new" : "old";
      if (val(k) === val(other)) $(other).value = String((Number(val(k)) + 1) % 6);
      renderPair();
    };
  language();
  function go() {
    const hit = location.hash.match(/^#(?:(all|moves|own|method)-)?(en|zh)$/);
    if (!hit) return;
    if (zh !== (hit[2] === "zh")) {
      zh = !zh;
      language();
    }
    if (hit[1]) $(hit[1]).scrollIntoView();
    else window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", go);
  window.addEventListener("load", go);
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    const key = link.hash.slice(1);
    if (!["all", "moves", "own", "method"].includes(key)) continue;
    link.dataset.dest = key;
    link.href = "#" + key + (zh ? "-zh" : "-en");
    link.addEventListener("click", (e) => {
      if (e.button || e.altKey || e.ctrlKey || e.shiftKey || e.metaKey) return;
      e.preventDefault();
      const h = "#" + key + (zh ? "-zh" : "-en");
      if (location.hash === h) go();
      else location.hash = h;
    });
  }
  go();
})();
