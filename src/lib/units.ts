import type {
  DistanceUnit,
  PrecipUnit,
  PressureUnit,
  TempUnit,
  WindUnit,
} from '../types/weather';

const MINUS = '\u2212';

function cleanNumber(value: number): number {
  const rounded = Math.round(value);
  return Object.is(rounded, -0) ? 0 : rounded;
}

function withSign(text: string): string {
  return text.startsWith('-') ? `${MINUS}${text.slice(1)}` : text;
}

export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'f' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatTemp(
  celsius: number,
  unit: TempUnit,
  options: { degree?: boolean } = {},
): string {
  const rounded = cleanNumber(convertTemp(celsius, unit));
  const text = withSign(String(rounded));
  return options.degree === false ? text : `${text}°`;
}

/** Formats a temperature difference (not an absolute temperature). */
export function formatTempDelta(deltaCelsius: number, unit: TempUnit): string {
  const delta = unit === 'f' ? (deltaCelsius * 9) / 5 : deltaCelsius;
  const rounded = cleanNumber(delta);
  return `${withSign(String(rounded))}°`;
}

export function toDisplayWind(kmh: number, unit: WindUnit): number {
  switch (unit) {
    case 'mph':
      return kmh * 0.621371;
    case 'kmh':
      return kmh;
    case 'ms':
      return kmh / 3.6;
    case 'kn':
      return kmh * 0.539957;
  }
}

export function formatWindValue(kmh: number, unit: WindUnit): string {
  const value = toDisplayWind(kmh, unit);
  if (unit === 'ms') {
    const rounded = Math.round(value * 10) / 10;
    return withSign(rounded.toFixed(1));
  }
  return withSign(String(cleanNumber(value)));
}

export function windUnitLabel(unit: WindUnit): string {
  switch (unit) {
    case 'mph':
      return 'mph';
    case 'kmh':
      return 'km/h';
    case 'ms':
      return 'm/s';
    case 'kn':
      return 'kn';
  }
}

export function formatPrecipValue(mm: number, unit: PrecipUnit): string {
  if (unit === 'mm') {
    return withSign(String(cleanNumber(mm)));
  }
  const inches = mm / 25.4;
  if (mm > 0 && inches < 0.01) return '<0.01';
  return withSign(inches.toFixed(2));
}

export function precipUnitLabel(unit: PrecipUnit): string {
  return unit === 'in' ? 'in' : 'mm';
}

export function formatPressureValue(hpa: number, unit: PressureUnit): string {
  switch (unit) {
    case 'inhg': {
      const inches = Math.round(hpa * 0.0295299830714 * 100) / 100;
      return withSign(inches.toFixed(2));
    }
    case 'hpa':
      return withSign(String(cleanNumber(hpa)));
    case 'mmhg':
      return withSign(String(cleanNumber(hpa * 0.750061683)));
  }
}

export function pressureUnitLabel(unit: PressureUnit): string {
  switch (unit) {
    case 'inhg':
      return 'inHg';
    case 'hpa':
      return 'hPa';
    case 'mmhg':
      return 'mmHg';
  }
}

export function toDisplayDistance(meters: number, unit: DistanceUnit): number {
  return unit === 'mi' ? meters / 1609.344 : meters / 1000;
}

export function formatDistanceValue(meters: number, unit: DistanceUnit): string {
  const value = Math.max(0, toDisplayDistance(meters, unit));
  if (value >= 9.95) return withSign(String(cleanNumber(value)));
  return withSign(value.toFixed(1));
}

export function distanceUnitLabel(unit: DistanceUnit): string {
  return unit === 'mi' ? 'mi' : 'km';
}

export function formatPercent(value: number): string {
  return `${cleanNumber(value)}%`;
}
