# ONEUL WEATHER

Live weather and forecasts for GitHub profiles and README files.

[한국어](docs/README.ko.md) · [Widget configurator](https://jseong2024.github.io/ONEUL-WEATHER/) · [Update weather workflow](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml)

<p align="center"><img src="docs/live/weather.city.svg" width="480" alt="City weather widget for Seowon-gu, Cheongju"></p>

## Widget styles

| Style | Display | Live example |
| --- | --- | --- |
| **City (2D)** | Hand-drawn waterfront with weather-specific backgrounds, lunar phases and solar and lunar eclipses | [English](docs/live/weather.city.svg) · [한국어](docs/live/weather.city.ko.svg) |
| **Pixel** | Animated pixel landscape with weather and eclipse effects | [English](docs/live/weather.svg) · [한국어](docs/live/weather.ko.svg) |
| **Classic** | Weather data with compact illustrated icons | [English](docs/live/weather.classic.svg) · [한국어](docs/live/weather.classic.ko.svg) |

## Quick start

1. **Embed the sample.** Copy the Markdown below to use the scheduled Cheongju widget. GitHub Actions publishes the SVG, so this setup requires no Worker.
2. **Preview another location.** Open the configurator, select a location and choose a style.
3. **Embed a custom location.** Deploy a Worker, then use its URL in the configurator to generate the embed code.

```markdown
![ONEUL WEATHER](https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg)
```

## Configuration and maintenance

<details>
<summary>Scheduled refresh and repository location</summary>

## Scheduled weather updates

The repository includes the **Update weather** workflow. After merging the release into `main`, open the Actions tab, select **Update weather**, and run the workflow if the initial push-triggered run has not completed. The workflow retrieves weather data and updates all three styles in English and Korean every 15 minutes (at minute 7, 22, 37 and 52). GitHub Actions may delay or skip scheduled runs. It requires permission to commit the generated images to `main`; branch protection or organization policies may prevent this.

To change the location of these repository images, edit `scripts/refresh.js`. The default location is Seowon-gu, Cheongju. These images can be embedded without a Worker deployment. A Worker is needed for arbitrary URL-based location settings.

</details>

<details>
<summary>Configurator, layout and appearance</summary>

## Location and widget configurator

Open the [widget configurator](https://jseong2024.github.io/ONEUL-WEATHER/) through a local web server or GitHub Pages. Search for a place by name, optionally select a country or territory, and filter the returned results by administrative area. Korean administrative selection and Korean-name searches use the official KMA administrative and grid catalog. Choose a province, city or district, and town or neighborhood, with standard, short or full display names. Overseas locations and unsupported names use the [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) and GeoNames data.

Alternatively, select a point on the interactive map or enter coordinates manually. The map loads on demand using Leaflet and OpenStreetMap tiles. Map selections can suggest the nearest Korean representative region. This is not a boundary lookup; confirm or edit the label. For arbitrary overseas points, enter a display name manually. Coordinates are rounded to three decimal places; the display label is editable.

The configurator uses manually selected weather regions, not the user's actual location. It does not request device geolocation, infer location from IP addresses, or persist location settings. Search queries and selected weather coordinates are sent to the weather provider; map tile requests are sent to OpenStreetMap when the map is opened. Hosting and external providers may process ordinary network metadata. The generated widget URL contains the selected administrative code or coordinates; publishing it in a public README makes that information public. Avoid using a private address or other personally identifying location.

Search, selection and browser previews do not require a Worker. In self-hosted mode the browser queries Open-Meteo directly and renders the selected settings using the shared renderer. Weather is reused for up to ten minutes per coordinate in memory. If the provider is unavailable, the preview explicitly identifies sample data. Artwork is loaded from the public repository. The configurator supports manual eclipse previews. Automatic detection runs in the Worker and scheduled widget. A deployed Worker URL is required for a working custom widget link. The repository's scheduled example remains unchanged. For public deployment, review the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and Open-Meteo terms.

## Layout and appearance

Compact displays current conditions. Standard and Extended show today and tomorrow, with 6 and 24 hourly forecasts respectively. Both daily cards show expected highs and lows, and tomorrow also shows a weather icon. Forecasts, current details and additional metrics can be selected independently.

| Parameter | Values |
| --- | --- |
| `layout` | `compact`, `standard`, `extended` |
| `days` | `0` (off), `2` (today and tomorrow). Existing `3`, `5`, and `7` values are treated as `2`. |
| `hours` | `0`, `6`, `12`, `24` |
| `sections` | Comma-separated `details,daily,metrics,hourly` or `none` |
| `motion` | Comma-separated `celestial,clouds,precipitation,atmosphere` or `none` |
| `theme` | `light`, `dark`, `auto`, `custom` |
| `bg`, `fg`, `accent` | Six-digit HEX colors (Custom theme only; encode `#` as `%23`) |

Explicit options override layout defaults. Motion controls disable movement while retaining static weather elements. Source attribution and model time remain visible. The README links open the configurator after GitHub Pages is published.

</details>

<details>
<summary>Worker deployment and public service setup</summary>

## Requirements

- Node.js 22 or later
- A Cloudflare account with Workers enabled

## Deployment

Run the following commands from the repository root.

```sh
npm install
npm test
npm run dev
```

Check `/health` on your local Worker and select a location in the configurator. To deploy, authenticate with Cloudflare and run:

```sh
npx wrangler login
npm run deploy
```

Use the Worker URL printed by Wrangler in the examples below. No public ONEUL WEATHER endpoint has been configured in this release.

## KMA API setup

Use the decoded service key issued for the [KMA Short-term Forecast API](https://www.data.go.kr/data/15084084/openapi.do). Do not include the key in source code, URLs, browser settings or public documentation.

```sh
npm install
npx wrangler login
npm run deploy
npx wrangler secret put KMA_SERVICE_KEY
```

Enter the key at the last command's prompt. Verify the deployed `/health` and a widget from the configurator. Health indicates Worker liveness; verify actual KMA use through the widget attribution and observation time. To enable KMA for scheduled README updates, create a repository secret with the same name under Settings → Secrets and variables → Actions.

Explicit Korean administrative codes use the official KMA grid values; coordinate-only requests use the existing Asia/Seoul timezone and coordinate bounds as a routing hint. The adapter requests observations, ultra-short forecasts and short-term forecasts using KST issue times. The highest-priority daily extremes come from the latest KMA issue. For today's missing high or low, the adapter looks back up to 24 hours through earlier KMA issues before using Open-Meteo. The saved data records the source of each high and low and the issue time when KMA supplies it. With KMA observations, apparent temperature is estimated from temperature, humidity and wind from the same observation using Steadman's shaded formula. If either humidity or wind is absent, apparent temperature is unavailable. Open-Meteo supplies the remaining weather fields, including tomorrow’s weather icon, and CAMS air quality. Current data time is labeled observation time when KMA observations are used. Missing credentials or KMA data retain Open-Meteo values; an Open-Meteo outage still uses the existing error handling. Standalone browser previews never receive the secret. The catalog contains Korean names; other language labels may be edited.

Verify actual API quotas and Cloudflare Free CPU usage before opening the service publicly. Worker grid/issue caches are regional and do not enforce a global request quota.

## Public service setup

The official configurator uses the [shared Worker](https://oneul-weather.oneul.workers.dev). To self-host an instance:

1. Review the [Open-Meteo terms](https://open-meteo.com/en/terms) and applicable quotas. The free hosted API is for non-commercial use and has request limits.
2. Install dependencies, authenticate to your Cloudflare account with `npx wrangler login`, and run `npm run deploy`. Keep credentials out of the repository.
3. Verify the deployed origin at `/health` and test a widget from the configurator.
4. For a self-hosted deployment, set `publicEndpoint` in `docs/service.js` to your HTTPS origin, or leave it empty for manual endpoint entry.

The public mode hides the manual Worker field and refreshes the preview after a 900 ms delay on settings changes. Self-hosted mode refreshes the local preview after 350 ms. Short localized place names are retried with known administrative and romanized aliases if the initial search returns no results. The interface supports English, Korean and Japanese; changing interface language reloads the page. Markdown and centered HTML embedding are supported. The health check reports Worker liveness, not upstream weather availability.

### Traffic protection

The Wrangler configuration enables a 30-request/minute client limit and a 20-cache-miss/minute aggregate upstream limit, per Cloudflare location. These are approximate local limits, not global daily quotas. Each cache miss can call both weather and air-quality endpoints; provider billing may also weight requests by data volume. Monitor actual usage and adjust limits before opening the service to broad public traffic. Cloudflare Free request and CPU limits apply, including to eclipse calculations. No application-level IP logging is added. Cloudflare infrastructure may process request metadata.

Review [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) and [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). The operator must choose an appropriate provider plan or implement a globally coordinated quota before high-volume operation.

</details>

<details>
<summary>Embed examples and API parameters</summary>

## Add a widget to a README

Choose a region and design in the [widget configurator](https://jseong2024.github.io/ONEUL-WEATHER/) and copy the generated Markdown or centered HTML. For Korean administrative regions, a Worker running v0.7.1 or later supports region-code URLs.

```markdown
![Weather in Seowon-gu](https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&lang=en&style=city&name=Seowon-gu)
```

```html
<p align="center">
  <img src="https://oneul-weather.oneul.workers.dev/weather.svg?region=4311200000&amp;lang=en&amp;style=city&amp;name=Seowon-gu" alt="Weather in Seowon-gu">
</p>
```

## Parameters

Endpoint: `GET /weather.svg`

| Parameter | Required | Values | Default |
| --- | --- | --- | --- |
| `region` | Conditional | 10-digit KMA administrative code | — |
| `lat` | Conditional | Latitude (required without `region`) | — |
| `lon` | Conditional | Longitude (required without `region`) | — |
| `name` | No | Display name, 1–48 characters | Administrative name or selected region |
| `lang` | No | `en`, `ko`, `ja` | `en` |
| `unit` | No | `c`, `f` | `c` |
| `theme` | No | `light`, `dark`, `auto`, `custom` | `auto` |
| `animated` | No | `true`, `false` | `true` |
| `images` | No | `true`, `false` (decorative images) | `true` |
| `style` | No | `classic`, `pixel`, `city` | `city` |
| `scene` | No | `auto`, `dust` (Pixel and City visual preview) | `auto` |
| `eclipse` | No | `auto`, `off`, or an eclipse preview mode (City and Pixel) | `auto` |

Coordinates are rounded to three decimal places. Long display names may be abbreviated in the image. The automatic theme follows the rendering environment's color-scheme preference; use an explicit theme if needed.

</details>

<details>
<summary>City backgrounds, Pixel assets and astronomical events</summary>

### City (2D)

City uses an SVG Sun on clear or partly cloudy days and a phase-specific WebP Moon on clear nights. The Moon is hidden at new moon. During an eclipse, the matching transparent PNG can replace the normal celestial illustration.

| Asset | Directory | Format |
| --- | --- | --- |
| Weather backgrounds | `assets/city/backgrounds/` | 11 WebP images, 880 × 495 |
| Moon phases | `assets/city/celestial/` | 7 transparent WebP images, 256 × 256 |
| Eclipses | `assets/city/eclipse/` | 7 transparent PNG images, 256 × 256 |
| Weather effects | `assets/city/effects/` | 4 transparent WebP images |

The SVG embeds the selected background and celestial image. Missing backgrounds fall back to an available scene for the same time of day. Missing celestial assets use the normal illustration where available. Use `scene=dust` to preview the dust background.

City uses daytime and nighttime versions of the soft and wispy cloud WebPs for partly cloudy and overcast conditions. Clear skies have no drifting cloud layer. River fog and lightning use `fog-ribbon.webp` and `lightning.webp`. Rain and snow use SVG particles. Fog stays dense throughout its movement. Browser previews load and reuse only the artwork needed for the selected conditions. Missing effect artwork falls back to SVG in normal rendering; strict asset verification checks for missing files and invalid dimensions, size or alpha metadata. Thunderstorms show rain and lightning together. Use `animated=false` for a static scene, or use `motion` to choose effect groups. In City, `atmosphere` controls fog and lightning. Reduced-motion preferences hide the moving layers.

On clear nights, City stars gently twinkle at staggered intervals, respecting the animation and reduced-motion settings. Sun and Moon positions remain unchanged. Turn off Use images in the configurator or set `images=false` to hide decorative scenery and effects while retaining compact weather icons and weather information.

### Pixel assets

The Pixel renderer embeds 220 × 72 PNG backgrounds at a 2× display scale. The twelve files in `assets/pixel/backgrounds/` cover clear, cloudy, rainy, snowy, foggy and dust scenes in day and night variants. `npm run prepare:assets` validates the files and generates the embedded module; npm test, development, deployment and scheduled refresh commands run this step automatically. No external image requests are needed.

The dust scene is a visual preview (`style=pixel&scene=dust`), not a yellow-dust detection or advisory. PM10 alone does not identify yellow dust. Weather metrics remain unchanged. Automatic scene selection uses WMO weather codes and local day/night status.

### Pixel Animation System (v0.3.2)

Pixel scenes use separate PNG sprite sheets for celestial objects, atmospheric and precipitation particles, lightning and weather icons. Current, hourly and daily forecast icons use the same pixel-art style. Each required sprite sheet is embedded once in the SVG and reused. Water surfaces remain part of the static landscape; splash and ripple overlays are not rendered.

Place the 12 backgrounds and 11 animation sheets under `assets/pixel/`. Run `npm run verify:assets` to validate the complete pack. If all animation sheets are absent, the previous renderer remains available; an incomplete pack fails validation. The `animated=false` setting displays static frames. Reduced-motion preferences are also respected.

Dust is a visual preview, not an observed yellow-dust alert.

### Sun and Moon motion

City and Pixel move the Sun and Moon along an illustrative arc using local sunrise and sunset. Refreshing the widget starts at the position for the current local time. Turning off animation or the celestial motion group holds that position. Eclipse artwork follows the same arc during real events. Manual eclipse previews use a fixed position.

### Solar and lunar eclipses

[Astronomy Engine](https://github.com/cosinekitty/astronomy) calculates lunar phase and local solar/lunar eclipse windows using the requested coordinates and UTC rendering time. The Sun or Moon must be above the local horizon. Cloud cover and precipitation can obscure the celestial illustration even while an event label is present. Eclipse artwork is illustrative, not an exact representation of obscuration, orientation or apparent altitude.

City uses one painted frame per eclipse type. Pixel uses five sprite sheets in `assets/pixel/eclipse/` to show representative stages. Run `npm run verify:assets` after updating any artwork.

To disable eclipse detection, set `eclipse=off`. To preview the artwork independently of actual events, select an eclipse in the configurator or append `&style=city&eclipse=solar-total` or choose one of the following modes: `solar-partial`, `solar-total`, `solar-annular`, `solar-diamond-in`, `solar-diamond-out`, `lunar-penumbral`, `lunar-partial`, `lunar-total`. Preview scenes are explicitly labeled; weather metrics remain unchanged. Diamond-ring effects are preview-only.

The scheduled README update is requested every 15 minutes; brief eclipse phases may be missed, and image caching can introduce delays. This widget is not an observing guide or a real-time eclipse alert. Never look directly at the Sun without appropriate solar viewing protection.

</details>

<details>
<summary>Weather data, caching and verification</summary>

## Data and caching

The widget displays current temperature and apparent temperature to one decimal place, relative humidity, daily maximum precipitation probability, wind speed and direction, UV index, PM10 and PM2.5 concentrations, sunrise and sunset, an hourly forecast (6, 12 or 24 hours, when available), and daily forecasts for today and tomorrow. Particulate matter data is provided by CAMS ENSEMBLE via Open-Meteo. Air quality may be unavailable and is shown separately from the weather data. The timestamp is the weather model's local data time, not the time the image was downloaded.

Weather responses are cached for up to 10 minutes per coordinate at a Workers cache location. Weather and air-quality requests run concurrently. If air quality is unavailable, weather remains visible and the cache lifetime is shortened to one minute. SVG responses normally advertise a five-minute cache lifetime; active eclipses and unavailable air quality use one minute. Conditional requests with a matching ETag receive HTTP 304 without an image body. GitHub's image proxy and weather model update schedules can introduce additional delays. Updates are not guaranteed at fixed intervals.

The service uses KMA gridded observations and forecasts and modeled weather data rather than measurements from individual buildings or streets. The weather icon or landscape uses CSS animation. Set `animated=false` to disable it; reduced-motion preferences are also respected. Animation support depends on the image viewer. Scheduled runs and image caches can delay updates; transient weather failures are retried up to twice. After a successful refresh, the repository saves one normalized weather snapshot in `docs/live/weather-data.json`, scoped to the configured coordinates. If retrieval subsequently fails, the previous data is rendered with its original model time and a warning. Responses that regress to an older model time are not accepted. If no valid snapshot exists, a failed refresh preserves the previous images and fails the job. Scheduled images show the model time and image generation time separately. Data at least 45 minutes old (90 minutes for KMA observations) at generation is marked as delayed. An SVG cannot change its own status if no scheduled run occurs. The public Open-Meteo API is subject to its [terms and usage limits](https://open-meteo.com/en/terms); review them before making an endpoint publicly available. Configure appropriate Cloudflare rate limits for public deployments.

## Verification

Run `npm run build:preview` after changing the shared rendering modules. CI checks that the committed browser renderer is up to date.

The Tests workflow validates the artwork, checks the generated browser renderer, and runs the regression suite. Scheduled image refreshes validate and prepare the assets without rerunning the full regression suite. The refresh script reuses the astronomy calculation for both language variants and skips unchanged files. Run `npm run verify:assets` and `node --test` to reproduce the checks after installing dependencies.

</details>

## Data sources

- [Open-Meteo](https://open-meteo.com/) — Current weather and forecasts
- [CAMS](https://atmosphere.copernicus.eu/) — Air quality data via Open-Meteo

### Korea Meteorological Administration

[KMA Short-term Forecast API](https://www.data.go.kr/data/15084084/openapi.do) · KOGL Type 1 (Attribution)

KMA short-term forecast integration is supported; each widget identifies the data sources actually used. Korean administrative selection uses the [KMA grid and location catalog](docs/locations/README.md). The KMA logo is displayed in accordance with the [official documentation](https://www.kma.go.kr/kma/org/intro_mi.jsp) and does not imply affiliation or certification.

<p align="center">
  <a href="https://www.kma.go.kr/">
    <img src=".github/assets/kma-logo.webp" width="15%" alt="Korea Meteorological Administration · 기상청">
  </a>
</p>

## License

The source code of this project is distributed under the [MIT License](LICENSE). Please note that third-party data and logos are subject to the separate terms of use of their respective providers.

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/oneul/main/.github/assets/logo_ONEUL_01.png"
       width="10%" alt="ONEUL">
</p>
