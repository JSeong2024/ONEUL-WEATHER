# Widget URL options

<p align="center"><a href="../../README.md">README</a> · <a href="parameters.ko.md">한국어</a> · <a href="https://jseong2024.github.io/ONEUL-WEATHER/?ui=en&amp;lang=en">Create a widget</a></p>

This reference describes the current repository source. Options may require redeploying the Worker before they are available at its public address. The configurator is the recommended way to create URLs; the tables also include options available only by editing a URL.

## Request format

Use `GET /weather.svg` with either `region` or both `lat` and `lon` (not both methods). Use each parameter once. Separate list values with commas and encode `#` in colors as `%23`.

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&style=city
```

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang=en&style=city&showName=false
```

Use `region` only for supported South Korean KMA codes. The Japanese administrative picker and other overseas locations use `lat` and `lon`; the picker itself is part of the configurator, not the Worker API. Hiding the name does not remove the location from the URL.

## Location and appearance

<table align="center">
  <thead>
    <tr><th>Parameter</th><th>Supported values</th><th>Default</th></tr>
  </thead>
  <tbody>
    <tr><td><code>region</code></td><td>Known 10-digit KMA administrative code</td><td>—</td></tr>
    <tr><td><code>lat</code>, <code>lon</code></td><td>Latitude −90 to 90; longitude −180 to 180; rounded to 3 decimal places</td><td>—</td></tr>
    <tr><td><code>name</code></td><td>Display name, 1–48 characters</td><td>Region or inferred/default label</td></tr>
    <tr><td><code>showName</code></td><td><code>true</code>, <code>false</code></td><td><code>true</code></td></tr>
    <tr><td><code>lang</code></td><td><code>en</code>, <code>ko</code>, <code>ja</code></td><td><code>en</code></td></tr>
    <tr><td><code>unit</code></td><td><code>c</code>, <code>f</code></td><td><code>c</code></td></tr>
    <tr><td><code>style</code></td><td><code>city</code>, <code>classic</code></td><td><code>city</code></td></tr>
    <tr><td><code>theme</code></td><td><code>auto</code>, <code>light</code>, <code>dark</code>, <code>custom</code></td><td><code>auto</code></td></tr>
    <tr><td><code>bg</code>, <code>fg</code>, <code>accent</code></td><td>Six-digit HEX colors</td><td><code>#FFFFFF</code>, <code>#182435</code>, <code>#2763B8</code></td></tr>
  </tbody>
</table>

The configurator supports location, location name display (Short, Default, Detailed, Hidden), widget language and City/Classic selection. An explicit `name`, `unit`, `theme`, `bg`, `fg`, `accent`, and layout presets are direct URL options, not separate controls on the current settings page. Custom colors apply when `theme=custom`.

## Forecasts and information

<table align="center">
  <thead>
    <tr><th>Parameter</th><th>Supported values</th><th>Default</th></tr>
  </thead>
  <tbody>
    <tr><td><code>layout</code></td><td><code>compact</code>, <code>standard</code>, <code>extended</code></td><td><code>standard</code></td></tr>
    <tr><td><code>days</code></td><td><code>0</code>, <code>2</code>, <code>3</code>, <code>4</code>, <code>5</code></td><td>By layout</td></tr>
    <tr><td><code>hours</code></td><td><code>0</code>, <code>4</code>, <code>5</code>, <code>6</code>, <code>12</code>, <code>24</code></td><td>By layout</td></tr>
    <tr><td><code>dailyStyle</code></td><td><code>summary</code>, <code>cards</code>, <code>horizon</code>, <code>range</code>, <code>flow</code></td><td><code>summary</code></td></tr>
    <tr><td><code>dailyMode</code></td><td><code>daily</code>, <code>split</code>, <code>am</code>, <code>pm</code></td><td><code>daily</code></td></tr>
    <tr><td><code>hourStyle</code></td><td><code>default</code>, <code>cards</code>, <code>flow</code></td><td><code>default</code></td></tr>
    <tr><td><code>rainDisplay</code></td><td><code>auto</code>, <code>always</code>, <code>never</code></td><td><code>auto</code></td></tr>
    <tr><td><code>sections</code></td><td><code>none</code> or any unique combination of <code>details</code>, <code>daily</code>, <code>metrics</code>, <code>hourly</code></td><td>By layout</td></tr>
  </tbody>
</table>

