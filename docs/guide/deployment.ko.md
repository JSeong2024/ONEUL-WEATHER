# 직접 배포 및 관리

<p align="center"><a href="../README.ko.md">README.ko</a> · <a href="deployment.md">English</a> · <a href="parameters.ko.md">URL 매개변수</a></p>

## Cloudflare Worker 배포

Node.js 22 이상과 Workers를 사용할 수 있는 Cloudflare 계정이 필요합니다. 저장소 최상위 폴더에서 아래 명령을 실행합니다.

```bash
npm install
npm run check
npx wrangler login
npm run deploy
npm run smoke:worker -- https://oneul-weather.oneul.workers.dev
```

이미 설정된 로컬 저장소에서는 설치 및 검증 전에 `git pull --ff-only origin main`으로 최신 소스를 가져옵니다. 일반적인 배포에서는 추적 중인 미리보기 번들을 다시 생성할 필요가 없습니다. 공통 렌더러를 변경한 경우에만 `npm run build:preview`를 실행하고 생성 파일을 함께 커밋하세요.

배포 후 Wrangler가 출력한 HTTPS 주소의 `/health`를 열어 배포 버전과 `weatherJSON`, `advancedForecast`, `bannerPlacement`, `weatherTimeEpoch` 지원 여부를 확인합니다. 유효한 지역으로 `/weather.svg` 및 `/weather.json`을 확인하세요. JSON 경로는 정규화된 기상 데이터와 이전 데이터 사용 여부를 반환하며 Worker의 기상 캐시와 요청 제한을 공유합니다.

```bash
curl -s "https://oneul-weather.oneul.workers.dev/health"
curl -s "https://oneul-weather.oneul.workers.dev/weather.json?region=1165000000&lang=ko"
```

직접 운영 시 예시 주소를 자신의 Worker 주소로 바꿉니다. `npm run smoke:worker -- https://자신의-Worker-주소`는 배포 버전, JSON, 고급 SVG 및 기존 URL 호환성을 검사합니다. 설정 페이지를 연결하려면 [`docs/service.js`](../service.js)의 `publicEndpoint`와 [`docs/index.html`](../index.html)의 CSP에 허용된 Worker 주소를 변경하세요. 현재 설정 페이지에는 Worker 주소 입력 기능이 없습니다. GitHub Pages 또는 HTTPS 정적 호스팅을 통해 `docs/`를 게시합니다. 로컬 Worker 개발에는 `npm run dev`를 사용합니다.

## 기상청 API 연동

[기상청 단기예보 조회서비스](https://www.data.go.kr/data/15084084/openapi.do)의 일반 인증키(Decoding)를 발급받아 Worker 시크릿으로 등록합니다. 공개 URL이나 브라우저 코드에 인증키를 포함하지 마세요.

```bash
npx wrangler secret put KMA_SERVICE_KEY
```

예약 SVG 생성에도 기상청 자료를 사용하려면 저장소의 **Settings → Secrets and variables → Actions**에 `KMA_SERVICE_KEY`를 등록합니다. 위젯 출처와 관측 시각을 확인하세요. 기상청 자료가 없으면 Open-Meteo로 대체하며 오전·오후 요약은 기상청 자료 병합 후 시간별 데이터로 계산합니다. 일부 기상청 자료가 있지만 오늘의 최고·최저 예보가 누락된 경우 최대 24시간 전 예보를 확인할 수 있습니다.

## 저장소 SVG 자동 갱신

예약 워크플로는 한국어·영어 City와 Classic SVG, 지역명 없는 City 및 기존 호환용 SVG를 생성하고 변경 파일을 `main`에 커밋합니다. 15분 간격으로 예약되며 실제 실행은 지연될 수 있습니다. 저장소 콘텐츠 쓰기 권한이 필요합니다.

<table align="center">
  <thead>
    <tr><th>스타일</th><th>영어</th><th>한국어</th></tr>
  </thead>
  <tbody>
    <tr><td>City</td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg">SVG</a></td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg">SVG</a></td></tr>
    <tr><td>Classic</td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.classic.svg">SVG</a></td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.classic.ko.svg">SVG</a></td></tr>
    <tr><td>지역명 없는 City</td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.noname.svg">SVG</a></td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.noname.ko.svg">SVG</a></td></tr>
  </tbody>
</table>

수동 갱신은 [Update weather](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml)에서 `main` 브랜치의 **Run workflow**를 실행합니다. 기본 지역은 [`scripts/refresh.js`](../../scripts/refresh.js)에서 변경합니다. 예약 SVG는 요청 시 생성되는 Worker 위젯과 별개이며, 관측·모델 기준 시각과 이미지 생성 시각도 구분됩니다.

## 검증 및 유지보수

<table align="center">
  <thead>
    <tr><th>명령어</th><th>역할</th></tr>
  </thead>
  <tbody>
    <tr><td><code>npm run check</code></td><td>에셋, 미리보기 번들 및 Node.js 테스트 통합 검사</td></tr>
    <tr><td><code>npm run build:preview</code></td><td>브라우저 렌더러 재생성</td></tr>
    <tr><td><code>npm run verify:preview</code></td><td>미리보기 엔진 동기화 검사</td></tr>
    <tr><td><code>npm run verify:assets</code></td><td>이미지 에셋 검사</td></tr>
    <tr><td><code>npm run refresh</code></td><td>예약 SVG 로컬 생성</td></tr>
  </tbody>
</table>

[Browser UI 워크플로](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/browser.yml)는 고정 기상 데이터를 사용해 Chromium에서 반응형 레이아웃과 조작 기능을 검사합니다. [Optimize artwork 워크플로](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/optimize-artwork.yml)는 PNG 경량화 및 품질 검사용 개발 도구이며 실행 환경 의존성이 아닙니다. 최적화한 에셋을 main에 커밋할 수 있습니다.

## 정식 배포 검증

공식 Worker를 배포한 뒤 `npm run smoke:worker`와 `node scripts/smoke-global.mjs --worker`를 실행합니다. 수동 [Release 검증 및 공개 워크플로](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/publish-release.yml)는 자동 테스트, 브라우저 회귀 검사, 운영 Worker와 Pages 검증을 수행합니다. 기본값은 검증만 수행하는 방식입니다. 공개 옵션을 명시적으로 선택하고 모든 검사가 성공한 경우에만 Release를 생성합니다. 워크플로에서 Worker를 자동 배포하지 않습니다.

## 서비스 한도 및 이용 조건

현재 Worker 설정은 Cloudflare 위치별로 클라이언트 요청을 60초당 30회, 외부 기상 조회 작업을 60초당 20회로 제한합니다. 정상 기상 데이터는 일반적으로 10분(대기질 누락 시 1분) 캐시합니다. 장애 시 같은 현지 예보 날짜의 이전 조회 자료를 최대 30분 동안 사용하며 이전 데이터임을 표시합니다. SVG 캐시 헤더는 일반적으로 5분이며 상황에 따라 더 짧아질 수 있습니다. GitHub 이미지 캐시로 표시가 지연될 수 있습니다.

공개 운영 전에 관련 이용 조건을 확인하세요:

- [Open-Meteo 이용 약관](https://open-meteo.com/en/terms)
- [OpenStreetMap 타일 정책](https://operations.osmfoundation.org/policies/tiles/)
- [Cloudflare Workers 이용 한도](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare 요청 제한](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
