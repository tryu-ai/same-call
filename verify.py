"""Rebuild the histogram independently with SQLite JSON functions (SQLite >=3.38)."""

import argparse
import hashlib
import json
from pathlib import Path
import sqlite3

D = Path(__file__).resolve().parent
SQL = """
CREATE TEMP TABLE t AS
 SELECT m, x.value->>'language' l, x.value->>'domain' d, x.value->>'canonical_task_id' k,
 x.value->>'reward' v, x.value->>'status' s
 FROM files, json_each(raw, '$.trials') x WHERE kind='submission';

CREATE TEMP TABLE r AS
 SELECT m, raw->>'$.info.benchmark.language' l, raw->>'$.info.benchmark.domain' d,
 x.value->>'id' id, x.value->>'task_id' task, x.value->>'reward' score
 FROM files, json_each(raw,'$.simulation_index') x WHERE kind='results';
CREATE UNIQUE INDEX sim ON r(id);

CREATE TEMP TABLE q AS
 SELECT m, c.value->>'language' l, c.value->>'domain' d, x.value->>'simulation_id' id,
 CASE x.value->>'interaction' WHEN 'pass' THEN '1' WHEN 'fail' THEN '0' ELSE '?' END AS i,
 CASE x.value->>'experience' WHEN 'pass' THEN '1' WHEN 'fail' THEN '0' ELSE '?' END AS g,
 coalesce(x.value->>'$.flags.nonresponse','?') ||
 coalesce(x.value->>'$.flags.interruption','?') ||
 coalesce(x.value->>'$.flags.selectivity','?') ||
 coalesce(x.value->>'$.flags.monologue','?') ||
 coalesce(x.value->>'$.flags.tool_misuse','?') AS flags
 FROM files, json_each(raw,'$.cells') c, json_each(c.value,'$.calls') x WHERE kind='quality';
CREATE UNIQUE INDEX quality ON q(id);

CREATE TEMP TABLE merged AS
 SELECT t.m m,t.l l,t.d d,t.k k,r.id id,q.id verdict,
 t.v IS r.score AS identical,
 CASE t.s WHEN 'scored' THEN cast(t.v AS integer) END AS value,
 CASE WHEN t.s='error' THEN '????????' ELSE cast(t.v AS integer)||q.i||q.g||q.flags END AS bits
 FROM t JOIN r ON t.m=r.m AND t.l=r.l AND t.d=r.d
 AND (r.task=t.k OR r.task=t.k||'_'||t.l||'_identity')
 LEFT JOIN q ON r.m=q.m AND r.l=q.l AND r.d=q.d AND r.id=q.id;
CREATE UNIQUE INDEX assignments ON merged(m,l,d,k);
CREATE UNIQUE INDEX calls ON merged(id);
"""


def verify(cache):
    db = sqlite3.connect(":memory:")
    table = json.loads((D / "histogram.json").read_text())
    db.execute("CREATE TABLE files(m INTEGER, kind TEXT, raw TEXT)")
    for rec in json.loads((D / "sources.json").read_text()):
        p = Path(rec["path"])
        if p.stem == "benchmark-metadata":
            continue
        b = (cache / p).read_bytes()
        if hashlib.sha256(b).hexdigest() != rec["sha256"]:
            raise ValueError("Source hash")
        idx = next(
            i for i, s in enumerate(table["submissions"]) if s["id"] == p.parts[0]
        )
        db.execute(
            "INSERT INTO files VALUES (?,?,?)", (idx, p.stem.split("-")[-1], b.decode())
        )
    db.executescript(SQL)
    expect = db.execute(
        "SELECT count(*),sum(identical),count(value),count(verdict),(SELECT count(*) FROM q) FROM merged"
    ).fetchone()
    if expect != (5400, 5400, 5387, 5387, 5387):
        raise ValueError(expect)
    rows = db.execute(
        "SELECT m,l,d,bits,count(*) FROM merged GROUP BY m,l,d,bits ORDER BY m,l,d,bits"
    )
    if [list(r) for r in rows] != table["bins"]:
        raise ValueError("Histogram differs")
    pairs = D / "transitions.json"
    if pairs.is_file():
        record = json.loads(pairs.read_text())
        if record["rules"] != ["T", "I", "G", "TI", "TG", "IG", "TIG"]:
            raise ValueError("Rule order")
        for idx, cols in enumerate(
            [(1,), (2,), (3,), (1, 2), (1, 3), (2, 3), (1, 2, 3)]
        ):
            vals = "||".join("substr(bits,%d,1)" % c for c in cols)
            # Order is (old pass, fail, unknown) by (new pass, fail, unknown)
            sql = f"""
             WITH v AS (
             SELECT m,l,d,k,CASE WHEN instr({vals},'0')>0 THEN 1
                                WHEN instr({vals},'?')>0 THEN 2 ELSE 0 END AS z
             FROM merged)
             SELECT a.m,b.m,l,d,3*a.z+b.z,count(*)
             FROM v a JOIN v b USING (l,d,k)
             WHERE a.m<b.m GROUP BY a.m,b.m,l,d,3*a.z+b.z
            """
            seen = {}
            for i, j, language, d, pos, n in db.execute(sql):
                seen.setdefault((i, j, language, d), [0] * 9)[pos] = n
            if seen != {
                (i, j, language, d): data[idx]
                for i, j, language, d, data in record["pairs"]
            }:
                raise ValueError("Transitions differ")
        print("SQLite verified 1890 scenario transition tables")
    print(
        "SQLite matched all bins. Per submission: slots, task, three criteria passed, unresolved, tool flags among passes"
    )
    for row in db.execute("""SELECT m,count(*),sum(value),sum(bits LIKE '111%'),
        sum(substr(bits,1,3) NOT LIKE '%0%' AND substr(bits,1,3) LIKE '%?%'),
        sum(bits LIKE '111____1') FROM merged GROUP BY m ORDER BY m"""):
        print(table["submissions"][row[0]]["name"], *row[1:])
    db.close()


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("cache", type=Path)
    verify(p.parse_args().cache)
