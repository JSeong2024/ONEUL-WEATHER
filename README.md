<p align="center">
  <picture>
    <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-logo.png" width="50%" alt="ONEUL WEATHER">
  </picture>
</p>

<p align="center">
  Live weather and forecasts for your
  <strong>GitHub profile</strong> or <strong>README</strong>.
</p>

<p align="center">
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/releases/latest"><img src="https://img.shields.io/github/v/release/JSeong2024/ONEUL-WEATHER?style=flat&color=007ec6" alt="Release"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/LICENSE"><img src="https://img.shields.io/github/license/JSeong2024/ONEUL-WEATHER?style=flat&color=97ca00" alt="License"></a>
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/?ui=en&amp;lang=en"><img src="https://img.shields.io/badge/Create%20a%20widget-E5A000?style=flat" alt="Create a widget"></a>
  <a href="https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/docs/README.ko.md"><img src="https://img.shields.io/badge/한국어-8B5CF6?style=flat" alt="한국어"></a>
</p>

<p align="center">
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/?ui=en">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;name=Seocho-gu&amp;style=city" width="480" alt="Live City weather widget for Seocho-gu, Seoul">
  </a>
</p>

## Quick start

1. Open the [widget configurator](https://jseong2024.github.io/ONEUL-WEATHER/?ui=en&lang=en).
2. Enter a location, choose the widget style, and customize the displayed information. The initial preview uses Seocho-gu, Seoul; the search field starts empty.
3. Open **Embed code**, click **Copy** next to Markdown or HTML, and paste the code into your README.

To use the default example for Seocho-gu, Seoul, copy one of the snippets below. Both use its administrative code instead of coordinates.

### Markdown

```markdown
[![Weather](https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&name=Seocho-gu&style=city)](https://jseong2024.github.io/ONEUL-WEATHER/?ui=en)
```

### Centered HTML

```html
<p align="center">
  <a href="https://jseong2024.github.io/ONEUL-WEATHER/?ui=en">
    <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;name=Seocho-gu&amp;style=city" alt="Weather" width="480">
  </a>
</p>
```

## Styles and settings

<table align="center">
  <thead>
    <tr><th>Style</th><th>Description</th><th>Examples</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>City</strong></td><td>Illustrated riverside scenery with weather and celestial effects.</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;name=Seocho-gu&amp;style=city">Open widget</a></td></tr>
    <tr><td><strong>Classic</strong></td><td>A compact, information-focused layout with weather icons.</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;name=Seocho-gu&amp;style=classic">Open widget</a></td></tr>
  </tbody>
</table>

<table align="center">
  <thead>
    <tr><th>Menu</th><th>Settings</th></tr>
  </thead>
  <tbody>
    <tr><td>Basics</td><td>Region, widget language, City / Classic</td></tr>
    <tr><td>Display</td><td>Location label, forecast duration, feels-like temperature and humidity, supplemental weather data</td></tr>
    <tr><td>Advanced</td><td>Banner placement, forecast styles, rain chance, background and animation</td></tr>
    <tr><td>Embed code</td><td>Markdown and centered HTML</td></tr>
  </tbody>
</table>

The page and widget can each use Korean, English or Japanese. Search for a place worldwide and use the filter button beside the search field to narrow results by country. Alternatively, choose a point on the map or enter coordinates. **Find by administrative area** offers detailed lists for South Korea and Japan; choose the country and area, then select **Apply location**. Other countries use the global search, map and coordinate tools. Administrative lists load only when needed. Location names use available translations or the original name when a translation is missing.

The preview shows real weather for the selected location. Changing the search filter or browsing administrative lists does not change the widget until a location is selected.

### Forecast customization

<table align="center">
  <thead>
    <tr><th>Forecast</th><th>Styles</th><th>Example</th></tr>
  </thead>
  <tbody>
    <tr><td>Hourly</td><td>Default · Cards · Temperature trend</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;name=Seocho-gu&amp;style=classic&amp;hours=12&amp;hourStyle=flow">Trend</a></td></tr>
    <tr><td>Daily</td><td>Tomorrow summary · Cards · Horizon · Temperature range · Temperature trend</td><td><a href="https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&amp;lang=en&amp;name=Seocho-gu&amp;style=classic&amp;days=5&amp;dailyStyle=cards&amp;dailyMode=split">5 days, AM/PM</a></td></tr>
  </tbody>
</table>

- Hourly forecasts: compact (4–5 hours), 6, 12 or 24 hours. Daily forecasts: tomorrow summary or up to five dates including today. Either forecast can be turned off.
- For advanced daily styles, choose representative weather, AM and PM, AM only or PM only. The day’s high and low remain full-day values.
- A new local date is marked in purple in hourly forecasts. Rain chance can be automatic, always displayed or hidden in advanced daily and hourly forecasts.

### City banner customization

Choose which groups to show outside the banner: location name, current weather and supplemental weather information. Groups that are hidden under **Display** stay hidden, regardless of placement. The original city artwork remains in place.

[Example: current weather and supplemental information outside the banner](https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&name=Seocho-gu&style=city&bannerOutside=weather,metrics)

> **Version compatibility:** The configurator and deployed Worker may have different versions. Use Worker v1.3.0 with the v1.3.0 configurator. Older Workers may still display existing widgets; the configurator can fall back to Open-Meteo if the shared weather endpoint is unavailable.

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

<table align="center">
  <thead>
    <tr><th>Guide</th><th>Contents</th></tr>
  </thead>
  <tbody>
    <tr><td><a href="docs/guide/parameters.md">Widget URL options</a></td><td>All supported options, defaults, combinations and compatibility.</td></tr>
    <tr><td><a href="docs/guide/deployment.md">Deployment and maintenance</a></td><td>Cloudflare Worker, KMA, GitHub Actions and verification.</td></tr>
    <tr><td><a href="docs/locations/README.md">Administrative area catalogs</a></td><td>South Korean and Japanese region data and sources.</td></tr>
  </tbody>
</table>

Other location examples: [Seoul Express Bus Terminal (coordinates, hidden name)](https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=en&style=city&showName=false) · [Seowon-gu, Cheongju (administrative code)](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=en&name=Seowon-gu&style=city).

<details>
<summary>City artwork and astronomical events</summary>

City uses local sunrise, sunset and Moon illumination, along with weather-dependent backgrounds and cloud layers. In clear weather the dawn and dusk scenes cover the 30 minutes before sunrise and after sunset. Stars and meteors may appear on suitable clear nights. Local eclipse visibility is calculated with [Astronomy Engine](https://github.com/cosinekitty/astronomy); clouds can obscure eclipses. Manual scene and eclipse modes are documented in the URL guide.

</details>

## Weather data and updates

- For supported Korean regions, KMA data takes priority when the service key is configured. Open-Meteo fills unavailable fields and provides global forecasts. Air quality comes from CAMS via Open-Meteo.
- Hourly forecasts use actual timestamps and local time zones, including daylight saving changes and fractional-hour offsets. Unavailable polar sunrise or sunset times are not shown as midnight.
- The Worker returns cached weather when available. The configurator uses the shared data endpoint when supported and falls back to Open-Meteo if necessary. Older cached data is identified when used for outage recovery.
- Repository SVGs are scheduled to refresh every 15 minutes; GitHub Actions and image caching can delay visible updates.
- Public widget URLs expose a location code or coordinates even when the location name is hidden. Avoid using coordinates that identify your home or another private location. Map tiles are requested when the map is opened.

## Self-hosting

See the [deployment guide](docs/guide/deployment.md) for Worker deployment, API secrets, scheduled SVG updates and development checks. A Cloudflare account and Node.js 22 or later are required for self-hosting.

## Data sources

- [KMA](https://www.data.go.kr/data/15084084/openapi.do) — Observations and short-term forecasts (KOGL Type 1).
- [Open-Meteo](https://open-meteo.com/) — Global weather and forecasts.
- [GeoNames](https://www.geonames.org/) — Place search and multilingual names via [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api).
- [CAMS](https://atmosphere.copernicus.eu/) — Air quality via Open-Meteo.
- [OpenStreetMap](https://www.openstreetmap.org/copyright) — Map data and tiles.
- [Japan Digital Agency ABR](https://www.digital.go.jp/policies/base_registry_address) — Japanese administrative codes and representative points; see the [catalog notes](docs/locations/README.md) for attribution and terms.

## License

Source code is available under the [MIT License](LICENSE). Third-party data and logos follow their providers' terms. The KMA logo follows the [official usage guidance](https://www.kma.go.kr/kma/org/intro_mi.jsp).

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/.github/assets/oneul-weather-wordmark.png" width="45%" alt="ONEUL WEATHER">
</p>
