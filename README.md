<div align="center">

<img src="docs/images/home.webp" alt="FitBridge 메인페이지. 왼쪽에 '적던 대로 적고, 붙여넣기만 하세요'라는 제목이 있고 오른쪽에 운동 메모와 원판 그림이 있다" width="100%">

# FitBridge

**휴대폰 메모장에 적던 운동 기록을 붙여넣으면, 애매한 표기만 물어보고 주간 운동량으로 보여줍니다.**

[![CI](https://github.com/yongseong123/FitBridge_FE/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/yongseong123/FitBridge_FE/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-0d1f1a?logo=react)
![TypeScript 7](https://img.shields.io/badge/TypeScript-7-0d1f1a?logo=typescript)
![Vite 8](https://img.shields.io/badge/Vite-8-0d1f1a?logo=vite)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0d1f1a?logo=tailwindcss)

[화면](#화면) · [주요 기능](#주요-기능) · [구조](#구조) · [시작하기](#시작하기) · [백엔드 저장소](https://github.com/yongseong123/FitBridge_BE)

</div>

> **현재 상태: B단계(첫 사용자용 버전) 배포까지 개발 완료.** 직접 실행해 보려면 [시작하기](#시작하기)를 봅니다. 아래 화면은 직접 만든 합성 데이터로 실제 서비스를 찍은 것입니다.

## 왜 만들었나

운동 앱은 종목을 고르고 칸마다 숫자를 넣어야 합니다. 메모장은 빠르지만, 이번 주에 얼마나 들었는지는 알려주지 않습니다.

FitBridge는 적는 방식을 바꾸지 않습니다. 적던 메모를 그대로 읽습니다.

| 메모에 적은 것 | FitBridge가 읽은 것 |
|---|---|
| `80kg × 5회 × 2세트` | 80kg 5회 2세트. 종목은 윗줄의 `벤치프레스` |
| `랫풀다운 60kg 12회, 10회, 8회` | 60kg 12회, 60kg 10회, 60kg 8회 |
| `85kg 1회 실패` | 실패한 시도 1번. 볼륨에 넣지 않음 |
| `60kg 10회 → 70kg 8회` | 60kg 10회, 70kg 8회 |
| `러닝 5km 30분` | 거리 5km, 시간 30분 |
| `스쿼트 80kg 5회 RPE 8` | 80kg 5회. RPE 8은 저장하지 않는다고 알려줌 |
| `다음주 87.5kg 도전` | 계획이라 기록에서 제외 |
| `풀업 7/6/5` | 추측하지 않고 물어봄. 세트별 횟수인가, 세트별 중량인가 |

## 화면

### 원문 옆에서 바로 확인합니다

흰 종이에는 적은 메모가 그대로 있고, 줄마다 읽은 결과나 빠진 이유가 붙습니다. 뜻이 애매한 줄만 오른쪽에서 물어봅니다.

<img src="docs/images/result.webp" alt="메모 해석 결과 화면. 왼쪽에 줄 번호가 붙은 원문과 읽은 결과, 오른쪽에 7/6/5의 숫자가 무엇을 뜻하는지 묻는 질문이 있다" width="100%">

### 운동한 날은 원판이 됩니다

많이 든 날일수록 원판이 큽니다. 볼륨, 세트, 횟수로 바꿔 볼 수 있고, 볼륨에서 뺀 세트가 있으면 이유와 함께 알려줍니다.

<img src="docs/images/report-week.webp" alt="주간 통계 화면. 볼륨 31,824.8kg이 크게 적혀 있고 월, 화, 목, 금요일의 운동량이 크기가 다른 원판으로 놓여 있다. 아래에 최근 8주의 막대와 부위별 막대가 있다" width="100%">

월간에서는 지난달과 견준 누적 볼륨, 최근 6개월, 자주 한 종목의 최고 중량이 어떻게 달라졌는지도 봅니다.

<img src="docs/images/report-month.webp" alt="월간 통계의 그래프. 달력의 원판, 지난달과 견준 누적 선, 최근 6개월 막대, 부위별·종목별 막대, 한 세트의 횟수, 최고 중량 변화 선이 있다" width="100%">

### 휴대폰에서 끝까지 됩니다

<table>
  <tr>
    <th width="25%">1. 붙여넣기</th>
    <th width="25%">2. 애매한 것만 확인</th>
    <th width="25%">3. 골라서 저장</th>
    <th width="25%">4. 돌아보기</th>
  </tr>
  <tr>
    <td><img src="docs/images/mobile-memo.webp" alt="운동 메모를 붙여넣은 휴대폰 화면"></td>
    <td><img src="docs/images/mobile-question.webp" alt="7/6/5의 뜻을 묻는 휴대폰 화면"></td>
    <td><img src="docs/images/mobile-save.webp" alt="새 기록 2개를 저장하는 휴대폰 화면"></td>
    <td><img src="docs/images/mobile-month.webp" alt="한 달의 운동을 달력에 원판으로 표시한 휴대폰 화면"></td>
  </tr>
</table>

## 주요 기능

- **로그인 없이 해석까지.** 메모를 붙여넣거나 TXT·MD 파일을 넣으면 바로 결과를 봅니다. 저장할 때만 Google로 로그인합니다.
- **같은 질문은 한 번만.** 답 하나를 형태가 같은 줄에 모두 적용합니다. 적용될 줄을 먼저 보여주고, 답은 언제든 바꿀 수 있습니다. 답을 규칙으로 저장하면 다음 메모부터 묻지 않습니다.
- **저장 전에 알려주는 빠진 줄.** 읽지 못했거나 답하지 않은 줄이 있으면 저장하기 전에 몇 줄이 빠지는지 알리고, 그 줄로 데려다줍니다.
- **다시 붙여넣어도 늘지 않는 기록.** 저장된 기록과 날짜별로 비교해 새 기록, 같은 기록, 달라진 기록을 나눠 보여줍니다. 이미 저장한 기록은 직접 골라야만 바뀝니다.
- **주간·월간 통계와 CSV.** 볼륨, 세트, 횟수, 실패와 함께 추이, 부위, 종목, 한 세트의 횟수를 그래프로 보고, 기간을 정해 CSV로 내려받습니다.
- **한 번에 취소.** 잘못 저장했으면 이력에서 그때 가져온 기록을 통째로 되돌립니다.
- **적지 않아도 나뉘는 부위.** `벤치프레스`만 적어도 가슴으로 모입니다. 이름으로 알 수 없는 종목은 부위를 한 번 고르면 지난 기록의 통계까지 바뀝니다.
- **내 종목 별칭.** `인클 덤벨`처럼 줄여 적는 이름을 표준 이름과 이어 둡니다.

### 핵심 원칙

- **메모를 직접 해석하지 않는다.** 해석 규칙은 백엔드에만 두고, 프론트엔드는 받은 결과를 보여주고 사용자의 선택을 전달합니다.
- **빠진 것을 숨기지 않는다.** 해석하지 못했거나 통계에서 제외한 항목은 이유와 함께 표시합니다.
- **붙여넣은 내용을 잃지 않는다.** 요청이 실패해도 원문은 입력창에 남습니다.
- **보내기 전에 알린다.** 서버로 전송하는 범위를 먼저 안내합니다. 메모와 접근 토큰은 브라우저 저장소에 남기지 않습니다.

## 구조

```mermaid
flowchart LR
  subgraph browser[브라우저]
    pages["화면<br/>features"]
    hooks["생성된 훅<br/>api/generated"]
    fetcher["공통 fetch<br/>api/client.ts"]
    session["로그인 상태<br/>api/session.ts"]
    pages --> hooks --> fetcher
    fetcher -->|접근 토큰| session
  end
  fetcher -->|"/api 요청"| api["백엔드<br/>Spring Boot"]
  session -->|쿠키로 토큰 갱신| api
  api -.->|OpenAPI 문서로 코드 생성| hooks
```

- **API 타입을 손으로 쓰지 않습니다.** Orval이 백엔드의 OpenAPI 문서로 타입과 TanStack Query 훅을 만듭니다. 응답 형식이 바뀌면 코드를 다시 만들 때 타입 오류로 드러납니다.
- **서버 데이터는 TanStack Query가, 나머지는 React 상태가 맡습니다.** 전역 상태 관리 라이브러리와 폼 라이브러리는 필요하다는 근거가 생기기 전에는 넣지 않습니다.
- **화면과 API가 같은 주소를 씁니다.** 개발할 때는 Vite가 `/api` 요청을 백엔드로 넘기고, 배포하면 Vercel이 그 일을 합니다. CORS 설정이 필요 없습니다.

### 메모 한 번의 흐름

```mermaid
sequenceDiagram
  actor user as 사용자
  participant fe as 화면
  participant be as 백엔드
  user->>fe: 메모 붙여넣기
  fe->>be: 해석 요청
  be-->>fe: 줄별 결과, 질문, 주간 합계
  user->>fe: 질문에 답하기
  fe->>be: 메모와 지금까지의 답을 함께 다시 보내기
  be-->>fe: 새 결과, 저장된 기록과 비교한 내용
  user->>fe: 저장할 날짜 고르기
  fe->>be: 메모, 답, 고른 날짜
  Note over be: 화면의 결과를 믿지 않고 다시 해석
  be-->>fe: 저장한 결과
```

### 메모를 잃지 않는 로그인

Google에 다녀오면 페이지가 새로 열려 붙여넣은 메모가 사라집니다. 메모를 브라우저 저장소에 맡기는 대신, 메모가 있으면 새 탭에서 로그인합니다. 새 탭이 `BroadcastChannel`로 로그인을 알리면 메모가 있던 탭도 로그인되어 그대로 저장할 수 있습니다. 로그아웃도 열려 있는 탭에 함께 적용됩니다.

접근 토큰은 메모리에만 둡니다. 페이지를 새로 열면 `HttpOnly` 쿠키로 다시 받습니다.

## 기술 스택

2026-12-29에 백엔드와 함께 확정했습니다. 모두 무료로 쓸 수 있습니다. 백엔드 스택은 [FitBridge_BE](https://github.com/yongseong123/FitBridge_BE#기술-스택)에 있습니다.

| 영역 | 기술 | 상태 |
|---|---|---|
| 화면 | React 19, TypeScript 7 | 적용됨 |
| 빌드 | Vite 8 | 적용됨 |
| 스타일·아이콘 | Tailwind CSS 4, clsx, tailwind-merge, lucide-react | 적용됨 |
| 글꼴 | Pretendard(본문), Unbounded(큰 숫자), 나눔손글씨 펜(메모 옆 글씨). 모두 OFL 1.1이고 필요한 글자만 나눠 받음 | 적용됨 |
| 화면 이동 | React Router 8 | 적용됨 |
| 서버 데이터 | TanStack Query 5 | 적용됨 |
| API 코드 생성 | Orval 8 | 적용됨 |
| 차트 | SVG와 CSS로 직접 그린 원판, 막대, 선 (라이브러리 없음) | 적용됨 |
| 테스트 | Vitest 5, Testing Library, MSW 3 | 적용됨 |
| 코드 검사 | Oxlint | 적용됨 |
| CI | GitHub Actions | 적용됨 |
| 브라우저 테스트 | Playwright | 1차 배포 |
| 배포 | Vercel | 적용됨 |
| 설치형 앱·공유 받기 | vite-plugin-pwa | C단계 |

## 시작하기

Node.js 26을 기준으로 합니다. 메모를 해석하려면 [백엔드](https://github.com/yongseong123/FitBridge_BE#빌드와-테스트)도 함께 실행합니다. 개발 서버는 `/api` 요청을 `http://localhost:8080`으로 전달합니다.

```bash
npm ci
npm run dev     # http://localhost:5173
```

로그인하려면 백엔드에 Google 로그인 설정이 있어야 합니다. 설정이 없어도 메모 해석까지는 쓸 수 있습니다.

| 작업 | 명령 |
|---|---|
| 개발 서버 | `npm run dev` |
| 검사 | `npm run lint` |
| 테스트 | `npm test` |
| 빌드 (타입 검사 포함) | `npm run build` |
| API 코드 생성 | `npm run api:generate` (백엔드를 로컬에서 실행한 상태) |

테스트는 화면을 사용자처럼 누르고 읽어서 확인합니다. API 응답은 MSW로 정하고, 정하지 않은 요청은 실패합니다. CI는 푸시할 때마다 검사, 테스트, 빌드를 실행합니다.

## 디렉토리 구조

기능별로 나눕니다. 화면 하나를 고칠 때 여는 파일이 한 폴더에 모여 있습니다.

```text
FitBridge_FE/
├─ .claude/             Claude Code 공유 설정 (작업 종료 시 자동 검사, .env 읽기 차단, 에이전트 역할과 작업 순서)
├─ CLAUDE.md            Claude Code 작업 지침
├─ docs/images/         README에 쓰는 화면
├─ public/              정적 파일
└─ src/
   ├─ App.tsx           주소와 화면 연결
   ├─ AppShell.tsx      모든 화면의 머리말과 메뉴
   ├─ api/              백엔드 API 호출 (공통 fetch 함수, 로그인 상태, Orval이 만든 타입과 호출 코드)
   ├─ components/       여러 화면에서 함께 쓰는 UI (원판, 합계, 알림, 버튼)
   ├─ features/
   │  ├─ account/       로그인, 로그인이 필요한 화면
   │  ├─ history/       가져오기 이력과 취소
   │  ├─ home/          메인페이지
   │  ├─ import/        메모 붙여넣기, 원문 대조, 모호한 표기 확인, 저장
   │  ├─ report/        주간·월간 통계, CSV 내보내기
   │  └─ settings/      표기 규칙, 종목 별칭, 종목의 부위, 계정
   └─ test/             테스트 공통 설정과 모의 서버
```

| 주소 | 화면 | 로그인 |
|---|---|---|
| `/` | 메인페이지. 처음 온 사람에게는 소개, 로그인하면 이번 주 합계 | 필요 없음 |
| `/memo` | 메모 붙여넣기와 읽은 결과 | 저장할 때만 |
| `/reports` | 주간·월간 통계 | 필요 |
| `/history` | 가져오기 이력 | 필요 |
| `/settings` | 표기 규칙, 종목 별칭, 종목의 부위, 계정 | 필요 |

## 디자인 규칙

- **짙은 녹색 바탕, 흰 종이.** 메모 원문은 언제나 흰 종이 위에 둡니다.
- **형광펜으로 판정을 보여줍니다.** 읽은 줄은 파란 형광펜, 확인할 줄은 노란 형광펜, 읽지 못한 줄은 분홍 물결 밑줄입니다. 색만으로 구분하지 않고 이유를 함께 적습니다.
- **운동량은 원판으로.** 원판의 넓이는 볼륨, 세트, 횟수 중 고른 값에 비례합니다.
- **그래프는 답할 질문에 맞춰 고릅니다.** 크기는 막대, 시간에 따른 변화는 선, 기간 비교는 세로 막대로 그립니다. 값은 백엔드가 계산한 것만 쓰고, 정확한 숫자를 언제나 글로도 보여줍니다.
- **휴대폰 화면을 먼저 설계합니다.** 넓은 화면에서는 원문과 질문을 나란히 놓습니다.

## 배포 구성

- 저장소를 Vercel에 연결해, `main`에 푸시하면 자동으로 배포합니다. 다른 브랜치는 배포하지 않습니다.
- `/api/*` 요청은 `vercel.json` 설정으로 백엔드에 전달하고 응답을 캐시하지 않습니다. API 주소는 `/api/...`처럼 상대 경로로 호출합니다.
- 그 밖의 주소는 `index.html`로 열어, `/reports` 같은 화면에서 새로고침해도 됩니다.
- 전체 구성도와 API 환경 변수는 [FitBridge_BE의 배포 구성](https://github.com/yongseong123/FitBridge_BE#배포-구성)에 있습니다.

Vercel에는 다음 환경 변수를 넣습니다. 값은 저장소에 넣지 않습니다.

| 이름 | 값 |
|---|---|
| `API_ORIGIN` | 백엔드 주소. `https://`부터 적고 끝에 `/`를 붙이지 않음 |
| `PROXY_SECRET` | 백엔드에 넣은 `PROXY_SECRET`과 같은 값. 백엔드가 접속자를 구분할 때 씀 |

## 개발 단계

- [x] **준비** — 저장소, 기술 스택, 라이브러리 설정, 자동 테스트
- [x] **A. 변환 시제품** — 모바일 붙여넣기, 원문 대비 변환 결과, 모호한 형식 일괄 선택, 확인된 주간 합계
- [x] **B. 첫 사용자용 버전** — Google 로그인, TXT·MD 파일, 승인 저장, 기존 기록과 비교, 주간·월간 통계, CSV 내보내기
- [x] **파서 확장 반영** — 거리 표시, 저장하지 않는 말과 빠지는 줄 알림, 종목의 부위 정하기
- [ ] **1차 배포** — Vercel 배포, 배포된 주소와 휴대폰에서 로그인·저장·통계 확인 (완료). 브라우저 테스트 (남음)
- [ ] **C. 편의 기능** — Android 공유, iPhone 단축어, 수요가 확인된 외부 형식
- [ ] **D. 확장 후보** — 종목별 상세 통계, 결산 이미지, OCR, 선택적 AI 보조

C단계부터는 계획이라 개발하면서 바뀔 수 있습니다.
