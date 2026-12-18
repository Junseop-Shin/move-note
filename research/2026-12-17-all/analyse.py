import re
from collections import Counter, defaultdict
from hashlib import sha256

from inventory import (
    P,
    R,
    S,
    W,
    catalog,
    flat,
    load,
    old,
    pmids,
    pool,
    save,
    search,
    sets,
)

regions = load(W / "regions.json")
muscles = {m["id"]: m for m in flat("muscles")}
motions = load(W / "motions.json")
wrist = {r["pmid"]: r for r in load(S / "screening.json")}
existing = load(W / "reviews.json")
knowledge = {r["pmid"]: r for r in load("knowledge/papers.json")}
context = load("knowledge/muscle_contexts.json")["studies"]
excluded = set()
for date in old:
    ix = load(R / date / "index.json")
    excluded.update(ix.get("excluded", []) + ix.get("blocked", []))
query_ids = defaultdict(list)
queries = {}
for date, qs in [*old.items(), ("whole", search)]:
    for i, q in enumerate(qs):
        key = date + ":" + str(i + 1)
        queries[key] = {
            "muscle": q.get("muscle"),
            "area": None if "muscle" in q else q["id"],
            "track": q["track"],
        }
        for ref in q["pmids"]:
            query_ids[str(ref)].append(key)

muscle_terms = defaultdict(list)
for q in old["2026-12-14-muscles"]:
    m = q["muscle"]
    muscle_terms[m] = sorted(
        set(q["names"] + [muscles[m]["english"]]), key=len, reverse=True
    )
muscle_terms["extensor_digitorum_communis"] = [
    "extensor digitorum communis",
    "extensor digitorum muscle",
    "extensor digitorum",
]
muscle_terms["lumbar_multifidus"] = ["lumbar multifidus", "multifidus", "multifidi"]
muscle_terms["serratus_anterior"] += ["serratus anterior muscle"]
muscle_terms["tensor_fasciae_latae"] += ["tensor fascia latae"]
assert muscle_terms.keys() == muscles.keys(), muscle_terms.keys() - muscles.keys()
matcher = {
    k: re.compile(r"\b(?:" + "|".join(re.escape(t.lower()) for t in ts) + r")\b")
    for k, ts in muscle_terms.items()
}


def mentions(s, scope):
    out = []
    for m in scope:
        if not matcher[m].search(s):
            continue
        if m == "extensor_digitorum_communis" and not re.search(
            r"extensor digitorum(?! (longus|brevis))", s
        ):
            continue
        if m.startswith("abductor_digiti_minimi"):
            foot = bool(
                re.search(r"\b(foot|feet|plantar|toe|heel|pedal|calcane\w*)\b", s)
            )
            hand = bool(
                re.search(r"\b(hand|hypothenar|ulnar|finger|wrist|grip|grasp)\w*\b", s)
            )
            if (m.endswith("foot") and not foot) or (
                not m.endswith("foot") and not hand
            ):
                continue
        if m in ["external_oblique", "internal_oblique"] and not re.search(
            "abdom|trunk|pelvi|lumbar|oblique muscle|obliquus|respirat", s
        ):
            continue
        if m == "temporalis_muscle" and not re.search(
            r"temporalis (?:muscle|activ)|masseter|temporomandibular|jaw|masticat", s
        ):
            continue
        if m == "supinator_muscle" and not re.search(
            r"forearm|elbow|radioulnar|radial (?:nerve|tunnel)|wrist|biceps brachii|pronator (?:teres|quadratus)|upper (?:limb|extremity)",
            s,
        ):
            continue
        out.append(m)
    return sorted(out)


def patterns(s):
    return {
        k: re.compile(v, re.IGNORECASE)
        for k, v in (x.split("|", 1) for x in s.strip().split("\n"))
    }


def signals(p, s):
    return [k for k, v in p.items() if v.search(s)]


