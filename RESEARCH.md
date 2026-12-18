# 전신 근골격 자료 수집과 지식 모델

[3D 동작 73종의 구현과 부위별 연구 15편](docs/body-learning.md) · [동작별 비교 기준](knowledge/body-scenes.json) · [근육별 길이 변화와 임상 연구](knowledge/body-learning.json)

[전신 자료 분석과 87개 근육별 판단](docs/evidence-review.md) · [전체 검토 엑셀](docs/evidence-review.xlsx) · [7,807건 분석 범위와 한계](research/2026-12-17-all/README.md)

[기획서](PLAN.md) · [문헌 152건](knowledge/papers.json) · [65개 PubMed 검색 링크](data/SEARCH.md) · [스키마](data/build.sql) · [허리 심화 사례](EVIDENCE.md)

[전신 수집 결과](research/2026-12-14/README.md) · [부위별 문헌](research/2026-12-14/regions.md) · [첫 수집 55건](research/2026-12-13/papers.md) · [보완 10건](research/2026-12-14/papers.md) · [동작 연결 36건 대조](research/2026-12-14/motions.md)

[손목 문헌·영상 검토](research/2026-12-17-wrist/README.md) · [논문 80건 개별 판정](research/2026-12-17-wrist/screening.json) · [영상 13개 관찰](research/2026-12-17-wrist/frames.json) · [추가 검색](research/2026-12-17-wrist/gaps.json)

손목 검토 직후 미선별로 남았던 2,288건은 전신 분석에서 모두 초록을 자동 분류했고 그중 40건은 대표 연구로 직접 대조했다. [집계 검사](research/2026-12-17-wrist/check.py)는 원본의 분류를 보존하고 PMID로 중복을 제외한다.

[스트레칭과 보상 움직임의 원리](research/2026-12-16-stretching/README.md) · [손목과 주변 부위의 연결 22건](research/2026-12-16-wrist-links/README.md) · [손목 연결 자료와 출처 37건](research/2026-12-16-wrist-links/connections.json)

[전신 근육 87개와 운동 자료](research/2026-12-16-whole-body/README.md) · [근육별 비교표](research/2026-12-16-whole-body/muscles.md) · [동작 73개와 영상 관찰](research/2026-12-16-whole-body/videos.md)

## 1. 무엇부터 모을까

가장 먼저 만들 자료는 **한 부위에서 어떤 동작을 보여 주고, 무엇을 물으면 상대가 불편한 상황을 이해할 수 있는지**에 대한 근거다. “아픈 곳이 어깨다”에서 “오른팔을 들어 올리는 중에 당긴다”까지 구체화하는 것이 첫 목표다. 이 두 사실로 회전근개 손상이나 특정 근육의 약화를 확정할 수는 없다.

19개 표면 부위와 전신 공통 주제를 검색해 검색 후보, 직접 조회한 자료, 기존 표본을 합쳐 PMID 2,904개를 색인했다. 첫 두 차례 검토에서 기존 26건에 65건을 더했고 [세 동작 보완 검색](research/2026-12-14/gaps.md)에서 초록 10건을 추가로 검토했다.

이어 [근육 이름으로 검색한 전신 자료](research/2026-12-14-muscles/README.md)에서 초록 48건을 선별했다. [근육별 검색표](research/2026-12-14-muscles/muscles.md)와 [3D 연구실](muscle-lab.html)에서 위치와 연구별 측정 조건을 비교할 수 있다. 새로 선정한 87개 근육에는 모두 관련 문헌이 연결됐다.

