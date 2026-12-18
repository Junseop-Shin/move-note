import re
from collections import Counter

from analyse import (
    angles,
    excluded,
    existing,
    knowledge,
    measures,
    mentions,
    muscle_terms,
    muscles,
    queries,
    signals,
    tasks,
    trend,
    wrist,
)
from inventory import D, P, R, S, load, pool, save

labels = {
    "motion": "동작·생체역학 후보",
    "mechanism": "근육·기전 후보",
    "clinical": "임상 결과 후보",
    "measurement": "측정·검사 후보",
    "population": "대상·맥락 확인",
    "safety": "안전·진단 검토",
    "background": "배경·기타",
    "exclude_notice": "제외·우려 공지",
    "check_version": "정정·판본 확인",
    "metadata_only": "서지 한정",
}

focus = {f["pmid"]: f for f in load(D / "focus.json")}
gaps = {
    p: (finding, g["decision"])
    for g in load(S / "gaps.json")
    for p, finding in g["studies"]
}
prior_flags = set(load(R / "2026-12-14-muscles/index.json")["check_notice"])
remaining = (
    {p for p, r in pool.items() if r["screen"] == "unscreened"} - set(wrist) - set(gaps)
)
warnings = {"notice", "exclude", "hold", "superseded", "companion"}
results = {
    "RESULTS",
    "CONCLUSIONS",
    "FINDINGS",
    "CONCLUSION",
    "RESULT",
    "INTERPRETATION",
}
comparison = re.compile(
    r"\b(?:whereas|while|than|versus|vs\.?|compared|difference|between|relative to|contrast|comparing)\b",
    re.IGNORECASE,
)
uncertainty = re.compile(
    r"\b(?:confidence interval|CI\b|p\s*[<=>≤≥]|odds ratio|risk ratio|heterogeneity|effect size)",
    re.IGNORECASE,
)
caveats = re.compile(
    r"\b(?:limitations?|cannot|could not|further (?:studies|research)|insufficient|unclear|inconclusive|low.certainty|low.quality|small sample)",
    re.IGNORECASE,
)

lookup = {}
for muscle, terms in muscle_terms.items():
    for term in terms:
        lookup.setdefault(term.lower(), set()).add(muscle)
all_names = re.compile(
    r"\b(?:"
    + "|".join(re.escape(x) for x in sorted(lookup, key=len, reverse=True))
    + r")\b"
)
area_links = {}
for row in load("knowledge/paper_regions.json"):
    area_links.setdefault(row["pmid"], set()).add(row["region"])
for doc in load(R / "2026-12-16-wrist-links/connections.json")["sources"].values():
    match = re.search(r"pubmed.ncbi.nlm.nih.gov/(\d+)", doc["url"])
    if match:
        area_links.setdefault(match[1], set()).add("wrist")


def cross_reference(raw, r):
    text = " ".join([r["title"]] + [s for _, s in raw["sections"]]).lower()
    found = set().union(*(lookup[t] for t in all_names.findall(text)))
    additional = mentions(text, found - set(r.get("searched", [])))
    r["otherMuscles"] = additional
    r["allMentions"] = sorted(set(r.get("named", [])) | set(additional))
    r["linkedAreas"] = sorted(area_links.get(r["pmid"], []))
    r["allAreas"] = sorted(
        set(r.get("areas", []))
        | set(r["linkedAreas"])
        | {a for m in r["allMentions"] for a in muscles[m]["regions"]}
    )


