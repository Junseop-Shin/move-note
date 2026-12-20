from functools import lru_cache
from math import ceil
from unicodedata import east_asian_width

from evidence import labels
from inventory import R, S, load
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.hyperlink import Hyperlink
from report import (
    areas,
    atlas,
    by_id,
    data,
    docs,
    focus,
    guides,
    index,
    join,
    movement,
    names,
    pairs,
    pub,
    results,
    videos,
)

wb = Workbook()
wb.remove(wb.active)
ink = "14344B"
teal = "00685F"
amber = "A54729"
gray = "435B72"
blue = "145A96"


@lru_cache(None)
def font(color, bold, underline):
    return Font(
        name="Malgun Gothic",
        size=10,
        bold=bold,
        color=color,
        underline="single" if underline else None,
    )


@lru_cache(None)
def fill(bg):
    return PatternFill("solid", fgColor=bg)


wrap = Alignment(vertical="center", wrap_text=True, indent=1)


def sheet(name, fields, widths, content, freeze="B2", tint=teal):
    ws = wb.create_sheet(name)
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.sheet_properties.tabColor = tint
    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 85
    ws.freeze_panes = freeze
    ws.sheet_format.defaultRowHeight = 38
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    for j, values in enumerate([fields.split("|"), *content], 1):
        assert len(values) == len(widths), (name, len(values), j)
        lines = 1
        for i, (value, w) in enumerate(zip(values, widths), 1):
            url = None
            if isinstance(value, tuple):
                value, url = value
            cell = ws.cell(j, i, value)
            if isinstance(value, str):
                cell.data_type = "s"
                lines = max(
                    lines,
                    ceil(
                        sum(2 if east_asian_width(c) in "WFA" else 1 for c in value)
                        / (w - 5)
                    ),
                )
            if url:
                if url.startswith("#"):
                    cell.hyperlink = Hyperlink(
                        ref=cell.coordinate,
                        location="'" + url[1:] + "'!A1",
                        display=value,
                    )
                else:
                    assert url.startswith("https://"), url
                    cell.hyperlink = url
            warn = value in [
                "기존 연결 제외",
                "연결 제외",
                "일부 제외",
                "제외·우려 공지",
                "정정·판본 확인",
                "초록 없음",
                "보류",
                "제외",
            ]
            color = (
                "FFFFFF"
                if j == 1
                else amber
                if warn
                else blue
                if url
                else teal
                if i == 1
                else ink
            )
            cell.font = font(color, j == 1 or i == 1 or warn, bool(url))
            cell.fill = fill(
                tint
                if j == 1
                else "FFF0E7"
                if warn
                else "EFF6F7"
                if j % 2 == 0
                else "FAFCFD"
            )
            cell.alignment = wrap
        ws.row_dimensions[j].height = (
            36 if j == 1 else min(396, max(40, lines * 17 + 14))
        )
    ws.auto_filter.ref = ws.dimensions
    print(name, ws.max_row - 1)


def link(p):
    return (p, pub(p))


def moves(ids):
    return join(movement[t]["label"] for t in ids)


def flags(p):
    return join(by_id[p].get("flags", []))


