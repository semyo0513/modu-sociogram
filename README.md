# 모두의 학급 관계망 (modu-sociogram)

학생들이 친구 관계 설문에 답하고, 선생님은 학급 관계망(소시오그램)·소시오메트리 통계·모둠 추천을 보는 웹앱입니다.

- **화면(이 저장소)**: GitHub Pages 에서 열리는 HTML 4개
- **데이터 처리(Code.gs)**: 기존 Google Apps Script 프로젝트 "연결망 분석ver2" 에 그대로 둡니다. 데이터는 연결된 구글 시트에 저장됩니다.

## 1. 기능

| 화면 | 파일 | 누가 | 하는 일 |
|---|---|---|---|
| 학생 설문 | `index.html` | 학생 | 우리 반 고르기 → 이름 고르기 → 문항별 친구 선택·마음 우체통 → 제출 |
| 로그인 | `login.html` | 교사·슈퍼 관리자 | 교사 로그인, 교사 회원가입, 슈퍼 관리자 로그인 |
| 교사 대시보드 | `admin.html` | 교사 | 내 학급 관계망 지도, 소시오메트리 유형·차트, 모둠 자동 편성, 학생 명렬 관리, 문항 편집, 응답 원본·CSV |
| AI 허브 | `super.html` | 슈퍼 관리자 | 전체 학급 보기, 학기·Gemini 설정, AI 분석 프롬프트 만들기, Gemini 자동 분석 |

## 2. 파일 구조

```
modu-sociogram/
├── index.html        학생 설문 (첫 화면)
├── login.html        교사·슈퍼 관리자 로그인 / 교사 회원가입
├── admin.html        교사 대시보드
├── super.html        슈퍼 관리자 AI 허브
├── css/
│   └── mobile.css    휴대폰(폭 639px 이하) 화면 최적화 스타일
├── js/
│   ├── config.js     Apps Script 배포 주소(GAS_URL)
│   ├── gas-bridge.js google.script.run 을 GitHub Pages 에서 쓰게 해 주는 연결 코드
│   └── mobile.js     휴대폰 보조 기능(표→카드 라벨, 탭만 남는 상단 고정, 탭 가운데 정렬)
└── .nojekyll
```

### 휴대폰 화면에서 달라지는 점
- 교사 대시보드 상단: 버튼은 아이콘만, 학급 선택은 둘째 줄 전체 폭. 스크롤하면 탭 줄만 위에 남습니다.
- 관계망: 필터는 옆으로 밀어 보기, 그래프 높이는 화면의 약 62%, 학생을 누르면 아래 상세 카드로 이동합니다.
- 명렬·응답 원본·교사 목록 표는 학생별 카드로 바뀝니다. 팝업은 아래에서 올라오는 모양입니다.
- 학생 설문: 친구 버블이 커지고, 이전/다음 버튼이 화면 아래에 붙어 있습니다.
- 입력창 글자는 16px 이라 아이폰에서 눌러도 화면이 확대되지 않습니다.

## 3. 시트 구조 (Apps Script 쪽, 변경 없음)

| 시트 | 열 |
|---|---|
| 설정 | 키, 값, 설명 (학기·Gemini 모델 등. 비밀번호·API 키는 스크립트 속성에 보관) |
| 교사 | 교사ID, 비밀번호(암호화 가능), 이름, 이메일, 가입일 |
| 학급 | 학급ID, 학급명, 교사ID, 학년, 교사명, 비고 |
| 학생 명렬 | 학급ID, 번호, 이름, 성별, 비고 |
| 문항 | 학급별·공통 설문 문항 |
| 응답 | 제출 시각, 학기, 학급, 번호, 이름, 성별, 문항별 답 |

## 4. 어떻게 연결되나요?

```
[GitHub Pages 화면] --fetch POST {fn, args}--> [Apps Script doPost] --> [구글 시트]
                    <------ {ok, result} -----
```

- 화면 코드는 원래대로 `google.script.run.withSuccessHandler(...).함수(...)` 를 씁니다. `js/gas-bridge.js` 가 이것을 Apps Script 웹앱 주소로 보내는 요청으로 바꿔 줍니다.
- Apps Script 의 `doPost` 는 **허용 목록에 있는 함수만** 실행합니다. 수동 실행용 함수나 내부 함수는 화면에서 부를 수 없습니다.
- 로그인하면 서버가 **세션 토큰**(6시간)을 줍니다. 토큰은 브라우저 탭의 `sessionStorage` 에만 보관되고, 교사·슈퍼 기능을 부를 때 자동으로 붙습니다. 서버는 토큰으로 "누가, 어느 학급에" 접근하는지 매번 다시 확인합니다.
- 비밀번호는 주소창·저장소 어디에도 남기지 않습니다.

## 5. 배포 방법

### 5-1. Apps Script (Code.gs) 반영 — 한 번만

1. Apps Script 편집기에서 `Code.gs` 전체를 수정본으로 바꾸고 저장합니다.
2. **배포 → 배포 관리 → 연필(수정) → 버전: 새 버전 → 배포**
   - 실행 사용자: **나**, 액세스 권한: **모든 사용자** (기존과 같음)
   - 기존 배포를 새 버전으로 바꾸면 주소(`.../exec`)가 그대로라서 `js/config.js` 를 고칠 필요가 없습니다.
3. (권장, 한 번만) 편집기에서 함수 `migrateSecretsToScriptProperties` 를 실행해 시트에 적힌 슈퍼 비밀번호·API 키를 스크립트 속성으로 옮깁니다.

### 5-2. GitHub Pages 켜기

1. 저장소 **Settings → Pages**
2. Source: **Deploy from a branch**, Branch: **main** / **/(root)** → Save
3. 1~2분 뒤 `https://<깃허브아이디>.github.io/modu-sociogram/` 에서 열립니다.

> 무료 계정은 **공개(Public) 저장소만** Pages 를 쓸 수 있습니다. 저장소를 비공개로 두려면 GitHub Pro 가 필요합니다.
> 이 저장소에는 비밀번호·API 키가 들어 있지 않습니다. `config.js` 의 웹앱 주소는 원래 학생들에게 나눠 주는 공개 주소입니다.

### 5-3. 쓰는 주소

| 용도 | 주소 |
|---|---|
| 학생 설문 | `https://<아이디>.github.io/modu-sociogram/` |
| 반별 학생 링크 | `https://<아이디>.github.io/modu-sociogram/?class=학급ID` |
| 교사 로그인 | `https://<아이디>.github.io/modu-sociogram/login.html` |
| 슈퍼 관리자 로그인 | `https://<아이디>.github.io/modu-sociogram/login.html#super` |

기존 Apps Script 주소(`.../exec`)도 그대로 동작합니다.

## 6. 문제 해결

| 증상 | 확인할 것 |
|---|---|
| "서버에 연결하지 못했습니다" | `js/config.js` 의 GAS_URL, Apps Script 배포가 "모든 사용자"인지 |
| "허용되지 않은 요청입니다: doPost…" 또는 로그인 후 "세션 정보가 없습니다" | Apps Script 에 최신 `Code.gs` 를 넣고 **새 버전으로 배포**했는지 |
| 로그인 후 바로 로그인 화면으로 돌아감 | 6시간이 지나 세션이 끝났거나, 브라우저가 sessionStorage 를 막고 있음 |
| AI 분석 실패 (404) | 설정 시트의 `GEMINI_MODEL` 값(기본 `gemini-3.8-flash`) |
