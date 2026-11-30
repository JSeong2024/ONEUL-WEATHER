<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-logo.png" width="50%" alt="ONEUL WEATHER">
</p>

<p align="center">
  <strong>GitHub 프로필</strong>과 <strong>README</strong>에 날씨 예보를 표시하는 위젯입니다.
</p>

<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/releases/latest"><img src="https://img.shields.io/github/v/release/JSeong2024/ONEUL-WEATHER?style=flat&color=007ec6" alt="Release"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/LICENSE"><img src="https://img.shields.io/github/license/JSeong2024/ONEUL-WEATHER?style=flat&color=97ca00" alt="License"></a>
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/"><img src="https://img.shields.io/badge/위젯%20만들기-E5A000?style=flat" alt="위젯 만들기"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/README.md"><img src="https://img.shields.io/badge/English-8B5CF6?style=flat" alt="English"></a>
</p>

<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/docs/README.ko.md">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city" width="480" alt="서울시 서초구 City 실시간 날씨 위젯">
  </a>
</p>

## 빠른 시작

**서울시 서초구 날씨**를 표시하려면 아래 코드 중 하나를 복사해 README에 붙여 넣으세요. 이 예시는 서울 서초구의 행정구역 코드를 사용하므로 위도와 경도가 주소에 직접 표시되지 않습니다.

**다른 지역의 날씨**를 표시하려면 [위젯 설정 페이지](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko)의 **기본 설정**에서 지역을 선택하세요. **표시 정보**에서 날씨 항목을 설정하고 **임베드 코드**에서 Markdown 또는 HTML을 선택할 수 있습니다.

### Markdown

```markdown
[![날씨](https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=city)](https://github.com/JSeong2024/ONEUL-WEATHER)
```

### 중앙 정렬 HTML

```html
<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city" alt="날씨" width="480">
  </a>
</p>
```

## 스타일과 설정

<table align="center">
  <thead>
    <tr>
      <th>스타일</th>
      <th>표시 내용</th>
      <th>실시간 예시</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>City (2D)</strong></td>
      <td>날씨와 시간대에 따라 바뀌는 손그림 강변 풍경</td>
      <td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;style=city">English</a> · <a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city">한국어</a></td>
    </tr>
    <tr>
      <td><strong>Classic</strong></td>
      <td>간결한 날씨 아이콘과 기상 정보</td>
      <td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;style=classic">English</a> · <a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=classic">한국어</a></td>
    </tr>
  </tbody>
</table>

- **지역** — 지명 검색, 국내 행정구역 선택, 지도 선택, 좌표 입력을 지원합니다.
- **레이아웃** — Compact는 현재 날씨와 오늘 요약을 표시합니다. Standard는 앞으로 6시간의 예보와 내일 한 줄 예보를 더해 표시합니다. Extended는 시간별 예보를 최대 24시간까지 표시합니다.
- **자정 전환** — 지역 현지 시각 기준으로 날짜가 바뀌는 첫 칸에는 보라색 배지에 날짜만 표시합니다. 한국어·일본어는 `12/1`, 영어는 `Dec 1` 형식을 사용합니다. 이후 시간도 보라색으로 표시하며, 표시 범위에 강수 가능성이 있으면 모든 칸의 강수확률을 보여 줍니다.
- **디자인** — 한국어·영어·일본어, 섭씨·화씨, 테마를 선택할 수 있습니다. 장식 이미지와 애니메이션도 끌 수 있습니다.

## GitHub 프로필에 위젯 넣기

빠른 시작 예시나 위젯 설정 페이지에서 코드를 복사한 뒤, 프로필 유형에 맞는 절차를 따르세요.

<details>
<summary>개인 프로필에 넣기</summary>

1. **New repository**를 엽니다. **Owner**에서 개인 계정을 선택하고, 저장소 이름은 GitHub 사용자명과 똑같이 입력합니다. 예를 들어 사용자명이 `weather-guide`라면 `weather-guide/weather-guide`를 만듭니다.
2. **Public**을 선택하고 **Add a README file**을 켠 뒤 저장소를 만듭니다. 같은 저장소가 이미 있다면 그 저장소를 엽니다.
3. 저장소 최상위의 `README.md`를 열어 위젯을 표시할 위치에 코드를 붙여넣습니다. 파일이 없다면 **Add file → Create new file**에서 이름을 `README.md`로 지정합니다.
4. 기본 브랜치에 커밋한 뒤 개인 프로필의 **Overview** 탭에서 위젯을 확인합니다.

