# 전신 시안의 출처와 사용 범위

[3D 동작 73종의 구현과 부위별 연구 15편](docs/body-learning.md) · [동작별 비교 기준](knowledge/body-scenes.json) · [근육별 길이 변화와 임상 연구](knowledge/body-learning.json)

[기획서](PLAN.md) · [연구 자료 수집](RESEARCH.md) · [전신 해부 모델](anatomy.html) · [기록·공유 시안](share.html)

[근육별 PubMed 수집 기록](research/2026-12-14-muscles/README.md) · [동작과 기능에 관한 초록 48건](research/2026-12-14-muscles/studies.md) · [연구용 3D 모델](muscle-lab.html)

## 전신 해부 모델

[anatomy.html](anatomy.html)을 최신 Chrome에서 열면 네트워크나 별도 서버 없이 볼 수 있다. 아래 변환 도구로 생성한 편집용 `assets/anatomy.glb`는 약 74 MB다. 3D 편집 도구에서 열면 뼈·근육·추간판·연골·힘줄·기타 지지 구조·치아가 각각 그룹으로 나뉜다. 아직 관절 제어나 애니메이션이 없다.

- 모델을 누르거나 한국어·영문·식별자로 검색한다. 선택한 조각은 청록색이다. 가려진 부분도 위치를 알 수 있도록 반투명하게 겹쳐 보인다. ‘단독 보기’로 실제 모양을 확인할 수 있다.
- ‘근육’과 ‘뼈’는 해당 층만 표시한다. 나머지 구조는 ‘전체’에서 확인한다. ‘숨기기’로 앞쪽 조각을 벗겨 낸 뒤 안쪽을 누른다. 검색은 모든 층을 대상으로 하며 숨긴 구조도 다시 선택할 수 있다.
- 드래그로 돌리고 휠로 확대한다. Shift를 누른 채 끌면 화면을 옮긴다. 터치에서는 두 손가락으로 확대·이동한다. 키보드는 모델에 초점을 맞춘 뒤 방향키와 +, −, Home을 쓴다.

### 원본과 변환