measures = patterns(r"""
근전도|electromyogra|\b(?:s|i|hd|f|hd-s)?emg\b|\b(?:%?mvic)\b
근활동|muscle (?:activation|activity|recruitment)|coactivation|co-activation|motor unit
힘·회전력|\b(?:torque|force|strength|joint moment|grip strength|peak power|dynamomet\w*|maximal voluntary contraction)\b
각도·궤적|\b(?:kinematic\w*|range of motion|rom|angle[s]?|angular|motion capture|joint position)\b
조직 영상|ultrason|elastogra|magnetic resonance|\bmri\b|sonograph
근육 길이·특성|fascicle|muscle (?:length|thickness|architecture|volume|stiffness)|shear modulus|cross-sectional area|tendon strain
증상|pain intensity|pain score|visual analog|pain rating|pain severity|pressure pain|\b(?:vas|nprs|nrs|womac|spadi|quickdash|oswestry)\b
기능·장애|functional (?:score|outcome|ability|performance)|disability|quality of life|patient.reported|physical function
측정 신뢰도|validity|reliability|intraclass correlation|test.retest|agreement
진단 정확도|diagnostic accuracy|sensitivity and specificity|likelihood ratio|predictive value
안전성|adverse (?:event|effect)|red flag|serious pathology|contraindicat|harms?\b
""")
tasks = patterns(r"""
늘리기|stretch(?:ing|ed|es)?\b|flexibility exercise
저항·강화|strengthening|resistance (?:training|exercise|band)|weight training|resisted|resistive
고정 수축|isometric
길어지며 수축|eccentric
짧아지며 수축|concentric
쥐기·집기|\b(?:grip|grasp|pinch)\w*
팔 올리기|arm elevation|shoulder (?:elevation|abduction|flexion)|overhead|arm abduction|reaching
밀기|bench press|push.up|pushup|chest press|pushing
당기기|rowing|pull.up|pulling|pulldown
무릎 굽혀 앉기|squat|lunge
의자 일어서기|sit.to.stand|chair (?:stand|rise)|rising from
다리 올리기|leg (?:lift|rais)|straight.leg
엉덩이 들기|bridg(?:ing|e exercise)|hip thrust
몸통 지지|plank|side bridge|abdominal (?:bracing|drawing)|core stabili
걷기·보행|gait|\bwalk(?:ing|ed)?\b
달리기·착지|running|sprint|landing|jump(?:ing)?\b
발꿈치 들기|(?:heel|calf).rais|tiptoe
균형·한 발 지지|single.leg|one.leg|balance (?:task|training|exercise)|postural sway
씹기·입 벌리기|jaw opening|mouth opening|chewing|clenching|mastication
호흡|breathing|inspiratory|exhalation
책상·기기|keyboard|computer mouse|typing|smartphone|touchscreen
수기·압박|massage|myofascial release|manual therapy|manipulation|chiropractic|foam rolling
""")
angles = patterns(r"""
굽힘|\bflexion|flexed
폄|\bextension|extended
벌림|abduction|abducted
모음|adduction|adducted
돌림|rotat(?:ion|ed|ing)
엎침·뒤침|pronati|supinati
옆 기울임|ulnar deviation|radial deviation|lateral bending
발등·발바닥 방향|dorsiflex|plantar.?flex
체중 지지|weight.bearing|closed (?:kinetic |kinematic )?chain
자세·지지면|posture|seated|supine|prone|standing|sitting|support surface|incline
""")
pop = patterns(r"""
시신·해부|fresh.frozen (?:upper|lower|human)|cadaver|postmortem|dissected specimens
동물 언급|\b(?:rats?|mouse model|mice|rabbits?|macaques?|porcine|canine|ovine|bovine|feline)\b
모의실험|finite.element|simulated|simulation model|musculoskeletal model
수술 관련|postoperative|post-operative|surgery|surgical|arthroplasty|arthroscop|tendon transfer|reconstruction
신경계 질환|post.stroke|stroke (?:patients|survivors)|spinal cord injury|parkinson|multiple sclerosis|cerebral palsy|hemipar
미성년 언급|\b(?:children|childhood|pediatr\w*|paediatr\w*|adolescents?)\b
고령 언급|elderly|older (?:adults?|people|persons?)|geriatric
운동선수 언급|athletes?|players?|runners?|swimmers?|gymnasts?|dancers?|cyclists?
건강인 언급|healthy (?:adult|individual|participant|subject|volunteer|m[ea]n|wom[ea]n|person|student|control|human|people|male|female|young)|asymptomatic|pain.free|uninjured
환자·증상 언급|\bpatients?\b|symptomatic (?:group|individual)|with (?:chronic |non.specific )?(?:neck|shoulder|back|low back|knee|wrist|hip) pain
""")
trend = patterns(r"""
차이 없음·불확실|no (?:statistically |clinically )?(?:significant |meaningful )?(?:difference|change|association|effect|correlation|evidence|improvement|benefit)|not (?:statistically )?significant|did not (?:differ|change|improve)|uncertain|inconclusive|similar between|non.significant
증가·높음 표현|significantly (?:increased|greater|higher)|\b(?:increased|greater|higher|largest|highest|stronger|increase in)\b
감소·낮음 표현|significantly (?:decreased|lower|less)|\b(?:decreased|smaller|reduced|reduction in|less than|lowest|lower than|lower in)\b
연관 표현|correlat|associated with|association between
""")
studytypes = {
    "Guideline": "지침",
    "Practice Guideline": "지침",
    "Meta-Analysis": "메타분석",
    "Systematic Review": "체계적 고찰",
    "Review": "문헌고찰",
    "Clinical Trial Protocol": "연구계획",
    "Randomized Controlled Trial": "무작위 대조시험",
    "Controlled Clinical Trial": "대조 임상시험",
    "Clinical Trial": "임상시험",
    "Observational Study": "관찰연구",
    "Case Reports": "증례",
    "Validation Study": "타당도 연구",
    "Comparative Study": "비교 연구",
}


