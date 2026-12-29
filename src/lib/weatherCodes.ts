import type { ThemeName, WeatherIconKind } from '../types/weather';

const LABELS: Record<number, string> = {
  0: 'Clear',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Fog',
  51: 'Light Drizzle',
  53: 'Drizzle',
  55: 'Heavy Drizzle',
  56: 'Freezing Drizzle',
  57: 'Freezing Drizzle',
  61: 'Light Rain',
  63: 'Rain',
  65: 'Heavy Rain',
  66: 'Freezing Rain',
  67: 'Freezing Rain',
  71: 'Light Snow',
  73: 'Snow',
  75: 'Heavy Snow',
  77: 'Snow Grains',
  80: 'Light Showers',
  81: 'Showers',
  82: 'Heavy Showers',
  85: 'Snow Showers',
  86: 'Heavy Snow Showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with Hail',
  99: 'Severe Thunderstorm',
};

export function weatherLabel(code: number): string {
  return LABELS[code] ?? 'Unknown';
}

export function weatherKind(code: number, isDay: boolean): WeatherIconKind {
  const daySuffix = isDay ? 'day' : 'night';
  if (code === 0) return `clear-${daySuffix}`;
  if (code === 1 || code === 2) return `partly-cloudy-${daySuffix}`;
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 65 || code === 82) return 'heavy-rain';
  if (code === 66 || code === 67) return 'sleet';
  if (
    (code >= 61 && code <= 63) ||
    code === 80 ||
    code === 81
  ) {
    return 'rain';
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95 && code <= 99) return 'thunderstorm';
  return 'cloudy';
}

export function themeFor(code: number, isDay: boolean): ThemeName {
  const suffix = isDay ? 'day' : 'night';
  const kind = weatherKind(code, isDay);
  switch (kind) {
    case 'clear-day':
    case 'clear-night':
      return `clear-${suffix}`;
    case 'partly-cloudy-day':
    case 'partly-cloudy-night':
      return `partly-${suffix}`;
    case 'fog':
      return 'fog';
    case 'drizzle':
      return `drizzle-${suffix}`;
    case 'rain':
    case 'heavy-rain':
    case 'sleet':
      return `rain-${suffix}`;
    case 'snow':
      return `snow-${suffix}`;
    case 'thunderstorm':
      return `storm-${suffix}`;
    case 'cloudy':
    default:
      return `cloudy-${suffix}`;
  }
}

const SKY_LABELS: Record<ThemeName, string> = {
  'clear-day': 'Clear',
  'clear-night': 'Clear',
  'partly-day': 'Partly Cloudy',
  'partly-night': 'Partly Cloudy',
  'cloudy-day': 'Cloudy',
  'cloudy-night': 'Cloudy',
  fog: 'Fog',
  'drizzle-day': 'Drizzle',
  'drizzle-night': 'Drizzle',
  'rain-day': 'Rain',
  'rain-night': 'Rain',
  'snow-day': 'Snow',
  'snow-night': 'Snow',
  'storm-day': 'Thunderstorms',
  'storm-night': 'Thunderstorms',
};

export function skyLabel(theme: ThemeName): string {
  return SKY_LABELS[theme];
}

export function themeIsNight(theme: ThemeName): boolean {
  return theme.endsWith('-night') || theme === 'fog';
}

/** 16-point compass abbreviation for a meteorological wind direction in degrees. */
export function compassDirection(degrees: number): string {
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ];
  const normalized = ((degrees % 360) + 360) % 360;
  return directions[Math.round(normalized / 22.5) % 16];
}

/** A description of where wind comes from, e.g. "west-southwest". */
export function compassWords(degrees: number): string {
  const words = [
    'north', 'north-northeast', 'northeast', 'east-northeast',
    'east', 'east-southeast', 'southeast', 'south-southeast',
    'south', 'south-southwest', 'southwest', 'west-southwest',
    'west', 'west-northwest', 'northwest', 'north-northwest',
  ];
  const normalized = ((degrees % 360) + 360) % 360;
  return words[Math.round(normalized / 22.5) % 16];
}
