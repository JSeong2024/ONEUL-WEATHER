# ONEUL WEATHER

GitHub 프로필과 README에 현재 날씨와 예보를 표시하는 위젯입니다.

[English](../README.md) · [위젯 설정](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko) · [날씨 갱신 워크플로](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml)

<p align="center"><img src="live/weather.city.ko.svg" width="480" alt="청주시 서원구 도시 날씨 위젯"></p>

## 위젯 스타일

| 스타일 | 표시 내용 | 실시간 예시 |
| --- | --- | --- |
| **도시 (2D)** | 날씨별 손그림 수변 풍경, 달 위상, 일식·월식 | [English](live/weather.city.svg) · [한국어](live/weather.city.ko.svg) |
| **Pixel** | 날씨와 일월식 효과가 움직이는 픽셀 풍경 | [English](live/weather.svg) · [한국어](live/weather.ko.svg) |
| **Classic** | 간결한 일러스트 아이콘과 기상 정보 | [English](live/weather.classic.svg) · [한국어](live/weather.classic.ko.svg) |

## 빠른 시작

1. **기본 위젯 삽입.** 아래 Markdown을 복사하면 청주시 날씨를 표시할 수 있습니다. GitHub Actions가 SVG를 갱신하므로 Worker 배포 없이 사용할 수 있습니다.
2. **다른 지역 미리보기.** 위젯 설정을 열고 지역과 스타일을 선택합니다.
3. **원하는 지역의 위젯 삽입.** Worker를 배포하고 위젯 설정에 배포 주소를 입력해 삽입 코드를 생성합니다.

```markdown
![ONEUL WEATHER](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg)
```

## 설정 및 관리

<details>
<summary>자동 갱신 및 기본 지역</summary>

## 날씨 자동 갱신

`main` 브랜치에 변경 사항을 병합한 후 GitHub의 Actions 탭에서 **Update weather** 워크플로를 확인합니다. 최초 실행이 완료되지 않았다면 **Run workflow**를 선택하여 실행합니다.

워크플로는 15분 간격(매시 7·22·37·52분)으로 기상 데이터를 조회하여 도시 (2D), Pixel, Classic 스타일의 영문·한국어 SVG 파일을 갱신합니다. GitHub Actions에서 예약 실행이 지연되거나 누락될 수 있습니다. 생성된 이미지 파일을 `main`에 커밋할 수 있어야 하며, 브랜치 보호 규칙이나 조직 정책에 따라 실행이 제한될 수 있습니다.

기본 지역은 청주시 서원구입니다. 지역을 변경하려면 `scripts/refresh.js`의 좌표와 표시 이름을 수정합니다. 저장소의 자동 갱신 이미지는 Cloudflare 배포 없이 사용할 수 있습니다. URL에서 임의의 지역을 지정하려면 Worker를 배포해야 합니다.

</details>

<details>
<summary>위젯 설정, 레이아웃 및 디자인</summary>

## 지역 및 위젯 설정

[위젯 생성 페이지](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko)는 `docs` 디렉터리를 로컬 웹 서버에서 제공하거나 GitHub Pages로 게시하여 사용할 수 있습니다. 지역명을 검색하고 국가·지역을 선택한 뒤 검색 결과를 행정구역으로 필터링할 수 있습니다. 국내 행정구역 선택과 한국어 지명 검색에는 기상청 공식 격자·행정구역 자료를 사용합니다. 시·도, 시·군·구, 읍·면·동을 선택하고 기본·간략·전체 표시 이름을 지정할 수 있습니다. 해외 및 지원되지 않는 이름은 [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)와 GeoNames 데이터를 이용합니다.

지도에서 조회할 지역을 선택하거나 좌표를 직접 입력할 수 있습니다. 지도는 요청 시 Leaflet과 OpenStreetMap 타일을 불러옵니다. 지도에서 선택한 지점은 가까운 국내 행정구역 대표 지점을 기준으로 이름을 추천합니다. 이는 행정구역 경계 판정이 아니므로 표시 이름을 확인하거나 직접 수정합니다. 해외 임의 좌표는 표시 이름을 직접 지정할 수 있습니다. 좌표는 소수점 셋째 자리까지 반올림되며 표시 이름은 직접 수정할 수 있습니다.