[GitHub 개인 프로필 README 안내](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)

</details>

<details>
<summary>조직 프로필에 넣기</summary>

1. **New repository**를 엽니다. **Owner**에서 조직을 선택하고 저장소 이름에 `.github`를 입력하고 공개 범위를 **Public**으로 설정합니다. 예를 들어 조직명이 `weather-team`이면 `weather-team/.github`입니다. 이미 공개 `.github` 저장소가 있다면 그 저장소를 엽니다.
2. 저장소에서 **Add file → Create new file**을 선택하고, 파일 이름 칸에 `profile/README.md`를 입력합니다. 슬래시까지 입력하면 `profile` 폴더 안에 파일이 만들어집니다. 파일이 이미 있으면 기존 파일을 편집합니다.
3. 위젯 코드를 붙여넣고 기본 브랜치에 커밋합니다.
4. 조직 프로필의 **Overview** 탭에서 위젯을 확인합니다.

[GitHub 조직 프로필 README 안내](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/customizing-your-organizations-profile)

</details>

## 참고

<details>
<summary>위젯 URL 옵션</summary>

### 브라우저에서 바로 보기

[날씨 위젯 열기 (서울고속버스터미널)](https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=ko&style=city&showName=false)

주소의 `lat`(위도)와 `lon`(경도)을 함께 바꾸면 다른 지역을 볼 수 있습니다. `showName=false`는 위젯에서 지역명을 숨깁니다. 좌표는 주소에 남습니다.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=ko&style=city&showName=false
```

### 매개변수

`GET /weather.svg` 요청에는 `region`을 지정하거나 `lat`와 `lon`을 함께 지정하세요. 여러 값은 쉼표로 구분합니다. HEX 색상의 `#`은 `%23`으로 인코딩합니다. 예를 들어 `#2763B8`은 `%232763B8`로 입력합니다.

<table align="center">
  <thead>
    <tr>
      <th>매개변수</th>
      <th>값</th>
      <th>기본값</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>region</code></td>
      <td>기상청 행정구역코드 10자리</td>
      <td>—</td>
    </tr>
    <tr>
      <td><code>lat</code>, <code>lon</code></td>
      <td>위도와 경도</td>
      <td>—</td>
    </tr>
    <tr>
      <td><code>name</code></td>
      <td>표시 이름, 1~48자</td>
      <td>선택한 지역명</td>
    </tr>
    <tr>
      <td><code>showName</code></td>
      <td><code>true</code>(표시), <code>false</code>(숨김)</td>
      <td><code>true</code></td>
    </tr>
    <tr>
      <td><code>style</code></td>
      <td><code>city</code>, <code>classic</code></td>
      <td><code>city</code></td>
    </tr>
    <tr>
      <td><code>lang</code></td>
      <td><code>en</code>, <code>ko</code>, <code>ja</code></td>
      <td><code>en</code></td>
    </tr>
    <tr>
      <td><code>unit</code></td>
      <td><code>c</code>(섭씨), <code>f</code>(화씨)</td>
      <td><code>c</code></td>
    </tr>
    <tr>
      <td><code>layout</code></td>
      <td><code>compact</code>, <code>standard</code>, <code>extended</code></td>
      <td><code>standard</code></td>
    </tr>
    <tr>
      <td><code>days</code></td>
      <td><code>0</code>(끄기), <code>2</code>(내일 요약)</td>
      <td>레이아웃에 따름</td>
    </tr>
    <tr>
      <td><code>hours</code></td>
      <td><code>0</code>, <code>6</code>, <code>12</code>, <code>24</code></td>
      <td>레이아웃에 따름</td>
    </tr>
    <tr>
      <td><code>sections</code></td>
      <td><code>none</code> 또는 <code>details</code>, <code>daily</code>, <code>metrics</code>, <code>hourly</code></td>
      <td>레이아웃에 따름</td>
    </tr>
    <tr>
      <td><code>theme</code></td>
      <td><code>auto</code>, <code>light</code>, <code>dark</code>, <code>custom</code></td>
      <td><code>auto</code></td>
    </tr>
    <tr>
      <td><code>bg</code>, <code>fg</code>, <code>accent</code></td>
      <td>사용자 지정 테마의 6자리 HEX 색상</td>
      <td>흰색, 남색, 파란색</td>
    </tr>
    <tr>
      <td><code>images</code>, <code>animated</code></td>
      <td><code>true</code>, <code>false</code></td>
      <td><code>true</code></td>
    </tr>
    <tr>
      <td><code>motion</code></td>
      <td><code>none</code> 또는 <code>celestial</code>, <code>clouds</code>, <code>precipitation</code>, <code>atmosphere</code></td>
      <td>모든 그룹</td>
    </tr>
    <tr>
      <td><code>scene</code></td>
      <td><code>auto</code>, <code>dust</code>(City 미리보기)</td>
      <td><code>auto</code></td>
    </tr>
    <tr>
      <td><code>eclipse</code></td>
      <td><code>auto</code>, <code>off</code> 또는 City 미리보기 모드</td>
      <td><code>auto</code></td>
    </tr>
  </tbody>
