import json
from pathlib import Path

P = Path(".package.all")
R = Path("research")
W = R / "2026-12-16-whole-body"
S = R / "2026-12-17-wrist"
D = R / "2026-12-17-all"


def load(f):
    return json.loads(Path(f).read_text())


def save(f, obj):
    Path(f).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")


def flat(d):
    return [row for f in sorted((W / d).glob("*.json")) for row in load(f)]


pool = {r["pmid"]: r for r in flat("papers")}
search = flat("queries")
sets = {"whole": set(pool)}
old = {}
for k in ["2026-12-13", "2026-12-14", "2026-12-14-muscles"]:
    qs = load(R / k / "search.json")["queries"]
    old[k] = qs
    sets[k] = {str(i) for q in qs for i in q["pmids"]}
sets["knowledge"] = {str(x["pmid"]) for x in load("knowledge/papers.json")}
snapshot = load(D / "catalog-fallback.json")
catalog = snapshot["records"]
sets["catalog"] = set.union(*(sets[k] for k in old), set(snapshot["extras"]))
for group, ids in load(D / "other-ids.json").items():
    sets[group] = set(ids)
pmids = set.union(*sets.values())
