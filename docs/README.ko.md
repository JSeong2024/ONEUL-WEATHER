# ONEUL WEATHER

[English](../README.md)

ONEUL WEATHER는 GitHub 프로필 및 README에 날씨 정보를 표시하는 SVG 위젯입니다. 지정한 좌표의 현재 날씨와 3일간의 예보를 제공하며, 기상 데이터는 Open-Meteo에서 수집합니다.

<p align="center">
  <img src="preview.ko.svg" width="480" alt="청주시 서원구 날씨 위젯 예시">
</p>

위젯에 표시된 기상 정보는 예시 데이터입니다.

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
| `theme` | 아니요 | `light`, `dark`, `auto` | `auto` |

한글, 일본어, 공백 등을 URL에 포함할 때는 URL 인코딩을 적용합니다. 좌표는 소수점 셋째 자리까지 반올림되며, 긴 지역명은 위젯에서 생략될 수 있습니다.

### 설정 페이지

`docs` 디렉터리를 웹 서버에서 제공하거나 GitHub Pages로 게시하면 설정 페이지를 사용할 수 있습니다. 배포한 Worker 주소, 좌표, 언어 및 테마를 입력하여 Markdown 코드를 생성합니다.

## 기상 데이터 및 갱신

현재 기온, 체감온도, 상대습도, 당일 최대 강수확률과 3일간의 최고·최저 기온을 표시합니다. 표시 시각은 해당 지역의 기상 모델 데이터 시각입니다.

기상 데이터는 Cloudflare 캐시 위치별로 최대 10분간 보관하며, SVG 응답의 캐시 유효 기간은 5분입니다. GitHub 이미지 캐시와 기상 모델의 갱신 주기에 따라 실제 표시 시각에는 차이가 발생할 수 있습니다.

위젯은 기상 모델 데이터를 사용하므로 특정 건물이나 거리의 실측값과 다를 수 있습니다. 지역명 검색, 대기질 및 애니메이션은 현재 버전에서 지원하지 않습니다.

공개 서비스를 운영하기 전에 [Open-Meteo 이용 약관](https://open-meteo.com/en/terms)과 호출 한도를 확인하고, 필요에 따라 Cloudflare 요청 제한을 설정합니다.

## 라이선스

소스 코드는 [MIT License](../LICENSE)에 따라 배포합니다. 기상 데이터 출처는 [Open-Meteo](https://open-meteo.com/)입니다.

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/oneul/main/.github/assets/logo_ONEUL_01.png"
       width="10%" alt="ONEUL">
</p>
