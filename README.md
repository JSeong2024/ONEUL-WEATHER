<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-logo.png" width="50%" alt="ONEUL WEATHER">
</p>

<p align="center">
  Live weather and forecasts for your
  <strong>GitHub profile</strong> or <strong>README</strong>.
</p>

<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/releases/latest"><img src="https://img.shields.io/github/v/release/JSeong2024/ONEUL-WEATHER?style=flat&color=007ec6" alt="Release"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/LICENSE"><img src="https://img.shields.io/github/license/JSeong2024/ONEUL-WEATHER?style=flat&color=97ca00" alt="License"></a>
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/"><img src="https://img.shields.io/badge/Create%20a%20widget-E5A000?style=flat" alt="Create a widget"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/docs/README.ko.md"><img src="https://img.shields.io/badge/한국어-8B5CF6?style=flat" alt="한국어"></a>
</p>

<p align="center">
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;style=city" width="480" alt="Live City weather widget for Seocho-gu, Seoul">
  </a>
</p>

## Quick start

To show the weather for **Seocho-gu, Seoul**, copy either snippet below into your README. This example uses Seocho-gu’s administrative code, so the URL does not include latitude or longitude.

**For another location**, open the [configurator](https://jseong2024.github.io/ONEUL-WEATHER/) and choose a place under **Basic settings**. Use **Display options** to adjust the visible data and **Embed code** to choose Markdown or HTML.

### Markdown

```markdown
[![Weather](https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&style=city)](https://github.com/JSeong2024/ONEUL-WEATHER)
```

### Centered HTML

```html
<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;style=city" alt="Weather" width="480">
  </a>
</p>
```

## Styles and settings

<table align="center">
  <thead>
    <tr>
      <th>Style</th>
      <th>Display</th>
      <th>Live examples</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>City (2D)</strong></td>
      <td>Illustrated riverside scenes that change with the weather and time of day</td>
      <td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;style=city">English</a> · <a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=city">한국어</a></td>
    </tr>
    <tr>
      <td><strong>Classic</strong></td>
      <td>Weather data with compact illustrated icons</td>
      <td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;style=classic">English</a> · <a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=ko&amp;style=classic">한국어</a></td>
    </tr>
  </tbody>
</table>

- **Location** — Search by name, select a Korean administrative area, pick a point on the map or enter coordinates.
- **Layout** — Compact shows current conditions and today’s forecast summary. Standard adds the next six hours and a one-row forecast for tomorrow. Extended shows up to 24 hours of hourly forecasts.
- **Midnight rollover** — The first slot after the local date changes shows a purple date badge (for example, `Dec 1` in English and `12/1` in Korean and Japanese). Later times on the new date are purple as well. If precipitation is possible during the displayed hours, the probability appears for every slot.
- **Appearance** — Choose English, Korean or Japanese, Celsius or Fahrenheit, and a theme. You can also turn off decorative images or animation.

## Add the widget to a GitHub profile

Copy a widget snippet from Quick start or the widget configurator, then follow the steps for your profile type.

<details>
<summary>Personal profile</summary>

1. Open **New repository**. Select your personal account as the **Owner** and use your exact GitHub username as the repository name. For example, if your username is `weather-guide`, create `weather-guide/weather-guide`.
2. Set visibility to **Public**, enable **Add a README file**, and create the repository. If you already have this repository, open it instead.
3. Edit the top-level `README.md` and paste the widget code where you want it to appear. If the file is missing, use **Add file → Create new file** and name it `README.md`.
4. Commit the changes to the default branch and open your personal profile's **Overview** tab to check the widget.

[GitHub’s personal profile README guide](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)

</details>

<details>
<summary>Organization profile</summary>

1. Open **New repository**. Select your organization as the **Owner**, name the repository `.github` (including the leading dot), and set visibility to **Public**. For example, an organization named `weather-team` uses `weather-team/.github`. If the public repository already exists, open it instead.
2. In that repository, select **Add file → Create new file** and enter `profile/README.md` in the filename field. The slash places the file inside the `profile` folder. If the file already exists, edit it.
3. Paste the widget code into the file and commit the changes to the default branch.
4. Open the organization's **Overview** tab to check the widget.

[GitHub’s organization profile README guide](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/customizing-your-organizations-profile)

</details>

## Reference

<details>
<summary>Widget URL options</summary>

### Open a widget in your browser

[Open the weather widget (Seoul Express Bus Terminal)](https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=en&style=city&showName=false)

To view another location, change both `lat` (latitude) and `lon` (longitude) in the URL. `showName=false` hides the location label on the widget. The coordinates remain in the URL.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=en&style=city&showName=false
```

### Parameters

Use `GET /weather.svg`. Specify either `region` or both `lat` and `lon`. Separate multiple values with commas. Encode `#` in hex colors as `%23`, for example `%232763B8`.

<table align="center">
  <thead>
    <tr>
      <th>Parameter</th>
      <th>Values</th>
      <th>Default</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>region</code></td>
      <td>10-digit KMA administrative code</td>
      <td>—</td>
    </tr>
    <tr>
      <td><code>lat</code>, <code>lon</code></td>
      <td>Latitude and longitude</td>
      <td>—</td>
    </tr>
    <tr>
      <td><code>name</code></td>
      <td>Display name, 1–48 characters</td>
      <td>Selected region name</td>
    </tr>
    <tr>
      <td><code>showName</code></td>
      <td><code>true</code> (show), <code>false</code> (hide)</td>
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
      <td><code>c</code> (Celsius), <code>f</code> (Fahrenheit)</td>
      <td><code>c</code></td>
    </tr>
    <tr>
      <td><code>layout</code></td>
      <td><code>compact</code>, <code>standard</code>, <code>extended</code></td>
      <td><code>standard</code></td>
    </tr>
    <tr>
      <td><code>days</code></td>
      <td><code>0</code> (off), <code>2</code> (tomorrow summary)</td>
      <td>By layout</td>
    </tr>
    <tr>
      <td><code>hours</code></td>
      <td><code>0</code>, <code>6</code>, <code>12</code>, <code>24</code></td>
      <td>By layout</td>
    </tr>
    <tr>
      <td><code>sections</code></td>
      <td><code>none</code> or <code>details</code>, <code>daily</code>, <code>metrics</code>, <code>hourly</code></td>
      <td>By layout</td>
    </tr>
    <tr>
      <td><code>theme</code></td>
      <td><code>auto</code>, <code>light</code>, <code>dark</code>, <code>custom</code></td>
      <td><code>auto</code></td>
    </tr>
    <tr>
      <td><code>bg</code>, <code>fg</code>, <code>accent</code></td>
      <td>Six-digit HEX colors for the custom theme</td>
      <td>White, navy, blue</td>
    </tr>
    <tr>
      <td><code>images</code>, <code>animated</code></td>
      <td><code>true</code>, <code>false</code></td>
      <td><code>true</code></td>
    </tr>
    <tr>
      <td><code>motion</code></td>
      <td><code>none</code> or <code>celestial</code>, <code>clouds</code>, <code>precipitation</code>, <code>atmosphere</code></td>
      <td>All groups</td>
    </tr>
    <tr>
      <td><code>scene</code></td>
      <td><code>auto</code>, <code>dust</code> (City preview)</td>
      <td><code>auto</code></td>
    </tr>
    <tr>
      <td><code>eclipse</code></td>
      <td><code>auto</code>, <code>off</code>, or a City preview mode</td>
      <td><code>auto</code></td>
    </tr>
  </tbody>
</table>

```markdown
![Weather](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=en&style=city)
```

Existing `style=pixel` links render City. Existing `days=3`, `5` and `7` links also show the tomorrow summary.

</details>

<details>
<summary>City artwork and astronomical events</summary>

In clear weather, the City widget shows its dawn background for the 30 minutes before local sunrise and its dusk background for the 30 minutes after local sunset. Cloud layers use daytime and nighttime artwork. The Sun and Moon move along a path based on local sunrise and sunset, and the Moon’s shadow follows its illumination at render time. Stars twinkle on clear nights, and a meteor may appear within 24 hours of a listed meteor shower peak.

[Astronomy Engine](https://github.com/cosinekitty/astronomy) calculates local eclipse visibility. Clouds and other weather effects can obscure the eclipse. To test an eclipse manually, append `&style=city&eclipse=solar-total`. In manual previews, the Sun or Moon stays in a fixed position.

Supported preview modes include `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`.

<table align="center">
  <thead>
    <tr>
      <th>Artwork</th>
      <th>Directory</th>
      <th>Format</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Backgrounds</td>
      <td><code>assets/city/backgrounds/</code></td>
      <td>880 × 495 WebP</td>
    </tr>
    <tr>
      <td>Moon phases</td>
      <td><code>assets/city/celestial/</code></td>
      <td>256 × 256 transparent WebP</td>
    </tr>
    <tr>
      <td>Eclipses</td>
      <td><code>assets/city/eclipse/</code></td>
      <td>256 × 256 transparent PNG</td>
    </tr>
    <tr>
      <td>Weather effects</td>
      <td><code>assets/city/effects/</code></td>
      <td>Transparent WebP</td>
    </tr>
  </tbody>
</table>

</details>

<details>
<summary>Weather data, refresh timing and privacy</summary>

- **KMA** — For supported Korean locations with KMA enabled, the widget uses available KMA observations and forecasts. If today's forecast high or low is missing, the widget checks KMA forecasts issued within the past 24 hours before falling back to Open-Meteo. Apparent temperature uses KMA temperature, humidity and wind from the same observation when available.
- **Open-Meteo and CAMS** — Open-Meteo fills gaps in the weather data and supplies tomorrow’s weather icon, the UV index, and sunrise and sunset times. Air quality data comes from CAMS via Open-Meteo.
- **Updates** — The Worker serves an SVG on request and uses caching. The widget shows the observation or model data timestamp. GitHub’s image cache can delay when newer data appears.
- **Location privacy** — The configurator uses the location you select. It sends search terms and coordinates to the relevant providers and loads map tiles when you open the map. A public widget URL exposes its location code or coordinates.

</details>

## Self-hosting

<details>
<summary>Deploy a Cloudflare Worker and set up scheduled updates</summary>

### Deploy the Worker

From the repository root, install dependencies with Node.js 22 or later and sign in to a Cloudflare account with Workers enabled.

```sh
npm install
npm test
npx wrangler login
npm run deploy
```

After deployment, open `/health` at the HTTPS address shown by Wrangler, then test a widget. To connect your own configurator, set `publicEndpoint` in [`docs/service.js`](docs/service.js) to that address. If you leave it blank, users can enter the Worker address themselves. Run `npm run dev` to test the Worker locally.

For public operation, review the [Open-Meteo terms](https://open-meteo.com/en/terms), [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). The included Worker limits apply per Cloudflare location.

### Connect KMA weather data

Get a decoded service key from the [KMA Short-term Forecast API](https://www.data.go.kr/data/15084084/openapi.do) and store it as a Worker secret.

```sh
npx wrangler secret put KMA_SERVICE_KEY
```

For scheduled SVGs, add `KMA_SERVICE_KEY` as a repository secret under **Settings → Secrets and variables → Actions**. Check the rendered widget for KMA attribution and observation time.

### Refresh the repository widgets

The configurator shows live weather for the selected location. It can use Open-Meteo directly when needed. The quick-start examples use the Worker. Repository widgets refresh when GitHub Actions generates new SVGs and commits them to `main`. These SVGs also show when the image was generated.

Scheduled SVG examples · [English City](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg) · [Korean City](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg)

GitHub Actions schedules updates every 15 minutes for the English and Korean SVGs in both City and Classic styles. Scheduled runs may start late. The workflow needs write access to commit updated SVGs to `main`.

Open [Update weather](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml) to view the run history. To refresh the widgets manually, select **Run workflow** on `main`.

To change the default location, edit the coordinates and display names in [`scripts/refresh.js`](scripts/refresh.js).

### Verify changes

Run `npm run verify:assets` to validate artwork and `npm test` to run the regression suite. After changing the shared renderer, run `npm run build:preview` to rebuild the browser bundle.

</details>

## Data sources

- [Korea Meteorological Administration](https://www.data.go.kr/data/15084084/openapi.do) — Observations and short-term forecasts, available under KOGL Type 1. See the [KMA grid and location catalog](docs/locations/README.md).
- [Open-Meteo](https://open-meteo.com/) — Weather data, forecasts and geocoding.
- [CAMS](https://atmosphere.copernicus.eu/) — Air quality data via Open-Meteo.
- [OpenStreetMap](https://www.openstreetmap.org/copyright) — Map data and tiles.

## License

Source code is available under the [MIT License](LICENSE). Third-party data and logos follow their providers' terms. The KMA logo follows the [official usage guidance](https://www.kma.go.kr/kma/org/intro_mi.jsp).


<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-wordmark.png" width="45%" alt="ONEUL WEATHER">
</p>
