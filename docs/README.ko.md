<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-logo.png" width="50%" alt="ONEUL WEATHER">
</p>

<p align="center">
  <strong>GitHub 프로필</strong>과 <strong>README</strong>에 날씨 예보를 표시하는 위젯입니다.
</p>

<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/releases/latest"><img src="https://img.shields.io/github/v/release/JSeong2024/ONEUL-WEATHER?style=flat&color=007ec6" alt="Release"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/LICENSE"><img src="https://img.shields.io/github/license/JSeong2024/ONEUL-WEATHER?style=flat&color=97ca00" alt="License"></a>
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/?ui=ko&amp;lang=ko"><img src="https://img.shields.io/badge/위젯%20만들기-E5A000?style=flat" alt="위젯 만들기"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/README.md"><img src="https://img.shields.io/badge/English-8B5CF6?style=flat" alt="English"></a>
</p>

<p align="center">
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city" width="480" alt="서울시 서초구 City 실시간 날씨 위젯">
  </a>
</p>

## 빠른 시작

1. [위젯 설정 페이지](https://jseong2024.github.io/ONEUL-WEATHER/?ui=ko&lang=ko)를 엽니다.
2. 지역을 검색하고 위젯 스타일과 표시할 정보를 설정합니다. 처음에는 검색창을 비워 두고 서울시 서초구의 날씨를 미리 보여 줍니다.
3. **임베드 코드**에서 Markdown 또는 HTML의 **복사** 버튼을 누르고 README에 붙여 넣습니다.

서울시 서초구의 기본 위젯은 아래 코드로 바로 사용할 수 있습니다. 위도·경도 대신 행정구역 코드를 사용한 예시입니다.

### Markdown

```markdown
[![날씨](https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=city)](https://jseong2024.github.io/ONEUL-WEATHER/)
```

### 중앙 정렬 HTML

```html
<p align="center">
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city" alt="날씨" width="480">
  </a>
</p>
```

## 스타일과 설정

<table align="center">
  <thead>
    <tr><th>스타일</th><th>특징</th><th>예시</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>City</strong></td><td>날씨와 시간대에 따라 바뀌는 강변 풍경과 천체 효과.</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city">위젯 보기</a></td></tr>
    <tr><td><strong>Classic</strong></td><td>날씨 아이콘과 기상 정보 중심의 간결한 구성.</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=classic">위젯 보기</a></td></tr>
  </tbody>
</table>

<table align="center">
  <thead>
    <tr><th>메뉴</th><th>설정 항목</th></tr>
  </thead>
  <tbody>
    <tr><td>기본 설정</td><td>지역, 위젯 언어, City / Classic</td></tr>
    <tr><td>표시 정보</td><td>지역명, 예보 기간, 체감온도·습도, 부가 날씨 정보</td></tr>
    <tr><td>고급 설정</td><td>배너 배치, 예보 스타일, 강수확률, 배경 이미지 및 애니메이션</td></tr>
    <tr><td>임베드 코드</td><td>Markdown 및 중앙 정렬 HTML</td></tr>
  </tbody>
</table>

페이지와 위젯의 언어는 한국어·영어·일본어 중 각각 선택할 수 있습니다. 전 세계 지역명을 검색하거나 검색창 오른쪽의 국가 필터로 범위를 좁힐 수 있습니다. 지도에서 위치를 선택하거나 좌표를 직접 입력하는 방법도 있습니다. **행정구역으로 찾기**에서는 대한민국과 일본의 상세 행정구역을 지원합니다. 국가와 지역을 선택한 뒤 **지역 적용**을 누르세요. 다른 국가는 통합 검색, 지도, 좌표 입력을 이용합니다. 행정구역 자료는 필요할 때만 불러오며 번역된 지명이 없으면 원래 지명을 표시합니다.

미리보기에는 선택한 지역의 실제 날씨가 표시됩니다. 국가 필터를 변경하거나 행정구역 목록을 탐색하는 동안에는 위젯의 지역이 바뀌지 않습니다.

### 예보 스타일

<table align="center">
  <thead>
    <tr><th>예보</th><th>스타일</th><th>예시</th></tr>
  </thead>
  <tbody>
    <tr><td>시간별</td><td>기본형 · 카드형 · 기온 추세형</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=classic&amp;hours=12&amp;hourStyle=flow">기온 추세형</a></td></tr>
    <tr><td>일별</td><td>내일 요약 · 카드형 · 심플형 · 기온 범위형 · 기온 추세형</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=classic&amp;days=5&amp;dailyStyle=cards&amp;dailyMode=split">5일, 오전·오후</a></td></tr>
  </tbody>
</table>

- 시간별 예보는 간단히(4~5시간), 6시간, 12시간, 24시간으로 설정합니다. 일별 예보는 내일 요약 또는 오늘을 포함한 최대 5일을 표시합니다. 각 예보는 끌 수 있습니다.
- 고급 일별 스타일에서는 대표 날씨, 오전·오후, 오전만, 오후만 중 선택할 수 있습니다. 최고·최저 기온은 하루 전체 기준입니다.
- 시간별 예보에서 현지 날짜가 바뀌면 보라색으로 강조합니다. 고급 일별·시간별 예보의 강수확률은 자동, 항상 표시, 끄기로 설정합니다.

### City 배너 배치

**고급 설정 → 배너 밖에 표시**에서 지역명, 날씨 정보, 부가 날씨 정보를 각각 선택할 수 있습니다. 표시 정보에서 숨긴 항목은 배치 설정과 관계없이 표시되지 않습니다. 기존 도시 배경은 유지됩니다.

[예시: 날씨 정보와 부가 날씨 정보를 배너 밖에 표시](https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=city&bannerOutside=weather,metrics)

> **버전 호환성:** 설정 페이지와 Worker의 배포 버전이 다를 수 있습니다. v1.3.0 설정 페이지는 Worker v1.3.0과 함께 사용하는 것을 권장합니다. 기존 위젯 URL은 유지되며 공통 기상 조회 경로를 사용할 수 없을 때는 Open-Meteo로 대체할 수 있습니다.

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

<table align="center">
  <thead>
    <tr><th>가이드</th><th>주요 내용</th></tr>
  </thead>
  <tbody>
    <tr><td><a href="guide/parameters.ko.md">URL 매개변수</a></td><td>전체 옵션, 기본값, 조합 조건 및 기존 URL 호환성.</td></tr>
    <tr><td><a href="guide/deployment.ko.md">배포 및 관리</a></td><td>Cloudflare Worker, 기상청 연동, GitHub Actions 및 검증.</td></tr>
    <tr><td><a href="locations/README.md">행정구역 자료</a></td><td>대한민국·일본 행정구역 데이터 및 출처.</td></tr>
  </tbody>
</table>

다른 위치 지정 예시: [서울고속버스터미널 (좌표·지역명 숨김)](https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=ko&style=city&showName=false) · [청주시 서원구 (행정구역 코드)](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=ko&style=city).

<details>
<summary>City 배경과 천문 현상</summary>

City는 현지 일출·일몰, 달의 조명률, 날씨에 따른 배경 및 구름을 반영합니다. 맑은 날에는 일출 전 30분과 일몰 후 30분 동안 각각 새벽과 황혼 배경을 표시합니다. 조건에 맞는 맑은 밤에는 별과 유성이 나타날 수 있습니다. [Astronomy Engine](https://github.com/cosinekitty/astronomy)으로 지역별 일식·월식 관측 가능 여부를 계산하며 구름이 천문 현상을 가릴 수 있습니다. 수동 배경 및 일식·월식 미리보기 옵션은 URL 가이드에서 확인할 수 있습니다.

</details>

## 기상 데이터 및 갱신

- 기상청 API 연동 시 지원하는 국내 지역의 기상청 자료를 우선 사용합니다. 누락 정보와 전 세계 예보는 Open-Meteo로 보완하고, 대기질은 Open-Meteo를 통해 CAMS 자료를 사용합니다.
- 시간별 예보는 실제 시각과 현지 시간대를 기준으로 처리합니다. 서머타임, 30분·45분 단위 시차를 반영하고 극지방에서 일출·일몰 정보가 없을 때는 자정으로 표시하지 않습니다.
- Worker는 사용 가능한 캐시 데이터를 활용합니다. 설정 페이지는 공통 데이터 조회 경로를 우선 사용하고 필요한 경우 Open-Meteo로 대체합니다. 장애로 이전 캐시 데이터를 사용할 때는 갱신 지연을 안내합니다.
- 저장소 SVG는 15분 간격으로 갱신하도록 예약되어 있습니다. GitHub Actions 실행이나 이미지 캐시로 인해 실제 표시가 늦어질 수 있습니다.
- 지역명을 숨겨도 공개 위젯 URL에는 행정구역 코드 또는 좌표가 포함됩니다. 자택 등 개인을 식별할 수 있는 위치의 좌표는 피하세요. 지도를 열면 지도 타일을 불러옵니다.

## 직접 배포

Worker 배포, API 인증키 등록, SVG 자동 갱신 및 개발 검증은 [직접 배포 가이드](guide/deployment.ko.md)를 참고하세요. Cloudflare 계정과 Node.js 22 이상이 필요합니다.

## 데이터 출처

- [기상청](https://www.data.go.kr/data/15084084/openapi.do) — 실황과 단기예보(공공누리 제1유형).
- [Open-Meteo](https://open-meteo.com/) — 전 세계 기상 데이터와 예보.
- [GeoNames](https://www.geonames.org/) — [Open-Meteo 지명 검색 API](https://open-meteo.com/en/docs/geocoding-api)를 통한 지역 검색 및 다국어 명칭.
- [CAMS](https://atmosphere.copernicus.eu/) — Open-Meteo를 통해 제공되는 대기질 정보.
- [OpenStreetMap](https://www.openstreetmap.org/copyright) — 지도 데이터 및 타일.
- [일본 디지털청 ABR](https://www.digital.go.jp/policies/base_registry_address) — 일본 행정구역 코드 및 대표 좌표. 출처와 이용 조건은 [행정구역 자료](locations/README.md)를 참고하세요.

## 라이선스

소스 코드는 [MIT License](../LICENSE)에 따라 배포합니다. 외부 데이터와 로고에는 각 제공처의 이용 조건이 적용되며, 기상청 로고는 [공식 사용 지침](https://www.kma.go.kr/kma/org/intro_mi.jsp)을 따릅니다.

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-wordmark.png" width="45%" alt="ONEUL WEATHER">
</p>
