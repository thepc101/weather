# Weather — Apple Weather–Style Web App Design

## Intent

Build a polished, installable web app that recreates the Apple Weather experience as closely as possible in a browser: dynamic sky backgrounds, translucent glass cards, live forecasts, saved cities, weather maps, and deep-dive metric sheets. Host it as a static site on GitHub Pages from `thepc101/weather`.

This is an independent recreation. It uses no Apple code, logos, or proprietary assets; it is not affiliated with or endorsed by Apple.

## Goals

- Match the visual language of modern Apple Weather: SF-style typography, glass material cards, oversized thin temperature, colored range bars, compass/gauge visuals, and condition-aware skies.
- Real data everywhere: Open-Meteo forecast, geocoding, and air quality APIs; RainViewer radar tiles; OpenFreeMap vector maps.
- Full core flow: browse saved locations, search and add cities, use current location, switch units, view 10-day and hourly forecasts, open metric detail sheets, and explore a full-screen weather map.
- Responsive from iPhone width to desktop, keyboard accessible, graceful loading/error/offline states, persisted preferences.
- Ship via GitHub Actions to GitHub Pages with one push to `main`.

## Non-Goals

- No backend, accounts, push notifications, or paid API keys.
- No native iOS widgets, Siri, or Apple News integration.
- No historical climate averages (requires a separate heavy dataset); a Cloud Cover card takes that grid slot.

## Constraints

- Static SPA, relative base path so Pages works at `/weather/` or a custom domain.
- All API calls are keyless and browser-side; sensitive data is never committed.
- CORS-friendly sources only: Open-Meteo, RainViewer, OpenFreeMap, BigDataCloud reverse geocoding.
- Persist locations, selection, and units in `localStorage`.
- Respect `prefers-reduced-motion`.

## Approaches Considered

1. **React + TypeScript + Vite static SPA (chosen).** Strong state management for saved locations, unit conversion, overlays, and map layers; first-class static hosting on Pages; testable pure logic. Trade-off: larger bundle than vanilla, mitigated by lazy-loading MapLibre.
2. **Vanilla HTML/CSS/JS.** Smallest footprint, but hand-rolled reactivity for overlays, weather caches, and map layers would be brittle.
3. **Next.js with SSR.** Better SEO, but weather is inherently client/live and GitHub Pages needs static export; adds complexity with no user-facing gain.

Chosen approach uses React 19, TypeScript, Vite, MapLibre GL JS, custom SVG charts/icons, and hand-written CSS. Icons, weather glyphs, and moon disks are original SVGs.

## Experience Design

### Layout

- **Desktop (≥ 1024px):** 296px glass sidebar on the left and a centered 720px forecast column on a full-viewport animated sky.
- **Mobile/tablet:** sidebar becomes a glass drawer opened from a top-left list button; forecast column fills the viewport with edge padding.
- **Hero:** city, 112px ultralight temperature, condition or “Feels Like” line, H/L, local update time.
- **Hourly card:** Conditions / Precipitation / Wind tabs, horizontally scrollable 24 hours, sunrise/sunset event columns.
- **10-day card:** expandable rows with condition icon, precipitation chance, low/high, gradient range bars, and “now” dot.
- **Precipitation map card:** interactive-looking MapLibre preview with live radar and temp bubble; opens full-screen map.
- **Metric grid (2 columns):** Feels Like, Wind, full-width Air Quality, Moon, Sunrise, UV Index, Cloud Cover, Precipitation, Visibility, Humidity, Pressure. Each opens a detail sheet.
- **Footer:** location credit, data sources, refresh, Open in Maps.

### Weather Maps

- Full-screen MapLibre map using OpenFreeMap Positron, centered on the active location with a glass marker bubble.
- Layers: Precipitation (RainViewer past-2-hour radar loop, play/pause + scrubbable timeline), Temperature, Air Quality (US AQI), Wind (speed + directional arrows).
- Temperature/AQI/Wind overlays are built from 8×8 Open-Meteo grid samples rendered as blurred color fields, with legends and a search-free layer switcher.
- Radar credit: “Radar data by RainViewer”.

### Detail Sheets

Dark, rounded sheets with close button, title, optional 10-day date strip, interactive SVG charts with hover/touch scrubbing, summaries, and contextual advice. Conditions includes a 10-day picker, actual/feels-like toggle, and precipitation chance. Air Quality includes pollutant breakdown. Moon and Sunrise include 10-day strips.

### Location & Settings

- Default saved cities: Cupertino, New York, London, Tokyo.
- Search sheet with Open-Meteo geocoding, keyboard navigation, saved-location shortcuts, and My Location.
- My Location requests browser geolocation, reverse geocodes via BigDataCloud, and persists the resulting coordinates.
- Edit mode: remove cities, move up/down; last city cannot be removed.
- Settings sheet: Temperature (°F/°C), Wind (mph/km/h/m/s/kn), Precipitation (in/mm), Pressure (inHg/hPa/mmHg), Distance (mi/km), Time (12h/24h). All cards and charts convert live.

### Data & Theming

- Internally everything is metric; formatters convert at render time.
- WMO weather codes map to 12 custom icon kinds and 7 condition families × day/night sky themes.
- Skies layer CSS gradients with stars, moon glow, sun glow, drifting clouds, rain, snow, fog, and rare lightning; each theme crossfades.
- Local API wall-clock timestamps are formatted without timezone drift using UTC-labeled local dates.
- Caches: full weather cache (10 min), summary cache (10 min), map-grid cache (10 min), radar cache (5 min). Automatic refresh every 10 minutes and manual refresh.
- Geolocation errors, network errors, empty search, and missing AQI degrade gracefully with clear states and toasts.

## Build Calls

- Font stack: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter Variable"` with bundled Inter as the cross-platform fallback.
- Icons: custom inline SVG set + custom gradient weather glyphs; no icon dependency.
- Charts: hand-built responsive SVG line/area chart with smoothing, grid, axis labels, multiple series, and pointer scrubbing.
- Routing: none needed; app state switches views/modals. Relative Vite base `./`.
- Testing: Vitest for units, time, weather codes, moon phase, theme mapping, transforms, and storage; browser visual QA at 1440×900 and 390×844.
- Deployment: GitHub Actions Pages workflow on push to `main`; built `dist/` deployed.
- Repository: `https://github.com/thepc101/weather.git` (public), default branch `main`.