<table align="center">
  <thead>
    <tr><th>Layout</th><th><code>days</code></th><th><code>hours</code></th><th><code>sections</code></th></tr>
  </thead>
  <tbody>
    <tr><td>compact</td><td>0</td><td>0</td><td><code>details</code></td></tr>
    <tr><td>standard</td><td>2</td><td>6</td><td><code>details,daily,metrics,hourly</code></td></tr>
    <tr><td>extended</td><td>2</td><td>24</td><td><code>details,daily,metrics,hourly</code></td></tr>
  </tbody>
</table>

- Explicit `days` and `hours` update the layout’s default forecast sections; an explicit `sections` list overrides that selection. A zero forecast count disables that forecast. `sections=none` leaves the current conditions visible.
- `summary` shows tomorrow only and limits `days` to 2. Other daily styles include today and support up to five dates. `dailyMode` applies to the advanced daily styles; AM is 00:00–11:59 and PM is 12:00–23:59 in local time. Daily high and low cover the whole day.
- `rainDisplay` controls hourly and advanced daily precipitation chances, not the City summary or legacy tomorrow row. Automatic mode shows the row when rain chance is positive or a displayed weather condition requires precipitation information. Missing values remain unknown.
- The configurator’s compact hourly setting uses five slots for City with images, four for Classic or when images are disabled. Its default differs from the Worker’s standard layout (six slots).

## Banner and visual effects

<table align="center">
  <thead>
    <tr><th>Parameter</th><th>Supported values</th><th>Default</th></tr>
  </thead>
  <tbody>
    <tr><td><code>bannerOutside</code></td><td><code>none</code> or any unique combination of <code>name</code>, <code>weather</code>, <code>metrics</code></td><td><code>none</code></td></tr>
    <tr><td><code>images</code>, <code>animated</code></td><td><code>true</code>, <code>false</code></td><td><code>true</code></td></tr>
    <tr><td><code>motion</code></td><td><code>none</code> or any unique combination of <code>celestial</code>, <code>clouds</code>, <code>precipitation</code>, <code>atmosphere</code></td><td>All groups</td></tr>
    <tr><td><code>scene</code></td><td><code>auto</code>, <code>dust</code></td><td><code>auto</code></td></tr>
    <tr><td><code>eclipse</code></td><td><code>auto</code>, <code>off</code>, <code>solar-partial</code>, <code>solar-total</code>, <code>solar-annular</code>, <code>solar-diamond-in</code>, <code>solar-diamond-out</code>, <code>lunar-penumbral</code>, <code>lunar-partial</code>, <code>lunar-total</code></td><td><code>auto</code></td></tr>
  </tbody>
</table>

Banner placement requires City with images enabled. `showName=false` hides the name regardless of placement; omitting `metrics` from `sections` hides the City supplemental summary and the lower metrics tiles. `images=false` uses Classic rendering without the decorative artwork or animation. `animated=false` disables animation, regardless of the `motion` selection. Scene and eclipse overrides are intended for manual testing, not a live weather simulation in the configurator.

## Examples

Five-day cards with AM/PM weather:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&style=classic&days=5&dailyStyle=cards&dailyMode=split&rainDisplay=always
```

Hourly temperature trend and separate City weather information:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&style=city&hours=12&hourStyle=flow&bannerOutside=weather,metrics
```

Custom theme without animation:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?region=1165000000&lang=en&style=classic&theme=custom&bg=%23FFFFFF&fg=%23182435&accent=%232763B8&animated=false
```

## Compatibility

Existing `style=pixel` links are mapped to City. The legacy `days=7` value is accepted and capped at two days for `summary`, or five for advanced daily styles. Existing `days=3`, `4`, and `5` links without an advanced style still use the tomorrow summary.

## Weather JSON and local time

`GET /weather.json` accepts the same location and forecast duration options as the SVG endpoint. It returns normalized `weather` data and a `stale` flag. The `weather.time` and hourly `time` strings remain local civil time; `weather.currentEpoch` and hourly `epoch` provide Unix seconds when available. Use the epoch fields to compare instants across daylight saving transitions. `timezone` identifies the local time zone; `utcOffsetSeconds` is the provider offset, not a guarantee that every future forecast hour uses that offset. Daily aggregates follow the provider's daily data. Unavailable sunrise and sunset are represented by `—`.

For Japanese and other overseas widgets use coordinates, for example:

```text
https://oneul-weather.oneul.workers.dev/weather.svg?lat=35.694&lon=139.703&name=Shinjuku&lang=en&style=city
```

An explicit `name` is displayed as supplied; changing `lang` alone does not translate a custom URL name. The configurator resolves available localized names before generating the URL.
