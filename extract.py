"""Check the three sources and generate a privacy-minimal outcome histogram."""

import argparse
from collections import Counter, defaultdict
from itertools import product
import json
from math import isclose
from pathlib import Path

from metrics import pivot
from sources import D, IDS, LANG, AREAS, KEYS, REV, check, digest, get_manifest

CELL = tuple(product(LANG, AREAS))
FRAME = "regional-release-data-v16"
VOICE = "voice-v2"
N = 50
COUNTS = {
    "pass": "passed",
    "fail": "failed",
    "unscored": "unscored",
    "excluded": "excluded",
}
STATUS = dict(zip(COUNTS, "10??"))
BIT = {0: "0", 1: "1", None: "?"}


def require(cond, tag):
    if not cond:
        raise ValueError("Source check failed: " + str(tag))


def verify_plans():
    for tag in ("plan", "extension", "pairs", "mix"):
        fname = tag + ".md"
        require(
            (D / (tag + ".sha256")).read_text().strip()
            == digest((D / fname).read_bytes()) + "  " + fname,
            tag,
        )


def keyed(rows, fn):
    result = {fn(x): x for x in rows}
    require(len(rows) == len(result), "duplicate key")
    return result


def cell(x):
    return x["language"], x["domain"]


def matrix(rows):
    d = keyed(rows, cell)
    require(set(d) == set(CELL), "cell coverage")
    return d


def check_summary(meta, n, scored, score):
    require(
        meta["complete"]
        and meta["expected_trials"] == n
        and meta["scored_trials"] == scored
        and meta["error_trials"] == n - scored
        and meta["missing_trials"] == meta["unscored_trials"] == 0,
        "trial counts",
    )
    for k in ("score", "observed_score"):
        require(isclose(meta[k], score, rel_tol=1e-10, abs_tol=1e-12), k)


def check_quality(q):
    for attr in ("interaction", "experience"):
        counts = Counter(t[attr] for t in q["calls"])
        require(
            q[attr] == {key: counts[status] for status, key in COUNTS.items()}, attr
        )
    for key in KEYS:
        flags = Counter(c["flags"][key] for c in q["calls"])
        require(
            q["interaction_components"][key]
            == {"flagged": flags[1], "known": flags[1] + flags[0]},
            key,
        )


def quality_bits(c):
    """Recheck the published verdicts using the v1/v2 thresholds and already judged flags."""
    flags = c["flags"]
    require(set(flags) == set(KEYS), "component set")
    bits = "".join(BIT[flags[k]] for k in KEYS)
    hot = bits.count("1")
    i = "fail" if hot >= 2 else ("pass" if hot + bits.count("?") < 2 else "unscored")
    issues, n = c["experience_issues"], c["experience_utterances"]
    require(
        isinstance(n, int) and n >= 0 and (issues is None or 0 <= issues <= n),
        "utterances",
    )
    g = (
        "unscored"
        if issues is None or not n
        else ("fail" if 4 * issues > n else "pass")
    )
    require(c["interaction"] == i and c["experience"] == g, "published verdict")
    return STATUS[c["interaction"]] + STATUS[c["experience"]] + bits


