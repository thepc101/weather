function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function toHex(value: number): string {
  return Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, '0');
}

export function interpolateHex(from: string, to: string, amount: number): string {
  const t = clamp(amount, 0, 1);
  const a = parseHex(from);
  const b = parseHex(to);
  return `#${toHex(a[0] + (b[0] - a[0]) * t)}${toHex(a[1] + (b[1] - a[1]) * t)}${toHex(a[2] + (b[2] - a[2]) * t)}`;
}

const TEMP_STOPS: [number, string][] = [
  [-20, '#6f7bf7'],
  [-8, '#4f9bf5'],
  [2, '#3fc3e8'],
  [12, '#50d1a3'],
  [20, '#d8d45a'],
  [27, '#f5a443'],
  [36, '#ff6a5a'],
];

/** Maps an air temperature (°C) onto the range-bar blue → cyan → green → orange ramp. */
export function temperatureColor(celsius: number): string {
  if (!Number.isFinite(celsius)) return '#64b5ff';
  if (celsius <= TEMP_STOPS[0][0]) return TEMP_STOPS[0][1];
  const last = TEMP_STOPS[TEMP_STOPS.length - 1];
  if (celsius >= last[0]) return last[1];
  for (let index = 0; index < TEMP_STOPS.length - 1; index++) {
    const [lowTemp, lowColor] = TEMP_STOPS[index];
    const [highTemp, highColor] = TEMP_STOPS[index + 1];
    if (celsius >= lowTemp && celsius <= highTemp) {
      return interpolateHex(lowColor, highColor, (celsius - lowTemp) / (highTemp - lowTemp));
    }
  }
  return last[1];
}

/** Marker position (0–100%) on the 0–500 AQI scale bar. */
export function aqiMarkerPercent(aqi: number): number {
  if (!Number.isFinite(aqi)) return 0.5;
  return clamp(aqi / 5, 0.5, 99.5);
}

/** Marker position (0–100%) on the 0–12 UV index scale bar. */
export function uvMarkerPercent(uv: number): number {
  if (!Number.isFinite(uv)) return 0.5;
  return clamp((uv / 12) * 100, 0.5, 99.5);
}

export const AQI_BAR_GRADIENT =
  'linear-gradient(90deg, #30d158 0%, #bfe84a 5%, #ffd60a 10%, #ff9f0a 20%, #ff7b3a 29%, #ff453a 32%, #bf5af2 40%, #8e3a9e 50%, #7a1f3d 60%, #7a1f3d 100%)';

export const UV_BAR_GRADIENT =
  'linear-gradient(90deg, #30d158 0%, #bfe84a 18%, #ffd60a 34%, #ff9f0a 52%, #ff453a 68%, #bf5af2 84%, #ff375f 100%)';

export const FEELS_COLD_COLOR = '#5fc8ff';
export const FEELS_WARM_COLOR = '#ff9f43';
