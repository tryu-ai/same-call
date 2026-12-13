"""Generate complete result tables from compressed anonymous outcomes. No network."""

import argparse
import csv
import io
import json
from collections import Counter, defaultdict
from itertools import combinations, product
from pathlib import Path

from metrics import RULES, ORDER, counts, decompose, marginal, switch
from sources import D, LANG, AREAS, KEYS


def render(rows):
    f = io.StringIO()
    writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return f.getvalue()


def check(val, tag):
    if not val:
        raise ValueError(tag)


def tables(report=True):
    data = json.loads((D / "histogram.json").read_text())
    paired = json.loads((D / "transitions.json").read_text())
    check(paired["rules"] == RULES and data["flags"] == list(KEYS), "labels")
    systems = data["submissions"]
    combinations_2 = list(combinations(range(len(systems)), 2))
    bins = defaultdict(Counter)
    for i, language, d, o, n in data["bins"]:
        check(
            0 <= i < 6
            and language in LANG
            and d in AREAS
            and set(o) <= set(ORDER)
            and len(o) == 8
            and n > 0,
            "counts",
        )
        for x, y in product(("*", language), ("*", d)):
            bins[i, x, y][o] += n
    matrices = {}
    for a, b, language, d, results in paired["pairs"]:
        key = a, b, language, d
        check(
            key not in matrices
            and (a, b) in combinations_2
            and language in LANG
            and d in AREAS,
            "pair",
        )
        check(len(results) == 7, "rule coverage")
        matrices[key] = results
        for rule, m in zip(RULES, results):
            check(len(m) == 9 and sum(m) == 50 and min(m) >= 0, "transition count")
            check(
                counts(bins[a, language, d], rule)
                == [sum(m[i : i + 3]) for i in range(0, 9, 3)],
                "row margin",
            )
            check(
                counts(bins[b, language, d], rule) == [sum(m[i::3]) for i in range(3)],
                "column margin",
            )
    check(len(matrices) == 270, "matrix coverage")
    totals = []
    comparisons = []
    for language, d in product(("*", *LANG), ("*", *AREAS)):
        kind = (
            "overall"
            if language == d == "*"
            else "language"
            if d == "*"
            else "domain"
            if language == "*"
            else "cell"
        )
        group = dict(level=kind, language=language, domain=d)
        for i, sub in enumerate(systems):
            h = bins[i, language, d]
            n = sum(h.values())
            check(
                n == 50 * (6 if language == "*" else 1) * (3 if d == "*" else 1),
                "slot total",
            )
            row = group | dict(submission=sub["name"], slots=n, infra=h["?" * 8])
            for r in RULES:
                p, f, u = counts(h, r)
                low, high = marginal(h, r)
                check(low <= p <= p + u <= high <= n, "bounds")
                row.update(
                    {
                        r + "_pass": p,
                        r + "_fail": f,
                        r + "_unknown": u,
                        r + "_known": p + f,
                        r + "_pct_known": round(100 * p / (p + f), 4) if p + f else "",
                        r + "_low": p,
                        r + "_high": p + u,
                        r + "_marginals_low": low,
                        r + "_marginals_high": high,
                    }
                )
            dec = decompose(h)
            row.update(dec)
            check(
                sum(dec.values()) == row["T_pass"]
                and dec["all_pass"] == row["TIG_pass"],
                "decomposition",
            )
            row["task_pass_quality_fail"] = miss = (
                row["T_pass"] - dec["all_pass"] - dec["pending"]
            )
            row["task_pass_quality_fail_pct"] = (
                round(100 * miss / row["T_pass"], 4) if row["T_pass"] else ""
            )
            for ix, key in enumerate(KEYS, start=3):
                for z, s in zip(ORDER, ["flag", "clear", "unknown"]):
                    row["TIG_pass_" + key + "_" + s] = sum(
                        c
                        for bits, c in h.items()
                        if bits[:3] == "111" and bits[ix] == z
                    )
            totals.append(row)
            if kind == "overall" and report:
                print(
                    sub["name"],
                    row["T_pass"],
                    row["TIG_pass"],
                    row["TIG_unknown"],
                    miss,
                    row["task_pass_quality_fail_pct"],
                    row["TIG_pass_tool_misuse_flag"],
                )
        for a, b in combinations_2:
            record = group | dict(left=systems[a]["name"], right=systems[b]["name"])
            record.update(switch(bins[a, language, d], bins[b, language, d]))
            for rule in ("T", "TIG"):
                matrix = [0] * 9
                for lg in LANG if language == "*" else [language]:
                    for area in AREAS if d == "*" else [d]:
                        m = matrices[a, b, lg, area][RULES.index(rule)]
                        matrix = [x + y for x, y in zip(matrix, m)]
                for ix, (x, y) in enumerate(product("PFU", repeat=2)):
                    record[rule + "_" + x + y] = matrix[ix]
            comparisons.append(record)
    if report:
        print("Level, pairs | TI,TG,TIG: strict reversals / robust by >=2pp")
        for lev in ["overall", "language", "domain", "cell"]:
            group = [r for r in comparisons if r["level"] == lev]
            print(
                lev,
                len(group),
                *[
                    str(sum(r[k + "_reversed"] for r in group))
                    + "/"
                    + str(sum(r[k + "_at_least_2pp"] for r in group))
                    for k in ("TI", "TG", "TIG")
                ],
            )
        for r in comparisons:
            if r["level"] == "overall" and r["TIG_reversed"]:
                print(r["left"], r["right"], r["task_min_gap"], r["TIG_min_gap"])
    return {"outcomes.csv": render(totals), "comparisons.csv": render(comparisons)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    for name, txt in tables().items():
        p = Path(D / name)
        if args.write:
            p.write_text(txt)
        check(p.read_text() == txt, name)