</table>

```markdown
![날씨](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=ko&style=city)
```

기존 `style=pixel` 링크는 City 스타일로 표시됩니다. 기존 `days=3`, `5`, `7` 링크도 내일 요약을 표시합니다.

</details>

<details>
<summary>City 배경과 천문 현상</summary>

맑은 날에는 현지 일출 전 30분 동안 새벽 배경을, 일몰 후 30분 동안 황혼 배경을 표시합니다. 구름 이미지는 낮과 밤에 맞춰 바뀝니다. 태양과 달은 현지 일출·일몰 시각에 맞춰 움직입니다. 달의 그림자에는 이미지를 생성하는 시점에 달 표면이 얼마나 밝게 보이는지가 반영됩니다. 맑은 밤에는 별이 반짝이고, 등록된 유성우의 활동이 가장 활발한 시점을 기준으로 앞뒤 24시간 동안 유성이 나타날 수 있습니다.

[Astronomy Engine](https://github.com/cosinekitty/astronomy)으로 지역별 일식·월식 관측 가능 여부를 계산합니다. 구름 등 기상 효과가 일식·월식을 가릴 수 있습니다. 개기일식을 테스트하려면 위젯 주소에 `&style=city&eclipse=solar-total`을 추가하세요. 수동 미리보기에서는 태양이나 달의 위치가 고정됩니다.

지원하는 미리보기 모드는 `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`입니다.

<table align="center">
  <thead>
    <tr>
      <th>에셋</th>
      <th>경로</th>
      <th>형식</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>배경</td>
      <td><code>assets/city/backgrounds/</code></td>
      <td>880 × 495 WebP</td>
    </tr>
    <tr>
      <td>달 위상</td>
      <td><code>assets/city/celestial/</code></td>
      <td>256 × 256 투명 WebP</td>
    </tr>
    <tr>
      <td>일식·월식</td>
      <td><code>assets/city/eclipse/</code></td>
      <td>256 × 256 투명 PNG</td>
    </tr>
    <tr>
      <td>기상 효과</td>
      <td><code>assets/city/effects/</code></td>
      <td>투명 WebP</td>
    </tr>
  </tbody>
</table>

</details>

<details>
<summary>기상 데이터, 갱신 시각 및 위치 정보</summary>

- **기상청** — 기상청 연동을 설정하면 지원하는 국내 지역의 실황과 예보를 우선 사용합니다. 오늘의 최고 또는 최저 예보가 빠져 있으면 최대 24시간 전까지 기상청이 발표한 예보를 확인하고, 그래도 값이 없으면 Open-Meteo로 보완합니다. 체감온도는 같은 관측의 기온·습도·풍속이 있을 때 계산합니다.
- **Open-Meteo와 CAMS** — Open-Meteo는 누락된 기상 데이터를 보완하고 내일 날씨 아이콘에 필요한 정보, 자외선지수, 일출·일몰 시각을 제공합니다. 대기질 정보는 Open-Meteo를 통해 CAMS에서 가져옵니다.
- **갱신 시각** — Worker는 요청이 들어오면 SVG를 제공하며 캐시를 사용합니다. 위젯에는 관측 시각 또는 모델 데이터의 기준 시각이 표시됩니다. GitHub의 이미지 캐시 때문에 최신 데이터가 늦게 보일 수 있습니다.
- **위치 정보** — 설정 페이지는 직접 선택한 지역을 사용합니다. 검색어와 좌표는 관련 데이터 제공처로 전송되며, 지도를 열면 지도 타일을 불러옵니다. 공개 위젯 URL에는 행정구역코드 또는 좌표가 포함됩니다.

</details>

## 직접 배포

<details>
<summary>Cloudflare Worker 배포와 자동 갱신 설정</summary>

### Worker 배포

Node.js 22 이상과 Workers를 사용할 수 있는 Cloudflare 계정이 필요합니다. 저장소 최상위 폴더에서 아래 명령을 실행합니다.

```sh
npm install
npm test
npx wrangler login
npm run deploy
```

Wrangler가 출력한 HTTPS 주소에서 `/health` 응답을 확인하고 위젯을 테스트합니다. 직접 운영하는 설정 페이지에 연결하려면 [`docs/service.js`](service.js)의 `publicEndpoint`에 해당 주소를 지정합니다. 빈 값으로 두면 Worker 주소를 직접 입력할 수 있습니다. 로컬 테스트에는 `npm run dev`를 사용합니다.

공개 운영 전 [Open-Meteo 이용 약관](https://open-meteo.com/en/terms), [OpenStreetMap 타일 정책](https://operations.osmfoundation.org/policies/tiles/), [Workers 이용 한도](https://developers.cloudflare.com/workers/platform/limits/)와 [요청 제한](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)을 확인합니다. 저장소에 설정된 Worker 요청 제한은 Cloudflare 위치별로 적용됩니다.

### 기상청 API 연결

[기상청 단기예보 조회서비스](https://www.data.go.kr/data/15084084/openapi.do)의 일반 인증키(Decoding)를 Worker의 시크릿으로 등록합니다.

```sh
npx wrangler secret put KMA_SERVICE_KEY
```

자동 갱신 SVG에도 기상청 자료를 사용하려면 저장소의 **Settings → Secrets and variables → Actions**에서 `KMA_SERVICE_KEY`를 등록합니다. 위젯 하단의 기상청 출처와 관측 시각으로 연동을 확인할 수 있습니다.

### 저장소 위젯 자동 갱신

설정 페이지는 선택한 지역의 실제 날씨를 표시하며, 필요하면 Open-Meteo에 직접 요청합니다. 빠른 시작 예시는 Worker를 사용합니다. 저장소 위젯은 GitHub Actions가 SVG를 생성해 `main`에 커밋하면 갱신됩니다. 이 SVG에는 이미지 생성 시각도 표시됩니다.

예약 갱신 SVG 예시 · [한국어 City](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg) · [영어 City](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg)

GitHub Actions는 15분마다 City와 Classic 위젯의 한국어·영어 SVG를 갱신하도록 예약되어 있습니다. 예약 실행은 지연될 수 있으며, 갱신한 SVG를 `main`에 커밋하려면 워크플로에 쓰기 권한이 필요합니다.

[Update weather](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml)에서 실행 기록을 확인할 수 있습니다. 바로 갱신하려면 `main` 브랜치에서 **Run workflow**를 실행하세요.

기본 지역을 바꾸려면 [`scripts/refresh.js`](../scripts/refresh.js)에서 좌표와 표시 이름을 수정하세요.

### 변경 사항 검증

`npm run verify:assets`로 이미지 에셋을 검사하고, `npm test`로 회귀 테스트를 실행합니다. 공통 렌더러를 변경했으면 `npm run build:preview`로 브라우저 번들을 다시 생성합니다.

</details>

## 데이터 출처

- [기상청](https://www.data.go.kr/data/15084084/openapi.do) — 실황과 단기예보, 공공누리 제1유형. [기상청 격자·지역 자료](locations/README.md)를 참고합니다.
- [Open-Meteo](https://open-meteo.com/) — 기상 데이터, 예보 및 지명 검색.
- [CAMS](https://atmosphere.copernicus.eu/) — Open-Meteo를 통해 제공되는 대기질 정보.
- [OpenStreetMap](https://www.openstreetmap.org/copyright) — 지도 데이터 및 타일.

## 라이선스

소스 코드는 [MIT License](../LICENSE)에 따라 배포합니다. 외부 데이터와 로고에는 제공처의 이용 조건이 적용됩니다. 기상청 로고는 [공식 사용 지침](https://www.kma.go.kr/kma/org/intro_mi.jsp)을 따릅니다.

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-wordmark.png" width="45%" alt="ONEUL WEATHER">
</p>