idx = index()
intro = [
    (
        "부위",
        19,
        "위치별로 구분할 동작, 함께 확인할 근육과 근거를 본다. 여러 부위에 걸친 문헌은 각 행에 중복된다.",
    ),
    (
        "근육",
        87,
        "현재 앱의 직접 운동과 문헌 속 비교 과제를 분리했다. 비교 조건에서 확인된 결과가 특정 개인의 운동 효과를 뜻하지 않는다.",
    ),
    (
        "두 근육",
        len(pairs),
        "한 문헌에서 두 근육명이 등장한 조합이다. 측정어와 같은 문장에 나온 경우는 따로 셌다. 빈도는 연결 강도나 효과의 순위가 아니다.",
    ),
    (
        "동작",
        73,
        "운동 탐색 66종과 추가 관찰 시연 7종을 구분한다. 영상 일치는 표본에서 관찰된 동작 형태만 의미한다.",
    ),
    (
        "연구 대조",
        78,
        "대상·조건과 결과를 초록에서 직접 대조한 대표 자료다. 관련 동작에는 연구와 조건이 다른 비교 예시도 포함한다.",
    ),
    (
        "영상 연결",
        97,
        "원래 연결을 모두 대조했다. 일치 50건, 변형 39건, 제외 8건이다. 원래 후보가 모두 제외된 6종은 대체 출처와 보류 이유를 확인한다.",
    ),
    (
        "영상",
        154,
        "전신 영상마다 8시점씩, 총 1,232개 장면을 검토했다. 음성과 모든 프레임을 연속 검토하지 않았다. 시간은 초 단위 표본 위치다.",
    ),
    (
        "별도 시범",
        17,
        "이전 손목 13개와 엉덩이 4개 관찰 기록이다. 손목 01·02는 원본 미확보, 04와 06은 중복으로 06만 실었다.",
    ),
    (
        "참고 자료",
        41,
        "전신 출처의 해당 항목과 적용 한계다. 해부 설명과 동작 안내, 질환별 프로그램을 구별한다.",
    ),
    (
        "개별 요약",
        idx["notes"],
        "과거 기록과 이번 비교에서 결과 문장이 있는 고유 PMID다. 기존 보류·제외 판정이 우선하며, 판본 확인 전에는 인용을 보류한다.",
    ),
    (
        "전체 서지",
        len(data),
        "기존 375개 검색과 별도 인용의 합집합이다. 7,771건은 초록을 자동 분석했고 36건은 서지만 있다. 과거 미선별 2,288건은 별도 열로 찾는다.",
    ),
    (
        "문장 단서",
        idx["resultWithMuscleAndMeasure"],
        "근육명과 측정어가 같은 결과·결론 또는 끝부분 문장에 함께 잡힌 자료만 표시한다. 한 행의 단서가 같은 효과를 가리킨다고 단정할 수 없다.",
    ),
    (
        "주변 연결",
        22,
        "기존 손목·주변 구조 질문을 출처 및 제한과 함께 보존했다. 전신 동작의 근거와 별개로 확인한다.",
    ),
]
sheet(
    "읽는 법",
    "무브노트  ·  12.17|행 수|2026년 12월 17일   /   전신 연구 검토   ·   왼쪽 이름을 누르면 해당 표로 이동합니다",
    [27, 13, 100],
    [((s, "#" + s), n, note) for s, n, note in intro],
    tint=ink,
)
sheet(
    "부위",
    "부위|다음 화면에서 구별할 점|한계|관련 근육|관련 서지|명칭 탐지|측정어 동시|주의 표시|대표 PMID|함께 볼 PMID",
    [20, 64, 45, 54, 15, 15, 16, 15, 18, 28],
    [
        (
            v["label"],
            v["direction"],
            v["boundary"],
            names(v["muscles"]),
            v["retrieved"],
            v["named"],
            v["outcome"],
            v["flags"],
            link(v["pmids"][0]),
            join(v["pmids"][1:]),
        )
        for v in areas.values()
    ],
)


def muscle_row(v):
    p = v["primary"]
    f = focus[p]
    return (
        v["name"],
        v["alias"],
        v["compare"],
        v["appExercises"] or v["appLimit"],
        link(p),
        f["design"],
        f["finding"],
        f["limit"],
        flags(p),
        join(v["studies"]),
        v["english"],
        v["path"],
        v["appCount"],
        v["searched"],
        v["mentioned"],
        v["outside"],
        v["withOutcome"],
        v["limited"],
        v["appId"],
    )


sheet(
    "근육",
    "대표 근육명|다른 명칭|비교할 조건|현재 앱 직접 운동 또는 한계|대표 PMID|연구 대상과 과제|관찰 결과|해석과 한계|주의|관련 비교 PMID|영문명|경로|직접 운동 수|검색 결과|그중 명칭|타 검색 명칭|측정어 동시|검색 중 주의|앱 ID",
    [25, 23, 44, 43, 18, 41, 61, 56, 26, 40, 33, 40, 15, 14, 14, 15, 15, 15, 27],
    [muscle_row(v) for v in atlas.values()],
)