기록 앱에 연결할 때 [의자에서 일어나기](https://pubmed.ncbi.nlm.nih.gov/1622314/), [앉아서 몸통 굽히기](https://pubmed.ncbi.nlm.nih.gov/16924220/), [발 방향과 뒤꿈치 들기](https://pubmed.ncbi.nlm.nih.gov/28950148/) 초록 3건을 추가로 검토했다. 앞의 두 건은 새로 찾았고 마지막 한 건은 근육명 검색 후보에서 골랐다. 날짜별 수집 기록은 해당 검색 시점의 집계로 유지한다.

누적 고유 PMID 5,793개 중 [선별 문헌 152건](knowledge/papers.json)과 [부위 연결 209건](knowledge/paper_regions.json)을 관리한다. 기존 26건 이후 추가한 126건 중 19건은 원문의 관련 부분까지, 107건은 초록까지 확인했다. 서로 같은 연구를 다룬 논문이나 지침이 있을 수 있다. 전수 검토와 독립적인 두 번째 검토는 완료하지 않았다.

다음 표는 첫 수집 전의 우선순위와 당시 참고한 자료다. 관절 움직임과 체중 부하 여부를 두루 살펴보려는 순서로, 유병률과는 관계가 없다.

| 차례 | 부위 | 먼저 확인할 일 | 최초 자료와 주의점 |
|---|---|---|---|
| A | 목 | 회전 방향을 본인 기준으로 답할 수 있는가 | [카이로프랙틱 등 다학제 지침](https://pubmed.ncbi.nlm.nih.gov/27836071/)과 [운동 검토](https://pubmed.ncbi.nlm.nih.gov/27317503/). 외상, 두통, 신경 증상은 별도 검토 |
| A | 어깨 | 팔을 올리는 때와 내리는 때를 구별할 수 있는가 | [GRASP](https://pubmed.ncbi.nlm.nih.gov/34265255/)의 대상은 회전근개 관련 문제를 가진 사람이다. 팔 들기로 원인을 판정하지 않는다. |
| A | 허리 | 의자에서 일어나는 순간을 설명할 수 있는가 | [만성](https://pubmed.ncbi.nlm.nih.gov/34580864/)과 [급성](https://pubmed.ncbi.nlm.nih.gov/37646368/)을 분리한다. 동작과 통증 원인의 연결은 보류 |
| A | 무릎 | 앉았다 일어나기와 앉아서 무릎 펴기를 구별하는가 | [골관절염 운동 연구 139건](https://pubmed.ncbi.nlm.nih.gov/39625083/)은 특정 질환의 프로그램 단위 근거다. |
| B | 위팔·팔꿈치·아래팔 | 팔꿈치 굽힘과 손목 움직임의 불편한 지점을 다시 표시 | [팔꿈치 외측 통증 검토](https://pubmed.ncbi.nlm.nih.gov/38802121/). 위팔과 아래팔의 직접 근거는 별도 확보 |
| B | 손목·손 | 손목 방향과 손가락 움직임의 차이를 보여 주기 | [손목터널증후군](https://pubmed.ncbi.nlm.nih.gov/22696387/)과 [손 골관절염](https://pubmed.ncbi.nlm.nih.gov/38506711/) 연구를 섞지 않는다. 저림·신경 증상에 대한 안내 우선 |
| B | 골반·엉덩이 | 엉덩관절 움직임과 허리 움직임을 영상에서 구별 | [고관절 골관절염 최신 검토](https://www.cochrane.org/evidence/CD007912_exercise-effective-therapy-hip-osteoarthritis)의 비교군과 임상적 중요성을 기록 |
| B | 발목·발 | 발목 움직임과 실제 불편 위치 구별 | [발목 염좌 재발](https://pubmed.ncbi.nlm.nih.gov/35134061/)과 [발바닥 뒤꿈치 통증](https://pubmed.ncbi.nlm.nih.gov/33785535/)은 평가 지표가 다르다. |
| C | 등·허벅지·종아리와 정강이 | 다른 통증에서 번지는 느낌, 외상, 갑작스러운 부종 구분 | [흉추](https://pubmed.ncbi.nlm.nih.gov/26141077/), [선수의 햄스트링 손상](https://pubmed.ncbi.nlm.nih.gov/35164536/), [아킬레스건](https://pubmed.ncbi.nlm.nih.gov/37284136/) 근거의 공백과 대상 차이를 우선 확인 |
| 위치만 | 머리·가슴·배와 사타구니 중앙·미확정 | 일반 근골격계 운동 흐름에 섞이지 않게 안내 | 위치만 남길 수 있다. 안전 안내를 먼저 검토하며 운동 연결은 열지 않는다. |

‘전신 공통’은 검색용 묶음이다. 위치 전달 연구에는 [통증 지도에 관한 범위 문헌고찰](https://pubmed.ncbi.nlm.nih.gov/42784866/)과 [통증 도식의 반복 측정 연구](https://pubmed.ncbi.nlm.nih.gov/25565607/)를 참고한다. 가동 범위의 실제 각도, 질병 유무, 근육의 길이는 이 시안으로 측정하지 않는다.

## 2. 자료를 어디에서 어떻게 찾을까

| 질문 | 우선 출처 | 기록할 단위 |
|---|---|---|
| 움직이지 않고 진료받아야 할 때는 언제인가 | 한국 공공기관·학회 진료지침, NICE·NHS, 위험 신호 정확도 검토 | 대상, 상황, 행동, 시급성, 예외, 국가, 개정일. 국내 적용 확인 전 보류 |
| 이 위치에 어떤 구조가 있는가 | [BodyParts3D IS-A](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_parts_list_e.txt), 해부학 교재 | 원문 구조명, 개념 ID, 버전별 표현 ID, 좌우, 경계. 인접 여부 검토자를 따로 기록 |
| 일반인이 보고 답할 수 있는가 | PubMed의 자가 평가, 원격 평가, 통증 지도, 반복 측정 연구 | 자가 응답과 검사자 보조를 구분. 일치도, 재현성, 비교 기준, 오차를 추출 |
| 어떤 운동을 설명할 근거가 있는가 | Cochrane·PubMed의 문헌고찰과 무작위시험, 카이로프랙틱·재활의학·물리치료 지침 | 대상, 비교군, 빈도와 기간, 감독 여부, 통증·기능·부작용, 추적 기간, 효과 크기와 확실성 |
| 움직임을 어떻게 그릴까 | [공공병원 운동 자료](SOURCES.md), 직접 제작한 동작 | 시작·끝 자세, 좌우, 몸통 보상, 지지점, 필요한 도구, 금기, 시점, 원본 이용 권리 |

### 검색하는 순서

1. [부위별 동의어](knowledge/regions.json)와 [PubMed 검색 도움말](https://pubmed.ncbi.nlm.nih.gov/help/)을 기준으로 영문 검색식을 만든다. 첫 검색은 자유어 중심이다. 다음 반복에서 [MeSH](https://www.nlm.nih.gov/oet/ed/pubmed/mesh/index.html)와 제목·초록 검색을 보완하고 알려진 핵심 논문이 검색되는지 확인한다. 국내 자료는 [KoreaMed](https://www.koreamed.org/)와 [KoreaMed Synapse](https://synapse.koreamed.org/)에서 한글·영문 명칭을 함께 대조한다.
2. DB의 `search_queue`는 동작을 보여 주는 15개 부위에 안전·관찰·운동·카이로프랙틱 4종씩, 위치만 기록하는 4개 부위에 안전 1종씩, 전신 공통에 위치 기록 1종을 둔다. 1차 수집에서는 이 65개 검색식과 보완 검색식 24개를 모두 실행했다. 이어서 자료가 부족한 9개 연결을 [12개 검색식](research/2026-12-14/search.json)으로 다시 살펴봤다.
3. [검색 기록](research/2026-12-13/search.json)에 실행 시각, 원래 검색식과 자동 변환식, 결과 수, 응답으로 받은 PMID 및 경고를 남겼다. 각 검색에서 관련도 순으로 최대 50건을 수집했다. 여러 검색에 걸친 중복을 정리한 뒤에 검토 대상을 골랐다. 검색식별로 모든 논문의 포함·제외 사유까지 검토한 것은 아니다.
4. 최신 체계적 문헌고찰과 지침부터 확인하고 마지막 검색일 이후의 임상시험을 보충한다. 오래된 핵심 연구는 삭제하지 않고 개정판이나 후속 논문과 연결한다. PubMed의 정정·철회 표시를 확인한다. [Cochrane의 문헌 탐색 및 선별 방법](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-04)을 참고한다.
5. [NCBI E-utilities](https://www.ncbi.nlm.nih.gov/sites/books/NBK25499/)로 PMID와 서지 정보를 수집했다. [1차 색인](research/2026-12-13/index.json)과 [추가 색인](research/2026-12-14/index.json)은 파일당 최대 250건으로 나눴다. 논문 전문이나 초록을 파일에 복제하지 않고 출처 링크와 직접 작성한 요약을 남겼다.

예를 들어 [어깨 운동 연구 검색](https://pubmed.ncbi.nlm.nih.gov/?term=%28%22shoulder+pain%22+OR+%22rotator+cuff%22%29+AND+%28exercise+OR+stretching+OR+strengthening+OR+%22self+management%22%29+AND+%28systematic%5Bsb%5D+OR+guideline%5Bpt%5D+OR+randomized+controlled+trial%5Bpt%5D%29)은 어떤 프로그램을 검토할지 찾는 데 쓴다. 다음에는 [어깨 자가 관찰의 일치도 검색](https://pubmed.ncbi.nlm.nih.gov/?term=%28%22shoulder+pain%22+OR+%22rotator+cuff%22%29+AND+%28%22self+assessment%22+OR+%22patient+reported%22+OR+telehealth%29+AND+%28validity+OR+reliability+OR+agreement%29)을 따로 한다. 운동이 도움이 됐다는 연구만으로 사용자의 자가 판단이 정확하다고 결론 낼 수 없다.

### 논문 한 편이 들어오면

```mermaid
flowchart LR
  A["검색식과 실행 이력"] --> B["PMID · DOI · 제목 정규화"]
  B --> C["중복 보고·구판·철회 확인"]
  C --> D["제목과 초록 선별"]
  D --> E["원문에서 대상·비교·결과·위해 추출"]
  E --> F["검토자가 근거 문장 대조"]
  F --> G{"이 기능을 직접 뒷받침하나?"}
  G -->|아니요| H["배경지식 또는 보류"]
  G -->|예| I["안전·동작·표현·권리 검토"]
  I --> J["승인 버전을 정적 배포"]
```

- 식별 순서는 PMID, 정규화한 DOI, 제목·연도·첫 저자다. 같은 등록번호·표본·시험 설계를 쓴 복수 논문은 연구 묶음 아래 보관한다. 문헌고찰끼리 원 연구가 겹치면 표본 수를 합하지 않는다.
- 처음 보는 기록은 연구자·편집자가 직접 읽는다. AI를 쓰면 근거 문장의 위치와 추출한 값의 초안을 작성하는 데 한정한다. 없는 숫자는 빈칸으로 두며 출처에 없는 확실성 등급을 부여하지 않는다.
- 두 번째 검토자가 핵심 수치와 적용 가능성을 대조한다. 미성년자, 수술 후, 선수 대상, 전문가가 직접 처치한 연구는 일반 성인의 무감독 동작과 구분한다. 상충하면 모집 대상, 비교군, 결과 측정 시점, 중재 구성부터 확인한다.
- 안전 문구와 동작은 각각 임상 검토와 모션 검토를 거친다. 원문을 확인하지 못하거나 중단 조건·출처·이용 권리를 확인하지 못하면 보류한다. 논문 검색과 초안 작성은 이 검토를 기다리지 않고 진행할 수 있다.

현재 [문헌 표본](knowledge/papers.json)은 서지와 요약 단계다. 실제 공개를 판단할 때는 아래 항목을 추가로 채운다.

| 검토 기록 | 저장할 값 |
|---|---|
| search_run | query_id, source, query_text, searched_at, filters, hit_count, screened_count, decisions |
| evidence_claim | claim_id, pmid, population, exclusions, intervention, supervision, comparator, outcome, timepoint, effect, interval, certainty_as_reported, adverse_events, page_or_table |
| content_review | claim_id, screen_id, motion_id, scope, status, reason, reviewer, reviewed_at, next_review, version, rights |
| 변경 영향 | 변경·철회된 claim_id에서 화면과 모션을 역조회. 관련 버전을 내려 재검토하고 과거 결과를 조용히 바꾸지 않음 |

## 3. 근거가 제품까지 이어지는 사례

**오른쪽 어깨**　모델이 인식한 어깨 영역에는 어깨뼈와 삼각근의 일부가 인접 구조 후보로 연결된다. 화면은 앞으로 들기와 옆으로 벌리기를 보여 주고 불편했던 순간을 묻는다. 동작 설명용 구조는 조각별로 [출처와 좌우를 기록](knowledge/motion_structures.json)한다. [GRASP 주 보고](https://pubmed.ncbi.nlm.nih.gov/34265255/)와 [추가 보고](https://pubmed.ncbi.nlm.nih.gov/34382931/)는 같은 시험이므로 한 묶음이다. 이 논문은 운동 프로그램과 전문 상담을 비교했다. 지금 보인 동작이나 응답을 근거로 질병을 식별하는 기능은 열지 않는다.

**고관절**　[2014년 문헌고찰](https://pubmed.ncbi.nlm.nih.gov/24756895/)과 [2026년 개정판](https://pubmed.ncbi.nlm.nih.gov/42486497/)을 CD007912로 묶었다. 개정판에서 무치료 등과 비교한 차이는 작았고 주의를 기울여 준 대조군이나 위약과 비교한 통증 차이는 불확실했다. 운동을 할 수 있다고 답했다는 이유로 개선을 약속하지 않는다.

**발**　[2021년 복합 관리 권고](https://pubmed.ncbi.nlm.nih.gov/33785535/)와 [2026년 스트레칭 비교 연구](https://pubmed.ncbi.nlm.nih.gov/42732047/)는 연구 질문이 다르다. 복합 프로그램의 구성 요소를 근거로 특정 스트레칭 효과를 주장하지 않는다. 현재 발끝 들기는 화면 테스트용 동작이며 발뒤꿈치 통증 치료 효과를 입증한 자료가 아니다.

## 4. JSON 편집과 선택적 연구 조회

**문헌과 공개 자료만 편집 대상으로 삼는다.** 클릭이나 동작 응답에는 체험용 입력과 실제 경험이 섞일 수 있다. 선택한 부위와 응답은 수집하지 않는다. [운영 통계](README.md#방문과-이용-통계)는 근거의 강도나 운동의 우선순위를 정하는 데 사용하지 않는다. 논문·지침은 대상과 한계를 확인하고, 병원 교육 자료는 시연 방향을 정할 때, 해부학 자료는 구조 이름과 위치를 연결할 때 사용한다.

배와 사타구니는 서로 다른 부위로 관리한다. 한쪽 사타구니에서 허벅지 안쪽·안쪽 맨 위 또는 골반 앞쪽 접힘으로 다시 지정한 경우에만 해당 부위의 비교 경로를 연다. 허벅지·종아리·어깨의 앞뒤는 기록과 해부 보기의 표시 순서에 반영한다. 허벅지는 앞뒤에 따라 비교 시연도 달라진다. 통증 원인이나 개인별 운동 효과는 추론하지 않는다.

[2026년 12월 17일 전신 구현 결과](docs/whole-body-plan.md)에서 가장 최근의 집계 기준을 확인할 수 있다. [기존 수집 묶음](research/2026-12-16-whole-body/README.md)은 수집 당시 원자료다. 기존 78개와 [추가 모델 9쌍](knowledge/supplement.json)을 구분한다. [24개 검토표](docs/exercise-review.md)는 연결 변경과 보류 사유를 함께 기록한다. [근육 경로](knowledge/body-routes.json)에는 기준 뼈·화면 구간·겹치는 동작을, [검토 자료](knowledge/body-review.json)에는 별도 근거와 연결 결정을 남긴다. 전신 운동은 [빌드 도구](tools/build-body.cjs)로 변환하고 [검사](tools/check-routes.cjs)로 제외 조건과 순서 변경을 재확인한다.

[knowledge 폴더](knowledge/)의 JSON이 편집 원본이다. 부위와 동작을 분리해 같은 동작을 여러 부위에서 참조할 수 있다. 새 동작을 넣을 때는 [시연 모델](viewer.js)의 관절 동작도 구현하고 확인한다. 문헌을 추가해도 시안의 응답 규칙은 저절로 바뀌지 않는다.

프로젝트 루트에서 `node tools/build-knowledge.cjs`를 실행하면 연결과 출처 주소를 검사한 후 부위·동작·표시 순서와 설명을 [화면용 파일](assets/knowledge.js)로 내보낸다. 파일을 직접 여는 환경에서도 사용할 수 있도록 일반 스크립트로 감쌌다. 이 과정에 DB는 필요 없다. 현재 시안은 임상 근거를 검증하지 않은 `mock` 연결만 허용한다.

[비교 순서와 주변 근육](knowledge/exploration.json)은 부위별 두 번째 동작, 뒤쪽을 선택한 경우 및 특정 순간의 응답에 따른 예외, 해부 모델의 좌우 조각을 정의한다. [36개 연결 대조표](research/2026-12-14/motion-review.json)에서 동작별로 연구 번호와 비교 범위를 읽어 참고 자료에 표시한다. 직접 비교할 근거가 비어 있는 예시 3개는 공개 목록에서 제외한다. 새 비교 질문에는 동작의 참고 출처만 남기며, 질문 자체는 검증되지 않았다. 별도로 [운동 자료](knowledge/practice.json)에는 동작 29종의 단계 설명과 교육용 연결 34건을 저장한다. 36개 기존 대조 기록과 구분하며, 검토 공백으로 제외한 3개 연결은 재사용하지 않는다. 비교 경로와 교육용 연결 정보는 선택적 TSV 내보내기에 들어가지 않는다.

[65개 PubMed 검색 링크](data/SEARCH.md) · [부위 사전](knowledge/regions.json) · [해부 구조](knowledge/structures.json) · [모션과 동작 출처](knowledge/motions.json) · [부위별 모션](knowledge/region_motions.json) · [동작별 구조와 좌우 파일](knowledge/motion_structures.json) · [문헌](knowledge/papers.json) · [부위별 문헌](knowledge/paper_regions.json)

[동작에 따른 근육 표시](knowledge/movement_links.json)는 논문 18건을 19개 항목으로 나눴다. 뒤꿈치 들기는 발과 종아리·발목에 서로 다른 연구를 연결한다. 시연 선택지와 부위 주변 목록을 대조하면 15개 부위의 동작 조합 33개가 남는다. 손목 굽힘·폄, 아래팔 회전, 팔꿈치 굽힘·폄은 구체적인 순간을 골랐을 때 해당 방향의 설명을 먼저 보여 준다. 다른 느낌이나 불편도는 근육을 분류하는 데 사용하지 않는다. 선택한 부위와 동작이 맞지 않으면 주변 위치만 안내한다. 운동 목록과 순서는 답변에 따라 바꾸지 않는다.

머리·가슴·배·사타구니 자체는 [위치 설명용 자료](knowledge/exploration.json)의 `anatomy_only`에 따로 등록한다. 안전 안내에 해당하거나 잘 모르겠다고 답하면 중단한다. 연구실의 보류 문헌은 앱의 참고 링크와 운동에 연결하지 않는다. 원자료에 좌우 이름이 없는 늑간근은 위치를 추정했다는 문구를 붙인다.

근육별 연결을 고칠 때는 [근육 사전](knowledge/muscle_index.json)과 [연구 조건](knowledge/muscle_contexts.json)을 수정한다. `node tools/build-muscle-study.cjs`로 검색식·PMID·근육명과 3D 파일의 좌우를 대조하고 [로컬 연구실용 파일](research/2026-12-14-muscles/lab-data.js)을 갱신한다. 서지정보를 새로 조회하지 않고 저장된 검색 결과를 사용한다.

아래는 관계를 더 살펴보고 싶을 때만 쓰는 [SQLite CLI](https://www.sqlite.org/cli.html) 예시다. 개인 작업용 색인 조각과 이전 SQLite 표본은 저장소에서 제외했다. 최신 JSON으로 조회하려면 TSV로 내보낸 뒤 새 DB를 메모리에 만든다.

```sh
node tools/build-knowledge.cjs --tables
cd data
sqlite3 -header -column :memory: '.read build.sql' 'SELECT * FROM coverage ORDER BY phase, id'
sqlite3 -header -column :memory: '.read build.sql' "SELECT track, pubmed_query FROM search_queue WHERE id='shoulder'"
sqlite3 :memory: '.read build.sql' 'PRAGMA integrity_check' 'SELECT count(*) FROM edges'
```

현재 표본의 무결성 검사를 통과하면 마지막 줄에 475가 나온다. 이 수는 SQLite로 내보낸 부위·문헌·동작·출처 등의 관계를 합한 값이다. 연구실의 근육 사전과 연구 조건은 별도 JSON으로만 관리한다.

팔 옆으로 벌리기에서 원본의 어느 조각을 표시하는지 확인한다. 같은 근육의 여러 조각은 화면에서 한 번에 표시한다.

```sql
SELECT group_id, count(*) AS mesh_pairs, group_concat(right_file) AS right_files,
       group_concat(left_file) AS left_files
FROM motion_structure
WHERE motion='abduct' AND region='shoulder'
GROUP BY group_id;
```

어깨 관련 문헌에서 제외·보류 이유를 확인한다.

```sql
SELECT p.pmid, p.study_group, p.population, p.boundary, p.review_state
FROM paper_region AS pr JOIN paper AS p USING (pmid)
WHERE pr.region = 'shoulder'
ORDER BY p.study_group, p.pmid;
```

어떤 부위들이 같은 모션을 쓰는지 확인한다. 의자에서 일어서기를 수정하면 허리·골반·허벅지·무릎 네 경로를 재검증한다.

```sql
SELECT r.label, rm.role, m.label
FROM region_motion AS rm JOIN region AS r ON rm.region = r.id
JOIN motion AS m ON m.id = rm.motion
WHERE rm.motion = 'rise';
```

| 관계 이름 | 읽는 방법 | 금지하는 추론 |
|---|---|---|
| illustrates | 동작 설명에 보여 주는 근육과 구조 | 불편감의 원인, 해당 조각의 활성도 |
| near | 해당 영역 주변 구조 후보 | 이 근육이 아프다 |
| indexed_for | 문헌을 이 부위로 색인함 | 이 부위의 모든 동작을 지지한다 |
| observe / example | 그 부위에서 보여 주는 모션 시안 | 이 운동을 해야 회복된다 |
| illustration_reference | 모션을 묘사할 때 본 참고 자료 | 동작의 개인별 안전성과 효과가 입증됐다 |
| reported_in_group | 같은 시험이나 문헌고찰 계열 | 동일한 표본을 중복 합산 |

현재 구조는 문헌별 한 줄 요약을 저장한다. 다음 버전은 문헌에서 주장 하나씩을 분리하고, 그 문장이 어떤 동작·대상·화면을 어느 조건에서 뒷받침하거나 제한하는지를 기록한다. 이때부터 검토를 통과한 주장에만 supports, limits 관계를 부여한다. 개인 세션은 항상 연구 그래프 밖에 둔다.

### 언제 별도 그래프 DB를 시험할까

자료가 커졌다는 이유만으로 전환하지 않는다. 먼저 다음 세 질문을 SQL로 답해 본다.

- 한 논문이 철회되면 연결된 주장·콘텐츠·모션 중 어떤 화면을 내려야 하는가?
- 동일한 동작이라도 대상과 비교군이 바뀌면 어떤 문헌이 지지하고 어떤 문헌이 제한하는가?
- 목과 어깨에서 함께 쓰는 구조·동작 중 독립 연구가 없거나 근거 검토가 만료된 것은 무엇인가?

이런 다단계 탐색을 매주 반복하고 SQL 수정·검토 부담이 커지면 [Neo4j의 노드·관계 모델](https://neo4j.com/docs/getting-started/data-modeling/)에 동일한 표본을 복제해 비교한다. 질문 10개에 대한 정답 일치, 미승인 연결 노출 0건, 질의 작성·변경 시간, 가져오기·복구와 운영 비용을 측정한다. 결과가 정확하고 검토 시간을 의미 있게 줄일 때만 연구용으로 채택한다. 공개 화면의 운동 분기는 버전이 고정된 승인 자료를 계속 사용한다.

## 5. 공개 전 통과 조건

1. 위치는 앞·뒤·좌우의 가상 클릭을 검사한다. 표시가 애매하면 재지정할 수 있어야 한다. 3D 표면은 개인별 해부학적 차이를 표현하지 못한다.
2. 각 부위에서 응급·일반 상담·중단·불확실 경로를 독립적으로 검토한다. 공통 문구 하나로 모든 부위가 안전하다고 간주하지 않는다.
3. 모션 하나마다 원본 이용 권리, 시작·끝 자세, 관절 방향, 지지점과 카메라 시점, 중단 안내, 승인자와 버전을 확인한다. 시연을 보았다는 사실만으로 운동을 했다고 기록하지 않는다.
4. 연구를 직접 적용할 수 없거나 근거가 상충하면 임상 효과 문구를 보류한다. 자료가 없는 부위는 기록 전용으로 유지한다. 현재 모든 모션 연결은 mock이고 임상 승인 건수는 0이다.
5. 새 동작이나 질문에 필요한 근거가 빠져 있거나 지침 개정, 정정, 철회 소식이 있을 때 영향을 받는 검색식과 연결을 다시 검토한다.
