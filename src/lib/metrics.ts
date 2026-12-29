import type { PrecipUnit, DistanceUnit, WeatherData } from '../types/weather';
import { formatWeekday } from './time';
import {
  distanceUnitLabel,
  formatDistanceValue,
  formatPrecipValue,
  precipUnitLabel,
} from './units';
import { findCurrentHourlyIndex } from './transforms';

export interface FeelsLikeSummary {
  diff: number;
  isSimilar: boolean;
  note: string;
}

export function feelsLikeSummary(
  temperature: number,
  apparentTemperature: number,
  windSpeedKmh: number,
  humidity: number,
): FeelsLikeSummary {
  const diff = apparentTemperature - temperature;
  const isSimilar = Math.abs(diff) < 1.5;
  let note = 'Similar to the actual temperature.';
  if (!isSimilar) {
    if (diff < 0) {
      note =
        windSpeedKmh >= 12
          ? 'Wind is making it feel colder.'
          : 'It feels colder than the actual temperature.';
    } else {
      note =
        humidity >= 65 && temperature >= 24
          ? 'Humidity is making it feel warmer.'
          : 'It feels warmer than the actual temperature.';
    }
  }
  return { diff, isSimilar, note };
}

export interface CloudCoverInfo {
  percent: number;
  label: string;
  note: string;
}

export function cloudCoverInfo(cover: number): CloudCoverInfo {
  const percent = Math.min(100, Math.max(0, Math.round(Number.isFinite(cover) ? cover : 0)));
  const label =
    percent <= 5
      ? 'Clear'
      : percent <= 35
        ? 'Mostly Clear'
        : percent <= 65
          ? 'Partly Cloudy'
          : percent <= 90
            ? 'Mostly Cloudy'
            : 'Overcast';
  return {
    percent,
    label,
    note: `${percent}% of the sky is covered by clouds.`,
  };
}

export interface VisibilityInfo {
  value: string;
  unitLabel: string;
  label: string;
  note: string;
}

export function visibilityInfo(meters: number | null, unit: DistanceUnit): VisibilityInfo {
  const safeMeters = meters !== null && Number.isFinite(meters) ? Math.max(0, meters) : 0;
  const note =
    safeMeters >= 16093
      ? 'Perfectly clear view.'
      : safeMeters >= 10000
        ? 'Very good visibility.'
        : safeMeters >= 5000
          ? 'Good visibility.'
          : safeMeters >= 1500
            ? 'Reduced visibility.'
            : 'Poor visibility.';
  const label =
    safeMeters >= 16093
      ? 'Perfectly clear'
      : safeMeters >= 10000
        ? 'Very good'
        : safeMeters >= 5000
          ? 'Good'
          : safeMeters >= 1500
            ? 'Reduced'
            : 'Poor';
  return {
    value: formatDistanceValue(safeMeters, unit),
    unitLabel: distanceUnitLabel(unit),
    label,
    note,
  };
}

export interface PrecipitationOutlook {
  todaySum: number;
  nextIndex: number | null;
  nextSum: number | null;
  note: string;
}

export function precipitationOutlook(data: WeatherData, unit: PrecipUnit): PrecipitationOutlook {
  const daily = data.daily;
  const todaySum = daily[0]?.precipitationSum ?? 0;
  let nextIndex: number | null = null;
  for (let index = 1; index < daily.length; index++) {
    if ((daily[index]?.precipitationSum ?? 0) >= 0.05) {
      nextIndex = index;
      break;
    }
  }
  if (nextIndex === null) {
    for (let index = 1; index < daily.length; index++) {
      if ((daily[index]?.precipitationSum ?? 0) > 0) {
        nextIndex = index;
        break;
      }
    }
  }
  if (nextIndex === null) {
    return {
      todaySum,
      nextIndex: null,
      nextSum: null,
      note: 'No precipitation expected in the next 10 days.',
    };
  }
  const nextDay = daily[nextIndex];
  const nextSum = nextDay.precipitationSum;
  const when = nextIndex === 1 ? 'tomorrow' : formatWeekday(nextDay.date, 'long');
  return {
    todaySum,
    nextIndex,
    nextSum,
    note: `${formatPrecipValue(nextSum, unit)} ${precipUnitLabel(unit)} expected ${when}.`,
  };
}

export type PressureTrendDirection = 'rising' | 'falling' | 'steady';

export interface PressureTrendInfo {
  direction: PressureTrendDirection;
  deltaHpa: number;
  note: string;
}

export function pressureTrend(data: WeatherData): PressureTrendInfo {
  const index = findCurrentHourlyIndex(data);
  const previous = data.hourly[Math.max(0, index - 3)];
  const deltaHpa = data.current.pressureMsl - (previous?.pressure ?? data.current.pressureMsl);
  const direction: PressureTrendDirection =
    deltaHpa > 0.75 ? 'rising' : deltaHpa < -0.75 ? 'falling' : 'steady';
  const note =
    direction === 'rising'
      ? 'Pressure is rising over the last three hours.'
      : direction === 'falling'
        ? 'Pressure is falling over the last three hours.'
        : 'Pressure is steady over the last three hours.';
  return { direction, deltaHpa, note };
}