def pair_row(v):
    a, b = v["muscles"]
    sample = v["compared"] or [p for p in v["sameSentence"] if p not in v["cautions"]]
    return (
        atlas[a]["name"],
        atlas[b]["name"],
        len(v["shared"]),
        len(v["sameSentence"]),
        len(v["cautions"]),
        link(sample[0]) if sample else "",
        join(v["compared"]),
        join(v["sameSentence"]),
        atlas[a]["english"],
        atlas[b]["english"],
    )


sheet(
    "두 근육",
    "근육 A|근육 B|같은 서지|측정어와 같은 문장|주의 포함 서지|예시 PMID|대표 연구 중 함께 대조|같은 문장 PMID|영문명 A|영문명 B",
    [26, 26, 16, 23, 19, 18, 36, 55, 32, 32],
    [pair_row(v) for v in pairs],
    "C2",
)


def linked(v):
    return join(k + " (" + s + ")" for k, s in v["videos"].items())


sheet(
    "동작",
    "자료 동작|앱 시연|앱 연결|표본 판정|표시할 차이|영상 해석·대체 자료|영상별 검토|비교 PMID|우선 자료|보완 자료|이전 손목 번호|이전 골반 자료|ID",
    [37, 32, 23, 21, 40, 55, 38, 33, 22, 19, 16, 17, 20],
    [
        (
            v["label"],
            v["appName"],
            v["appStatus"],
            v["status"],
            v["watch"],
            v["review"],
            linked(v),
            join(v["studies"]),
            (v["guides"][0], guides[v["guides"][0]]["url"]),
            ("출처", v["supplement"]) if v["supplement"] else None,
            join(v["priorWrist"]),
            v["priorHip"],
            k,
        )
        for k, v in movement.items()
    ],
)
sheet(
    "연구 대조",
    "PubMed|비교할 근육·주변 구조|연구 조건|결과|해석과 한계|연결해 볼 과제|주의|원제",
    [18, 36, 43, 61, 54, 45, 25, 62],
    [
        (
            link(p),
            names(f["muscles"]) or "관절·조직 단위",
            f["design"],
            f["finding"],
            f["limit"],
            moves(f["motions"]),
            flags(p),
            by_id[p]["title"],
        )
        for p, f in focus.items()
    ],
    tint=ink,
)
sheet(
    "영상 연결",
    "자료 동작|영상 원본|판정|표본에서 확인한 점|적용 또는 대체|영상 제목|동작 ID",
    [39, 22, 15, 58, 55, 44, 21],
    [
        (
            v["label"],
            (x, videos[x]["url"]),
            s,
            videos[x]["observation"],
            v["review"],
            videos[x]["title"],
            k,
        )
        for k, v in movement.items()
        for x, s in v["videos"].items()
    ],
    tint=gray,
)
sheet(
    "영상",
    "영상 원본|분류|확인한 장면과 한계|원제|제공처|연결 동작|길이(초)|관찰 시점 8개(초)",
    [24, 17, 61, 47, 19, 40, 14, 56],
    [
        (
            (k, v["url"]),
            v["category"],
            v["observation"],
            v["title"],
            v["provider"],
            moves(v["links"]),
            round(v["duration"], 1),
            join(v["sampleSeconds"]),
        )
        for k, v in videos.items()
    ],
    tint=gray,
)
other = [
    (("손목 " + x["id"], x["url"]), x["support"], x["motion"], x["application"])
    for x in load(S / "frames.json")["videos"]
]
for k, x in load(R / "2026-12-15-gluteus/sources.json").items():
    other.append((("골반 " + k, x["url"]), x["name"], x["note"], x["limit"]))
