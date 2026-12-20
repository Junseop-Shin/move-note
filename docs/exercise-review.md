# 운동 후보가 적었던 근육 24개 검토표

2026년 12월 17일 로컬 빌드 · [전신 구현 결과](whole-body-plan.md) · [전체 목록](movement-catalog.md) · [편집 자료](../knowledge/body-review.json)

처음에 직접 연결된 운동이 없었던 근육은 극상근과 슬와근이다. 나머지 22개에는 한 가지씩 있었다. 아래의 수는 현재 해당 근육에서 직접 운동으로 열 수 있는 3D 시연의 수다. 비교·관찰만 가능한 동작은 따로 적었다. 논문 링크는 근육의 작용이나 관찰 맥락을, 동작 링크는 자세와 교육 자료를 확인할 때 사용한다. 개별 연구가 앱의 질문, 순서나 치료 효과를 검증한 것은 아니다.

## 직접 연결을 바꾼 근거

- [AAOS 어깨 안내](https://orthoinfo.aaos.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/)에서 막대를 사용한 수동 안쪽·바깥 돌림과 해당 근육을 대조했다. [NHS 목 안내](https://dynamichealth.nhs.uk/help-and-advice/neck-pain/)에 근거한 목 등척성 장면은 손과 얼굴이 반대로 힘을 주는 방향을 표시한다.
- [아래팔 운동 자료](https://plr.cht.nhs.uk/download/1064/Medial%20Elbow%20Pain%20A4#page=3)의 회전 저항은 관찰용으로 두었다. 직접 운동은 맨손 회전으로 분리했다. [AAOS 고관절 안내](https://orthoinfo.aaos.org/en/recovery/hip-conditioning-program/)에서는 벽 지지와 교차 자세를 참고했다.
- [전거근과 벽을 따라 팔 올리기](https://pubmed.ncbi.nlm.nih.gov/17193867/), [소둔근 두 구간의 근전도](https://pubmed.ncbi.nlm.nih.gov/29584533/), [발목을 위로 당길 때의 근전도와 토크](https://pubmed.ncbi.nlm.nih.gov/28324821/)는 기존 시연을 재사용할 때 참고했다. [슬와근 연구](https://pubmed.ncbi.nlm.nih.gov/20807859/)를 근거로 개인에게 무릎 회전 운동을 안내하기에는 연구 조건과 자가 관찰 조건의 차이가 크다.

## 새 장면을 만든 근육 8개

| 근육 | 직접 운동 수 변화 | 현재 직접 연결 | 검토 동작과 자료 | 판단과 한계 |
|---|---:|---|---|---|
| 흉쇄유돌근 | 1 → 2 | 목 옆 기울이기, 머리 고정과 회전 힘의 방향 | [머리 고정과 회전 힘의 방향](https://dynamichealth.nhs.uk/help-and-advice/neck-pain/) · [PMID 16193272](https://pubmed.ncbi.nlm.nih.gov/16193272/) | 손과 얼굴에 작용하는 힘을 비교해요. 한쪽 목 근육만 쓰는 동작으로 해석할 수 없어요. |
| 두판상근 | 1 → 2 | 고개 좌우 돌리기, 머리 고정과 회전 힘의 방향 | [머리 고정과 회전 힘의 방향](https://dynamichealth.nhs.uk/help-and-advice/neck-pain/) · [PMID 25935795](https://pubmed.ncbi.nlm.nih.gov/25935795/) | 실제로 고개를 돌릴 때와 구분해요. 힘의 크기나 목뼈 분절별 자극은 표시하지 않아요. |
| 극상근 | 0 → 1 | 등 뒤 막대로 어깨 안쪽 돌림 | [등 뒤 막대로 어깨 안쪽 돌림](https://orthoinfo.aaos.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/) · [PMID 34587575](https://pubmed.ncbi.nlm.nih.gov/34587575/) | AAOS의 양손 막대 동작을 참고했어요. 등 뒤로 팔을 보내기 어렵다면 건너뛰세요. |
| 견갑하근 | 1 → 2 | 막대로 돕는 어깨 바깥 돌림, 어깨 안쪽 돌리기 | [막대로 돕는 어깨 바깥 돌림](https://orthoinfo.aaos.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/) · [PMID 26491615](https://pubmed.ncbi.nlm.nih.gov/26491615/) | AAOS의 보조 바깥 돌림을 참고했어요. 팔꿈치를 붙이고 돕는 손의 방향만 봐요. |
| 원엎침근 | 1 → 2 | 손바닥 위로 돌리기, 손바닥 아래로 돌리기 | [아래팔 지지와 회전 저항](https://plr.cht.nhs.uk/download/1064/Medial%20Elbow%20Pain%20A4#page=3) · [PMID 29305049](https://pubmed.ncbi.nlm.nih.gov/29305049/) | 손잡이는 회전축을 보는 관찰용이에요. 맨손으로 손바닥을 아래로 돌리는 방향을 따로 연결했어요. |
| 방형회내근 | 1 → 2 | 손바닥 위로 돌리기, 손바닥 아래로 돌리기 | [아래팔 지지와 회전 저항](https://plr.cht.nhs.uk/download/1064/Medial%20Elbow%20Pain%20A4#page=3) · [PMID 29305049](https://pubmed.ncbi.nlm.nih.gov/29305049/) | 두 엎침근이 함께 관여해요. 영상으로 한 근육의 힘을 나누어 볼 수 없어요. |
| 회외근 | 1 → 2 | 손바닥 아래로 돌리기, 손바닥 위로 돌리기 | [아래팔 지지와 회전 저항](https://plr.cht.nhs.uk/download/1064/Medial%20Elbow%20Pain%20A4#page=3) · [PMID 14656682](https://pubmed.ncbi.nlm.nih.gov/14656682/) | 회전 저항은 관찰만 해요. 맨손으로 손바닥을 위로 돌릴 때 위팔두갈래근도 참여해요. |
| 대퇴근막장근 | 1 → 2 | 다리 교차와 골반 옆 이동, 무릎을 모으고 발 열기 | [다리 교차와 골반 옆 이동](https://orthoinfo.aaos.org/en/recovery/hip-conditioning-program/) · [PMID 26388173](https://pubmed.ncbi.nlm.nih.gov/26388173/) | 벽을 짚고 골반을 옮기는 자세예요. 엉덩정강근막띠나 한 근육만 길어지는지 판단할 수 없어요. |

## 기존 시연에 직접 연결한 근육 4개

| 근육 | 직접 운동 수 변화 | 현재 직접 연결 | 검토 동작과 자료 | 판단과 한계 |
|---|---:|---|---|---|
| 전거근 | 1 → 2 | 양팔 올리기 · 벽면 기준, 벽을 미는 팔의 각도 | [양팔 올리기 · 벽면 기준](https://www.cht.nhs.uk/services/clinical-services/physiotherapy-outpatients/shoulder/subacromial-pain) · [PMID 17193867](https://pubmed.ncbi.nlm.nih.gov/17193867/) | 벽을 따라 팔을 올릴 때의 근전도 연구예요. 불편 완화 효과나 어깨뼈의 정확한 회전량은 알 수 없어요. |
| 소둔근 | 1 → 2 | 옆으로 누워 다리 벌리기, 발을 모으고 무릎 열기 | [옆으로 누워 다리 벌리기](https://orthoinfo.aaos.org/en/recovery/hip-conditioning-program/) · [PMID 29584533](https://pubmed.ncbi.nlm.nih.gov/29584533/) | 건강한 젊은 성인 10명의 옆으로 누운 다리 벌림에서 뒤쪽 근활동을 측정했어요. 부위별 치료 효과는 알 수 없어요. |
| 장지신근 | 1 → 2 | 발가락 펴기, 발등 들어 올리기 | [발등 들어 올리기](https://orthoinfo.aaos.org/en/recovery/foot-and-ankle-conditioning-program/) · [PMID 28324821](https://pubmed.ncbi.nlm.nih.gov/28324821/) | 발등을 들어 올리는 힘과 근전도를 측정한 연구예요. 시연과 실험의 수축 방식이 달라요. |
| 장무지신근 | 1 → 2 | 발가락 펴기, 발등 들어 올리기 | [발등 들어 올리기](https://orthoinfo.aaos.org/en/recovery/foot-and-ankle-conditioning-program/) · [PMID 28324821](https://pubmed.ncbi.nlm.nih.gov/28324821/) | 발목을 들어 올릴 때의 근활동을 비교해요. 엄지 하나의 움직임이나 통증에 대한 결과로 볼 수 없어요. |

## 해당 비교 동작을 관찰용으로 유지한 근육 8개

| 근육 | 직접 운동 수 변화 | 현재 직접 연결 | 검토 동작과 자료 | 판단과 한계 |
|---|---:|---|---|---|
| 견갑거근 | 1 → 1 | 목 옆 기울이기 | [양팔 올리기 · 벽면 기준](https://www.cht.nhs.uk/services/clinical-services/physiotherapy-outpatients/shoulder/subacromial-pain) · [PMID 26868896](https://pubmed.ncbi.nlm.nih.gov/26868896/) | 팔을 올릴 때 어깨뼈 위치를 비교해요. 견갑거근만을 위한 강화로 해석하지 않아요. |
| 소흉근 | 1 → 1 | 가슴 앞 펴기 | [양 어깨 앞으로 내밀기](https://orthoinfo.aaos.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/) · [PMID 26868896](https://pubmed.ncbi.nlm.nih.gov/26868896/) | 어깨를 내미는 움직임을 관찰해요. 소흉근을 다른 근육과 분리해 확인할 수 없어요. |
| 오훼완근 | 1 → 1 | 팔 앞으로 올리기 | [가슴 앞 가로지르기](https://orthoinfo.aaos.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/) · [PMID 41743813](https://pubmed.ncbi.nlm.nih.gov/41743813/) | 팔을 모을 때 여러 근육이 함께 작용해요. 가슴 앞 가로지르기는 관찰만 해요. |
| 새끼벌림근(손) | 1 → 1 | 손가락 벌리기 | [손목 좌우 기울이기](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-wrist-exercises/) · [PMID 4050986](https://pubmed.ncbi.nlm.nih.gov/4050986/) | 새끼손가락을 벌릴 때 손목도 기울어지는지 비교해요. 손목 기울임은 관찰용이에요. |
| 이상근 | 1 → 1 | 누워서 한쪽 발목 올리기 | [발을 모으고 무릎 열기](https://orthoinfo.aaos.org/en/recovery/hip-conditioning-program/) · [PMID 38593993](https://pubmed.ncbi.nlm.nih.gov/38593993/) | 고관절을 굽히는 정도에 따라 작용이 달라져 무릎 열기는 관찰만 해요. |
| 봉공근 | 1 → 1 | 앉아서 무릎 들기 | [발을 모으고 무릎 열기](https://orthoinfo.aaos.org/en/recovery/hip-conditioning-program/) · [PMID 32789254](https://pubmed.ncbi.nlm.nih.gov/32789254/) | 고관절과 무릎 각도를 함께 봐요. 봉공근만의 운동으로 분류할 근거가 부족해요. |
| 슬와근 | 0 → 0 | 없음 | [두 발로 무릎 굽히기](https://orthoinfo.aaos.org/en/recovery/knee-conditioning-program/) · [PMID 20807859](https://pubmed.ncbi.nlm.nih.gov/20807859/) | 회전과 안정화에 관한 연구예요. 무릎을 비트는 별도 운동을 제시하지 않아요. |
| 새끼벌림근(발) | 1 → 1 | 발가락 펴기 | [발 바깥쪽 들기](https://www.torbayandsouthdevon.nhs.uk/services/podiatry/support-videos/foot-and-ankle-pain-exercises/) · [PMID 27690528](https://pubmed.ncbi.nlm.nih.gov/27690528/) | 발 가쪽이 들리는 방향만 비교해요. 새끼발가락 하나의 움직임은 구분하지 않아요. |

## 추가 운동을 보류한 근육 4개

| 근육 | 직접 운동 수 변화 | 현재 직접 연결 | 검토 동작과 자료 | 판단과 한계 |
|---|---:|---|---|---|
| 중간목갈비근 | 1 → 1 | 목 옆 기울이기 | [목 옆 기울이기](https://www.nhs.uk/live-well/exercise/flexibility-exercises/) · [PMID 15288449](https://pubmed.ncbi.nlm.nih.gov/15288449/) | 목 옆 기울임과 호흡의 역할이 달라 별도 저항 동작은 보류했어요. |
| 총지신근 | 1 → 1 | 손가락 마디 굽히기 | [손가락 마디 굽히기](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/) · [PMID 30179209](https://pubmed.ncbi.nlm.nih.gov/30179209/) | 손가락을 다시 펴는 단계까지만 연결해요. 별도 저항 운동은 보류했어요. |
| 짧은엄지벌림근 | 1 → 1 | 엄지 벌리기 | [엄지 벌리기](https://www.kentcht.nhs.uk/leaflet/thumbactionrangeofmotion-copy/) · [PMID 10619102](https://pubmed.ncbi.nlm.nih.gov/10619102/) | 엄지 벌림과 맞섬은 다른 동작이에요. 맞섬을 같은 운동으로 묶지 않았어요. |
| 엄지벌림근 | 1 → 1 | 발가락 펴기 | [발가락 펴기](https://leedscommunityhealthcare.nhs.uk/our-services-a-z/podiatry/foot-pain/) · [PMID 38427465](https://pubmed.ncbi.nlm.nih.gov/38427465/) | 현재 모델에서는 발가락이 함께 움직여요. 엄지 벌림을 따로 재현하는 운동은 보류했어요. |