def classify(p, v):
    oldrow = catalog.get(p, pool.get(p, {}))
    title = v["title"] or oldrow.get("title", "")
    refs = query_ids[p]
    search_muscles = {queries[k]["muscle"] for k in refs if queries[k]["muscle"]}
    area = {queries[k]["area"] for k in refs if queries[k]["area"]}
    area.update(s for k in search_muscles for s in muscles[k]["regions"])
    tracks = {queries[k]["track"] for k in refs}
    sections = v["sections"]
    abstract = " ".join(s for _, s in sections)
    full = (title + " " + abstract).lower()
    names = mentions(full, search_muscles)
    mesh = [s for s, major in v["mesh"] if major == "Y"]
    kinds = v["types"]
    design = next(
        (z for k, z in studytypes.items() if k in kinds),
        "도서·장" if v["book"] else "설계 미분류",
    )
    if "protocol" in title.lower():
        design = "연구계획"
    focus = signals(pop, full)
    events = {k for k, _ in v["links"]}
    primary = signals(measures, full)
    moves = signals(tasks, full)
    positions = signals(angles, full)
    conclusion = [
        s
        for k, s in sections
        if k.upper()
        in [
            "RESULTS",
            "CONCLUSIONS",
            "FINDINGS",
            "CONCLUSION",
            "RESULT",
            "INTERPRETATION",
        ]
    ]
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z(0-9])", abstract)
    end = (
        " ".join(conclusion)
        if conclusion
        else " ".join(sentences[-min(3, max(1, len(sentences) // 3)) :])
    )
    direction = signals(trend, end)
    findings = signals(measures, end)
    end_names = mentions(end, names)
    pub = " ".join(kinds)
    if (
        p in excluded
        or re.search("retract|expression of concern|withdrawn", pub, re.IGNORECASE)
        or re.search(
            r"^(withdrawn:|retracted:|retraction:|expression of concern:)",
            title,
            re.IGNORECASE,
        )
        or any(re.search("retract|concern", k, re.IGNORECASE) for k in events)
    ):
        status = "exclude_notice"
    elif any(k in events for k in ["ErratumIn", "ErratumFor", "UpdateIn"]) or any(
        k in kinds for k in ["Published Erratum", "Duplicate Publication"]
    ):
        status = "check_version"
    elif not abstract:
        status = "metadata_only"
    elif (
        v["book"]
        or design == "연구계획"
        or any(k in kinds for k in ["Letter", "Editorial", "Comment", "News"])
    ):
        status = "background"
    elif (
        "시신·해부" in focus
        or "동물 언급" in focus
        or "수술 관련" in focus
        or "신경계 질환" in focus
        or "미성년 언급" in focus
        or design == "증례"
    ):
        status = "population"
    elif "안전성" in primary or "진단 정확도" in primary or "safety" in tracks:
        status = "safety"
    elif (
        ("증상" in primary or "기능·장애" in primary)
        and (moves or re.search(r"exercis|rehabilitation", full))
        and design
        in [
            "지침",
            "메타분석",
            "체계적 고찰",
            "무작위 대조시험",
            "대조 임상시험",
            "임상시험",
        ]
    ):
        status = "clinical"
    elif (
        names
        and (moves or positions)
        and set(primary).intersection(
            ["근전도", "근활동", "힘·회전력", "각도·궤적", "근육 길이·특성"]
        )
    ):
        status = "motion"
    elif "측정 신뢰도" in primary or "assessment" in tracks or "observation" in tracks:
        status = "measurement"
    elif names and primary:
        status = "mechanism"
    else:
        status = "background"
    prior = wrist.get(p, {})
    source = knowledge.get(p, {})
    review = existing.get(p, {})
    summary = prior.get("finding") or review.get("finding") or source.get("finding")
    limit = prior.get("limit") or review.get("limit") or source.get("boundary")
    previous = prior.get("decision") or (
        "review" if review else source.get("review_state")
    )
    data = {
        "pmid": p,
        "title": title,
        "year": v["year"] or oldrow.get("year"),
        "doi": v.get("doi") or oldrow.get("doi"),
        "pmc": v.get("pmc"),
        "provenance": [k for k, ids in sets.items() if p in ids],
        "queries": refs,
        "areas": sorted(area),
        "searched": sorted(search_muscles),
        "named": names,
        "design": design,
        "subjects": mesh[:6],
        "population": focus,
        "activities": moves,
        "positions": positions,
        "measures": primary,
        "source": "structured" if conclusion else "tail" if abstract else "title",
        "endingMuscles": end_names,
        "endingMeasures": findings,
        "signals": direction,
        "notice": v["links"],
        "screen": status,
        "prior": previous,
        "priorNote": prior.get("reason"),
        "finding": summary,
        "limit": limit,
        "abstractHash": sha256(abstract.encode()).hexdigest() if abstract else None,
    }
    return {k: v for k, v in data.items() if v}


def scan():
    return [
        classify(p, load(P / "raw" / (p + ".json"))) for p in sorted(pmids, key=int)
    ]


if __name__ == "__main__":
    out = scan()
    print(
        len(out), Counter(v["screen"] for v in out), Counter(v["source"] for v in out)
    )
    print(
        "Known papers flagged",
        [
            (v["pmid"], v["screen"])
            for v in out
            if v.get("finding") and v["screen"] in ["check_version", "exclude_notice"]
        ],
    )
    print(
        "Known",
        sum(bool(v.get("finding")) for v in out),
        "title missing",
        sum("title" not in v for v in out),
    )
    save(P / "screen.json", out)