def crunch(cache, paired_output=None):
    verify_plans()
    manifest = get_manifest()
    seen = set()
    hist = Counter()
    meta = []
    tasksets = {}
    prepared = defaultdict(dict)

    def load(filename):
        return json.loads(check(cache / filename, manifest[filename]))

    for idx, code in enumerate(IDS):
        prefix = code + "/benchmark-"
        m = load(prefix + "metadata.json")
        s = load(prefix + "submission.json")
        q = load(prefix + "quality.json")
        require(
            m["submission_type"] == "standard" and code.endswith(m["submission_date"]),
            code,
        )
        frame = s["frame"]
        summary = s["summary"]
        require(
            s["schema_version"] == "benchmark-submission-v1"
            and frame["mode"] == "voice"
            and frame["trials"] == [0],
            code,
        )
        require(
            q["schema_version"] == "benchmark-quality-v1"
            and q["interaction_version"] == "voice-v2-interaction-call-v1"
            and q["experience_version"] == "voice-v2-experience-call-v2",
            code,
        )
        require(
            frame["revision"]
            == q["frame_revision"]
            == summary["frame_revision"]
            == FRAME
            and frame["benchmark_version"]
            == q["benchmark_version"]
            == summary["benchmark_version"]
            == VOICE,
            code,
        )
        frame_cells = matrix(frame["cells"])
        scores = matrix(summary["cells"])
        quality = matrix(q["cells"])
        trials = defaultdict(list)
        for t in s["trials"]:
            trials[cell(t)].append(t)
        require(set(trials) == set(CELL), code)
        total_scored = 0
        ratios = []
        for lg, area in CELL:
            k = lg, area
            tag = code + "/" + lg + "/" + area
            f = frame_cells[k]
            r = load(code + "/trajectories/" + lg + "/" + area + "/results.json")
            b = r["info"]["benchmark"]
            fp = summary["condition_fingerprint"]
            binding = f["binding_revision"]
            require(
                cell(b) == k
                and b["benchmark_version"] == VOICE
                and b["frame_revision"] == FRAME
                and b["condition_fingerprint"] == fp
                and b["binding_revision"] == binding
                and b["trials"] == [0],
                tag,
            )
            tt = keyed(trials[k], lambda t: t["canonical_task_id"])
            sims = keyed(
                r["simulation_index"],
                lambda t: t["task_id"].removesuffix("_" + lg + "_identity"),
            )
            require(len(tt) == N and tt.keys() == sims.keys(), tag)
            for vals in (
                b["selected_task_ids"],
                b["canonical_task_ids"],
                f["canonical_task_ids"],
            ):
                require(len(vals) == N and set(vals) == tt.keys(), tag)
            require(
                tasksets.setdefault(k, (tt.keys(), binding)) == (tt.keys(), binding),
                ("different tasks", tag),
            )
            qc = quality[k]
            check_quality(qc)
            calls = keyed(qc["calls"], lambda t: t["simulation_id"])
            won = scored = 0
            for tid, trial in tt.items():
                sim = sims[tid]
                uid = sim["id"]
                require(isinstance(uid, str) and uid and uid not in seen, tag)
                seen.add(uid)
                require(
                    trial["condition_fingerprint"] == fp
                    and trial["binding_revision"] == binding
                    and trial["trial"] == sim["trial"] == 0
                    and trial["reward"] == sim["reward"],
                    tag,
                )
                value = trial["reward"]
                if trial["status"] == "error":
                    require(
                        value is None
                        and sim["termination_reason"] == "infrastructure_error"
                        and uid not in calls,
                        tag,
                    )
                    outcome = "?" * 8
                else:
                    require(
                        trial["status"] == "scored"
                        and value in (0, 1)
                        and sim["termination_reason"] != "infrastructure_error",
                        tag,
                    )
                    outcome = BIT[value] + quality_bits(calls.pop(uid))
                    scored += 1
                    won += int(value)
                hist[idx, lg, area, outcome] += 1
                prepared[idx, lg, area][tid] = outcome
            require(not calls, tag)
            total_scored += scored
            ratios.append(won / scored)
            check_summary(scores[k], N, scored, ratios[-1])
        check_summary(summary, N * len(CELL), total_scored, sum(ratios) / len(CELL))
        meta.append(
            dict(
                id=code,
                name=m["model_name"],
                vendor=m["model_organization"],
                date=m["submission_date"],
                evidence=m["evidence"],
                condition=fp,
                official=summary["score"],
            )
        )
    require(len(seen) == sum(hist.values()) == len(IDS) * N * len(CELL), "all slots")
    if paired_output is not None:
        export_cases(prepared, paired_output)
    return dict(
        version=1,
        revision=REV,
        submissions=meta,
        flags=KEYS,
        bins=[[*k, n] for k, n in sorted(hist.items())],
    ), pivot(prepared)


def export_cases(prepared, spec):
    """One locally selected pair, ordered by assigned scenario. No source IDs."""
    import csv

    old, new, dest = spec
    require(old != new and 0 <= old < len(IDS) and 0 <= new < len(IDS), "pair indices")
    path = Path(dest)
    require(
        path.suffix == ".csv" and not path.resolve().is_relative_to(D),
        "choose an output .csv outside this project",
    )
    with path.open("x", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(
            "case,old_task,old_interaction,old_generation,new_task,new_interaction,new_generation,new_tool".split(
                ","
            )
        )
        number = 0
        for lg, domain in CELL:
            left = prepared[old, lg, domain]
            right = prepared[new, lg, domain]
            for tid in sorted(left):
                number += 1
                writer.writerow(
                    [number, *left[tid][:3], *right[tid][:3], right[tid][-1]]
                )


def encoded(data):
    return json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("cache", type=Path)
    p.add_argument(
        "--write",
        action="store_true",
        help="Regenerate histogram.json. Default: compare in memory.",
    )
    p.add_argument(
        "--pair",
        nargs=3,
        metavar=("A", "B", "DEST.csv"),
        help="Export one matched example outside the repository. Zero-based system indices.",
    )
    a = p.parse_args()
    out = (int(a.pair[0]), int(a.pair[1]), a.pair[2]) if a.pair else None
    result, pairs = crunch(a.cache, out)
    dest = D / "transitions.json"
    if a.write:
        dest.write_text(encoded(pairs))
    require(encoded(pairs) == dest.read_text(), "transitions")
    target = D / "histogram.json"
    if a.write:
        target.write_text(encoded(result))
    require(encoded(result) == target.read_text(), "histogram")
    print(
        "Verified 108 cells, 5400 unique simulations and",
        len(result["bins"]),
        "anonymous bins",
    )
