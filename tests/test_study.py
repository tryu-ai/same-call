"""Offline boundary cases, consistency checks and frozen observations."""

from collections import Counter, defaultdict
import csv
from itertools import product, combinations_with_replacement
import io
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sources import D, KEYS, get_manifest
from metrics import counts, decompose, interval, marginal, switch, outcome, changes
from extract import quality_bits, verify_plans
from study import tables


class Boundaries(unittest.TestCase):
    def test_observed(self):
        self.assertEqual(outcome("10?"), "0")
        self.assertEqual(outcome("11?"), "?")
        self.assertEqual(outcome("10?", "T"), "1")
        with self.assertRaises(ValueError):
            outcome("111", "XX")
        self.assertEqual(
            changes([("1?0", "111", 3), ("111", "1?1", 2)], "TIG"),
            [0, 0, 2, 3, 0, 0, 0, 0, 0],
        )
        h = {"1?0": 3, "11?": 7, "111": 1, "0??": 2}
        self.assertEqual(counts(h), [1, 5, 7])
        self.assertEqual(interval(h), (1, 8))
        self.assertEqual(sum(decompose(h).values()), 11)

    def test_inverse(self):
        a = {"111": 40, "100": 30, "000": 30}
        b = {"111": 42, "100": 26, "000": 32}
        self.assertEqual(switch(a, b)["TIG_at_least_2pp"], 1)
        b["111"] = 41
        b["100"] = 27
        self.assertEqual(switch(a, b)["TIG_at_least_2pp"], 0)
        self.assertEqual(switch(a, b)["TIG_reversed"], 1)
        b["111"] = 40
        b["100"] = 28
        self.assertEqual(switch(a, b)["TIG_reversed"], 0)
        b["111"] = 44
        b["100"] = 23
        b["???"] = 3
        b["000"] = 30
        self.assertEqual(switch(a, b)["TIG_reversed"], 0)

    def test_exhaustive_small_bounds(self):
        # All three-slot multisets of all tri-state calls, grouped by their three marginals.
        buckets = defaultdict(list)
        for v in combinations_with_replacement(
            ["".join(r) for r in product("10?", repeat=3)], 3
        ):
            h = Counter(v)
            k = tuple(tuple(counts(h, r)) for r in "TIG")
            lo, hi = marginal(h)
            a, b = interval(h)
            self.assertTrue(0 <= lo <= a <= b <= hi <= 3)
            buckets[k].append((a, b, lo, hi))
        for vals in buckets.values():
            self.assertEqual(min(x[0] for x in vals), vals[0][2])
            self.assertEqual(max(x[1] for x in vals), vals[0][3])
        self.assertEqual(len(buckets), 1000)

    def test_publisher_thresholds(self):
        def call(flags, i, n, j, g):
            f = dict(zip(KEYS, [{"1": 1, "0": 0, "?": None}[c] for c in flags]))
            return quality_bits(
                dict(
                    flags=f,
                    interaction=i,
                    experience=g,
                    experience_issues=j,
                    experience_utterances=n,
                )
            )

        self.assertEqual(call("00001", "pass", 4, 1, "pass"), "1100001")
        self.assertEqual(call("1000?", "unscored", 3, 1, "fail"), "?01000?")
        self.assertEqual(call("11???", "fail", 0, 0, "unscored"), "0?11???")
        self.assertEqual(call("?0000", "pass", 5, None, "unscored"), "1??0000")
        with self.assertRaises(ValueError):
            call("11000", "pass", 4, 1, "pass")
        with self.assertRaises(ValueError):
            call("00000", "pass", 4, 1, "fail")

    def test_frozen_tables(self):
        verify_plans()
        m = get_manifest()
        self.assertEqual(sum(x["size"] for x in m.values()), 128354051)
        files = tables(False)
        for name, s in files.items():
            self.assertEqual(s, (D / name).read_text())
        out = list(csv.DictReader(io.StringIO(files["outcomes.csv"])))
        pairs = list(csv.DictReader(io.StringIO(files["comparisons.csv"])))
        self.assertEqual((len(out), len(pairs)), (168, 420))
        self.assertEqual(
            [
                sum(int(r[k]) for r in out[:6])
                for k in [
                    "T_pass",
                    "TIG_pass",
                    "TIG_unknown",
                    "TIG_pass_tool_misuse_flag",
                    "task_pass_quality_fail",
                ]
            ],
            [4290, 802, 42, 159, 3459],
        )
        self.assertEqual(
            [int(r["TIG_pass"]) for r in out[:6]], [338, 40, 157, 59, 88, 120]
        )
        self.assertEqual([int(r["infra"]) for r in out[:6]], [0, 2, 9, 2, 0, 0])
        self.assertEqual(
            sum(
                int(r["infra"])
                for r in out
                if r["level"] == "language" and r["language"] == "zh"
            ),
            11,
        )
        self.assertEqual(
            [
                sum(int(r["TIG_reversed"]) for r in pairs if r["level"] == v)
                for v in ["overall", "language", "domain", "cell"]
            ],
            [3, 26, 12, 80],
        )
        self.assertEqual(
            len(json.loads((D / "histogram.json").read_text())["bins"]), 2287
        )


if __name__ == "__main__":
    unittest.main()
