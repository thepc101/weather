# Weather

An Apple Weather–style live forecast app for the web. Built as a fast, installable static site with real forecasts, animated condition-aware skies, frosted glass cards, interactive detail popups, saved cities, unit preferences, and full-screen weather maps.

**Live site:** [thepc.is-a.dev/weather](https://thepc.is-a.dev/weather/) (GitHub Pages: [thepc101.github.io/weather](https://thepc101.github.io/weather/))

![Weather home screen](docs/screenshots/home-desktop.png)

## Features

- **Live conditions** for your location automatically detected on first load, with a fallback to saved cities if location access is off.
- **Hourly forecast** with Conditions, Precipitation, and Wind modes, drag-to-scroll, and sunrise/sunset markers.
- **10-day forecast** with expandable rows, precipitation chances, and color-coded temperature range bars.
- **Centered glass detail popups** for every metric card, with interactive hover/touch charts, a 10-day date picker, actual vs. feels-like mode, AQI pollutant breakdown, 10-day precipitation bars, moon phases, daylight tables, and more.
- **Live precipitation radar** on the home screen and in a full-screen weather map with play/pause playback and a scrubbable 2-hour timeline.
- **Weather map layers**: Precipitation (RainViewer radar), Temperature, Air Quality (US AQI), and Wind (speed field + direction arrows). Field layers are interpolated from live Open-Meteo samples into smooth raster overlays.
- **Saved cities**: search by city name, add or switch cities, remove cities, and reorder them by dragging tiles in edit mode. Your list, selection, and units persist in `localStorage`.
- **Units**: °F/°C, mph/km/h/m/s/kn, in/mm, inHg/hPa/mmHg, mi/km, and 12/24-hour time — with quick Imperial/Metric presets.
- **Apple-like visual system**: system SF Pro font stack with bundled Inter fallback, poster-weight hero typography, glass cards, dynamic day/night/storm/rain/snow/fog backgrounds, custom original SVG weather glyphs, and responsive layouts from phone to desktop.
- **Resilience**: loading skeletons, retry states, independent AQI fallback, radar fallback, geolocation error feedback, reduced-motion support, keyboard shortcuts (`/` or `Ctrl/⌘ K` to search, `Esc` to close popups, arrow keys in search and edit-mode tile reordering).

| Radar + timeline | Temperature layer |
| --- | --- |
| ![Radar map](docs/screenshots/radar-map.png) | ![Temperature map](docs/screenshots/temperature-map.png) |

| Detail popup | Air quality detail |
| --- | --- |
| ![Conditions popup](docs/screenshots/conditions.png) | ![Air quality popup](docs/screenshots/air-quality.png) |

<p align="center">
  <img src="docs/screenshots/home-mobile.png" alt="Weather on mobile" width="320" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/cards-mobile.png" alt="Metric cards and radar on mobile" width="320" />
</p>

## Data sources & credits

This project uses keyless, browser-side public APIs:

- Forecasts, geocoding, air quality, and historical comparison data: [Open-Meteo](https://open-meteo.com/)
- Weather radar tiles and timeline metadata: [RainViewer](https://www.rainviewer.com/) — “Radar data by RainViewer.” The free public API is intended for personal, educational, and small-scale use.
- Map rendering: [MapLibre GL JS](https://maplibre.org/) with [OpenFreeMap](https://openfreemap.org/) vector tiles and [OpenStreetMap](https://www.openstreetmap.org/copyright) data.
- Reverse geocoding for “My Location”: [BigDataCloud](https://www.bigdatacloud.com/)
- Typeface fallback: [Inter](https://rsms.me/inter/) via `@fontsource-variable/inter` (SIL Open Font License).

Check each provider’s terms before deploying at scale.

## Tech stack

- React 19 + TypeScript + Vite
- Hand-built SVG icons, weather glyphs, moon phase renderer, and charts (no chart or icon dependency)
- MapLibre GL JS for maps; RainViewer raster tiles and Open-Meteo gridded fields for overlays
- Vitest for domain/API unit tests, Playwright for end-to-end browser tests
- GitHub Actions + GitHub Pages deployment

## Run locally

Requires Node.js 20.19+ (or 22.12+).

```bash
npm install
npm run dev
```

Open the printed local URL (defaults to `http://127.0.0.1:5173/`).

Other scripts:

```bash
npm run typecheck   # TypeScript project build
npm run test:run    # Vitest unit tests (run once)
npm test            # Vitest watch mode
npm run build       # Type-check + production build to dist/
npm run preview     # Preview the production build on port 4173
npm run test:e2e    # Playwright tests (builds and previews automatically)
npm run icons       # Re-render PNG icons from public/favicon.svg (uses local Chrome)
```

> `npm run test:e2e` is configured to use an installed Google Chrome (`channel: "chrome"`). If Chrome is not installed, change `channel` in `playwright.config.ts` or run `npx playwright install chromium`.

## Project layout

```text
src/
  components/     UI: forecast cards, glass popups, charts, weather map, search/settings, icons
  hooks/          Weather, radar, summaries, geolocation, drag helpers
  lib/            API client, formatters, transforms, metrics, map layers, pure logic
  data/           Default cities and units
  styles/         Design tokens, skies, forecast, cards, overlays, detail sheets, map
  types/          Shared TypeScript types
e2e/              Playwright end-to-end tests
public/           Favicon, PWA icons, web manifest
docs/             Design notes, implementation plan, README screenshots
```

## How it works

- **State** lives in React and persists saved locations, the selected city, and units under `weather.state.v1` in `localStorage`. Nothing is sent to a server of our own.
- **Weather requests** are cached in memory for 10 minutes (5 minutes for radar); the UI refreshes automatically and exposes a manual refresh button in the footer.
- **Units** are converted at render time from metric domain values, so every card, chart, tooltip, axis, and map legend stays consistent.
- **Weather map fields** are built from an 8×8 sample grid around the selected location and converted with inverse-distance weighting into a feathered, georeferenced PNG overlay on top of the vector basemap.
- **Sky backgrounds** are selected from WMO weather codes and daylight. CSS animations layer stars, sun/moon glow, precipitation, fog, and lightning; only transform/opacity are animated.
- **Detail popups** are CSS glass surfaces (backdrop blur, layered specular gradients, hairline rim) with no external UI-effect dependency. Charts are responsive SVG components with smoothed curves and pointer scrubbing.

## Deploying to GitHub Pages

The workflow at `.github/workflows/deploy.yml` builds, tests, and deploys the site on every push to `main`.

1. Push the repository to GitHub.
2. In **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually). For this repository the site is served at [thepc.is-a.dev/weather](https://thepc.is-a.dev/weather/); a project without a custom domain uses `https://<user>.github.io/<repo>/`.

Vite uses `base: './'`, so the build works from any subpath or custom domain. The app has no client-side routes, so no SPA 404 fallback is required.

## Disclaimer

This is an independent, fan-made recreation built for learning and demonstration. It is **not affiliated with, endorsed by, or sponsored by Apple Inc.** “Apple,” “Apple Weather,” “iPhone,” and related marks are trademarks of Apple Inc. No Apple code, icons, fonts, images, or other proprietary assets are included; all weather glyphs, UI icons, backgrounds, charts, and app icons were created for this project.

Weather data and map imagery belong to their respective providers and are subject to their terms. Radar availability and coverage vary by region.