[BodyParts3D, © The Database Center for Life Science](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). [배포기관 조건](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [2026년 11월 26일 안내](https://dbarchive.biosciencedbc.jp/update_histories/180). 원자료를 추출·재분류하고 단위와 축을 바꿨다. 색과 한글 표시명을 추가하고 웹용 좌표와 법선을 압축했다. 원저작자의 검수나 추천을 받은 제품이 아니다.

2026년 12월 13일에 [IS-A 4.0 OBJ](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip), [명칭표](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_parts_list_e.txt), [포함 관계](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_inclusion_relation_list.txt), [조각 대응표](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_element_parts.txt)를 사용했다. 압축을 푼 OBJ 폴더와 세 표를 한 디렉터리에 둔 뒤 프로젝트에서 다음 명령으로 다시 만든다. 경로는 실제 자료 디렉터리로 바꾼다. LATEST 배포 파일은 바뀔 수 있다.

```sh
node tools/build-anatomy.cjs ./bodyparts3d
```

- [변환 도구](tools/build-anatomy.cjs)는 FMA 개념, BP 표현, FJ 개별 파일을 연결한다. 모든 정점은 원본 밀리미터 좌표 (x, y, z)를 (x, z, −y)로 바꾼 후 1,000으로 나눠 미터로 저장한다. 정면을 볼 때 모델의 오른쪽은 화면 왼쪽이다. 개별 조각마다 다른 배율을 적용하지 않았다.
- 원본 716개에서 목뿔뼈 중복 1개와 같은 개념·거의 같은 위치에 겹친 골반 주변 조각 8개를 제외했다. 제외한 FJ 번호는 대응하는 GLB 노드의 alternate 속성에 보관했다. 겹친 조각의 경계 상자 차이는 각 좌표에서 0.34 mm 미만이었다. 겹침 판정은 검수 대상이다.
- 707개 조각에 뼈 205개, 근육 419개, 추간판 23개, 갈비연골 14개, 힘줄 등 8개, 지지 구조 10개, 치아 28개가 있다. 이 숫자는 파일 단위다. 서로 다른 FMA 개념은 683개다. 선택 상태는 FJ 번호로 구별한다.
- [한글명과 검색어](anatomy-labels.js)는 탐색용 초안이다. 짧은엄지굽힘근 FJ1469·FJ1469M과 중간인두수축근 FJ2742·FJ2754는 명칭과 가로 위치가 어긋났다. 빗모뿔근 FJ2780·FJ2798은 중앙선을 가로질러 위치만으로 판단하기 어렵다. 이 6개는 제목에서 좌우를 유보하고 원문을 따로 표시한다.
- 요방형근·다열근·광배근·복직근을 IS-A와 PART-OF 영문 명칭표에서 각각의 이름으로 확인하지 못했다. 얼굴, 손발, 몸통의 빈 부분이나 단순화된 연결은 원자료의 범위와 모델링 상태를 검토해야 한다. 다른 근육으로 대체해 표시하지 않았다.

### 변환과 조작 확인

편집용 파일과 웹용 모델에서 3,090,896개 삼각형의 정점 연결을 대조했다. 웹 압축 후 좌표별 최대 차이는 약 0.005 mm였다. 이 차이는 원자료의 해부학적 정확도와 별개다. Chrome에서 정면의 양쪽 대흉근과 오른쪽 무릎뼈, 후면의 오른쪽 대둔근을 선택했다. 검색, 회전, 단독 보기, 숨김과 복원, GLB 저장, 320~1,160px 너비의 가로 넘침도 확인했다. 실물 휴대폰의 사용성, 그래픽 성능과 메모리 한계는 미확인이다.

## 기록·공유 시안 실행

프로젝트의 파일과 assets 폴더를 같은 위치에 유지하고 share.html을 WebGL을 지원하는 최신 브라우저에서 연다. 별도 서버·설치가 필요 없다. 3D를 띄우지 못하면 평면 인체 그림과 단계 설명을 사용한다. 기본 기록은 탭 메모리에 둔다. 결과 화면에서 ‘이 기기에 저장’를 열고 저장한 경우에만 표시 중인 항목과 저장 시각을 기기에 남긴다. 저장한 기록에서 개별 또는 전체 삭제가 가능하다. [브라우저 저장 특성](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)상 파일로 직접 연 페이지는 저장이 제한되거나 파일 이동 후 이전 기록을 읽지 못할 수 있다. 공용 기기에서는 저장을 피한다. 기기 공유가 지원되지 않으면 복사나 인쇄를 이용한다. 인쇄할 때 로컬 경로를 남기지 않으려면 브라우저의 머리글·바닥글 옵션을 끈다.

- 처음에는 피부로 덮인 전신의 정면이다. ‘뒤’로 전환하거나 드래그로 돌릴 수 있다. 확대 후 드래그는 화면을 옮긴다. 기본 시점으로 복원하려면 크기 조절 아래 버튼을 누른다.
- 키보드로 모델에 초점을 맞추고 방향키로 조준한다. Shift와 방향키는 미세 이동, Enter는 표시다. 위치 확인 단계에서는 다시 누를 수 있다.
- 시연 중에는 장면을 회전하고 멈추거나 재생 속도와 시점을 바꿀 수 있다. 동작 줄이기가 켜져 있으면 멈춘 상태로 연다. 시안을 검토할 때는 실제 운동 대신 가상 사례로 답한다.
- 이 시안은 상용 서비스나 의료용 프로그램으로 배포한 상태가 아니다. 실사용 전에는 위치 경계·안전 안내·동작을 검토해야 한다.

### 출처와 기록 관리

로그인이나 피드백 수집 기능은 없다. 공개 주소에서 방문 및 성능, 기록 시작과 결과 도달, 자일 링크 클릭 횟수를 집계한다. 선택 부위, 답변, 메모는 집계에서 제외한다. 참고 자료나 자일 소개 링크를 누르면 해당 사이트가 새 탭에서 열린다. 자일 링크는 첫 화면과 동작에 답한 뒤 일반 결과에서 표시하고 인쇄와 공유 메모에서 제외한다. 링크에는 입력한 위치나 답변을 넣지 않는다.

[동작별 참고 자료](knowledge/motions.json)의 URL과 시연에서 달라진 부분을 ‘참고 자료와 한계’에 표시한다. 자료를 고친 뒤 프로젝트 루트에서 `node tools/build-knowledge.cjs`를 실행하면 화면용 파일이 갱신된다. 시연 방향의 출처와 개인별 효과에 관한 연구를 구별한다. 어깨 비교 화면에서는 개별 검사에 관한 문헌고찰, 해부 보기에서는 해당 문헌과 팔 벌리기에 참여하는 근육에 관한 자료를 열 수 있다.

## 기록·공유 시안의 3D 자산

- [Google GNM Body 4.0 Preview](https://google.github.io/GNM/body/) · Copyright 2026 Google LLC · [Apache 2.0](assets/GNM-LICENSE.txt) · 2026-12-27. 전신 시연에는 [공식 데이터](https://google.github.io/GNM/body/assets/model/gnm_body_data.js?v=4.0)를 고정 체형으로 변환한 assets/gnm-motion.js를 사용한다. 정점 위치와 손가락 관절을 기존 제어 좌표에 맞추고, 회전 보조 구간과 가중치를 변환하고, 화면에서 의상·색·표시를 추가했다. [구현과 검수](docs/gnm-review.md) · [수정 고지](assets/MODEL-CREDITS.txt)
- 교체 전 모델과 현재 애니메이션 제어 뼈의 출처는 [Innerscene, Human base mesh with editable 53-bone rig](https://www.innerscene.com/tools/library/3d-parts/human-base-mesh-with-editable-53-bone-rig-8e7c8ab1) · MakeHuman/MPFB 기반 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · 2026-12-13 확인. 인체 표면과 관절 가중치를 사용했다. 겹치는 좌표를 합치고 좌표와 가중치를 압축하고 관절의 기준 위치를 다시 계산해 assets/model.js에 저장했다. 색상과 의자, 움직임은 직접 정의했다.
- Three.js 0.183.2의 필요한 부분을 번들로 포함했다. [라이선스 고지](assets/THREE-LICENSE.txt) · [표면 선택](https://threejs.org/docs/pages/Raycaster.html) · [관절 변형](https://threejs.org/docs/pages/SkinnedMesh.html).
- [BodyParts3D IS-A 명칭표](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_parts_list_e.txt)에서 일부 구조의 영문명과 식별자를 추출해 [부위 관계표](knowledge/structures.json)에 연결했다. BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). [배포기관 조건](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). 연결은 기획 단계의 인접 후보이며 정점과 구조의 정합 검증은 남아 있다. share.html은 피부와 어깨 주변 구조 일부를 표시한다. 전체 구조는 anatomy.html에서 탐색한다.

### 피부와 부위별 내부 구조 연결

- IS-A 원본 피부는 FMA7163 · BP9115 · FJ2810이다. 피부와 내부 구조의 축과 단위를 동일하게 맞췄다. 반바지를 모델링하고 옷 안쪽의 표면을 정리했다. 선택 영역은 피부 위치를 기준으로 정한 시안이며 의학적 경계가 아니다.
- 편집용 GLB가 있는 상태에서 프로젝트 루트에서 `node tools/build-surface.cjs ./bodyparts3d/FJ2810.obj`를 실행한다. OBJ 경로는 준비한 자료에 맞춘다. [조각 대응표](knowledge/motion_structures.json)의 양쪽 파일을 확인하고 피부와 내부 구조를 각각 압축한 뒤 파일 목록을 assets/surface-data.js에 쓴다. 별도 전신 해부 화면의 모델 파일 14개는 기록 화면에서 읽지 않는다.
- [추가 근육과 좌우 파일](knowledge/exploration.json)은 정적 GLB의 조각을 사용한다. `node tools/build-surface.cjs --details`로 기존 피부를 유지하고 내부 구조를 다시 만든다. [등](https://www.ncbi.nlm.nih.gov/sites/books/NBK537074/), [아래팔](https://www.ncbi.nlm.nih.gov/books/NBK536975/), [허벅지 뒤쪽](https://www.ncbi.nlm.nih.gov/sites/books/NBK554598/), [발](https://www.ncbi.nlm.nih.gov/sites/books/NBK539705/)의 해부학 자료와 모델상의 위치를 참고한다. 부위별로 보이는 근육은 주변 구조의 예시다.
- 어깨를 고른 후 ‘팔 옆으로 벌리기’의 초기 목록에 넣은 네 근육은 [팔 벌리기 해부학 자료](https://www.ncbi.nlm.nih.gov/books/NBK537148/)를 참고했다. 삼각근과 승모근은 여러 조각을 함께 칠한다. 근육별 역할을 간단히 설명하며, 조각별 활성도나 증상의 원인을 알 수 없다. [어깨 신체검사 체계적 문헌고찰](https://pubmed.ncbi.nlm.nih.gov/28122541/)은 개별 검사의 한계를 보고한다.
- 원본 피부를 직접 구부린 시험에서는 겨드랑이 표면이 늘어졌다. 정적 피부와 해부 화면은 같은 모델을 쓰고 동작은 화면에 ‘시연 모델’이라고 표시한 별도 관절 모델을 쓴다. 시연에서도 불편한 쪽의 넓은 부위를 표시한다.

## 동작과 안전 안내

[동작 29종의 참고 자료와 차이](knowledge/motions.json)에서 원자료를 확인할 수 있다. 관절 회전은 시각화 목적의 근사치다. 실제 움직임을 촬영해 측정하지 않았고 근육 활성·관절 가동 각도·통증 발생 조직을 계산하지 않는다. 원자료의 대상이나 보조 자세가 다를 수 있어 각도와 반복 횟수를 운동 목표로 제시하지 않는다.

- [Leeds의 아래팔 회전](https://www.leedsth.nhs.uk/patients/resources/elbow-exercises/)과 [손목 굽힘·폄](https://www.leedsth.nhs.uk/patients/resources/wrist-exercises/)을 구분했다. [North Tees 의자 운동](https://www.nth.nhs.uk/resources/chair-exercises/)에서 양쪽 뒤꿈치 들기와 한 발을 앞뒤로 미는 움직임을 참고했다. 시연에서는 미끄럼판을 생략했다. 비교 질문의 순서, 반복 수와 효과에 관한 근거로 사용하지 않는다.
- 어깨는 [Royal Devon 팔 벌리기 8쪽](https://www.royaldevon.nhs.uk/media/hy4ei2og/1st-time-shoulder-dislocation-rd-e-25-826-001.pdf#page=8)의 움직임 방향, [AAOS 가슴 앞 스트레칭](https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/)과 [NHS 측면 들기 7쪽](https://northcheshireandmersey.nhs.uk/media/3aaixkhv/shoulder-strengthening-exercises-patient-advice-sheet.pdf#page=7)의 예를 참고했다. 탈구 후 자료의 적용 대상이나 횟수는 가져오지 않았다. 스트레칭에서는 반대 손의 보조를 생략했다. 아령의 무게와 운동량을 제안하지 않는다.
- [NHS 앉아서 하는 운동](https://www.nhs.uk/live-well/exercise/sitting-exercises/)과 [근력 운동](https://www.nhs.uk/live-well/exercise/strength-exercises/), [Leeds 어깨 운동](https://www.leedsth.nhs.uk/patients/resources/shoulder-exercises/), [Frimley 팔꿈치·손목·손](https://www.fhft.nhs.uk/patients-and-visitors/patient-information-library/elbow-wrist-and-hand), [Royal Devon 의자 운동](https://www.royaldevon.nhs.uk/media/bsoft31p/seated-exercise-programme-rd-e-20-079-002.pdf), [CUH 허리 움직임](https://www.cuh.nhs.uk/patient-information/back-mobility-exercises/)을 참고했다.
- 허리와 전신 공통 주의사항은 [NHS 허리 통증](https://www.nhs.uk/conditions/back-pain/), [관절 통증](https://www.nhs.uk/symptoms/joint-pain/), [가슴 통증](https://www.nhs.uk/symptoms/chest-pain/), [뇌졸중 신호](https://www.nhs.uk/conditions/stroke/symptoms/), [심부정맥혈전증](https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/), [NICE 척수 압박 지침](https://www.nice.org.uk/guidance/ng234/chapter/Recommendations)과 [소방청 119 안내](https://www.nfa.go.kr/nfa/safetyinfo/emergencyservice/119emergencydeclaration/)를 참고했다. 한국어·국내 의료 이용 상황에 맞춘 검토와 부위별 예외 확인 전이다.

### 손목 상세 자료의 사용 범위

[손목 자료와 출처](knowledge/wrist.json)의 안전 문구는 [NHS의 손목 통증 안내](https://www.nhs.uk/symptoms/hand-pain/wrist-pain/), [NHS inform의 찜질 주의사항](https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/arm-shoulder-and-hand-problems-and-conditions/wrist-hand-finger-and-thumb-problems), [Mayo Clinic의 새끼손가락 쪽 통증 설명](https://www.mayoclinic.org/diseases-conditions/ulnar-wrist-pain/symptoms-causes/syc-20355510)을 참고했다. 한국의 긴급 연락처를 사용하고 판단하기 어려우면 운동을 열지 않는다.

- [NHS inform의 손목·손·손가락 운동 안내](https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/arm-shoulder-and-hand-problems-and-conditions/exercises-for-wrist-hand-and-finger-problems)에서 새 움직임을 시작할 때의 예시인 2~3회를 참고했다. 시안은 통증이 없는 범위의 가벼운 움직임만 제안한다. [케임브리지대병원의 손가락 운동 안내](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/)를 참고해 손가락 벌리기와 모으기도 추가했다. 시연에서는 엄지를 쉬게 두고 작은 범위에서 움직인다. 개인별 적정 횟수나 불편한 위치에 대한 치료 효과는 확인하지 않았다.
- [케임브리지대병원 손목 동작](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-wrist-exercises/)에서 움직임 방향을 참고했다. [스트레칭 자료](https://www.dynamichealth.nhs.uk/help-and-advice/wrist-hand-and-thumb-pain/)의 손 보조와 외부 하중은 생략했다. [등척성 운동](https://www.cuh.nhs.uk/patient-information/hand-therapy-isometric-wrist-exercises/)은 원리만 다룬다. 횟수와 유지 시간은 개인별로 권하지 않는다.
- [해부학 표](https://anatomy.ttuhscep.edu/schemes/forearm_tables.html)와 [관절 움직임 설명](https://anatomy.ttuhscep.edu/modules/upper_limb_module/upper_limb_13.html)은 근육 경로와 기능을 설명하는 용도다. [촉진의 일치도 연구](https://pubmed.ncbi.nlm.nih.gov/28098584/)와 [팔꿈치 안쪽 신경 안내](https://www.nth.nhs.uk/resources/hand-therapy-cubital-tunnel-syndrome/)를 고려해 강한 압박이나 자극점 탐색을 지시하지 않는다.
- [생활 상황과 추가 질문](knowledge/wrist-contexts.json)에 연결한 [조사표](research/2026-12-16-wrist-links/README.md)의 움직임 연구에서 출처를 추출한다. [손에 힘을 줄 때 손목폄근의 역할](https://pubmed.ncbi.nlm.nih.gov/34024262/), [자쪽 두 근육의 안정화 작용](https://pubmed.ncbi.nlm.nih.gov/37125755/), [받침 위치에 따른 어깨와 손목의 차이](https://pubmed.ncbi.nlm.nih.gov/24054504/)는 동작 설명에 쓴다. 각각의 생활 상황과 운동을 연결한 순서는 임상시험에서 비교한 결과가 아니다.
- [East Kent NHS 손가락 운동](https://leaflets.ekhuft.nhs.uk/tendon-glide-exercises/html/)에서 손목을 곧게 두고 손가락 관절을 굽히는 자세를 참고했다. 화면에서는 물건을 들지 않고 네 손가락을 조금만 굽혔다 펴는 동작으로 단순화했다. 손가락 관절별 움직임과 근육의 길이를 실측하지 않았다.
- [가공 도구](tools/build-wrist.cjs)는 BodyParts3D의 왼팔 피부와 뼈, 근육을 추출한다. 오른쪽은 좌우 반전한 모델이다. 손목 굽힘·폄과 기울임은 손목 부근의 정점에 회전량을 나누어 적용한다. 위에는 피부 모델을, 아래에는 같은 동작과 관련된 근육과 뼈를 표시한다. 손가락 벌리기는 피부 모델로만 시연한다. 색상은 참고 범위이며 개인의 실제 근육 변형이나 긴장도를 측정하지 않는다.

### 추가 시연과 비교 조건

두 번째 비교 동작을 바꿀 수 있는 10개 부위에 아래 다섯 동작을 추가했다. 출처의 대상과 자세가 다른 경우가 있어 시연은 방향을 이해하는 데만 사용한다.

| 추가 시연 | 적용 부위 | 참고한 동작과 차이 |
|---|---|---|
| [앉아서 어깨 바깥 돌리기](docs/shoulder-rotation.png) | 어깨·위팔 | [CUH 어깨 가동 운동](https://www.cuh.nhs.uk/patient-information/shoulder-range-of-movement-exercises-active/)의 회전 방향. 팔꿈치를 몸에 붙이는 정도는 근사치다. |
| 손가락 사이 벌리기 | 손 | [Royal Berkshire 손가락 운동](https://www.royalberkshire.nhs.uk/media/r3umes1s/finger-exercises_mar26.pdf#page=1)의 벌림과 모음. 받침 없이 보여 준다. |
| 앉아서 몸통 옆으로 기울이기 | 등·허리 | [Royal Marsden 옆으로 기울이기](https://patientinfolibrary.royalmarsden.nhs.uk/sites/default/files/documents/RS-1116-04.pdf#page=4)에서 의자 옆으로 손이 내려가는 방향을 참고했다. |
| 앉아서 발목으로 원 그리기 | 종아리·정강이, 발목, 발 | [East Lancashire 의자 운동](https://elht.nhs.uk/application/files/2516/9020/9500/Ankle_OA_-_Patient__Information_and_Exercises_-_v_1_5.2020_1.pdf#page=6)의 한 방향만 표현한다. |
| 누워서 한쪽 무릎 옆으로 열기 | 골반·엉덩이, 허벅지 | [RNOH 수술 후 교육 자료](https://www.rnoh.nhs.uk/patients-and-visitors/patient-information-guides/total-hip-replacement-exercise-pack)에서 무릎이 움직이는 방향을 참고했다. 손 위치와 호흡은 생략했다. |

[근육 사전](knowledge/muscle_index.json)에서 78개 근육의 191개 조각을 골랐다. 기록 앱에서 추가 9쌍과 합쳐 87개 근육을 표시한다. [동작별 문헌](knowledge/movement_links.json)과 [구간별 정보](knowledge/body-routes.json)는 관찰 방향과 해부학적 위치의 참고 자료다. 머리·가슴·배와 사타구니 중앙에서는 운동으로 바로 넘어가지 않는다.

## 추가 모델과 구간 표시

2026년 12월 17일 로컬 버전 · [모델 고지 전문](assets/MODEL-CREDITS.txt) · [선택한 원본과 SHA-256](knowledge/supplement.json) · [오른쪽](docs/models-right.jpg) · [왼쪽](docs/models-left.jpg)

1. [Écorché 고정본](https://github.com/Charleeh/ecorche/tree/320805e06aee51e2e6f6b22533eb2a59d43f2d4d)에서 광배근·요방형근·요추 다열근·교근·측두근·복직근·내복사근·복횡근을 양쪽에서 선택했다. 교근은 각 측의 얕은 부분과 깊은 부분의 삼각형을 한 조각으로 묶었다. [오른쪽 추가 5개](docs/models-extra-right.jpg)와 [왼쪽 추가 5개](docs/models-extra-left.jpg)를 네 방향에서 확인했다. [원본 저자와 수정 이력](https://github.com/Charleeh/ecorche/blob/320805e06aee51e2e6f6b22533eb2a59d43f2d4d/ATTRIBUTION.md)에 BodyParts3D, Gauthier Kervyn의 Z-Anatomy, Johan Bellander의 BodyExplorer 변환, Charleeh의 Écorché가 명시되어 있다. 원본에 좌우 대칭 처리, 단순화와 표면 조정이 포함된다.
2. 같은 FMA ID를 가진 골반뼈·위팔뼈·갈비뼈·허리뼈 33개의 경계 상자 중심을 맞췄다. 변환은 미터 단위 XYZ에 약 (−0.00000245, −0.078125, +0.079319)를 더한다. 최대 중심 오차는 0.124 mm 미만이다. 정점, 근육층, 실제 부착면의 해부학적 검증은 별개다.
3. 기존 BodyParts3D FJ1509와 FJ1509M에서 연결 요소를 구분했다. 큰 네 덩어리 중 엄지 방향에 있고 첫째·둘째 손허리뼈 중심에 가까운 조각을 선택했다. 오른쪽 633개, 왼쪽 629개 정점이다. 원본의 모든 작은 섬이 포함되지는 않는다.
4. 색상은 앱에서 지정한다. 정점과 법선, 삼각형을 변환하고 압축했다. 새 모델 파일은 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 표시했다. BodyParts3D 원본의 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 고지도 보존한다. 공개 재배포 전 앱과 파생 이미지에 대한 적용 범위를 별도 검토한다.
5. 준비한 기본 GLB가 assets/anatomy.glb에 있을 때 프로젝트 루트에서 아래 명령으로 재현한다. 정적 앱 패키지는 이미 압축된 파일을 사용한다.

~~~sh
curl --fail --location https://raw.githubusercontent.com/Charleeh/ecorche/320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model/ecorche.glb --output .package.ecorche.glb
node tools/build-supplement.cjs .package.ecorche.glb
node tools/build-knowledge.cjs
node tools/build-body.cjs
~~~

[모델 검사](tools/check-models.cjs)는 25개 근육 양쪽에서 시작·끝에 대응하는 뼈의 표면점을 찾아 구간을 표시할 방향을 계산한다. 기시·정지 부위를 직접 분할한 자료는 없다. [OpenStax의 머리·목·등](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back), [배와 흉곽](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax), [어깨와 팔](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs), [골반과 다리](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs)는 부위별 참고 자료다. 모든 부착 지점이 개별 대조나 전문가 감수를 마쳤다는 의미는 없다.

[24개 근육 검토표](docs/exercise-review.md)에 운동 동작과 관찰용 자료, 연결을 유보한 항목과 제한점을 적었다. 사타구니에서 [Berkshire Healthcare의 모으는 자세](https://www.berkshirehealthcare.nhs.uk/advice/groin-strain)와 [CUH의 고관절 스트레칭](https://www.cuh.nhs.uk/patient-information/stretches-for-the-hip/)을 참고했다. 자세와 받침은 화면에 맞춰 단순화했다. [NHS 골반 통증](https://www.nhs.uk/symptoms/pelvic-pain/)과 [고환 통증](https://www.nhs.uk/symptoms/testicle-pain/)을 참고해 위험 신호가 있거나 판단하기 어려우면 진행을 중단하도록 했다.

## 정적 앱 묶음

프로젝트 루트에서 `sh tools/package-preview.sh`를 실행하면 `move-note.zip`을 만든다. 이 작업에 Node.js와 zip이 필요하다. 압축을 풀고 index.html을 직접 열거나 폴더 전체를 정적 호스팅에 올려 확인할 수 있다. 연구 자료, 편집용 GLB 파일과 다운로드 버튼은 이 묶음에서 제외한다. 기기 공유와 복사 권한은 브라우저 환경에 따라 다르다.

[모델 압축 도구](tools/pack-meshes.cjs)는 인접한 정점과 삼각형 인덱스의 차를 저장하고 gzip으로 압축한다. [브라우저 로더](mesh-loader.js)는 DecompressionStream을 사용한다. 모델을 분할하기 전후로 피부와 내부 구조 92개, 별도 전신 해부 모델 707개의 좌표·법선·삼각형 인덱스가 모두 일치했다. 피부와 관절 모델의 해부학적 차이는 그대로 남아 있다.

## 이전 정적 앱 배포본 확인 기록

- [CUH 허리 움직임 안내](https://www.cuh.nhs.uk/patient-information/back-mobility-exercises/)의 무릎 안기, 좌우 움직이기, 브리지, 골반 기울이기를 별도 시연 모델에 적용했다. 바닥의 높이, 발 위치, 어깨 위치를 기준으로 고관절과 무릎의 방향을 계산한다. 원본 그림을 복제하지 않았으며 개별 운동의 범위나 효과는 검증하지 않았다.
- [회귀 검사](tools/check-app.py)에서 대표 좌표 22개, 중단, 기록에서 뺀 값의 비저장, 재확인과 삭제, 동작 29종의 다섯 시점, 3D를 사용할 수 없는 화면의 기록을 확인했다. 이미지 저장과 인쇄 미리보기, 복사 항목과 자세 필터도 확인했다.
- 로컬 정적 서버에서 사용자가 오프라인 저장을 선택한 상황을 시험했다. 캐시에 들어간 앱 파일 42개를 확인하고 서버와 브라우저 네트워크를 차단한 상태에서 다시 열어 위치·동작·주변 근육과 전신 해부 화면을 확인했다. 실제 스마트폰 설치와 외부 전송은 시험하지 않았다. [실행 안내](README.md)

## 2026-12-14 이전 시안 확인 기록

- Chromium에서 19개 부위의 대표 좌표와 앞뒤 구분을 포함한 22개 경로를 확인했다. 머리·가슴·배·사타구니는 위치만 기록한다. 15개 부위에서 주의사항 중단, 두 동작 비교, 근육 전환, 결과 항목 제외와 복원을 확인했다.
- 압축을 푼 파일에서 시연 20종의 시간 위치를 각각 다섯 곳으로 바꿨다. 390 × 844 화면에서 허벅지 뒤쪽 선택, 발 밀고 당기기, 재확인, 악화 안내를 확인했다. 1,280 × 840 화면에서 무릎과 허리의 응답 분기, 어깨 시연과 저장 항목 제외를 확인했다.
- 확인 범위는 버튼 동작, 기록 내용과 화면 표시다. 실제 휴대폰에서의 성능과 동작의 임상적 적합성, 의료진 검수는 남아 있다.

## 2026-12-13 확인 기록

- 첫 화면의 HTML·CSS·스크립트·모델 파일 합계는 14,012,730바이트에서 2,740,976바이트로 줄었다. 웹 서버에서 별도로 압축하기 전 파일 크기다. 위치만 기록하는 경로에서는 시연 모델과 내부 구조를 요청하지 않았다.
- 데스크톱 Chrome에서 390 × 844 화면, 다운로드 10 Mbps, 지연 50 ms로 설정하고 캐시와 HTTP 전송 압축을 끈 로컬 서버에서 전후 세 번씩 번갈아 측정했다. 페이지 진입부터 피부 메시를 처음 그린 다음 프레임까지의 중앙값은 11.53초에서 2.41초로 줄었다. 실제 휴대폰이나 공개 호스팅의 성능은 별도로 확인해야 한다.
- 압축을 푼 시안을 파일로 직접 열고 로컬 정적 서버에서도 실행했다. 19개 부위의 동작 연결과 17개 시연의 동작 탐색, 주의사항에서 중단하는 경로, 모델 요청 중 이전 화면으로 돌아간 뒤 재시도하는 경우를 확인했다. 390px와 1,280px 화면에서 선택 위치와 저장 문구를 대조했다. 공유 기능은 외부로 보내지 않고 테스트용 함수로 확인했다.

- 허벅지·종아리·어깨의 양쪽 앞뒤와 배·사타구니 가운데 및 좌우까지 대표 좌표 22곳을 대조했다. 허벅지는 피부와 반바지에서 각각 확인했다. 앞뒤를 바꾼 결과가 동작 확인, 저장과 공유에 반영되는지 확인했다. 양쪽 어깨의 동작 비교, 불편한 순간 질문, 네 근육 전환, 운동 경험 유무와 재확인, 중단 경로를 Chrome에서 시험했다. 저장 전 브라우저 기록이 비어 있는지 확인하고 선택 저장, 새로고침 뒤 읽기, 건별 삭제를 확인했다. 복사·공유는 실제 발송 없이 테스트 함수로 내용을 비교했다.

### 앞선 시안의 확인 범위

- Chrome의 데스크톱 환경에서 18곳의 대표 좌표를 클릭해 부위 이름을 확인했다. 양팔의 일부 경계는 조정한 뒤 다시 시험했다. 정확도 평가용 표본이 아니다.
- 동작이 있는 15개 부위는 ‘시연만 봤어요’로 진행했을 때 재확인이 들어가지 않았다. 허리 경로에서는 불확실 응답에 따른 중단, 운동 경험이 있는 경로의 재확인, 선택 항목 제외도 확인했다.
- 너비 320·390·800·1080px의 브라우저 화면으로 시험했다. 실물 휴대폰에서 터치 오차, 속도, 기기 공유를 확인하는 단계는 남아 있다. 복사와 기기 공유는 실제 외부 발송 없이 테스트용 수신 함수로 전달되는 문자열을 비교했다.
- 문헌 표본은 기획 검토용이다. 일부 병원은 자동 접근 시 403을 반환했다. Leeds와 Frimley의 안내는 공개 검색 자료에서 확인했다. 접근할 수 없다면 [Worcestershire 상지 자료 9쪽](https://www.worcsacute.nhs.uk/documents/documents/patient-information-leaflets-a-z/self-directed-rehabilitation-and-information-pack/?layout=file#page=9)에도 팔꿈치·손목·손가락 자세의 참고 예시가 있다.

## 손목 자세와 힘의 방향

[검토 기록](research/2026-12-17-wrist/README.md)에 기존 80건의 판정, 18건의 세부 근거, 고유 영상 13개의 표본 시점, 세 질문에 대한 보충 검색을 정리했다. [상황 연결표](knowledge/wrist-observation.json)의 문헌 번호가 동작 설명으로 분류됐는지 빌드에서 확인한다. 연구용 원본 영상과 초록은 배포 파일에 포함하지 않는다.

- [Cambridge University Hospitals](https://www.cuh.nhs.uk/patient-information/hand-therapy-isometric-wrist-exercises/)의 폄 저항 예는 내 운동의 고정 동작과 연결했다. [Physitrack의 ECU 예](https://uk.physitrack.com/home-exercise-video/isometric-wrist-ulnar-deviation)는 폄과 새끼손가락 방향을 합친 참고 시연이다. 손목을 고정하는 모델을 공유하며 보조 손의 위치와 표시 방향이 다르다.
- [Physitrack의 탁자 지지 덤벨 굽힘](https://na.physitrack.com/home-exercise-video/dumbbell-wrist-flexion)의 후반부를 참고해 반대 손이 닿는 위치를 표시했다. [벤치프레스 비교 연구](https://pubmed.ncbi.nlm.nih.gov/33555823/)는 그립 너비에 따른 팔꿈치·어깨의 관절 모멘트 설명에만 적용했다.
