import type {
  AirQualityData,
  DailyPoint,
  DailyRow,
  GridPoint,
  HourlyColumn,
  TimeFormat,
  WeatherData,
} from '../types/weather';
import { formatHour, formatTime, formatWeekday } from './time';

const round4 = (value: number) => Math.round(value * 10000) / 10000;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function buildHourlyColumns(data: WeatherData, timeFormat: TimeFormat): HourlyColumn[] {
  const { hourly, daily, current } = data;
  if (hourly.length === 0) return [];

  const currentHourKey = current.time.slice(0, 13);
  let start = hourly.findIndex((point) => point.time.slice(0, 13) === currentHourKey);
  if (start < 0) {
    start = hourly.findIndex((point) => point.time >= current.time);
    if (start < 0) start = 0;
  }

  const events: { kind: 'sunrise' | 'sunset'; time: string; eventLabel: string }[] = [];
  for (const day of daily) {
    if (day.sunrise) events.push({ kind: 'sunrise', time: day.sunrise, eventLabel: 'Sunrise' });
    if (day.sunset) events.push({ kind: 'sunset', time: day.sunset, eventLabel: 'Sunset' });
  }
  events.sort((a, b) => a.time.localeCompare(b.time));

  const columns: HourlyColumn[] = [];
  const usedEvents = new Set<number>();
  for (let offset = 0; offset < 24; offset++) {
    const point = hourly[start + offset];
    if (!point) break;
    const isFirst = offset === 0;
    columns.push({
      kind: 'hour',
      key: `hour-${point.time}`,
      time: point.time,
      label: isFirst ? 'Now' : formatHour(point.time, timeFormat),
      isNow: isFirst,
      temperature: isFirst ? current.temperature : point.temperature,
      apparentTemperature: isFirst ? current.apparentTemperature : point.apparentTemperature,
      weatherCode: isFirst ? current.weatherCode : point.weatherCode,
      isDay: isFirst ? current.isDay : point.isDay,
      precipitationProbability: point.precipitationProbability,
      precipitation: point.precipitation,
      windSpeed: isFirst ? current.windSpeed : point.windSpeed,
      windDirection: isFirst ? current.windDirection : point.windDirection,
    });

    const hourKey = point.time.slice(0, 13);
    events.forEach((event, eventIndex) => {
      if (usedEvents.has(eventIndex)) return;
      if (event.time.slice(0, 13) === hourKey) {
        usedEvents.add(eventIndex);
        columns.push({
          kind: event.kind,
          key: `${event.kind}-${event.time}`,
          time: event.time,
          label: formatTime(event.time, timeFormat, true),
          isNow: false,
          eventLabel: event.eventLabel,
        });
      }
    });
  }
  return columns;
}

function mapDailyRow(
  day: DailyPoint,
  index: number,
  globalMin: number,
  globalMax: number,
  currentDate: string,
  currentTemp: number,
): DailyRow {
  const isToday = index === 0 || day.date === currentDate;
  const span = globalMax - globalMin;
  const flat = span <= 0;
  const rangeStart = flat ? 0 : clamp((day.tempMin - globalMin) / span, 0, 1);
  const rangeEnd = flat ? 1 : clamp((day.tempMax - globalMin) / span, 0, 1);
  const currentPosition = isToday
    ? flat
      ? 0.5
      : clamp((currentTemp - globalMin) / span, 0, 1)
    : null;
  return {
    date: day.date,
    dayLabel: index === 0 ? 'Today' : formatWeekday(day.date),
    isToday,
    weatherCode: day.weatherCode,
    low: day.tempMin,
    high: day.tempMax,
    precipitationProbability: day.precipitationProbabilityMax,
    precipitationSum: day.precipitationSum,
    windSpeedMax: day.windSpeedMax,
    windDirectionDominant: day.windDirectionDominant,
    uvIndexMax: day.uvIndexMax,
    sunrise: day.sunrise,
    sunset: day.sunset,
    moonrise: day.moonrise,
    moonset: day.moonset,
    moonPhase: day.moonPhase,
    rangeStart: round4(rangeStart),
    rangeEnd: round4(rangeEnd),
    currentPosition: currentPosition === null ? null : round4(currentPosition),
  };
}

export function buildDailyRows(data: WeatherData): DailyRow[] {
  if (data.daily.length === 0) return [];
  const globalMin = Math.min(...data.daily.map((d) => d.tempMin));
  const globalMax = Math.max(...data.daily.map((d) => d.tempMax));
  const currentDate = data.current.time.slice(0, 10);
  return data.daily.map((day, index) =>
    mapDailyRow(day, index, globalMin, globalMax, currentDate, data.current.temperature),
  );
}