설정 페이지는 사용자의 실제 위치가 아닌 직접 지정한 기상 정보 조회 대상 지역을 사용합니다. 기기의 현재 위치를 요청하거나 IP 주소를 기반으로 위치를 추정하지 않으며, 지역 설정을 별도로 저장하지 않습니다. 지역 검색어와 조회 대상 좌표는 기상 데이터 제공처로, 지도 요청은 OpenStreetMap으로 전송됩니다. 호스팅 및 외부 서비스 제공처에서는 일반적인 네트워크 요청 정보를 처리할 수 있습니다. 생성된 위젯 URL에는 조회 대상의 행정구역코드 또는 좌표가 포함됩니다. 공개 README에 게시하면 해당 정보도 공개됩니다. 개인을 식별할 수 있는 주소나 위치는 지정하지 않도록 유의하시기 바랍니다.

지역 검색, 위치 선택 및 브라우저 미리보기에는 Worker가 필요하지 않습니다. 자체 배포 모드에서는 브라우저에서 Open-Meteo 기상 데이터를 직접 조회하고 공통 렌더러를 사용합니다. 동일 좌표의 데이터는 메모리에서 최대 10분간 재사용합니다. 조회에 실패하면 예시 데이터임을 표시합니다. 에셋은 공개 저장소에서 불러옵니다. 설정 화면에서는 일식·월식을 수동으로 미리 볼 수 있으며, 실제 발생 여부는 Worker와 자동 갱신 위젯에서 계산합니다. 외부에 게시할 라이브 위젯 주소를 생성하려면 배포된 Worker 주소가 필요합니다. 공개 서비스를 운영할 때는 [OpenStreetMap 타일 이용 정책](https://operations.osmfoundation.org/policies/tiles/)과 Open-Meteo 이용 약관을 확인합니다.

## 레이아웃 및 디자인

Compact는 현재 기상 정보만 표시합니다. Standard와 Extended는 오늘·내일 예보와 함께 시간별 예보를 각각 6시간, 24시간 표시합니다. 오늘과 내일의 예상 최고·최저를 표시하고, 내일 카드에는 날씨 아이콘도 표시합니다. 일별 및 시간별 예보, 상세 정보, 추가 기상 지표를 독립적으로 선택할 수 있습니다.

| 매개변수 | 허용 값 |
| --- | --- |
| `layout` | `compact`, `standard`, `extended` |
| `days` | `0`(끄기), `2`(오늘·내일). 기존 `3`, `5`, `7`은 `2`로 처리합니다. |
| `hours` | `0`, `6`, `12`, `24` |
| `sections` | `details,daily,metrics,hourly` 중 선택 또는 `none` |
| `motion` | `celestial,clouds,precipitation,atmosphere` 중 선택 또는 `none` |
| `theme` | `light`, `dark`, `auto`, `custom` |
| `bg`, `fg`, `accent` | 6자리 HEX 색상 (Custom 테마 전용, `#`는 `%23`으로 인코딩) |

명시한 옵션은 레이아웃 기본값보다 우선합니다. 모션 설정은 움직임만 제한하며 해당 기상 요소의 정적인 이미지는 유지합니다. 데이터 출처와 기상 모델 시각은 항상 표시합니다. GitHub Pages에서 설정 페이지를 게시한 후 README의 위젯 설정 링크를 사용할 수 있습니다.

</details>

<details>
<summary>Worker 배포 및 공개 서비스 설정</summary>

## 요구 사항

- Node.js 22 이상
- Workers를 활성화한 Cloudflare 계정

## 배포

저장소의 최상위 디렉터리에서 다음 명령을 실행합니다.

```sh
npm install
npm test
npm run dev
```

브라우저에서 로컬 Worker의 `/health`를 확인하고 위젯 생성 페이지에서 조회 지역을 선택합니다. Cloudflare에 배포하려면 다음 명령을 실행합니다.

```sh
npx wrangler login
npm run deploy
```

배포 결과에 표시된 Worker 주소를 복사합니다. 이 버전에는 운영 서비스 주소가 포함되어 있지 않습니다.

## 기상청 API 설정

공공데이터포털 [단기예보 조회서비스](https://www.data.go.kr/data/15084084/openapi.do)의 일반 인증키(Decoding)를 사용합니다. 인증키는 소스 코드, URL, 브라우저 또는 공개 문서에 포함하지 않습니다.

```sh
npm install
npx wrangler login
npm run deploy
npx wrangler secret put KMA_SERVICE_KEY
```

마지막 명령의 입력 프롬프트에 인증키를 입력합니다. 배포 주소의 `/health`와 생성 페이지의 위젯을 확인합니다. 상태 확인은 Worker의 응답 여부만 확인하며 실제 기상청 연동은 위젯의 데이터 출처 및 관측 시각으로 확인합니다. GitHub Actions 자동 갱신에도 적용하려면 저장소의 Settings → Secrets and variables → Actions에서 동일한 이름의 Repository secret을 등록합니다.

국내 행정구역코드를 지정하면 기상청 공식 격자값을 사용합니다. 좌표만 지정한 경우 기존 Asia/Seoul 시간대 및 좌표 범위를 조회 기준으로 사용하며, 이는 정확한 국경 판정이 아닙니다. 오늘 예상 최고·최저는 최신 기상청 발표분을 우선합니다. 빠진 항목은 최대 24시간 전까지의 기상청 발표분에서 같은 날짜의 값을 찾고, 그래도 없으면 Open-Meteo 값을 사용합니다. 저장 데이터에는 최고·최저 각각의 출처와 기상청 발표 시각을 기록합니다. 기상청 실황을 사용하면 같은 관측의 기온·습도·풍속으로 그늘 기준 체감온도를 계산합니다. 습도 또는 풍속이 빠지면 체감온도는 대시(—)로 표시합니다. 내일 날씨 아이콘, 자외선, 일출·일몰과 CAMS 대기질 자료는 Open-Meteo에서 가져옵니다. 실황을 사용하면 관측 시각으로 표시합니다. 인증키가 없거나 기상청 자료가 없으면 Open-Meteo를 사용합니다. Open-Meteo 자체의 장애는 기존 오류 처리에 따릅니다. 브라우저 단독 미리보기에는 인증키를 제공하지 않습니다. 지역 자료는 국문명만 제공하며 다른 언어의 표시 이름은 직접 수정할 수 있습니다.

공개 운영 전 API 호출 한도 및 Cloudflare 무료 플랜의 CPU 사용량을 실제로 확인합니다. 격자·발표 시각별 Worker 캐시는 지역별이며 전역 호출량 제한을 보장하지 않습니다.

## 공개 서비스 설정

공식 위젯 생성 페이지는 [공용 Worker](https://oneul-weather.oneul.workers.dev)를 기본으로 사용합니다. 직접 운영하는 경우 다음 절차를 따릅니다.

1. [Open-Meteo 이용 약관](https://open-meteo.com/en/terms)과 호출 한도를 확인합니다. 무료 호스팅 API는 비상업적 이용에 한해 제공됩니다.
2. 의존성을 설치하고 `npx wrangler login`으로 Cloudflare 계정에 인증한 뒤 `npm run deploy`를 실행합니다. 인증 정보는 저장소에 포함하지 않습니다.
3. 배포된 주소의 `/health`와 생성 페이지에서 위젯이 정상 응답하는지 확인합니다.
4. 자체 배포 시 `docs/service.js`의 `publicEndpoint`를 자신의 HTTPS 주소로 지정합니다. 빈 값으로 설정하면 자체 배포 주소를 입력하는 모드를 사용할 수 있습니다.

공용 주소가 등록되면 Worker 입력란을 숨기고 설정 변경 후 900ms의 지연을 두어 미리보기를 갱신합니다. 자체 배포 모드에서는 350ms 후 브라우저 미리보기를 갱신합니다. 짧은 지역명의 첫 검색 결과가 없으면 알려진 행정구역 이름과 로마자 표기로 재검색합니다. 설정 페이지는 한국어·영어·일본어를 지원하며 페이지 언어를 변경하면 새로 로드됩니다. Markdown 및 가운데 정렬 HTML 삽입 코드를 생성할 수 있습니다. 상태 확인 기능은 Worker의 응답 상태를 확인하며 외부 기상 API의 정상 작동을 보장하지 않습니다.

### 요청 제한

Cloudflare 위치별로 클라이언트당 분당 30회, 캐시 미적중에 따른 외부 조회는 분당 20회로 제한합니다. 이는 지역별 근사 제한이며 전 세계 합산 일일 한도를 보장하지 않습니다. 캐시 미적중 시 기상·대기질 API를 각각 호출할 수 있으며 데이터 조회량에 따라 제공자의 요청 산정 방식이 달라질 수 있습니다. 공개 범위를 확대하기 전 사용량을 확인하고 적절한 요금제 또는 전역 사용량 제한을 마련합니다. Cloudflare 무료 플랜의 요청 및 CPU 제한은 천문 계산에도 적용됩니다. 애플리케이션은 IP 주소를 별도로 기록하지 않으며 Cloudflare 인프라에서는 요청 메타데이터를 처리할 수 있습니다.

[Cloudflare 요청 제한](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) 및 [Workers 이용 한도](https://developers.cloudflare.com/workers/platform/limits/)를 참고합니다.

</details>

<details>
<summary>삽입 예시 및 API 매개변수</summary>

## README에 위젯 삽입

[위젯 생성 페이지](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko)에서 지역과 디자인을 선택한 후 Markdown 또는 가운데 정렬 HTML 코드를 복사합니다. 국내 행정구역을 선택하면 v0.7.1 이상 Worker에서 행정구역코드 기반 URL을 생성합니다.

```markdown
![청주시 서원구 날씨](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=ko&style=city)
```

```html
<p align="center">
  <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&amp;lang=ko&amp;style=city" alt="청주시 서원구 날씨">
</p>
```

## 매개변수

`GET /weather.svg`

| 이름 | 필수 | 허용 값 | 기본값 |
| --- | --- | --- | --- |
| `region` | 조건부 | 기상청 행정구역코드 10자리 | 없음 |
| `lat` | 조건부 | 위도 (`region` 미지정 시 필수) | 없음 |
| `lon` | 조건부 | 경도 (`region` 미지정 시 필수) | 없음 |
| `name` | 아니요 | 표시 이름, 1~48자 | 행정구역명 또는 선택한 지역 |
| `lang` | 아니요 | `ko`, `en`, `ja` | `en` |
| `unit` | 아니요 | `c`(섭씨), `f`(화씨) | `c` |
| `theme` | 아니요 | `light`, `dark`, `auto`, `custom` | `auto` |
| `animated` | 아니요 | `true`, `false` | `true` |
| `images` | 아니요 | `true`, `false` (장식 이미지 사용) | `true` |
| `style` | 아니요 | `classic`, `pixel`, `city` | `city` |
| `scene` | 아니요 | `auto`, `dust` (도시·Pixel 배경 미리보기) | `auto` |
| `eclipse` | 아니요 | `auto`, `off` 또는 식 미리보기 모드(도시·Pixel) | `auto` |

좌표는 소수점 셋째 자리까지 반올림하며, 긴 지역명은 위젯에 줄여 표시할 수 있습니다. 자동 테마는 이미지를 표시하는 환경의 색상 설정을 따릅니다. 필요에 따라 테마를 직접 지정할 수 있습니다.

</details>

<details>
<summary>도시 배경, Pixel 에셋 및 천문 현상</summary>

### 도시 (2D)

맑거나 구름이 조금 낀 낮에는 SVG 태양을, 맑은 밤에는 위상에 맞는 WebP 달을 표시합니다. 삭에는 달을 숨깁니다. 일식·월식이 진행 중이면 해당 천체 이미지에 식 전용 PNG를 사용합니다.

| 에셋 | 경로 | 규격 |
| --- | --- | --- |
| 날씨 배경 | `assets/city/backgrounds/` | 880 × 495 WebP 11장 |
| 달 위상 | `assets/city/celestial/` | 256 × 256 투명 WebP 7장 |
| 일식·월식 | `assets/city/eclipse/` | 256 × 256 투명 PNG 7장 |
| 기상 효과 | `assets/city/effects/` | 투명 WebP 4장 |

SVG는 선택한 배경과 천체 이미지 한 장씩을 포함합니다. 배경 파일이 빠지면 같은 시간대의 다른 배경을 사용합니다. 천체 에셋이 빠진 경우에는 가능한 일반 천체 이미지를 사용합니다. `scene=dust`로 황사 배경을 미리 볼 수 있습니다.

도시 스타일은 구름 조금과 흐림일 때 현지 낮·밤에 맞는 구름 WebP를 사용합니다. 맑음일 때는 움직이는 구름을 표시하지 않습니다. 강 안개와 번개에는 `fog-ribbon.webp`와 `lightning.webp`를 사용합니다. 비와 눈은 SVG 입자 효과를 사용합니다. 안개는 이동 중에도 진한 상태를 유지합니다. 브라우저 미리보기는 현재 기상 조건에 필요한 에셋만 불러와 재사용합니다. 일반 렌더링에서 에셋이 누락되면 SVG 대체 효과를 사용하며, 엄격한 에셋 검증에서는 파일 누락 및 규격 오류를 검사합니다. 뇌우 장면에는 비와 번개가 함께 나타납니다. `animated=false`로 정지 장면을 표시하거나 `motion`으로 효과 그룹을 선택할 수 있습니다. 도시 스타일에서 `atmosphere`는 안개와 번개를 제어합니다. 동작 줄이기 환경에서는 움직이는 레이어를 숨깁니다.

맑은 밤의 도시 하늘에서는 별이 서로 다른 주기로 은은하게 반짝입니다. 기존 애니메이션 및 동작 줄이기 설정을 따릅니다. 태양과 달의 위치는 기존과 동일합니다. 설정의 이미지 사용을 끄거나 `images=false`를 지정하면 배경 풍경과 장식 효과를 숨기고 날씨 아이콘과 기상 정보만 표시합니다.

### Pixel 에셋

`assets/pixel/backgrounds/`의 220×72 PNG 배경 12종을 SVG 내부에 삽입하여 2배 크기로 표시합니다. 맑음, 흐림, 비, 눈, 안개, 황사 배경을 낮·밤으로 구분합니다. `npm run prepare:assets`는 파일 규격을 검사하고 삽입용 모듈을 생성합니다. 테스트, 개발 서버, 배포 및 자동 갱신 명령에서 이 작업을 자동 실행합니다.

황사 배경은 `style=pixel&scene=dust`를 지정하여 미리 볼 수 있습니다. PM10 농도만으로 황사를 판단하지 않으며, 이 옵션은 황사 관측 또는 특보를 의미하지 않습니다. 자동 모드에서는 기상 코드와 현지 낮·밤 상태를 사용합니다.

### Pixel 애니메이션 (v0.3.2)

기존 배경과 별도로 태양·달·별, 구름·안개·황사, 강수 입자, 번개 및 날씨 아이콘 스프라이트를 사용합니다. 현재 날씨, 시간별 및 일별 예보의 아이콘에도 Pixel 스타일을 적용합니다. 스프라이트 시트는 SVG 내부에서 한 번씩 정의하여 재사용합니다. 연못과 물웅덩이는 배경 이미지에만 표시하며 물 튐 및 파문 효과는 적용하지 않습니다.

배경 12종과 애니메이션 시트 11종을 `assets/pixel/` 아래에 배치합니다. `npm run verify:assets`로 전체 파일 규격을 검사할 수 있습니다. 애니메이션 시트 전체가 없는 경우 기존 렌더러를 사용하고, 일부 파일만 누락된 경우 검사를 실패 처리합니다. `animated=false`에서는 정적인 프레임을 표시합니다. 모션 감소 환경 설정도 지원합니다.

황사 배경은 시각적 미리보기이며, 실제 황사 발생 판정은 제공하지 않습니다.

### 태양과 달의 이동

도시와 Pixel 스타일은 현지 일출·일몰을 기준으로 태양과 달을 완만한 곡선 위에 표시합니다. 위젯을 새로 열면 현재 지역 시각의 위치에서 시작합니다. 애니메이션이나 천체 모션을 끄면 그 위치에 고정됩니다. 실제 일식·월식 이미지도 같은 경로를 사용하며, 수동 미리보기에서는 천체 위치를 고정합니다.

### 일식·월식

[Astronomy Engine](https://github.com/cosinekitty/astronomy)을 사용하여 요청 좌표와 렌더링 시점의 UTC 시각에 따른 달의 위상과 일식·월식 발생 구간을 계산합니다. 해당 천체가 관측 지역의 지평선 위에 있는 경우에만 식을 표시합니다. 구름이나 강수로 천체가 가려질 수 있으며, 식의 진행 단계와 색상은 시각적 표현으로 실제 가려진 면적, 방향 또는 고도를 정확하게 재현하지 않습니다.

도시 스타일은 식 종류별로 한 장의 손그림을 표시합니다. Pixel 스타일은 `assets/pixel/eclipse/`의 스프라이트 시트 5장을 사용해 대표 진행 단계를 표시합니다. 에셋을 바꾼 뒤에는 `npm run verify:assets`로 규격을 확인합니다.

`eclipse=off`로 식 표시를 비활성화할 수 있습니다. 설정 화면에서 식 종류를 선택하거나 `style=city&eclipse=solar-total`을 지정하면 실제 발생 여부와 무관하게 미리보기를 표시합니다. 지원 모드는 `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`입니다. 미리보기는 별도 문구로 구분하며 기상 데이터는 변경하지 않습니다. 다이아몬드 링은 미리보기에서만 지원합니다.

자동 갱신은 15분 간격으로 예약합니다. 지속 시간이 짧은 식의 단계는 표시되지 않을 수 있으며 이미지 캐시 지연도 발생할 수 있습니다. 본 위젯은 관측 안내 또는 실시간 특보를 제공하지 않습니다. 적절한 태양 관측용 보호 장비 없이 태양을 직접 보지 마십시오.

</details>

<details>
<summary>기상 데이터, 캐시 및 검증</summary>

## 데이터 및 캐시

현재 기온과 체감온도는 소수점 첫째 자리까지 표시합니다. 상대습도, 당일 최대 강수확률, 풍향·풍속, 자외선지수, 미세먼지(PM10) 및 초미세먼지(PM2.5) 농도, 일출·일몰, 시간별 예보(6·12·24시간)와 오늘·내일 예보를 제공합니다. 대기질 데이터는 Open-Meteo를 통해 제공되는 CAMS ENSEMBLE 자료를 사용하며, 조회할 수 없는 항목은 대시(—)로 표시합니다. 표시 시각은 해당 지역의 기상 모델 데이터 시각입니다.

기상 데이터는 Cloudflare 캐시 위치별로 최대 10분간 보관합니다. 기상과 대기질 데이터는 병렬로 조회하며, 대기질 조회에 실패하면 기상 정보는 유지하고 캐시 유효 기간을 1분으로 단축합니다. SVG 응답은 일반적으로 5분간 캐시하며, 실제 식이 진행 중이거나 대기질 정보가 없으면 1분간 캐시합니다. ETag가 일치하는 조건부 요청에는 이미지 본문 없이 HTTP 304로 응답합니다. GitHub 이미지 캐시와 기상 모델의 갱신 주기에 따라 실제 표시 시각에는 차이가 발생할 수 있으며, 갱신 간격이 일정하게 유지된다는 보장은 없습니다.

위젯은 기상청 격자 실황·예보 및 기상 모델 데이터를 사용하므로 특정 건물이나 거리의 실측값과 다를 수 있습니다. 날씨 아이콘 또는 픽셀 풍경에는 CSS 애니메이션을 적용합니다. `animated=false`를 지정하거나 운영체제의 동작 줄이기 설정을 사용하면 애니메이션을 제한할 수 있습니다. 이미지 뷰어에 따라 동작 여부가 달라질 수 있습니다. 일시적인 기상 데이터 조회 실패 시 최대 두 번 재시도합니다. 성공한 조회의 정규화 데이터를 `docs/live/weather-data.json`에 한 건 저장하며, 설정 좌표가 일치하는 경우에만 재사용합니다. 이후 조회에 실패하면 이전 데이터의 원래 시각을 유지하고 안내 문구를 표시합니다. 이전보다 오래된 모델 데이터는 채택하지 않습니다. 유효한 저장 데이터가 없으면 기존 이미지를 유지하고 작업을 실패 처리합니다. 자동 갱신 이미지에는 기상 데이터 시각과 이미지 생성 시각을 구분하여 표시하며, 생성 시점에 데이터가 45분(기상청 실황은 90분) 이상 오래된 경우 갱신 지연을 안내합니다. GitHub Actions의 예약 실행 자체가 누락되면 정적 SVG의 안내 문구도 갱신되지 않습니다.

공개 서비스를 운영하기 전에 [Open-Meteo 이용 약관](https://open-meteo.com/en/terms)과 호출 한도를 확인하고, 필요에 따라 Cloudflare 요청 제한을 설정합니다.

## 검증

공통 렌더러를 변경한 경우 `npm run build:preview`로 브라우저 모듈을 다시 생성합니다. CI에서 생성 파일의 최신 상태를 검사합니다.

Tests 워크플로는 이미지 에셋과 브라우저 렌더러의 최신 상태를 검사하고 회귀 테스트를 실행합니다. 자동 갱신 작업은 에셋 검증과 삽입용 모듈 생성만 수행하며 전체 회귀 테스트를 반복하지 않습니다. 자동 갱신 시 영문 및 한국어 위젯의 천문 계산 결과를 공유하며, 내용이 동일한 이미지 파일은 다시 기록하지 않습니다. 의존성 설치 후 `npm run verify:assets` 및 `node --test`로 검사할 수 있습니다.

</details>

## 데이터 출처

- [Open-Meteo](https://open-meteo.com/) — 현재 기상 정보 및 예보
- [CAMS](https://atmosphere.copernicus.eu/) — Open-Meteo를 통한 대기질 정보

### 기상청

[기상청 단기예보 조회서비스](https://www.data.go.kr/data/15084084/openapi.do) · 공공누리 제1유형(출처표시)

기상청 단기예보 연동을 지원하며, 실제 사용한 데이터 출처는 위젯 하단에 표시됩니다. 국내 행정구역 목록은 기상청의 [격자·위경도 자료](locations/README.md)를 사용합니다. 기상청 로고는 [공식 문서](https://www.kma.go.kr/kma/org/intro_mi.jsp)에 따라 표기되었으며, 제휴 또는 인증과는 무관합니다.

<p align="center">
  <a href="https://www.kma.go.kr/">
    <img src="../.github/assets/kma-logo.webp" width="15%" alt="기상청 · Korea Meteorological Administration">
  </a>
</p>

## 라이선스

본 프로젝트의 소스 코드는 [MIT License](../LICENSE)에 따라 배포됩니다. 단, 포함된 외부 데이터 및 로고에는 각 제공처의 별도 이용 조건이 적용되므로 사용 시 유의하시기 바랍니다.

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/oneul/main/.github/assets/logo_ONEUL_01.png"
       width="10%" alt="ONEUL">
</p>
