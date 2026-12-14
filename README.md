# 무브노트

[무브노트 열기](https://move.xyle.co.kr/) · [로컬 실행 파일](share.html) · [전신 해부 보기](anatomy.html) · [기획서](PLAN.md) · [자료와 출처](SOURCES.md)

성인이 평소 불편한 위치와 동작을 기록하고 운동 전후의 느낌을 공유할 수 있는 무료 정적 웹 앱이다. 가입하거나 사용 기록을 운영자에게 보내지 않는다.

[첫 화면](docs/home.png) · [휴대폰 근육 보기](docs/muscles-mobile.png) · [운동 단계 보기](docs/bridge.png) · [공유 메모 예시](docs/example-note.png)

## 사용 방법

1. 프로젝트에서는 `share.html`을 연다. 배포용 `move-note.zip`은 전체를 풀고 `index.html`을 연다.
2. 피부 모델을 돌려 불편한 곳을 누른다. 붉은 범위와 모델 기준 좌우를 확인한다. 키보드 사용자는 모델에 초점을 맞추고 방향키와 Enter로 표시한다. Shift를 누르면 미세하게 이동한다.
3. 안전 안내에 해당하거나 판단하기 어려우면 중단한다. 동작을 직접 따라 하지 않아도 된다. 평소 경험을 떠올려 답하고, 두 번째 동작을 건너뛰거나 위치만 남겨도 된다.
4. 주변 근육의 위치를 보거나 운동을 둘러본다. 각 단계를 누르면 해당 자세에서 멈춘다. 실제 운동 경험이 있을 때만 전후 변화를 기록한다.
5. 공유할 내용만 남기고 복사하거나 PNG와 PDF로 저장한다. 기기 공유는 지원하는 브라우저에서 표시된다. 기기에 저장한 메모는 상단의 **저장한 기록**에서 다시 열거나 삭제할 수 있다.
6. 위치와 동작을 함께 저장했다면 기록 안에서 원하는 동작의 **다시 기록**을 누른다. 안전 안내를 다시 확인한 뒤 지난번과 비교할 수 있다. 새 결과도 직접 저장할 때만 남는다.

**범위**　19개 부위 중 머리·가슴·배·사타구니는 위치만 기록한다. 나머지 15개에서 비교, 주변 근육 보기와 운동 탐색을 제공한다. 24개 동작은 별도 관절 모델로 시연한다. 청록색 근육은 정적인 해부학 위치 예시다. 통증 원인이나 개인별 운동 효과를 판정하지 않는다. 안전 안내는 모든 위험을 확인하는 검사가 아니다.

## 정적 배포와 오프라인

[무브노트](https://move.xyle.co.kr/)는 Cloudflare Pages의 `xyle-move` 프로젝트에서 제공한다. 배포할 때는 `dist/`만 직접 업로드한다. 이 빌드는 홈 주소 `/`와 전신 해부 주소 `/anatomy`를 오프라인 목록에도 사용한다. 저장소에 푸시해도 자동으로 배포되지 않는다. 기존 자일 홈페이지와 배포 대상이 다르다.

```sh
sh tools/package-preview.sh --pages
npx wrangler pages deploy dist --project-name=xyle-move --branch=main
```

다른 정적 호스팅 환경에는 ZIP을 풀고 `index.html`이 루트에 오도록 파일 구조를 유지한다. 서버 API, 사용자 계정과 DB는 필요 없다.

배포본을 HTTPS 또는 로컬 호스트에서 열면 하단의 **홈 화면과 오프라인**에서 설치 방법을 확인할 수 있다. 지원하는 브라우저에서 **오프라인 사용 준비**를 누르면 해부 화면을 포함한 약 52 MB의 정적 파일을 캐시에 보관한다. 완료 후 같은 주소로 다시 들어간다. 홈 화면 설치와 오프라인 저장은 별개다. [설치 지원 조건](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)과 [서비스 워커 수명주기](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)를 참고한다.

- 기기 저장은 브라우저와 사이트 주소에 종속된다. 공용 기기에서는 피하고 보관할 기록은 별도로 내보낸다. 사이트 데이터 삭제나 기기 저장 공간 정리로 기록 또는 앱 파일이 사라질 수 있다.
- 호스팅 서버에는 일반 파일 요청 기록이 남을 수 있다. 앱은 클릭 위치, 동작 응답, 메모를 요청 주소나 서버로 보내지 않는다. 외부 출처와 [자일](https://xyle.co.kr/) 소개는 링크를 눌러야 열린다. 자일 링크는 일반 결과 화면에만 표시하며 기록과 공유 내용에 포함하지 않는다.
- 웹에서 3D를 사용할 수 없으면 앞뒤 인체 그림과 설명으로 기록을 이어간다. 독립적인 전신 해부 화면은 WebGL이 필요하다.

## 제작과 검증

프로젝트 루트에서 다음 명령으로 배포본을 만든다. 저장소에 포함한 웹용 모델을 사용한다. 별도로 [편집용 GLB를 생성한 경우](SOURCES.md#원본과-변환) ZIP을 만들 때 주변 근육을 다시 변환한다.

```sh
node tools/build-knowledge.cjs --tables
sh tools/package-preview.sh
unzip -tq move-note.zip
```

`--tables`는 연구용 TSV도 갱신한다. ZIP 제작에는 Node.js와 zip이 필요하다. 브라우저 회귀 검사는 Python과 Playwright Chromium이 있는 환경에서 실행할 수 있다.

```sh
python3 tools/check-app.py
```

공개 주소 또는 압축 해제한 `index.html` 경로를 위 명령의 마지막 인자로 주면 배포본을 검사한다. [운동 안내](knowledge/practice.json), [비교 경로](knowledge/exploration.json), [문헌 검토 및 한계](RESEARCH.md)를 함께 관리한다. 실제 대상자의 사용성, 동작 정확성, 안전 문안과 국내 서비스 분류 확인이 남아 있다.