def result_units(raw, record):
    if record["source"] == "title":
        return []
    sections = raw["sections"]
    if record["source"] == "structured":
        return [
            (kind, i, s)
            for kind, part in sections
            if kind.upper() in results
            for i, s in enumerate(re.split(r"(?<=[.!?])\s+(?=[A-Z0-9(])", part), 1)
        ]
    sentences = re.split(
        r"(?<=[.!?])\s+(?=[A-Z(0-9])", " ".join(s for _, s in sections)
    )
    return [
        ("tail", n, s)
        for n, s in list(enumerate(sentences, 1))[
            -min(3, max(1, len(sentences) // 3)) :
        ]
    ]


def signals_by_sentence(raw, record):
    rows = []
    for index, (kind, _, sentence) in enumerate(result_units(raw, record), 1):
        markers = []
        if comparison.search(sentence):
            markers.append("비교")
        if uncertainty.search(sentence):
            markers.append("통계")
        if caveats.search(sentence):
            markers.append("한계")
        row = {
            "section": kind,
            "muscles": mentions(sentence.lower(), record["allMentions"]),
            "outcomes": signals(measures, sentence),
            "tasks": signals(tasks, sentence),
            "positions": signals(angles, sentence),
            "signals": signals(trend, sentence),
            "flags": markers,
        }
        rows.append(dict(i=index, **{k: v for k, v in row.items() if v}))
    return rows


def enrich(r):
    p = r["pmid"]
    raw = load(P / "raw" / (p + ".json"))
    cross_reference(raw, r)
    r["sourceTypes"] = raw["types"]
    r["units"] = signals_by_sentence(raw, r)
    r["oldScreen"] = pool.get(p, {}).get("screen")
    r["remainingBatch"] = p in remaining
    flags = []
    if p in excluded:
        flags.append("기존 제외")
    if r["screen"] in ["exclude_notice", "check_version"]:
        flags.append(labels[r["screen"]])
    if r["source"] == "title":
        flags.append("초록 없음")
    if p in prior_flags or r.get("oldScreen") == "check_notice":
        flags.append("과거 공지 확인 대상")
    if any(t.startswith("Comment") for t, _ in r.get("notice", [])):
        flags.append("논평 연결")
    if r.get("prior") in warnings and (
        p not in knowledge or knowledge[p]["review_state"] != r["prior"]
    ):
        flags.append("기존 선별 제한")
    if p in knowledge and knowledge[p]["review_state"] in warnings:
        flags.append("기존 지식표 제한")
    if flags:
        r["flags"] = flags
    origin = []
    if p in knowledge:
        origin.append("기존 지식표")
    if p in existing:
        origin.append("전신 초록")
    if p in wrist:
        origin.append("손목 선별")
    if p in gaps:
        origin.append("손목 보완")
    if p in focus:
        origin.append("이번 비교")
    if origin:
        r["reviews"] = origin
    if p in gaps and not r.get("finding"):
        r["finding"], r["limit"] = gaps[p]
    if p in focus:
        r["finding"] = focus[p]["finding"]
        r["limit"] = focus[p]["limit"]
    if p in knowledge:
        r["studyGroup"] = knowledge[p].get("study_group")
    return {k: v for k, v in r.items() if v}


def papers():
    return [row for f in sorted((D / "papers").glob("*.json")) for row in load(f)]


if __name__ == "__main__":
    out = [enrich(r) for r in load(P / "screen.json")]
    print(len(remaining), Counter(v["screen"] for v in out if v.get("remainingBatch")))
    print("units", sum(len(r.get("units", [])) for r in out))
    print("flags", Counter(f for r in out for f in r.get("flags", [])))
    print(
        "flagged focus",
        [(r["pmid"], r["flags"]) for r in out if r["pmid"] in focus and r.get("flags")],
    )
    print("notes", sum("finding" in r for r in out), sum("reviews" in r for r in out))
    import json

    (D / "papers").mkdir(exist_ok=True)
    for i in range(0, len(out), 200):
        rows = [
            json.dumps(v, ensure_ascii=False, separators=(",", ":"))
            for v in out[i : i + 200]
        ]
        (D / "papers" / f"{i // 200 + 1:02}.json").write_text(
            "[\n" + ",\n".join(rows) + "\n]\n"
        )
    save(D / "queries.json", queries)
