# Deployment and maintenance

<p align="center"><a href="../../README.md">README</a> · <a href="deployment.ko.md">한국어</a> · <a href="parameters.md">URL options</a></p>

## Cloudflare Worker

Install Node.js 22 or later and use a Cloudflare account with Workers enabled. Run these commands from the repository root.

```bash
npm install
npm run check
npx wrangler login
npm run deploy
npm run smoke:worker -- https://oneul-weather.oneul.workers.dev
```

For an already configured local checkout, update with `git pull --ff-only origin main` before installing and verifying. Do not regenerate the tracked preview bundle during a routine deployment; use `npm run build:preview` only after changing shared renderer sources. Commit the resulting bundle with those changes.

After deployment, open `/health` at the HTTPS origin shown by Wrangler. Check the deployed version and the `weatherJSON`, `advancedForecast`, `bannerPlacement`, and `weatherTimeEpoch` flags. Test `/weather.svg` and `/weather.json` with a valid location. The JSON endpoint returns normalized weather and a stale-data flag; it shares the Worker’s weather cache and request limits.

```bash
curl -s "https://oneul-weather.oneul.workers.dev/health"
curl -s "https://oneul-weather.oneul.workers.dev/weather.json?region=1165000000&lang=en"
```

Replace the example origin with your own Worker origin for self-hosting. Run `npm run smoke:worker -- <your-worker-origin>` to check the deployed version, JSON, advanced SVG and legacy URL compatibility. To connect a self-hosted configurator, set `publicEndpoint` in [`docs/service.js`](../service.js) and update the allowed Worker origin in the CSP of [`docs/index.html`](../index.html). The current configurator has no Worker address input. Publish `docs/` using GitHub Pages (or another static HTTPS host). Use `npm run dev` for local Worker development.

## KMA data

Obtain a decoded service key from the [KMA Short-term Forecast API](https://www.data.go.kr/data/15084084/openapi.do) and store it as a Worker secret. Never put it in a public URL or browser code.

```bash
npx wrangler secret put KMA_SERVICE_KEY
```

For scheduled SVG generation, also add `KMA_SERVICE_KEY` under repository **Settings → Secrets and variables → Actions**. Check KMA attribution and the observation time on the rendered widget. When KMA is unavailable, Open-Meteo remains the fallback. AM/PM summaries are calculated from hourly data after KMA merging. If some KMA data are available but today’s high or low is missing, earlier forecast issues up to 24 hours back may be checked.

## Scheduled SVG updates

The scheduled workflow generates Korean and English City and Classic SVGs, including City variants without location names and legacy aliases, and commits changed files to `main`. The cron schedule is every 15 minutes; runs can be delayed. It needs repository contents write permission.

<table align="center">
  <thead>
    <tr><th>Style</th><th>English</th><th>Korean</th></tr>
  </thead>
  <tbody>
    <tr><td>City</td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.svg">SVG</a></td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.ko.svg">SVG</a></td></tr>
    <tr><td>Classic</td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.classic.svg">SVG</a></td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.classic.ko.svg">SVG</a></td></tr>
    <tr><td>City without name</td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.noname.svg">SVG</a></td><td><a href="https://jseong2024.github.io/ONEUL-WEATHER/live/weather.city.noname.ko.svg">SVG</a></td></tr>
  </tbody>
</table>

To refresh manually, open [Update weather](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/weather.yml) and run **Run workflow** on `main`. Change the default location in [`scripts/refresh.js`](../../scripts/refresh.js). Scheduled images are separate from on-demand Worker widgets. Their observation/model time and generation time are distinct.

## Verification and maintenance

<table align="center">
  <thead>
    <tr><th>Command</th><th>Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>npm run check</code></td><td>Asset, browser-bundle and Node.js tests</td></tr>
    <tr><td><code>npm run build:preview</code></td><td>Regenerate the tracked browser renderer</td></tr>
    <tr><td><code>npm run verify:preview</code></td><td>Verify browser renderer synchronization</td></tr>
    <tr><td><code>npm run verify:assets</code></td><td>Validate artwork</td></tr>
    <tr><td><code>npm run refresh</code></td><td>Generate local scheduled images</td></tr>
  </tbody>
</table>

The [Browser UI workflow](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/browser.yml) also runs Chromium interaction and responsive-layout checks using fixture weather. The [Optimize artwork workflow](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/optimize-artwork.yml) is a development tool for resizing and quality-checking PNGs; it is not a runtime dependency and can commit optimized assets to main.

## Release verification

For the official deployment, run `npm run smoke:worker` and `node scripts/smoke-global.mjs --worker` after deploying. The manual [Release verification and publication workflow](https://github.com/JSeong2024/ONEUL-WEATHER/actions/workflows/publish-release.yml) runs automated tests, browser regression checks, live Worker checks and Pages checks. Its default mode is verification only. Publication requires explicitly selecting the publish option; the workflow creates the release only if all checks pass. It never deploys the Worker.

## Service limits and provider terms

The current Worker configuration limits clients to 30 requests per 60 seconds and upstream lookup work to 20 per 60 seconds, per Cloudflare location. Weather data is normally cached for 10 minutes (one minute when air quality is unavailable). Previous successful data for the same local forecast date may be reused for up to 30 minutes during an outage; the response indicates stale data. SVG cache headers are usually five minutes, with shorter caching in some conditions. GitHub’s own image cache can delay updates.

Review the applicable terms before public operation:

- [Open-Meteo terms](https://open-meteo.com/en/terms)
- [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
