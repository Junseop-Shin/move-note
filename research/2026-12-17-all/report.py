from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

from analyse import motions, muscles, queries, regions
from evidence import focus, papers
from inventory import D, load, old, pmids, save, sets
from openpyxl import load_workbook

docs = Path("docs")
videos = load(D / "videos.json")
decisions = load(D / "decisions.json")
guides = load(D / "guides.json")
data = papers()
by_id = {x["pmid"]: x for x in data}
order = [q["muscle"] for q in old["2026-12-14-muscles"][::2]]
catalog = load_workbook(docs / "movement-catalog.xlsx", read_only=True)


def rows(sheet):
    return list(catalog[sheet].iter_rows(min_row=5, values_only=True))


demo = {r[-1]: r for r in rows("전신 시연")}
study_only = {r[-1]: r for r in rows("추가 관찰 시연")}
body = {r[9]: r for r in rows("근육 사전")}
catalog.close()


def pub(p):
    return "https://pubmed.ncbi.nlm.nih.gov/" + p + "/"


def cite(ps):
    return " · ".join(f"[{p}]({pub(p)})" for p in ps)


def join(values):
    return " · ".join(str(s) for s in values if s)


def names(ids):
    return join(body[muscles[k]["english"]][0] for k in ids)


def results(r):
    return [v for v in r.get("units", []) if v.get("muscles") and v.get("outcomes")]


primary = {
    "supinator_muscle": "14656682",
    "triceps_brachii": "29503079",
    "pectoralis_major": "33049982",
    "pectoralis_minor": "23439770",
    "levator_scapulae": "28578252",
    "rhomboid_major": "27504044",
    "serratus_anterior": "17193867",
    "flexor_carpi_radialis": "39819577",
    "extensor_carpi_radialis_brevis": "39819577",
    "flexor_carpi_ulnaris": "37125755",
    "extensor_carpi_ulnaris": "37125755",
    "vastus_lateralis": "26808843",
    "lumbar_multifidus": "26387423",
    "quadratus_lumborum": "16284595",
    "rectus_abdominis": "25740240",
    "adductor_longus": "32019680",
    "adductor_magnus": "32019680",
    "adductor_brevis": "41931009",
    "gluteus_medius": "26161629",
    "gluteus_minimus": "29584533",
    "tensor_fasciae_latae": "26388173",
    "sartorius": "9118976",
    "rectus_femoris": "36530599",
    "biceps_femoris": "26669626",
    "semitendinosus": "40586278",
    "semimembranosus": "40586278",
    "gastrocnemius": "39786921",
    "fibularis_longus": "28391722",
    "abductor_hallucis": "37898055",
    "flexor_hallucis_brevis": "37898055",
}


def muscle_table():
    table = {}
    for k in order:
        v = muscles[k]
        row = body[v["english"]]
        refs = [p for p, f in focus.items() if k in f["muscles"]]
        main = primary.get(k, refs[0])
        papers_hit = [x for x in data if k in x.get("searched", [])]
        table[k] = {
            "name": row[0],
            "alias": join(
                dict.fromkeys(
                    n.strip()
                    for n in [v["name"], *(row[8] or "").split(",")]
                    if n.strip() and n.strip() not in (row[0], v["english"])
                )
            ),
            "appId": row[15],
            "english": v["english"],
            "regions": v["regions"],
            "anatomy": v["anatomy"],
            "path": row[6],
            "action": row[4],
            "compare": v["compare"],
            "appCount": row[3],
            "appExercises": row[5] or "",
            "appLimit": row[24] or "",
            "observe": v["observe"],
            "mobility": v["movementOrStretch"],
            "strength": v["strength"],
            "primary": main,
            "studies": refs,
            "searched": len(papers_hit),
            "mentioned": sum(k in x.get("named", []) for x in papers_hit),
            "outside": sum(k in x.get("otherMuscles", []) for x in data),
            "withOutcome": sum(
                any(k in u["muscles"] for u in results(x)) for x in data
            ),
            "limited": sum(bool(x.get("flags")) for x in papers_hit),
        }
    return table


alternatives = {
    "curl": "AAOS 어깨 10번과 NHS 근력 운동의 팔꿈치 굽힘에서 도구와 위팔 위치를 대조한다. 저항 시범 영상은 보류한다.",
    "triceps": "AAOS 어깨 11번의 위팔 지지와 저항 조건을 참조한다. 맨손 폄 영상은 관절 방향에만 쓴다.",
    "rotateLoad": "기존 팔꿈치 자료 3쪽에서 회전축을 확인한다. 저항 장면은 관찰 전용으로 두고 맨손 영상으로 하중을 설명하지 않는다.",
    "wristCurl": "손목 별도 영상 12·14·15에서 손바닥이 위인 덤벨 굽힘을 확인한다. 14의 반대 손은 접촉만 표시한다.",
    "reverseCurl": "손목 별도 영상 13·16에서 손등이 위인 덤벨 폄을 확인한다. 물체와 손목의 회전축을 나눈다.",
    "abduct": "AAOS 고관절 5번의 무릎을 편 자세를 참조한다. 무릎을 연 두 영상은 8번 유형과 비교하고 펴서 들기 시범에서는 제외한다.",
    "wristSide": "손목 별도 영상 05는 한 방향, 06은 양방향이다. 두 방향의 응답을 구분한다.",
    "wristFlex": "손목 별도 영상 09의 손등 접촉을 확인한다. 맨손 굽힘은 방향에만 참고한다.",
    "wristExtend": "손목 별도 영상 10은 반대 손으로 돕는 변형이다. 손바닥을 맞대는 장면과 구별한다.",
    "wristHold": "손목 별도 영상 11은 폄과 기울임이 결합된다. 단순 폄 고정은 CUH 손목 등척성 자료를 참조한다.",
    "kneeExtend": "앉은 자세는 pt_quad에서 확인한다. early2의 서 있는 과제는 제외한다.",
    "arch": "공과 밴드를 쓰는 영상 두 개를 도구 없이 아치를 만드는 장면으로 확정하지 않는다.",
    "toeStretch": "수건으로 발목을 함께 당기는 장면을 발가락만 젖히는 동작과 구별한다.",
}
wrist_links = {
    "wristCurl": "12 14 15",
    "reverseCurl": "13 16",
    "wristFlex": "09",
    "wristExtend": "10",
    "wristHold": "11",
    "wristSide": "05 06",
    "palmUp": "07 08",
    "palmDown": "07 08",
}
glute_links = {
    "sitStand": "rise",
    "hipExtend": "extension",
    "bridge": "bridge",
    "kneeHug": "hug",
}
extra = load("knowledge/body-review.json")["sources"]


