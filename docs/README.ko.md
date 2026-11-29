# ONEUL WEATHER

[English](../README.md)

ONEUL WEATHER는 GitHub 프로필 및 README에 날씨 정보를 표시하는 SVG 위젯입니다. 지정한 좌표의 현재 날씨와 최대 7일간의 예보를 제공하며, 기상 데이터는 Open-Meteo에서 수집합니다.

<p align="center">
  <img src="live/weather.city.ko.svg" width="480" alt="청주시 서원구 현재 날씨">
</p>
<p align="center"><a href="https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko#location-title">지역 변경</a> · <a href="https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko#design-title">위젯 설정</a></p>

위젯은 GitHub Actions를 통해 주기적으로 갱신됩니다. 대표 이미지는 도시 (2D) 스타일입니다. [Pixel 위젯](live/weather.ko.svg) · [Classic 위젯](live/weather.classic.ko.svg) 첫 갱신 전에는 기상 데이터 대기 안내가 표시됩니다.

## 자동 갱신

`main` 브랜치에 변경 사항을 병합한 후 GitHub의 Actions 탭에서 **Update weather** 워크플로를 확인합니다. 최초 실행이 완료되지 않았다면 **Run workflow**를 선택하여 실행합니다.

워크플로는 15분 간격(매시 7·22·37·52분)으로 기상 데이터를 조회하여 도시 (2D), Pixel, Classic 스타일의 영문·한국어 SVG 파일을 갱신합니다. 생성된 이미지 파일을 `main`에 커밋할 수 있어야 하며, 브랜치 보호 규칙이나 조직 정책에 따라 실행이 제한될 수 있습니다.

기본 지역은 청주시 서원구입니다. 지역을 변경하려면 `scripts/refresh.js`의 좌표와 표시 이름을 수정합니다. 저장소의 자동 갱신 이미지는 Cloudflare 배포 없이 사용할 수 있습니다. URL에서 임의의 지역을 지정하려면 Worker를 배포해야 합니다.

## 공개 서비스 설정

공용 Worker 주소를 연결할 수 있으며, 초기 설정에는 운영 주소가 포함되어 있지 않습니다.