sheet("별도 시범", "기존 영상|자세·과제|관찰|한계", [24, 42, 56, 54], other, tint=gray)
sheet(
    "참고 자료",
    "출처|분류|추출한 내용과 적용 범위|원제|자료에 연결된 과제|대조 링크",
    [21, 26, 65, 45, 60, 17],
    [
        (
            (k, v["url"]),
            v["method"],
            v["note"],
            v["title"],
            moves(t for t, m in movement.items() if k in m["guides"]),
            ("열기", v["alternative"]) if v.get("alternative") else "",
        )
        for k, v in guides.items()
    ],
    tint=gray,
)
sheet(
    "개별 요약",
    "PubMed|기존·신규 기록|결과|한계|주의|이전 판정|제목",
    [17, 32, 64, 55, 34, 22, 59],
    [
        (
            link(r["pmid"]),
            join(r["reviews"]),
            r["finding"],
            r.get("limit"),
            flags(r["pmid"]),
            r.get("prior"),
            r["title"],
        )
        for r in data
        if r.get("finding")
    ],
    tint=ink,
)


def summary(r):
    p = r["pmid"]
    return (
        link(p),
        r.get("year"),
        labels[r["screen"]],
        flags(p),
        join(r.get("reviews", [])) or "자동 분류",
        r["title"],
        {"structured": "결과·결론", "tail": "끝부분", "title": "초록 없음"}[
            r["source"]
        ],
        names(r.get("allMentions", [])),
        join(
            areas[x]["label"] if x in areas else "공통" for x in r.get("allAreas", [])
        ),
        r["design"],
        join(r.get("population", [])),
        join(r.get("activities", [])),
        join(r.get("positions", [])),
        join(r.get("measures", [])),
        join(r.get("signals", [])),
        r.get("prior"),
        r.get("priorNote"),
        "이전 미선별" if r.get("remainingBatch") else "",
        join(r.get("queries", [])),
        join(k + " " + str(x or "") for k, x in r.get("notice", [])),
        r.get("doi"),
        join(r["provenance"]),
    )


sheet(
    "전체 서지",
    "PubMed|연도|자동 분류|주의|별도 기록|원제|분석 구간|탐지 근육|연관 부위|서지 연구유형|대상 표현|과제 표현|자세 표현|측정어|결과부 표현 · 효과 판정 불가|이전 판정|이전 사유|2,288건|검색식 ID|관련 공지·연결|DOI|자료 묶음",
    [
        17,
        12,
        23,
        28,
        23,
        68,
        17,
        38,
        34,
        22,
        34,
        35,
        32,
        38,
        38,
        16,
        29,
        18,
        33,
        37,
        33,
        28,
    ],
    [summary(r) for r in data],
    "B2",
    ink,
)


def lines(r):
    units = results(r)
    return (
        link(r["pmid"]),
        join(dict.fromkeys(names(u["muscles"]) for u in units)),
        join(dict.fromkeys(x for u in units for x in u["outcomes"])),
        join(dict.fromkeys(x for u in units for x in u.get("tasks", []))),
        join(dict.fromkeys(x for u in units for x in u.get("flags", []))),
        join(str(u["i"]) + " " + u["section"] for u in units),
        flags(r["pmid"]),
        r["title"],
    )


sheet(
    "문장 단서",
    "PubMed|같은 문장 내 근육명|측정어|과제 표현|비교·통계 표현|분석 구간 순번|주의|원제",
    [17, 42, 32, 33, 27, 28, 33, 64],
    [lines(r) for r in data if results(r)],
    tint=ink,
)
w = load(R / "2026-12-16-wrist-links/connections.json")
sheet(
    "주변 연결",
    "주변 부위|기존 질문|기록된 결과|한계|첫 출처|출처 목록",
    [24, 48, 55, 56, 22, 59],
    [
        (
            v["connection"],
            v["question"],
            v["finding"],
            v["limit"],
            ("원문", w["sources"][v["sourceIds"][0]]["url"]),
            join(w["sources"][k]["title"] for k in v["sourceIds"]),
        )
        for v in w["links"]
    ],
)
wb.save(docs / "evidence-review.xlsx")