def motion_table():
    table = {}
    for k, v in motions.items():
        links = {x: videos[x]["links"][k] for x in v["videoLeads"]}
        state = next(
            (s for s in ["일치", "변형"] if s in links.values()), "기존 연결 제외"
        )
        row = demo.get(k)
        hint = next(
            (videos[x]["observation"] for x, s in links.items() if s == state), ""
        )
        table[k] = {
            "label": v["label"],
            "kind": v["kind"],
            "watch": v["watch"],
            "appName": row[0] if row else study_only[k][0],
            "appStatus": row[3] if row else study_only[k][5],
            "appMuscles": (row[5] or "") if row else "",
            "guides": v["guides"],
            "supplement": extra.get(k),
            "studies": [p for p, f in focus.items() if k in f["motions"]],
            "videos": links,
            "status": state,
            "review": alternatives.get(k, hint),
            "priorWrist": wrist_links.get(k, "").split(),
            "priorHip": glute_links.get(k),
        }
    return table


def region_table():
    out = {}
    for k, v in regions.items():
        matched = [x for x in data if k in x.get("allAreas", [])]
        ids = set(v["muscles"])
        out[k] = dict(
            label=v["label"],
            muscles=v["muscles"],
            boundary=v["boundary"],
            **decisions[k],
            retrieved=len(matched),
            named=sum(
                bool(ids.intersection(x.get("allMentions", []))) for x in matched
            ),
            outcome=sum(
                any(ids.intersection(u["muscles"]) for u in results(x)) for x in matched
            ),
            flags=sum(bool(x.get("flags")) for x in matched),
            screens=Counter(x["screen"] for x in matched),
        )
    return out


def pair_table():
    shared = defaultdict(list)
    specific = defaultdict(list)
    for r in data:
        for pair in combinations(r.get("allMentions", []), 2):
            shared[pair].append(r["pmid"])
        for pair in {
            pair for u in results(r) for pair in combinations(u["muscles"], 2)
        }:
            specific[pair].append(r["pmid"])
    return [
        {
            "muscles": list(pair),
            "shared": ids,
            "sameSentence": specific[pair],
            "cautions": [p for p in ids if by_id[p].get("flags")],
            "compared": [
                p for p in focus if set(pair) <= set(focus[p]["muscles"]) and p in ids
            ],
        }
        for pair, ids in sorted(
            shared.items(),
            key=lambda row: (-len(specific[row[0]]), -len(row[1]), row[0]),
        )
    ]


def index():
    return {
        "asOf": "2026-12-17",
        "counts": {k: len(v) for k, v in sets.items()},
        "queries": len(queries),
        "retrieved": len({x["pmid"] for x in data if x.get("queries")}),
        "unique": len(pmids),
        "source": Counter(x["source"] for x in data),
        "screen": Counter(x["screen"] for x in data),
        "remainingBatch": Counter(x["screen"] for x in data if x.get("remainingBatch")),
        "units": sum(len(x.get("units", [])) for x in data),
        "resultWithMuscleAndMeasure": sum(bool(results(x)) for x in data),
        "flags": sum(bool(r.get("flags")) for r in data),
        "additional": sum("otherMuscles" in x for x in data),
        "allNamed": sum("allMentions" in x for x in data),
        "named": sum("named" in x for x in data),
        "notes": sum("finding" in x for x in data),
        "reviewHistory": sum("reviews" in x for x in data),
        "musclePairs": len(pairs),
        "sameSentencePairs": sum(bool(v["sameSentence"]) for v in pairs),
        "focused": len(focus),
        "regions": len(regions),
        "muscles": len(muscles),
        "motions": len(motions),
        "videos": len(videos),
        "provider": Counter(v["provider"] for v in videos.values()),
        "guides": len(guides),
        "pairs": Counter(s for v in videos.values() for s in v["links"].values()),
        "motionSupport": Counter(m["status"] for m in movement.values()),
    }


atlas = muscle_table()
movement = motion_table()
areas = region_table()
pairs = pair_table()
if __name__ == "__main__":
    for key, content in [
        ("muscles", atlas),
        ("motions", movement),
        ("regions", areas),
        ("pairs", pairs),
        ("index", index()),
    ]:
        save(D / (key + ".json"), content)
    print(index())
