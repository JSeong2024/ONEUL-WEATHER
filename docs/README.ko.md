# ONEUL WEATHER

**GitHub 프로필**과 **README**에 현재 날씨와 예보를 표시하는 위젯입니다.

**[위젯 만들기](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko)** · [English](../README.md)

<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/docs/README.ko.md">
    <img src="live/weather.city.ko.svg" width="480" alt="서울시 서초구 City 실시간 날씨 위젯">
  </a>
</p>

## 빠른 시작

**서울시 서초구 예시**는 아래 코드 중 하나를 복사해 README에 붙여넣으면 됩니다. 위젯을 클릭하면 ONEUL WEATHER 저장소가 열립니다.

**다른 지역**은 [위젯 설정 페이지](https://jseong2024.github.io/ONEUL-WEATHER/?lang=ko)에서 지역과 디자인을 선택하고 Markdown 또는 HTML을 복사합니다.

### Markdown

```markdown
[![날씨](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg)](https://github.com/JSeong2024/ONEUL-WEATHER)
```

### 중앙 정렬 HTML

```html
<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER">
    <img src="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg" alt="날씨" width="480">
  </a>
</p>
```

## GitHub 프로필에 위젯 넣기

위의 Markdown 또는 중앙 정렬 HTML을 복사합니다. 다른 지역의 날씨를 표시하려면 위젯 설정 페이지에서 해당 지역의 코드를 복사합니다.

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

1. **New repository**를 엽니다. **Owner**에서 조직을 선택하고 이름을 점까지 포함한 `.github`로 입력한 뒤 **Public**으로 만듭니다. 예를 들어 조직명이 `weather-team`이면 `weather-team/.github`입니다. 이미 공개 `.github` 저장소가 있다면 그 저장소를 엽니다.
2. 저장소에서 **Add file → Create new file**을 선택하고, 파일 이름 칸에 `profile/README.md`를 입력합니다. 슬래시까지 입력하면 `profile` 폴더 안에 파일이 만들어집니다. 파일이 이미 있으면 기존 파일을 편집합니다.
3. 위젯 코드를 붙여넣고 기본 브랜치에 커밋합니다.
4. 조직 프로필의 **Overview** 탭에서 위젯을 확인합니다.

[GitHub 조직 프로필 README 안내](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/customizing-your-organizations-profile)

</details>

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
      <td><a href="live/weather.city.svg">English</a> · <a href="live/weather.city.ko.svg">한국어</a></td>
    </tr>
    <tr>
      <td><strong>Classic</strong></td>
      <td>간결한 날씨 아이콘과 기상 정보</td>
      <td><a href="live/weather.classic.svg">English</a> · <a href="live/weather.classic.ko.svg">한국어</a></td>
    </tr>
  </tbody>
</table>

- **지역** — 지명 검색, 국내 행정구역 선택, 지도 선택, 좌표 입력을 지원합니다.
- **레이아웃** — Compact는 현재 날씨만, Standard는 오늘·내일과 6시간 예보를 표시합니다. Extended는 시간별 예보를 24시간까지 표시합니다.
- **디자인** — 한국어·영어·일본어, 섭씨·화씨, 테마를 선택할 수 있습니다. 장식 이미지와 애니메이션도 끌 수 있습니다.

## 참고

<details>
<summary>위젯 URL 옵션</summary>

### 브라우저에서 바로 보기

[서울고속버스터미널 인근 위젯 열기](https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=ko&style=city&showName=false)

다른 지역은 주소에서 `lat`(위도)와 `lon`(경도)을 함께 바꿉니다. 이 예시는 한국어 City 위젯입니다. `showName=false`는 화면에서 지역명을 숨기며, 조회 좌표는 주소에 남습니다.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=ko&style=city&showName=false
```

### 매개변수

`GET /weather.svg`에 `region` 또는 `lat`와 `lon`을 지정합니다. 여러 값은 쉼표로 구분하며 `#2763B8` 같은 색상 코드는 `%232763B8`로 인코딩합니다.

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
      <td><code>0</code>(끄기), <code>2</code>(오늘·내일)</td>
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
![청주시 서원구 날씨](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=ko&style=city)
```

기존 `style=pixel` 링크는 City 스타일로 표시됩니다. 기존 `days=3`, `5`, `7` 링크는 오늘·내일을 표시합니다.

</details>

<details>
<summary>City 배경과 천문 현상</summary>

맑은 날에는 현지 일출 30분 전부터 여명 배경을, 일몰부터 30분간 황혼 배경을 표시합니다. 구름 이미지는 낮과 밤에 맞춰 바뀝니다. 태양과 달은 현지 일출·일몰을 기준으로 움직이며 달의 그림자는 렌더링 시각의 조명률에 따라 바뀝니다. 맑은 밤에는 별이 반짝이고, 등록된 유성우 극대 전후 24시간에는 유성이 나타날 수 있습니다.

[Astronomy Engine](https://github.com/cosinekitty/astronomy)으로 지역별 일식·월식 관측 가능 여부를 계산합니다. 기상 조건에 따라 식 이미지가 가려질 수 있습니다. 설정 페이지에서 일식·월식을 미리 보거나 `&style=city&eclipse=solar-total`을 추가할 수 있습니다. 수동 미리보기에서는 천체 위치가 고정됩니다.

미리보기 모드 `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`.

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

- **기상청** — 연동이 설정된 국내 지역에서 이용 가능한 실황과 예보를 사용합니다. 오늘의 최고 또는 최저 예보가 빠져 있으면 최대 24시간 전까지 기상청 발표분을 조회한 뒤 Open-Meteo로 보완합니다. 체감온도는 같은 관측의 기온·습도·풍속이 있을 때 계산합니다.
- **Open-Meteo와 CAMS** — 부족한 기상 값과 대기질을 제공하며, 내일 날씨 아이콘과 자외선지수, 일출·일몰에는 Open-Meteo를 사용합니다.
- **갱신 시각** — 위젯에 관측 또는 모델 시각을 표시합니다. GitHub 이미지 캐시나 예약 실행 지연으로 실제 표시가 늦어질 수 있습니다. 자동 갱신 SVG에는 이미지 생성 시각이 표시되며, 오래된 데이터에는 안내가 붙습니다.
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

[기상청 단기예보 조회서비스](https://www.data.go.kr/data/15084084/openapi.do)의 일반 인증키(Decoding)를 Worker 비밀값으로 등록합니다.

```sh
npx wrangler secret put KMA_SERVICE_KEY
```

자동 갱신 SVG에도 기상청 자료를 사용하려면 저장소의 **Settings → Secrets and variables → Actions**에서 `KMA_SERVICE_KEY`를 등록합니다. 위젯 하단의 기상청 출처와 관측 시각으로 연동을 확인할 수 있습니다.

### 저장소 위젯 자동 갱신

[Update weather](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml)에서 실행 기록을 확인하거나 **Run workflow**로 수동 갱신합니다. GitHub Actions는 15분 간격으로 City·Classic의 한국어·영어 SVG 갱신을 예약하고 결과를 `main`에 커밋합니다. 예약 실행은 지연될 수 있으며, 작업에 `main` 쓰기 권한이 필요합니다. 기본 지역은 [`scripts/refresh.js`](../scripts/refresh.js)에서 좌표와 표시 이름을 변경합니다.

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
