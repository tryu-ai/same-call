"""Acquire the 108 published call indices and 18 submission files. Never fetch audio."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from tempfile import NamedTemporaryFile
import time

D = Path(__file__).resolve().parent
REV = "d92229001ad574251e4696545abcae1e74c3edaf"
REPO = "sierra-research/tau2-bench"
PATH = "web/leaderboard/public/submissions/"
GH = "https://raw.githubusercontent.com/" + REPO + "/" + REV + "/" + PATH
INDEX = "https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions/"
IDS = (
    "ava-zero_avartha_2026-11-19",
    "gemini-3-8-live-extended-thinking_google_2026-10-07",
    "gpt-live-1_openai_2026-10-20",
    "grok-voice-think-fast-2-0_xai_2026-10-20",
    "phonic-1-1_phonic_2026-11-23",
    "phonic-1_phonic_2026-10-29",
)
LANG = ("en", "es", "pt", "hi", "ko", "zh")
AREAS = ("airline", "retail", "telecom")
KEYS = ("nonresponse", "interruption", "selectivity", "monologue", "tool_misuse")


def digest(b):
    return hashlib.sha256(b).hexdigest()


def paths():
    for code in IDS:
        for k in ["metadata", "quality", "submission"]:
            yield code + "/benchmark-" + k + ".json", GH
        for lg in LANG:
            for sub in AREAS:
                yield f"{code}/trajectories/{lg}/{sub}/results.json", INDEX


def check(path, item):
    if not path.is_file():
        raise FileNotFoundError(item["path"])
    b = path.read_bytes()
    if len(b) != item["size"] or digest(b) != item["sha256"]:
        raise ValueError("Source mismatch " + item["path"])
    if item["git"] is not None:
        obj = b"blob " + str(len(b)).encode() + b"\0" + b
        if hashlib.sha1(obj, usedforsecurity=False).hexdigest() != item["git"]:
            raise ValueError("Git object mismatch " + item["path"])
    return b


def get_manifest():
    manifest = json.loads((D / "sources.json").read_text())
    entries = {x["path"]: x for x in manifest}
    if len(manifest) != 126 or entries.keys() != dict(paths()).keys():
        raise ValueError("Unexpected file set")
    if not all(
        re.fullmatch("[0-9a-f]{64}", r["sha256"]) and 0 < r["size"] < 24000000
        for r in manifest
    ):
        raise ValueError("Invalid source metadata")
    if not all(
        (
            re.fullmatch("[0-9a-f]{40}", entries[name]["git"])
            if root == GH
            else entries[name]["git"] is None
        )
        for name, root in paths()
    ):
        raise ValueError("Unexpected Git identity")
    return entries


def acquire(folder, workers):
    if folder.resolve().is_relative_to(D):
        raise ValueError("Use a separate cache directory outside the project")
    records = get_manifest()

    def get(entry):
        name, prefix = entry
        rec = records[name]
        dst = folder / name
        if not dst.resolve().is_relative_to(folder):
            raise ValueError(name)
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.exists():
            check(dst, rec)
            return
        req = Request(prefix + name, headers={"User-Agent": "SameCallStudy/1.0"})
        with urlopen(req, timeout=60) as response:
            raw = response.read(rec["size"] + 1)
        if len(raw) != rec["size"] or digest(raw) != rec["sha256"]:
            raise ValueError(
                "The public file changed. Check before reusing it: " + name
            )
        with NamedTemporaryFile(dir=dst.parent, delete=False) as f:
            f.write(raw)
        Path(f.name).replace(dst)
        check(dst, rec)
        print(name, flush=True)
        time.sleep(0.4)

    with ThreadPoolExecutor(max_workers=workers) as pool:
        list(pool.map(get, paths()))
    print(
        "Verified",
        len(records),
        "files",
        sum(e["size"] for e in records.values()),
        "bytes",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--workers", type=int, choices=[1, 2], default=2)
    args = parser.parse_args()
    acquire(args.cache.resolve(), args.workers)
