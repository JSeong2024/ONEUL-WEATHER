# 위젯 URL 매개변수

<p align="center"><a href="../README.ko.md">README.ko</a> · <a href="parameters.md">English</a> · <a href="https://jseong2024.github.io/ONEUL-WEATHER/?ui=ko&amp;lang=ko">위젯 만들기</a></p>

이 문서는 현재 저장소 소스를 기준으로 합니다. 공개 Worker 주소에서 최신 옵션을 사용하려면 재배포가 필요할 수 있습니다. 일반적인 URL 생성은 설정 페이지를 이용하고, URL에서만 직접 설정할 수 있는 옵션은 아래 표를 참고하세요.

## 요청 형식

`GET /weather.svg`에 `region` 또는 `lat`와 `lon`을 지정합니다. 두 위치 지정 방식을 함께 사용할 수 없으며, 각 매개변수는 한 번만 사용합니다. 여러 값은 쉼표로 구분하고 색상의 `#`은 `%23`으로 인코딩합니다.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=city
```

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=ko&style=city&showName=false
```

`region`은 지원되는 대한민국 기상청 행정구역 코드에만 사용합니다. 일본 행정구역을 선택하거나 다른 해외 지역을 지정하면 `lat`와 `lon`을 사용합니다. 행정구역 선택 목록은 설정 페이지의 기능이며 Worker API와는 별개입니다. 지역명을 숨겨도 URL의 위치 정보는 제거되지 않습니다.

## 지역 및 기본 디자인

<table align="center">
  <thead>
    <tr><th>매개변수</th><th>지원 값</th><th>기본값</th></tr>
  </thead>
  <tbody>
    <tr><td><code>region</code></td><td>지역 자료에 등록된 10자리 기상청 행정구역 코드</td><td>—</td></tr>
    <tr><td><code>lat</code>, <code>lon</code></td><td>위도 −90~90, 경도 −180~180, 소수점 셋째 자리로 반올림</td><td>—</td></tr>
    <tr><td><code>name</code></td><td>표시 이름, 1~48자</td><td>지역명 또는 추정·기본 이름</td></tr>
    <tr><td><code>showName</code></td><td><code>true</code>, <code>false</code></td><td><code>true</code></td></tr>
    <tr><td><code>lang</code></td><td><code>en</code>, <code>ko</code>, <code>ja</code></td><td><code>en</code></td></tr>
    <tr><td><code>unit</code></td><td><code>c</code>, <code>f</code></td><td><code>c</code></td></tr>
    <tr><td><code>style</code></td><td><code>city</code>, <code>classic</code></td><td><code>city</code></td></tr>
    <tr><td><code>theme</code></td><td><code>auto</code>, <code>light</code>, <code>dark</code>, <code>custom</code></td><td><code>auto</code></td></tr>
    <tr><td><code>bg</code>, <code>fg</code>, <code>accent</code></td><td>6자리 HEX 색상</td><td><code>#FFFFFF</code>, <code>#182435</code>, <code>#2763B8</code></td></tr>
  </tbody>
</table>

설정 페이지에서는 지역, 지역명 표시 방식(간단히, 기본, 자세히, 표시 안 함), 위젯 언어, City/Classic을 선택할 수 있습니다. 직접 지정하는 `name`, `unit`, `theme`, `bg`, `fg`, `accent`, 레이아웃 프리셋은 현재 설정 페이지에 별도의 선택 항목이 없는 URL 옵션입니다. 사용자 지정 색상은 `theme=custom`에서 적용됩니다.

## 예보 및 표시 정보

<table align="center">
  <thead>
    <tr><th>매개변수</th><th>지원 값</th><th>기본값</th></tr>
  </thead>
  <tbody>
    <tr><td><code>layout</code></td><td><code>compact</code>, <code>standard</code>, <code>extended</code></td><td><code>standard</code></td></tr>
    <tr><td><code>days</code></td><td><code>0</code>, <code>2</code>, <code>3</code>, <code>4</code>, <code>5</code></td><td>레이아웃에 따름</td></tr>
    <tr><td><code>hours</code></td><td><code>0</code>, <code>4</code>, <code>5</code>, <code>6</code>, <code>12</code>, <code>24</code></td><td>레이아웃에 따름</td></tr>
    <tr><td><code>dailyStyle</code></td><td><code>summary</code>, <code>cards</code>, <code>horizon</code>, <code>range</code>, <code>flow</code></td><td><code>summary</code></td></tr>
    <tr><td><code>dailyMode</code></td><td><code>daily</code>, <code>split</code>, <code>am</code>, <code>pm</code></td><td><code>daily</code></td></tr>
    <tr><td><code>hourStyle</code></td><td><code>default</code>, <code>cards</code>, <code>flow</code></td><td><code>default</code></td></tr>
    <tr><td><code>rainDisplay</code></td><td><code>auto</code>, <code>always</code>, <code>never</code></td><td><code>auto</code></td></tr>
    <tr><td><code>sections</code></td><td><code>none</code> 또는 중복 없는 조합: <code>details</code>, <code>daily</code>, <code>metrics</code>, <code>hourly</code></td><td>레이아웃에 따름</td></tr>
  </tbody>
</table>

<table align="center">
  <thead>
    <tr><th>레이아웃</th><th><code>days</code></th><th><code>hours</code></th><th><code>sections</code></th></tr>
  </thead>
  <tbody>
    <tr><td>compact</td><td>0</td><td>0</td><td><code>details</code></td></tr>
    <tr><td>standard</td><td>2</td><td>6</td><td><code>details,daily,metrics,hourly</code></td></tr>
    <tr><td>extended</td><td>2</td><td>24</td><td><code>details,daily,metrics,hourly</code></td></tr>
  </tbody>
