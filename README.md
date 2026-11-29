# ONEUL WEATHER

Live weather and forecasts for your **GitHub profile** or **README**.

**[Create a widget](https://jseong2024.github.io/ONEUL-WEATHER/)** · [한국어](docs/README.ko.md)

<p align="center"><a href="https://github.com/JSeong2024/ONEUL-WEATHER"><img src="docs/live/weather.city.svg" width="480" alt="Live City weather widget for Seocho-gu, Seoul"></a></p>

## Quick start

**Seocho-gu, Seoul** is ready to embed. Copy either snippet into your README. Clicking the widget opens the ONEUL WEATHER repository.

**For another location**, choose a location and design in the [configurator](https://jseong2024.github.io/ONEUL-WEATHER/) and copy the Markdown or HTML.

### Markdown

```markdown
[![Weather](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg)](https://github.com/JSeong2024/ONEUL-WEATHER)
```

### Centered HTML

```html
<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER">
    <img src="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg" alt="Weather" width="480">
  </a>
</p>
```

## Add the widget to a GitHub profile

Copy one of the Markdown or centered HTML examples above. For another location, copy the code from the widget configurator.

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

## Styles and settings

| Style | Display | Live examples |
| --- | --- | --- |
| **City (2D)** | Illustrated riverside scenes that change with the weather and time of day | [English](docs/live/weather.city.svg) · [한국어](docs/live/weather.city.ko.svg) |
| **Classic** | Weather data with compact illustrated icons | [English](docs/live/weather.classic.svg) · [한국어](docs/live/weather.classic.ko.svg) |

- **Location** — Search by name, select a Korean administrative area, pick a point on the map or enter coordinates.
- **Layout** — Compact shows current conditions. Standard adds today and tomorrow plus 6 hours of forecast. Extended shows 24 hourly forecasts.
- **Appearance** — Choose English, Korean or Japanese, Celsius or Fahrenheit, and a theme. You can also turn off decorative images or animation.

## Reference

<details>
<summary>Widget URL options</summary>

### Open a widget in your browser

[Open the widget for the Seoul Express Bus Terminal area](https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=en&style=city&showName=false)

Change both `lat` (latitude) and `lon` (longitude) in the address to view another location. This example uses the Korean City widget. `showName=false` hides the location label from the image. The coordinates remain in the URL.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=en&style=city&showName=false
```

### Parameters

Use `GET /weather.svg`. Specify either `region` or both `lat` and `lon`. Use commas for lists and encode color values such as `#2763B8` as `%232763B8`.

| Parameter | Values | Default |
| --- | --- | --- |
| `region` | 10-digit KMA administrative code | — |
| `lat`, `lon` | Latitude and longitude | — |
| `name` | Display name, 1–48 characters | Selected region name |
| `showName` | `true` (show), `false` (hide) | `true` |
| `style` | `city`, `classic` | `city` |
| `lang` | `en`, `ko`, `ja` | `en` |
| `unit` | `c` (Celsius), `f` (Fahrenheit) | `c` |
| `layout` | `compact`, `standard`, `extended` | `standard` |
| `days` | `0` (off), `2` (today and tomorrow) | By layout |
| `hours` | `0`, `6`, `12`, `24` | By layout |
| `sections` | `none` or `details`, `daily`, `metrics`, `hourly` | By layout |
| `theme` | `auto`, `light`, `dark`, `custom` | `auto` |
| `bg`, `fg`, `accent` | Six-digit HEX colors for the custom theme | White, navy, blue |
| `images`, `animated` | `true`, `false` | `true` |
| `motion` | `none` or `celestial`, `clouds`, `precipitation`, `atmosphere` | All groups |
| `scene` | `auto`, `dust` (City preview) | `auto` |
| `eclipse` | `auto`, `off`, or a City preview mode | `auto` |

```markdown
![Weather in Seowon-gu, Cheongju](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=en&style=city)
```

Existing `style=pixel` links render City. Existing `days=3`, `5` and `7` links show today and tomorrow.

</details>

<details>
<summary>City artwork and astronomical events</summary>

On clear days, the dawn background starts 30 minutes before local sunrise and the dusk background lasts 30 minutes after local sunset. Cloud layers use daytime and nighttime artwork. The Sun and Moon move along a path based on local sunrise and sunset, and the Moon’s shadow follows its illumination at render time. Stars twinkle on clear nights, and a meteor may appear within 24 hours of a listed meteor shower peak.

[Astronomy Engine](https://github.com/cosinekitty/astronomy) calculates local eclipse visibility. Weather can obscure the artwork. Use the configurator to preview an eclipse, or append `&style=city&eclipse=solar-total`. Manual previews use a fixed position.

Preview modes `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`.

| Artwork | Directory | Format |
| --- | --- | --- |
| Backgrounds | `assets/city/backgrounds/` | 880 × 495 WebP |
| Moon phases | `assets/city/celestial/` | 256 × 256 transparent WebP |
| Eclipses | `assets/city/eclipse/` | 256 × 256 transparent PNG |
| Weather effects | `assets/city/effects/` | Transparent WebP |

</details>

<details>
<summary>Weather data, refresh timing and privacy</summary>

- **KMA** — For supported Korean locations with KMA enabled, the widget uses available KMA observations and forecasts. For today's missing high or low, it checks earlier KMA issues up to 24 hours back before using Open-Meteo. Apparent temperature uses KMA temperature, humidity and wind from the same observation when available.
- **Open-Meteo and CAMS** — Fill gaps in weather data and provide air quality. Tomorrow's weather icon, UV index, sunrise and sunset also come from Open-Meteo.
- **Updates** — The widget identifies the observation or model time. GitHub's image cache and scheduled runs can delay what you see. Scheduled SVGs also show when the image was generated and flag older data.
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

Use the HTTPS origin printed by Wrangler. Check `/health` on that origin, then test a generated widget. Set `publicEndpoint` in [`docs/service.js`](docs/service.js) to your origin to connect a self-hosted configurator. Leave it empty to allow manual Worker entry. Run `npm run dev` to test the Worker locally.

For public operation, review the [Open-Meteo terms](https://open-meteo.com/en/terms), [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). The included Worker limits apply per Cloudflare location.

### Connect KMA weather data

Get a decoded service key from the [KMA Short-term Forecast API](https://www.data.go.kr/data/15084084/openapi.do) and store it as a Worker secret.

```sh
npx wrangler secret put KMA_SERVICE_KEY
```

For scheduled SVGs, add `KMA_SERVICE_KEY` as a repository secret under **Settings → Secrets and variables → Actions**. Check the rendered widget for KMA attribution and observation time.

### Refresh the repository widgets

Open [Update weather](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml) to inspect a run or select **Run workflow**. GitHub Actions schedules updates every 15 minutes and commits City and Classic SVGs in English and Korean to `main`. Runs may be delayed. To change the default location, edit the coordinates and names in [`scripts/refresh.js`](scripts/refresh.js). The scheduled job needs write access to `main`.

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
