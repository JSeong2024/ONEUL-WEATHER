<h1 align="center">ONEUL WEATHER</h1>

<p align="center">Weather widgets for GitHub profiles and README files.</p>
<p align="center"><a href="docs/README.ko.md">한국어</a></p>
<p align="center"><img src="docs/preview.svg" width="480" alt="Weather widget preview using sample data"></p>

The widget displays current weather conditions and a three-day forecast for a specified location. Weather data is provided by [Open-Meteo](https://open-meteo.com/). The preview above uses sample data.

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

Open `http://localhost:8787/weather.svg?lat=36.63&lon=127.49&name=Cheongju` to verify the widget locally. To deploy, authenticate with Cloudflare and run:

```sh
npx wrangler login
npm run deploy
```

Use the Worker URL printed by Wrangler in the examples below. No public ONEUL WEATHER endpoint has been configured in this release.

## Add a widget to a README

Replace `YOUR-WORKER.example.com` with your deployed Worker hostname. The coordinates determine the weather data; `name` is a display label. Encode non-ASCII characters and spaces in query values.

```markdown
![Weather](https://YOUR-WORKER.example.com/weather.svg?lat=36.63&lon=127.49&name=Cheongju&lang=en&theme=auto)
```

For Korean text and a specific district:

```html
<p align="center">
  <img src="https://YOUR-WORKER.example.com/weather.svg?lat=36.637&amp;lon=127.48&amp;name=%EC%84%9C%EC%9B%90%EA%B5%AC&amp;lang=ko&amp;theme=auto" alt="Weather in Seowon-gu">
</p>
```

The coordinates in the examples are approximate reference locations, not administrative-area averages.

## Parameters

Endpoint: `GET /weather.svg`

| Parameter | Required | Values | Default |
| --- | --- | --- | --- |
| `lat` | Yes | Latitude, −90 to 90 | — |
| `lon` | Yes | Longitude, −180 to 180 | — |
| `name` | No | Display name, 1–48 characters | Coordinates |
| `lang` | No | `en`, `ko`, `ja` | `en` |
| `unit` | No | `c`, `f` | `c` |
| `theme` | No | `light`, `dark`, `auto` | `auto` |

Coordinates are rounded to three decimal places. Long display names may be abbreviated in the image. The automatic theme follows the rendering environment's color-scheme preference; use an explicit theme if needed.

A browser-based [widget configurator](docs/index.html) is included. Serve the `docs` directory locally or publish it through GitHub Pages. Enter the deployed Worker URL to generate the Markdown snippet and preview the widget.

## Data and caching

The widget includes current temperature, apparent temperature, relative humidity, daily maximum precipitation probability, and a three-day forecast. The timestamp is the weather model's local data time, not the time the image was downloaded.

Weather responses are cached for up to 10 minutes per coordinate at a Workers cache location. SVG responses advertise a five-minute cache lifetime. GitHub's image proxy and weather model update schedules can introduce additional delays. Updates are not guaranteed at fixed intervals.

The service uses modeled weather data rather than measurements from individual buildings or streets. Location-name search, air quality, and animation are not included in this release. The public Open-Meteo API is subject to its [terms and usage limits](https://open-meteo.com/en/terms); review them before making an endpoint publicly available. Configure appropriate Cloudflare rate limits for public deployments.

## License

The source code is distributed under the [MIT License](LICENSE). Weather data is attributed to [Open-Meteo](https://open-meteo.com/).

<p align="center">
  <img src="https://raw.githubusercontent.com/JSeong2024/oneul/main/.github/assets/logo_ONEUL_01.png"
       width="10%" alt="ONEUL">
</p>