export interface AqiCategoryInfo {
  label: string;
  index: number;
  color: string;
  advice: string;
  range: string;
}

const AQI_CATEGORIES: AqiCategoryInfo[] = [
  {
    label: 'Good',
    index: 0,
    color: '#30d158',
    range: '0–50',
    advice: 'Air quality is satisfactory, and air pollution poses little or no risk.',
  },
  {
    label: 'Moderate',
    index: 1,
    color: '#ffd60a',
    range: '51–100',
    advice:
      'Air quality is acceptable. There may be a risk for people who are unusually sensitive to air pollution.',
  },
  {
    label: 'Unhealthy for Sensitive Groups',
    index: 2,
    color: '#ff9f0a',
    range: '101–150',
    advice:
      'Members of sensitive groups may experience health effects. The general public is less likely to be affected.',
  },
  {
    label: 'Unhealthy',
    index: 3,
    color: '#ff453a',
    range: '151–200',
    advice:
      'Some members of the general public may experience health effects; sensitive groups may experience more serious effects.',
  },
  {
    label: 'Very Unhealthy',
    index: 4,
    color: '#bf5af2',
    range: '201–300',
    advice: 'Health alert: The risk of health effects is increased for everyone.',
  },
  {
    label: 'Hazardous',
    index: 5,
    color: '#a32a3a',
    range: '301+',
    advice: 'Health warning of emergency conditions: everyone is more likely to be affected.',
  },
];

export function aqiCategory(aqi: number): AqiCategoryInfo {
  if (!Number.isFinite(aqi)) return AQI_CATEGORIES[0];
  if (aqi <= 50) return AQI_CATEGORIES[0];
  if (aqi <= 100) return AQI_CATEGORIES[1];
  if (aqi <= 150) return AQI_CATEGORIES[2];
  if (aqi <= 200) return AQI_CATEGORIES[3];
  if (aqi <= 300) return AQI_CATEGORIES[4];
  return AQI_CATEGORIES[5];
}

export type AqiComparison = 'better' | 'worse' | 'similar' | 'unknown';

export function aqiComparison(aqi: number, yesterdayAqi: number | null): AqiComparison {
  if (yesterdayAqi === null || !Number.isFinite(yesterdayAqi) || !Number.isFinite(aqi)) {
    return 'unknown';
  }
  const diff = aqi - yesterdayAqi;
  if (diff > 2) return 'worse';
  if (diff < -2) return 'better';
  return 'similar';
}

export function formatAqiSummary(aqi: number, yesterdayAqi: number | null): string {
  const comparison = aqiComparison(aqi, yesterdayAqi);
  if (comparison === 'unknown') return `Air quality index is ${aqi}.`;
  const relation =
    comparison === 'worse'
      ? 'worse than'
      : comparison === 'better'
        ? 'better than'
        : 'about the same as';
  return `Air quality index is ${aqi}, which is ${relation} yesterday at about this time.`;
}

/** Builds an 8×8 sample grid around a location for map overlay layers. */
export function buildGridPoints(
  centerLat: number,
  centerLon: number,
  rows = 8,
  cols = 8,
  latSpan = 8,
  lonSpan = 11,
): GridPoint[] {
  const points: GridPoint[] = [];
  for (let row = 0; row < rows; row++) {
    const lat = centerLat + (row / (rows - 1) - 0.5) * latSpan;
    for (let col = 0; col < cols; col++) {
      let lon = centerLon + (col / (cols - 1) - 0.5) * lonSpan;
      if (lon > 180) lon -= 360;
      if (lon < -180) lon += 360;
      points.push({ lat: round4(Math.max(-85, Math.min(85, lat))), lon: round4(lon) });
    }
  }
  return points;
}

/** Finds the hourly point closest to the current wall-clock time. */
export function findCurrentHourlyIndex(data: WeatherData): number {
  const key = data.current.time.slice(0, 13);
  const exact = data.hourly.findIndex((point) => point.time.slice(0, 13) === key);
  if (exact >= 0) return exact;
  const next = data.hourly.findIndex((point) => point.time >= data.current.time);
  return next >= 0 ? next : Math.max(0, data.hourly.length - 1);
}

/** Returns up to 24 hourly points beginning at the current hour. */
export function nextHours(data: WeatherData, count = 24) {
  const start = findCurrentHourlyIndex(data);
  return data.hourly.slice(start, start + count);
}

export function airQualityOrNull(data: WeatherData): AirQualityData | null {
  const aq = data.airQuality;
  if (!aq || !Number.isFinite(aq.aqi)) return null;
  return aq;
}

/** Rounds a number for tick labels. */
export function rounded(value: number): number {
  const r = Math.round(value);
  return Object.is(r, -0) ? 0 : r;
}
