import json
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
knowledge = here.parents[1] / "knowledge"


def read(path):
    return json.loads((here / path).read_text())


index = read("index.json") if (here / "index.json").exists() else None
source = read(knowledge / "muscle_index.json")
wrist = read(knowledge / "wrist.json")["muscles"]
context = read(knowledge / "muscle_contexts.json")
prior = {r["pmid"] for r in read(knowledge / "papers.json")}
regions = read("regions.json")
motions = read("motions.json")
media = read("videos.json")
samples = read("frames.json")
guides = read("sources.json")
reviews = read("reviews.json")
if index is not None:
    assert index["scope"] == "editorial_only" and index["publish"] is False
assert set(regions) == set(context["regions"])
record_only = {v["region"] for v in read(knowledge / "regions.json") if v["phase"] == "record_only"}
assert {k for k, v in regions.items() if v["recordOnly"]} == record_only
for k, r in regions.items():
    assert r["muscles"] == context["regions"][k]["structures"] and r["boundary"], k
    assert set(r["muscles"]) <= source.keys(), k

query_files = sorted((here / "queries").glob("*.json"))
paper_files = sorted((here / "papers").glob("*.json"))
limits = {"exercise": 42, "function": 25}
if index is not None:
    search = index["search"]
    assert limits == search["limit"]
    assert query_files == sorted(here / f for f in search["queryFiles"])
    assert paper_files == sorted(here / f for f in search["citationFiles"])
queries = [row for path in query_files for row in read(path)]
assert len({(q["muscle"], q["track"]) for q in queries}) == len(queries)
assert {q["muscle"] for q in queries if q["track"] == "exercise"} == set(source)
for q in queries:
    assert q["muscle"] in source and q["query"] and q["translated"] and q["queried_at"]
    assert 0 < len(set(q["pmids"])) == len(q["pmids"]) <= min(q["total"], limits[q["track"]])
rows = [row for path in paper_files for row in read(path)]
papers = {r["pmid"]: r for r in rows}
assert len(rows) == len(papers) and set(papers) == {p for q in queries for p in q["pmids"]}
dois = [r["doi"].lower() for r in rows if r.get("doi")]
assert len(dois) == len(set(dois))
assert all(p.isdigit() and r["title"] and r["year"] for p, r in papers.items())
assert {p for p, a in papers.items() if a["screen"] == "abstract_review"} == set(reviews)
assert not reviews.keys() & context["studies"].keys()
for p, review in reviews.items():
    assert not papers[p].get("notes") and "Book chapter" not in papers[p]["kinds"]
    assert set(review["muscles"]) <= source.keys() and all(review.values())

for doc in [*guides.values(), *media.values()]:
    link = urlsplit(doc["url"])
    assert link.scheme == "https" and link.hostname and not link.username and doc["title"], doc["url"]
assert len({(v["provider"], v["providerId"]) for v in media.values()}) == len(media)
assert all(set(v["listedBy"]) <= guides.keys() for v in media.values())
used_videos = {key for m in motions.values() for key in m["videoLeads"]}
assert used_videos == {k for k, v in media.items() if v["status"] in {"metadata_lead", "frame_review"}}
assert set(samples) == {k for k, v in media.items() if v["status"] == "frame_review"}
assert len({r["sha256"] for r in samples.values()}) == len(samples)
for k, frame in samples.items():
    assert k in motions[frame["motion"]]["videoLeads"]
    assert media[k]["providerId"] == frame["sha256"] and len(frame["sha256"]) == 64
    times = frame["timesSeconds"]
    assert len(times) >= 2 and times == sorted(set(times)) and 0 <= times[0] < times[-1] < frame["durationSeconds"]
    assert frame["observation"] and frame["display"]
for k, v in motions.items():
    assert v["watch"] and v["guides"] and set(v["guides"]) <= guides.keys(), k
    assert v["videoLeads"], k
    assert len(v["videoLeads"]) == len(set(v["videoLeads"])), k

atlas = {}
used = set()
video_coverage = 0
sections = {f.stem: read(f) for f in (here / "muscles").glob("*.json")}
if index is not None:
    assert {k: [r["id"] for r in rows] for k, rows in sections.items()} == index["files"]
for records in sections.values():
    for r in records:
        k = r["id"]
        m = source[k]
        assert k not in atlas and m["ko"] == r["name"] and m["en"] == r["english"]
        atlas[k] = r
        assert r["regions"] and set(r["regions"]) == {i for i, v in regions.items() if k in v["muscles"]}
        assert r["anatomy"] in guides and r["action"] and r["landmark"] and r["compare"]
        assert {v["side"] for v in m["meshes"]} == ({"left", "right"} if r["mesh"] == "bilateral" else set())
        assert r["mesh"] in {"bilateral", "missing"}
        if "wristId" in r:
            assert wrist[r["wristId"]]["name"] == r["displayName"]
        assert r["priorReviews"] and set(r["priorReviews"]) <= prior
        assert set(r["priorReviews"]) == {p for p, v in context["studies"].items() if k in v["focus"]}
        assert set(r["abstractReviews"]) == {p for p, v in reviews.items() if k in v["muscles"]}
        found = {p for q in queries if q["muscle"] == k for p in q["pmids"]}
        assert len(found) == r["searchCount"]
        assert r["notInPriorIndex"] == sum(not papers[p]["previouslyIndexed"] for p in found)
        assert all(motions[i]["kind"] == "strength" for i in r["strength"]), k
        assert all(motions[i]["kind"] in {"mobility", "stretch", "control"} for i in r["movementOrStretch"]), k
        expected = "editorial_only" if r["strength"] else "no_strength_candidate" if r["movementOrStretch"] else "observe_only"
        assert r["limit"] == expected
        ids_used = set(r["observe"] + r["movementOrStretch"] + r["strength"])
        assert r["observe"] and ids_used <= motions.keys(), k
        used.update(ids_used)
        video_coverage += any(motions[i]["videoLeads"] for i in ids_used)
assert atlas.keys() == source.keys() and used == motions.keys()
assert {r["wristId"] for r in atlas.values() if "wristId" in r} == set(wrist)
count = dict(muscles=len(atlas), bilateral=sum(v["mesh"] == "bilateral" for v in atlas.values()),
             regions=len(regions), queries=len(queries), retrieved=sum(len(q["pmids"]) for q in queries),
             unique=len(rows), prior=sum(a["previouslyIndexed"] for a in rows),
             new=sum(not a["previouslyIndexed"] for a in rows),
             papers=sum("Book chapter" not in a["kinds"] for a in rows),
             notice=sum(a["screen"] == "check_notice" for a in rows), reviewed=len(reviews),
             additionalMuscles=sum(bool(v["abstractReviews"]) for v in atlas.values()),
             priorReviews=len({p for v in atlas.values() for p in v["priorReviews"]}),
             movements=len(motions), media=len(media), videoLeads=len(used_videos - samples.keys()),
             sampledVideos=len(samples), sourcePages=len(guides), hasVideoLead=video_coverage,
             hasMovement=sum(bool(v["movementOrStretch"]) for v in atlas.values()),
             hasStrength=sum(bool(v["strength"]) for v in atlas.values()))
assert len(atlas) == 87 and len(queries) == 100 and len(papers) == 2520 and len(motions) == 73
if index is not None:
    assert index["counts"] == count
print("Verified", count)
