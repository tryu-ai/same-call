"""Build a single offline file after checking stored results. Python 3.10+."""

import argparse
import json
from extract import D, verify_plans
from study import tables


def render():
    verify_plans()
    for name, s in tables(False).items():
        if (D / name).read_text() != s:
            raise ValueError(name)

    def data(path):
        return json.loads((D / path).read_text())

    payload = dict(
        hist=data("histogram.json"),
        pairs=data("transitions.json"),
        sample=(D / "example.csv").read_text(),
    )
    baked = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace(
        "<", r"\u003C"
    )
    doc = (D / "page.html").read_text()
    for key, v in {
        "__CSS__": "style.css",
        "__CORE__": "core.js",
        "__APP__": "app.js",
        "__DATA__": None,
    }.items():
        if doc.count(key) != 1:
            raise ValueError(key)
        doc = doc.replace(key, (D / v).read_text().strip() if v else baked)
    return doc


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true")
    a = p.parse_args()
    result = render()
    dest = D / "index.html"
    if a.check:
        if dest.read_text() != result:
            raise ValueError("Rebuild index.html")
    else:
        dest.write_text(result)
    print(dest.name, len(result.encode("utf-8")), "bytes")
