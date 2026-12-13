"""Counts and sharp missing-value bounds. '1' is pass for checks and flagged for flags."""

from collections import Counter
from itertools import combinations

AXES = "TIG"
RULES = ["T", "I", "G", "TI", "TG", "IG", "TIG"]
ORDER = "10?"


def outcome(bits, rule="TIG"):
    if rule not in RULES:
        raise ValueError("Unknown rule")
    selected = [bits[AXES.index(k)] for k in rule]
    return "0" if "0" in selected else ("?" if "?" in selected else "1")


def counts(hist, rule="TIG"):
    c = Counter()
    for bits, n in hist.items():
        c[outcome(bits, rule)] += n
    return [c[k] for k in ORDER]


def interval(hist, rule="TIG"):
    p, _, u = counts(hist, rule)
    return p, p + u


def marginal(hist, rule="TIG"):
    n = sum(hist.values())
    individual = [counts(hist, k) for k in rule]
    return max(0, sum(x[0] for x in individual) - (len(rule) - 1) * n), n - max(
        x[1] for x in individual
    )


def decompose(hist):
    """Allocate each task pass exactly once. Only observed failures are named."""
    c = Counter()
    for o, n in hist.items():
        if o[0] != "1":
            continue
        i, g = o[1:3]
        if i == g == "0":
            key = "both_fail"
        elif i == "0":
            key = "interaction_fail_other_not_failed"
        elif g == "0":
            key = "generation_fail_other_not_failed"
        elif i == g == "1":
            key = "all_pass"
        else:
            key = "pending"
        c[key] += n
    return {
        k: c[k]
        for k in (
            "all_pass",
            "interaction_fail_other_not_failed",
            "generation_fail_other_not_failed",
            "both_fail",
            "pending",
        )
    }


def changes(rows, rule):
    c = Counter()
    for a, b, n in rows:
        c[outcome(a, rule) + outcome(b, rule)] += n
    return [c[x + y] for x in ORDER for y in ORDER]


def switch(left, right):
    """Left vs right with equal numbers of assigned slots. Gaps measured in calls."""
    n = sum(left.values())
    if not n or sum(right.values()) != n:
        raise ValueError("Use equal positive sizes")

    def lead(rule):
        a, b = interval(left, rule)
        c, d = interval(right, rule)
        return a - d if a > d else (b - c if b < c else 0)

    t = lead("T")
    out = dict(slots=n, task_min_gap=t)
    for r in ("TI", "TG", "TIG"):
        z = lead(r)
        reverse = t * z < 0
        out.update(
            {
                r + "_min_gap": z,
                r + "_reversed": int(reverse),
                r + "_at_least_2pp": int(reverse and min(abs(t), abs(z)) * 50 >= n),
            }
        )
    return out


def pivot(data):
    """Aggregate ordered submission pairs aligned to one assigned task, before dropping keys."""
    report = []
    systems = sorted({k[0] for k in data})
    cells = sorted({k[1:3] for k in data})
    for a, b in combinations(systems, 2):
        for lang, area in cells:
            x = data[a, lang, area]
            y = data[b, lang, area]
            if len(x) != 50 or x.keys() != y.keys():
                raise ValueError("Unaligned tasks")
            rows = [(x[id_], y[id_], 1) for id_ in x]
            report.append([a, b, lang, area, [changes(rows, rule) for rule in RULES]])
    return dict(rules=RULES, pairs=report)
