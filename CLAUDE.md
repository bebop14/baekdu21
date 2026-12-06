# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

이우백두 21기 백두대간 종주 기록 — Nuxt 3 기반 정적 사이트로, 백두대간 구간별 GPX 파일을 Leaflet.js로 지도에 렌더링하고 완료/전체 구간을 토글하여 산행 진행 상황을 시각화합니다.

월 2회 산행을 진행하며, 구간 완료 시마다 GPX 파일을 `public/completed/`에 추가하고 커밋하는 방식으로 기록을 업데이트합니다.

## 주요 명령어

```bash
# 개발
npm run dev          # 핫 리로드 개발 서버 (localhost:3000)

# 빌드 & 배포
npm run generate     # GitHub Pages용 정적 사이트 생성 (filelist.json 자동 갱신 포함)
npm run preview      # 생성된 정적 사이트 미리보기

# 테스트
npm test             # 전체 테스트 실행
npm run test:unit    # 단위 테스트만 (test/unit/)
npm run test:nuxt    # Nuxt 컴포넌트 테스트만 (test/nuxt/)
npm run test:watch   # 감시 모드

# GPX 파일 목록 재생성 (prebuild/pregenerate 훅으로 자동 실행됨)
node scripts/generate-gpx-list.cjs
```

## 아키텍처

**정적 사이트** (SSR 비활성화), Nuxt 3 기반, `main` 브랜치 푸시 시 GitHub Actions로 GitHub Pages에 자동 배포.

### GPX 데이터 흐름

1. GPX 파일은 `public/` 하위 두 디렉토리에 위치:
   - `public/data/` — 백두대간 전체 구간 GPX (기준 데이터, 변경 거의 없음)
   - `public/completed/` — 산행 완료 구간 GPX (월 2회 산행 후 추가)
2. `scripts/generate-gpx-list.cjs`가 두 디렉토리를 읽어 각각 `filelist.json`을 생성하고, `completed/` GPX의 `<name>`에서 차수·날짜·표시용 구간명을, 트랙에서 계획 거리·누적 오르막을 계산해 차수순 `completed/timeline.json`을 생성 (계산 로직은 `scripts/gpx-stats.cjs`) — npm 훅(`prebuild`, `pregenerate`)으로 빌드 전 자동 실행.
3. `pages/index.vue`가 런타임에 `filelist.json`과 `timeline.json`을 fetch하여 `leaflet-gpx`로 GPX 트랙을 동적 로드. 진행 현황(`N / 45차 완료`)과 타임라인 슬라이더는 `timeline.json`의 최대 차수 기준.

### 지도 컴포넌트 (`pages/index.vue`)

모든 로직이 하나의 컴포넌트에 집약된 단일 페이지 앱:
- Leaflet 지도 (OSM 타일, 한반도 중심 36.8°N, 127.8°E)
- 두 개의 반응형 토글로 로드할 GPX 파일 제어:
  - **진행중 백두대간 보기** (`showInProgress`) — true이면 `completed/`, false이면 `data/` 로드
  - **마커 표시** (`showMarkers`) — 구간 시작점 마커 및 이름 팝업 표시/숨김
- Vue `watch`로 토글 변경 시 기존 트랙을 모두 제거하고 재로드
- GitHub Pages 서브디렉토리 배포를 위해 `<base>` 태그 또는 `NUXT_APP_BASE_URL`에서 `baseURL`을 런타임에 계산

### 완주 기념 (`components/CompletionCelebration.vue`, `utils/hikeStats.ts`)

- 완료 경로는 차수에 따라 1차(진한 빨강) → 45차(주황) 그라데이션 (`orderColor`)
- 45차 완료 시 "완주 기념 보기" 버튼 → 1차부터 차례로 그리는 재생 후 축하 카드(통계·전체 목록)
- GPX는 산행 기획 당시 계획 경로라 거리·오르막은 "계획 기준, 약" 값으로 표시

### 배포

GitHub Actions (`deploy.yml`)가 저장소 이름을 기반으로 `NUXT_APP_BASE_URL`을 동적으로 설정하여 `npm run generate`를 실행하고 GitHub Pages에 퍼블리시. `dist` 디렉토리는 `.output/public`의 심볼릭 링크.

### 새 구간 추가 방법

산행 완료 후 아래 순서로 진행:

1. 완료 구간 GPX를 `public/completed/`에 추가
2. **GPX의 첫 번째 `<name>` 태그에 차수를 포함** — 예: `<name>43차 41구간 대관령 닭목령 (2026/11/14)</name>`
   - 스크립트가 이름 속 `N차`(위치 무관)를 읽어 타임라인 순서와 진행 현황(`N / 45차 완료`)을 계산함
   - 차수가 없으면 `order: 999`로 타임라인 맨 뒤에 붙고 진행 현황 계산에서 제외됨
3. 같은 GPX를 `public/data/`에도 추가 (없거나 파일명이 다를 경우)
4. `node scripts/generate-gpx-list.cjs` 실행 — `data/filelist.json`, `completed/filelist.json`, `completed/timeline.json` 갱신
5. `completed/timeline.json`에서 새 항목의 `order`가 의도한 차수인지 확인
6. GPX 파일 + `filelist.json` + `timeline.json`을 함께 커밋하고 push (push 시 GitHub Actions가 자동 배포)

전체 산행은 45차(2026/11/28)가 마지막이며, `pages/index.vue`의 `TOTAL_HIKES` 상수(45)로 관리됨.