</table>

- `days`와 `hours`를 직접 지정하면 레이아웃의 기본 예보 항목이 변경됩니다. `sections`를 직접 지정하면 해당 목록이 우선합니다. 예보 수가 0이면 해당 예보를 표시하지 않으며 `sections=none`에서도 현재 날씨는 표시됩니다.
- `summary`는 내일 요약만 표시하고 `days`를 최대 2로 제한합니다. 나머지 일별 스타일은 오늘을 포함해 최대 5일을 표시합니다. `dailyMode`는 고급 일별 스타일에 적용되며, 현지 시각 기준 오전은 00:00~11:59, 오후는 12:00~23:59입니다. 최고·최저 기온은 하루 전체 기준입니다.
- `rainDisplay`는 시간별·고급 일별 예보의 강수확률을 제어하며 City 요약과 기존 내일 요약에는 적용되지 않습니다. 자동 모드는 표시 구간에 강수확률이 양수이거나 강수 관련 날씨가 있으면 표시합니다. 누락값은 알 수 없는 값으로 표시합니다.
- 설정 페이지의 간단한 시간별 예보는 배경 이미지를 사용하는 City에서 5시간, Classic 또는 이미지 미사용 시 4시간을 표시합니다. Worker의 standard 기본값인 6시간과는 다릅니다.

## 배너 및 시각 효과

<table align="center">
  <thead>
    <tr><th>매개변수</th><th>지원 값</th><th>기본값</th></tr>
  </thead>
  <tbody>
    <tr><td><code>bannerOutside</code></td><td><code>none</code> 또는 중복 없는 조합: <code>name</code>, <code>weather</code>, <code>metrics</code></td><td><code>none</code></td></tr>
    <tr><td><code>images</code>, <code>animated</code></td><td><code>true</code>, <code>false</code></td><td><code>true</code></td></tr>
    <tr><td><code>motion</code></td><td><code>none</code> 또는 중복 없는 조합: <code>celestial</code>, <code>clouds</code>, <code>precipitation</code>, <code>atmosphere</code></td><td>모든 그룹</td></tr>
    <tr><td><code>scene</code></td><td><code>auto</code>, <code>dust</code></td><td><code>auto</code></td></tr>
    <tr><td><code>eclipse</code></td><td><code>auto</code>, <code>off</code>, <code>solar-partial</code>, <code>solar-total</code>, <code>solar-annular</code>, <code>solar-diamond-in</code>, <code>solar-diamond-out</code>, <code>lunar-penumbral</code>, <code>lunar-partial</code>, <code>lunar-total</code></td><td><code>auto</code></td></tr>
  </tbody>
</table>

배너 배치는 배경 이미지가 활성화된 City에서 적용됩니다. `showName=false`는 배치와 관계없이 지역명을 숨기며 `sections`에서 `metrics`를 제외하면 City 부가 정보 요약과 하단 정보 타일이 숨겨집니다. `images=false`는 장식 에셋과 애니메이션 없이 Classic 방식으로 렌더링합니다. `animated=false`는 `motion` 설정과 관계없이 애니메이션을 끕니다. `scene`과 `eclipse`는 수동 테스트용 URL 옵션이며 설정 페이지에서 모의 날씨를 제공하는 기능은 아닙니다.

## 사용 예시

오전·오후 날씨가 포함된 5일 카드형 예보:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=classic&days=5&dailyStyle=cards&dailyMode=split&rainDisplay=always
```

시간별 기온 추세 및 City 배너 외부 날씨 정보:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=city&hours=12&hourStyle=flow&bannerOutside=weather,metrics
```

애니메이션이 없는 사용자 지정 테마:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=ko&style=classic&theme=custom&bg=%23FFFFFF&fg=%23182435&accent=%232763B8&animated=false
```

## 기존 URL 호환성

기존 `style=pixel` 링크는 City로 연결됩니다. 이전 버전의 `days=7`은 허용되며 `summary`에서는 최대 2일, 고급 일별 스타일에서는 최대 5일로 제한됩니다. 고급 스타일이 지정되지 않은 기존 `days=3`, `4`, `5` 링크도 내일 요약을 사용합니다.

## 기상 JSON과 현지 시각

`GET /weather.json`은 SVG와 동일한 위치 및 예보 기간 옵션을 사용하며 정규화된 `weather`와 이전 데이터 사용 여부인 `stale`을 반환합니다. `weather.time`과 시간별 `time`은 기존 현지 시각 문자열을 유지하며, `weather.currentEpoch` 및 시간별 `epoch`는 제공 가능한 경우 Unix 초를 반환합니다. 서머타임 전환 구간의 실제 시각 비교에는 epoch를 사용하세요. `timezone`은 현지 시간대이며 `utcOffsetSeconds`는 공급자의 UTC 시차로, 미래의 모든 예보에 동일하게 적용된다는 뜻은 아닙니다. 일별 집계는 공급자 자료를 따릅니다. 일출·일몰 정보가 없으면 `—`로 표시합니다.

일본 등 해외 위젯은 좌표를 지정합니다. 예를 들어 다음과 같이 사용할 수 있습니다.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=35.694&lon=139.703&name=Shinjuku&lang=en&style=city
```

URL의 `name`을 직접 지정하면 입력한 이름을 그대로 표시합니다. `lang`만 변경한다고 사용자 지정 지역명이 번역되지는 않습니다. 설정 페이지에서는 코드 생성 전에 사용 가능한 다국어 명칭을 반영합니다.