1. [Open-Meteo 이용 약관](https://open-meteo.com/en/terms)과 호출 한도를 확인합니다. 무료 호스팅 API는 비상업적 이용에 한해 제공됩니다.
2. 의존성을 설치하고 `npx wrangler login`으로 Cloudflare 계정에 인증한 뒤 `npm run deploy`를 실행합니다. 인증 정보는 저장소에 포함하지 않습니다.
3. 배포된 주소의 `/health`와 `/weather.svg?lat=36.625&lon=127.461&style=pixel`에 접속하여 정상 응답을 확인합니다.
4. `docs/service.js`의 `publicEndpoint`에 검증된 HTTPS 주소를 지정하고 GitHub Pages에 게시합니다. 주소를 등록하기 전에는 자체 배포 Worker를 직접 지정할 수 있습니다.

공용 주소가 등록되면 Worker 입력란을 숨기고 설정 변경 후 900ms의 지연을 두어 미리보기를 갱신합니다. 자체 배포 모드에서는 350ms 후 브라우저 미리보기를 갱신합니다. 짧은 지역명의 첫 검색 결과가 없으면 알려진 행정구역 이름과 로마자 표기로 재검색합니다. 설정 페이지는 한국어·영어·일본어를 지원하며 페이지 언어를 변경하면 새로 로드됩니다. Markdown 및 가운데 정렬 HTML 삽입 코드를 생성할 수 있습니다. 상태 확인 기능은 Worker의 응답 상태를 확인하며 외부 기상 API의 정상 작동을 보장하지 않습니다.

### 요청 제한

Cloudflare 위치별로 클라이언트당 분당 30회, 캐시 미적중에 따른 외부 조회는 분당 20회로 제한합니다. 이는 지역별 근사 제한이며 전 세계 합산 일일 한도를 보장하지 않습니다. 캐시 미적중 시 기상·대기질 API를 각각 호출할 수 있으며 데이터 조회량에 따라 제공자의 요청 산정 방식이 달라질 수 있습니다. 공개 범위를 확대하기 전 사용량을 확인하고 적절한 요금제 또는 전역 사용량 제한을 마련합니다. Cloudflare 무료 플랜의 요청 및 CPU 제한은 천문 계산에도 적용됩니다. 애플리케이션은 IP 주소를 별도로 기록하지 않으며 Cloudflare 인프라에서는 요청 메타데이터를 처리할 수 있습니다.

[Cloudflare 요청 제한](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) 및 [Workers 이용 한도](https://developers.cloudflare.com/workers/platform/limits/)를 참고합니다.

## 설치 및 배포

Node.js 22 이상과 Cloudflare Workers 계정이 필요합니다. 저장소의 최상위 디렉터리에서 다음 명령을 실행합니다.

```sh
npm install
npm test
npm run dev
```

브라우저에서 `http://localhost:8787/weather.svg?lat=36.625&lon=127.461&name=%EC%B2%AD%EC%A3%BC%EC%8B%9C%20%EC%84%9C%EC%9B%90%EA%B5%AC&lang=ko`에 접속하여 위젯을 확인합니다. Cloudflare에 배포하려면 다음 명령을 실행합니다.

```sh
npx wrangler login
npm run deploy
```

배포 결과에 표시된 Worker 주소를 복사합니다. 이 버전에는 운영 서비스 주소가 포함되어 있지 않습니다.

## 위젯 사용

README의 이미지 주소에 Worker 주소와 지역 좌표를 지정합니다. 다음 예시의 `YOUR-WORKER.example.com`은 배포한 Worker의 호스트 이름으로 변경해야 합니다.

```html
<p align="center">
  <img src="https://YOUR-WORKER.example.com/weather.svg?lat=36.625&amp;lon=127.461&amp;name=%EC%B2%AD%EC%A3%BC%EC%8B%9C%20%EC%84%9C%EC%9B%90%EA%B5%AC&amp;lang=ko&amp;unit=c&amp;theme=auto" alt="청주시 서원구 날씨">
</p>
```

지역명은 화면에 표시되는 이름이며, 실제 기상 데이터는 위도와 경도를 기준으로 조회합니다. 예시에서는 충북대학교의 참고 좌표를 사용합니다.

### 요청 매개변수

`GET /weather.svg`

| 이름 | 필수 | 허용 값 | 기본값 |
| --- | --- | --- | --- |
| `lat` | 예 | 위도 −90~90 | 없음 |
| `lon` | 예 | 경도 −180~180 | 없음 |
| `name` | 아니요 | 표시 이름, 1~48자 | 좌표 |
| `lang` | 아니요 | `ko`, `en`, `ja` | `en` |
| `unit` | 아니요 | `c`(섭씨), `f`(화씨) | `c` |
| `theme` | 아니요 | `light`, `dark`, `auto`, `custom` | `auto` |
| `animated` | 아니요 | `true`, `false` | `true` |
| `style` | 아니요 | `classic`, `pixel`, `city` | `classic` |
| `scene` | 아니요 | `auto`, `dust` (Pixel 배경 미리보기) | `auto` |
| `eclipse` | 아니요 | `auto`, `off` 또는 식 미리보기 모드(Pixel 전용) | `auto` |

한글, 일본어, 공백 등을 URL에 포함할 때는 URL 인코딩을 적용합니다. 좌표는 소수점 셋째 자리까지 반올림되며, 긴 지역명은 위젯에서 생략될 수 있습니다.

## 지역 설정 및 위젯 생성

[위젯 생성 페이지](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko)는 `docs` 디렉터리를 로컬 웹 서버에서 제공하거나 GitHub Pages로 게시하여 사용할 수 있습니다. 지역명을 검색하고 국가·지역을 선택한 뒤 검색 결과를 행정구역으로 필터링할 수 있습니다. 검색 결과에는 좌표와 제공되는 시간대 정보가 표시됩니다. 지역 검색에는 [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)와 GeoNames 데이터를 사용하며, 지역과 언어에 따라 검색 범위가 다를 수 있습니다.

지도에서 위치를 선택하거나 브라우저의 현재 위치 기능을 사용할 수 있으며, 좌표 직접 입력도 지원합니다. 지도는 요청 시 Leaflet과 OpenStreetMap 타일을 불러옵니다. 지도 및 현재 위치 선택은 좌표를 제공하며 주소 역변환은 지원하지 않습니다. 좌표는 소수점 셋째 자리까지 반올림되며 표시 이름은 직접 수정할 수 있습니다.

현재 위치는 사용자가 버튼을 선택한 경우에만 요청하며 HTTPS 또는 localhost 환경이 필요합니다. 설정 페이지는 위치 정보를 별도로 저장하지 않습니다. 지역 검색어는 Open-Meteo로, 지도 요청은 지도 제공자로 전송됩니다. 생성된 위젯 URL에는 좌표가 포함되므로 공개 README에 게시하면 해당 좌표도 공개됩니다.

지역 검색, 위치 선택 및 브라우저 미리보기에는 Worker가 필요하지 않습니다. 자체 배포 모드에서는 브라우저에서 Open-Meteo 기상 데이터를 직접 조회하고 공통 렌더러를 사용합니다. 동일 좌표의 데이터는 메모리에서 최대 10분간 재사용합니다. 조회에 실패하면 예시 데이터임을 표시합니다. Pixel 에셋은 공개 저장소에서 불러옵니다. 브라우저에서는 일식·월식 수동 미리보기를 지원하며 실제 발생 판정은 Worker에서 수행합니다. 외부에 게시할 라이브 위젯 주소를 생성하려면 배포된 Worker 주소가 필요합니다. 기존 저장소의 자동 갱신 예시는 유지합니다. 공개 서비스를 운영할 때는 [OpenStreetMap 타일 이용 정책](https://operations.osmfoundation.org/policies/tiles/)과 Open-Meteo 이용 약관을 확인합니다.

## 사용자 설정 (v0.5.0)

Compact는 현재 기상 정보만 표시하며 Standard는 기존 구성(3일·6시간), Extended는 7일·24시간 예보를 표시합니다. 일별 및 시간별 예보, 상세 정보, 추가 기상 지표를 독립적으로 선택할 수 있습니다.

| 매개변수 | 허용 값 |
| --- | --- |
| `layout` | `compact`, `standard`, `extended` |
| `days` | `0`, `3`, `5`, `7` |
| `hours` | `0`, `6`, `12`, `24` |
| `sections` | `details,daily,metrics,hourly` 중 선택 또는 `none` |
| `motion` | `celestial,clouds,precipitation,atmosphere` 중 선택 또는 `none` |
| `theme` | `light`, `dark`, `auto`, `custom` |
| `bg`, `fg`, `accent` | 6자리 HEX 색상 (Custom 테마 전용, `#`는 `%23`으로 인코딩) |

명시한 옵션은 레이아웃 기본값보다 우선합니다. 모션 설정은 움직임만 제한하며 해당 기상 요소의 정적인 이미지는 유지합니다. 데이터 출처와 기상 모델 시각은 항상 표시합니다. GitHub Pages에서 설정 페이지를 게시한 후 README의 지역 변경 및 위젯 설정 링크를 사용할 수 있습니다.

## 위젯 디자인

- **Classic:** 기존 날씨 아이콘과 기상 정보 중심의 디자인입니다.
- **Pixel:** 날씨와 현지 낮·밤 상태에 따라 픽셀 아트 풍경이 달라집니다. 강수량에 따라 빗방울과 눈송이의 밀도를 조절합니다.

Worker 주소에 `&style=pixel`을 추가하면 Pixel 스타일을 사용할 수 있습니다. 기존 요청과의 호환성을 위해 API 기본값은 Classic으로 유지합니다. README 대표 이미지는 도시 (2D)이며, Classic 이미지는 `live/weather.classic.ko.svg`에서 확인할 수 있습니다.

풍경은 기상 상태를 표현한 그래픽이며 실제 지역의 경관, 적설 깊이 또는 달의 위치를 나타내지 않습니다. 달의 위상은 Astronomy Engine을 통해 렌더링 시각을 기준으로 계산합니다. 애니메이션은 `animated=false`로 비활성화할 수 있습니다.

### Pixel 배경 에셋

`assets/pixel/backgrounds/`의 220×72 PNG 배경 12종을 SVG 내부에 삽입하여 2배 크기로 표시합니다. 맑음, 흐림, 비, 눈, 안개, 황사 배경을 낮·밤으로 구분합니다. `npm run prepare:assets`는 파일 규격을 검사하고 삽입용 모듈을 생성합니다. 테스트, 개발 서버, 배포 및 자동 갱신 명령에서 이 작업을 자동 실행합니다.

황사 배경은 `style=pixel&scene=dust`를 지정하여 미리 볼 수 있습니다. PM10 농도만으로 황사를 판단하지 않으며, 이 옵션은 황사 관측 또는 특보를 의미하지 않습니다. 자동 모드에서는 기상 코드와 현지 낮·밤 상태를 사용합니다.

### Pixel Animation System (v0.3.2)

기존 배경과 별도로 태양·달·별, 구름·안개·황사, 강수 입자, 번개 및 날씨 아이콘 스프라이트를 사용합니다. 현재 날씨, 시간별 및 일별 예보의 아이콘에도 Pixel 스타일을 적용합니다. 스프라이트 시트는 SVG 내부에서 한 번씩 정의하여 재사용합니다. 연못과 물웅덩이는 배경 이미지에만 표시하며 물 튐 및 파문 효과는 적용하지 않습니다.

배경 12종과 애니메이션 시트 11종을 `assets/pixel/` 아래에 배치합니다. `npm run verify:assets`로 전체 파일 규격을 검사할 수 있습니다. 애니메이션 시트 전체가 없는 경우 기존 렌더러를 사용하고, 일부 파일만 누락된 경우 검사를 실패 처리합니다. `animated=false`에서는 정적인 프레임을 표시합니다. 모션 감소 환경 설정도 지원합니다.

황사 배경은 시각적 미리보기이며, 실제 황사 발생 판정은 제공하지 않습니다.

### 천문 현상 (v0.3.3)

[Astronomy Engine](https://github.com/cosinekitty/astronomy)을 사용하여 요청 좌표와 렌더링 시점의 UTC 시각에 따른 달의 위상과 일식·월식 발생 구간을 계산합니다. 해당 천체가 관측 지역의 지평선 위에 있는 경우에만 식을 표시합니다. 구름이나 강수로 천체가 가려질 수 있으며, 식의 진행 단계와 색상은 시각적 표현으로 실제 가려진 면적, 방향 또는 고도를 정확하게 재현하지 않습니다.

`assets/pixel/eclipse/`에 투명 PNG 시트 5개(스프라이트 27종)를 배치합니다. `npm run verify:assets`로 전체 에셋 규격을 확인할 수 있습니다.

`eclipse=off`로 식 표시를 비활성화할 수 있습니다. `style=pixel&eclipse=solar-total`과 같이 지정하면 실제 발생 여부와 무관하게 미리보기를 표시합니다. 지원 모드는 `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`입니다. 미리보기는 별도 문구로 구분하며 기상 데이터는 변경하지 않습니다. 다이아몬드 링은 미리보기에서만 지원합니다.

자동 갱신은 15분 간격으로 예약합니다. 지속 시간이 짧은 식의 단계는 표시되지 않을 수 있으며 이미지 캐시 지연도 발생할 수 있습니다. 본 위젯은 관측 안내 또는 실시간 특보를 제공하지 않습니다. 적절한 태양 관측용 보호 장비 없이 태양을 직접 보지 마십시오.

## 기상 데이터 및 갱신

현재 기온과 체감온도는 소수점 첫째 자리까지 표시합니다. 상대습도, 당일 최대 강수확률, 풍향·풍속, 자외선지수, 미세먼지(PM10) 및 초미세먼지(PM2.5) 농도, 일출·일몰, 시간별 예보(6·12·24시간)와 일별 예보(3·5·7일)를 제공합니다. 대기질 데이터는 Open-Meteo를 통해 제공되는 CAMS ENSEMBLE 자료를 사용하며, 조회할 수 없는 항목은 대시(—)로 표시합니다. 표시 시각은 해당 지역의 기상 모델 데이터 시각입니다.

기상 데이터는 Cloudflare 캐시 위치별로 최대 10분간 보관합니다. 기상과 대기질 데이터는 병렬로 조회하며, 대기질 조회에 실패하면 기상 정보는 유지하고 캐시 유효 기간을 1분으로 단축합니다. SVG 응답은 일반적으로 5분간 캐시하며, 실제 식이 진행 중이거나 대기질 정보가 없으면 1분간 캐시합니다. ETag가 일치하는 조건부 요청에는 이미지 본문 없이 HTTP 304로 응답합니다. GitHub 이미지 캐시와 기상 모델의 갱신 주기에 따라 실제 표시 시각에는 차이가 발생할 수 있습니다.

위젯은 기상 모델 데이터를 사용하므로 특정 건물이나 거리의 실측값과 다를 수 있습니다. 날씨 아이콘 또는 픽셀 풍경에는 CSS 애니메이션을 적용합니다. `animated=false`를 지정하거나 운영체제의 동작 줄이기 설정을 사용하면 애니메이션을 제한할 수 있습니다. 이미지 뷰어에 따라 동작 여부가 달라질 수 있습니다. 일시적인 기상 데이터 조회 실패 시 최대 두 번 재시도합니다. 성공한 조회의 정규화 데이터를 `docs/live/weather-data.json`에 한 건 저장하며, 설정 좌표가 일치하는 경우에만 재사용합니다. 이후 조회에 실패하면 이전 데이터의 원래 시각을 유지하고 안내 문구를 표시합니다. 이전보다 오래된 모델 데이터는 채택하지 않습니다. 유효한 저장 데이터가 없으면 기존 이미지를 유지하고 작업을 실패 처리합니다. 자동 갱신 이미지에는 기상 데이터 시각과 이미지 생성 시각을 구분하여 표시하며, 생성 시점에 데이터가 45분 이상 오래된 경우 갱신 지연을 안내합니다. GitHub Actions의 예약 실행 자체가 누락되면 정적 SVG의 안내 문구도 갱신되지 않습니다.

공개 서비스를 운영하기 전에 [Open-Meteo 이용 약관](https://open-meteo.com/en/terms)과 호출 한도를 확인하고, 필요에 따라 Cloudflare 요청 제한을 설정합니다.

## 검증

공통 렌더러를 변경한 경우 `npm run build:preview`로 브라우저 모듈을 다시 생성합니다. CI에서 생성 파일의 최신 상태를 검사합니다.


Tests 워크플로는 PNG 28개와 브라우저 렌더러의 최신 상태를 검사하고 회귀 테스트를 실행합니다. 자동 갱신 작업은 에셋 검증과 삽입용 모듈 생성만 수행하며 전체 회귀 테스트를 반복하지 않습니다. 자동 갱신 시 영문 및 한국어 위젯의 천문 계산 결과를 공유하며, 내용이 동일한 이미지 파일은 다시 기록하지 않습니다. 의존성 설치 후 `npm run verify:assets` 및 `node --test`로 검사할 수 있습니다.

## 라이선스

소스 코드는 [MIT License](../LICENSE)에 따라 배포합니다. 기상 데이터 출처는 [Open-Meteo](https://open-meteo.com/)입니다.

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/oneul/main/.github/assets/logo_ONEUL_01.png"
       width="10%" alt="ONEUL">
</p>


## 도시 (2D) 배경

설정 화면에서 **도시 (2D)**를 선택합니다. Worker 배포 주소에서는 `style=city`를 사용합니다. 저장소 기본 위치의 도시 위젯은 Worker 없이 GitHub Actions로 생성되며, 출력 경로는 `docs/live/weather.city.svg`와 `docs/live/weather.city.ko.svg`입니다.

1. `ONEUL_WEATHER_2D_City_WebP_11.zip`의 WebP 11장을 파일명 그대로 `assets/city/backgrounds/`에 넣습니다. 맑은 낮 기준 이미지 `00_clear-day.webp`도 포함되어 있습니다.
2. `npm run verify:assets`로 확인하고 병합합니다. 필요하면 Actions에서 **Update weather**를 수동 실행합니다.

선택한 880×495 WebP 한 장을 SVG에 바로 포함합니다. 배경이 빠진 경우 같은 시간대의 흐림 또는 맑음 배경을 사용하며, 대체 배경도 없으면 날씨 카드만 표시합니다. 구름 조금 낀 밤은 흐린 밤 배경을 사용합니다. 안개는 낮과 밤에 같은 이미지를 표시하며 황사 배경은 `scene=dust`로 미리 볼 수 있습니다. 도시 배경과 천체 레이어는 정지 이미지입니다. 맑거나 구름이 조금 낀 낮에는 태양을, 맑은 밤에는 8단계로 나눈 달의 위상을 표시합니다. 삭에는 달을 표시하지 않습니다.

투명 배경 WebP 달 에셋 7장을 `assets/city/celestial/`에 `waxing-crescent.webp`, `first-quarter.webp`, `waxing-gibbous.webp`, `full.webp`, `waning-gibbous.webp`, `last-quarter.webp`, `waning-crescent.webp`로 배치합니다. 정사각형 투명 캔버스에서 원반의 중심과 지름을 통일합니다. 선택한 WebP는 변환 없이 SVG에 삽입합니다. 해당 위상의 WebP가 없으면 기존 SVG 달을 표시합니다.
