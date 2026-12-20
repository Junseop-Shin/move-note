import re
import xml.etree.ElementTree as ET
from collections import Counter
from zipfile import ZipFile

from analyse import motions, muscles, queries, query_ids, regions
from evidence import remaining
from inventory import D, S, W, load, pmids, pool
from openpyxl import load_workbook
from report import (
    areas,
    atlas,
    by_id,
    data,
    demo,
    docs,
    focus,
    guides,
    index,
    movement,
    pairs,
    study_only,
    pub,
    videos,
)

assert len(pmids) == len(by_id) == len(data) == 7807
assert set(by_id) == pmids
assert len(queries) == 375 and load(D / "queries.json") == queries
assert sum(bool(x.get("queries")) for x in data) == 7696
assert len(remaining) == 2288 and remaining == {
    r["pmid"] for r in data if r.get("remainingBatch")
}
assert all(by_id[p].get("units") for p in remaining)
assert set(pool) <= pmids
for r in data:
    p = r["pmid"]
    assert r["title"] and r["screen"] and r.get("queries", []) == query_ids[p]
    assert ("abstractHash" in r) == ("units" in r) == (r["source"] != "title")
    assert set(r.get("allMentions", [])) <= muscles.keys()
    assert set(r.get("allAreas", [])) <= regions.keys() | {"all"}
    assert not {"abstract", "sections"} & r.keys()
    for u in r.get("units", []):
        assert set(u.get("muscles", [])) <= set(r.get("allMentions", []))
assert len(focus) == len(load(D / "focus.json")) == 78
for p, f in focus.items():
    assert f["design"] and f["finding"] and f["limit"] and by_id[p].get("units")
    assert by_id[p]["finding"] == f["finding"] and by_id[p]["limit"] == f["limit"]
    assert by_id[p]["screen"] not in {"exclude_notice", "check_version"}
    assert set(f["muscles"]) <= muscles.keys() and set(f["motions"]) <= motions.keys()
assert set(atlas) == set(muscles) == {k for r in focus.values() for k in r["muscles"]}
assert (
    set(movement) == set(motions) == {k for r in focus.values() for k in r["motions"]}
)
assert len(atlas) == len({v["appId"] for v in atlas.values()}) == 87
assert (
    len(demo) == 66 and len(study_only) == 7 and set(demo) | set(study_only) == set(movement)
)
assert areas.keys() == regions.keys() and len(areas) == 19
for v in areas.values():
    assert (
        set(v["pmids"]) <= focus.keys() and sum(v["screens"].values()) == v["retrieved"]
    )
for k, v in atlas.items():
    assert k in focus[v["primary"]]["muscles"] and v["anatomy"] in guides
    assert set(v["observe"] + v["mobility"] + v["strength"]) <= motions.keys()
assert len(pairs) == len({tuple(r["muscles"]) for r in pairs}) == 1289
for row in pairs:
    assert (
        len(set(row["muscles"])) == 2
        and set(row["sameSentence"]) <= set(row["shared"]) <= pmids
    )
    assert all(
        set(row["muscles"]) <= set(by_id[p]["allMentions"]) for p in row["shared"]
    )
    assert all(
        any(
            set(row["muscles"]) <= set(u.get("muscles", [])) and u.get("outcomes")
            for u in by_id[p]["units"]
        )
        for p in row["sameSentence"]
    )
assert len(videos) == len({v["sha256"] for v in videos.values()}) == 154
original = load(W / "videos.json")
assert videos.keys() == original.keys()
for k, v in videos.items():
    assert (
        original[k]["url"] == v["url"] and v["observation"] and len(v["sha256"]) == 64
    )
    times = v["sampleSeconds"]
    assert (
        len(set(times)) == len(times) == 8
        and times == sorted(times)
        and 0 <= times[0] < times[-1] < v["duration"]
    )
    assert set(v["links"]) == {m for m in motions if k in motions[m]["videoLeads"]}
for k, v in load(W / "frames.json").items():
    assert videos[k]["sha256"] == v["sha256"]
assert guides.keys() == load(W / "sources.json").keys() and len(guides) == 41
for k, v in movement.items():
    assert v["review"] and set(v["guides"]) <= guides.keys() and v["studies"]
    assert set(v["priorWrist"]) <= {t["id"] for t in load(S / "frames.json")["videos"]}
    assert set(v["videos"]) == set(motions[k]["videoLeads"])
assert Counter(x for v in videos.values() for x in v["links"].values()) == {
    "일치": 50,
    "변형": 39,
    "제외": 8,
}
for key, table in [
    ("index", index()),
    ("muscles", atlas),
    ("motions", movement),
    ("regions", areas),
    ("pairs", pairs),
]:
    assert load(D / (key + ".json")) == table, key
file = docs / "evidence-review.xlsx"
with ZipFile(file) as z:
    assert z.testzip() is None
    for f in z.namelist():
        if f.endswith(".rels"):
            urls = [
                x.attrib["Target"]
                for x in ET.fromstring(z.read(f))
                if x.attrib.get("TargetMode") == "External"
            ]
            assert all(u.startswith("https://") for u in urls)
            if "sheet" in f and len(urls) > 5000:
                assert set(urls) == {pub(p) for p in pmids}
book = load_workbook(file, read_only=True)
counts = {s.title: s.max_row - 1 for s in book}
assert len(counts) == 14
assert {s: n for s, n, _ in list(book["읽는 법"].values)[1:]} == {
    s: n for s, n in counts.items() if s != "읽는 법"
}
assert [(row[0], row[1] or "", row[4]) for row in list(book["근육"].values)[1:]] == [
    (v["name"], v["alias"], v["primary"]) for v in atlas.values()
]
assert [(row[0], row[3], row[4]) for row in list(book["연구 대조"].values)[1:]] == [
    (p, v["finding"], v["limit"]) for p, v in focus.items()
]
for s in book:
    for row in s.rows:
        assert all(c.data_type != "f" for c in row)
assert {
    p[0] for p in book["전체 서지"].iter_rows(min_row=2, max_col=1, values_only=True)
} == pmids
book.close()
for f in [docs / "evidence-review.md", D / "README.md"]:
    for link in re.findall(r"\]\(([^)]+)\)", f.read_text()):
        if not link.startswith("https://"):
            assert (f.parent / link.split("#")[0]).exists(), link
print("Verified all records and links.", counts)
