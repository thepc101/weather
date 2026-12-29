import { describe, expect, it } from 'vitest';
import type { WeatherData } from '../types/weather';
import {
  aqiCategory,
  aqiComparison,
  buildDailyRows,
  buildGridPoints,
  buildHourlyColumns,
  formatAqiSummary,
} from './transforms';

function makeWeather(): WeatherData {
  const hourlyTimes: string[] = [];
  for (let i = 0; i < 36; i++) {
    const d = new Date(Date.UTC(2026, 11, 29, 8 + i, 0));
    hourlyTimes.push(d.toISOString().slice(0, 16));
  }
  const hourly = hourlyTimes.map((time, i) => ({
    time,
    temperature: 10 + i * 0.1,
    apparentTemperature: 8 + i * 0.1,
    humidity: 70,
    dewPoint: 4,
    precipitationProbability: i * 2,
    precipitation: 0,
    weatherCode: i === 0 ? 3 : 2,
    cloudCover: 40,
    visibility: 16000,
    windSpeed: 12,
    windDirection: 220,
    windGusts: 25,
    uvIndex: 1.5,
    pressure: 1014,
    isDay: i > 0,
  }));

  return {
    location: {
      id: 'test',
      name: 'Testville',
      latitude: 37.32,
      longitude: -122.03,
    },
    fetchedAt: 1,
    timezone: 'America/Los_Angeles',
    utcOffsetSeconds: -28800,
    current: {
      time: '2026-12-29T14:30',
      temperature: 19.5,
      apparentTemperature: 17,
      humidity: 65,
      precipitation: 0,
      weatherCode: 61,
      isDay: true,
      cloudCover: 90,
      pressureMsl: 1014,
      windSpeed: 12,
      windDirection: 220,
      windGusts: 25,
      visibility: 16000,
      uvIndex: 1.5,
      dewPoint: 4,
    },
    hourly,
    daily: [
      {
        date: '2026-12-29',
        weatherCode: 61,
        tempMax: 15,
        tempMin: 5,
        sunrise: '2026-12-29T07:08',
        sunset: '2026-12-29T16:28',
        uvIndexMax: 2,
        precipitationSum: 1.2,
        precipitationProbabilityMax: 70,
        windSpeedMax: 20,
        windDirectionDominant: 220,
        moonrise: '2026-12-29T23:52',
        moonset: '2026-12-29T11:11',
        moonPhase: 0.7,
      },
      {
        date: '2026-12-30',
        weatherCode: 0,
        tempMax: 20,
        tempMin: 10,
        sunrise: '2026-12-30T07:09',
        sunset: '2026-12-30T16:29',
        uvIndexMax: 3,
        precipitationSum: 0,
        precipitationProbabilityMax: 5,
        windSpeedMax: 10,
        windDirectionDominant: 180,
        moonrise: '2026-12-30T23:59',
        moonset: '2026-12-30T11:40',
        moonPhase: 0.75,
      },
    ],
    minutely: [],
  };
}

describe('hourly forecast columns', () => {
  it('starts at the current hour and inserts sunrise/sunset columns', () => {
    const columns = buildHourlyColumns(makeWeather(), '12h');
    expect(columns).toHaveLength(26);
    expect(columns[0]).toMatchObject({ kind: 'hour', label: 'Now', isNow: true, temperature: 19.5, weatherCode: 61 });
    const sunsetIndex = columns.findIndex((c) => c.kind === 'sunset');
    expect(sunsetIndex).toBeGreaterThan(0);
    expect(columns[sunsetIndex]).toMatchObject({ label: '4:28PM', eventLabel: 'Sunset' });
    expect(columns[sunsetIndex - 1]).toMatchObject({ kind: 'hour', label: '4PM' });
    expect(columns[sunsetIndex + 1]).toMatchObject({ kind: 'hour', label: '5PM' });
    const sunriseIndex = columns.findIndex((c) => c.kind === 'sunrise');
    expect(sunriseIndex).toBeGreaterThan(sunsetIndex);
    expect(columns[sunriseIndex]).toMatchObject({ label: '7:09AM', eventLabel: 'Sunrise' });
    expect(columns[sunriseIndex - 1]).toMatchObject({ kind: 'hour', label: '7AM' });
    expect(columns.filter((c) => c.kind === 'hour')).toHaveLength(24);
  });

  it('uses 24-hour labels when requested', () => {
    const columns = buildHourlyColumns(makeWeather(), '24h');
    expect(columns[0].label).toBe('Now');
    expect(columns[1].label).toBe('15');
    expect(columns.find((c) => c.kind === 'sunset')?.label).toBe('16:28');
  });
});

describe('daily rows', () => {
  it('normalizes ranges against the full forecast span and places the current temperature', () => {
    const rows = buildDailyRows(makeWeather());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ dayLabel: 'Today', isToday: true, rangeStart: 0, rangeEnd: 0.6667, currentPosition: 0.9667 });
    expect(rows[1]).toMatchObject({ dayLabel: 'Wed', isToday: false, rangeStart: 0.3333, rangeEnd: 1 });
    expect(rows[1].currentPosition).toBeNull();
  });

  it('handles a flat forecast without dividing by zero', () => {
    const weather = makeWeather();
    weather.daily = weather.daily.map((d) => ({ ...d, tempMax: 10, tempMin: 10 }));
    weather.current.temperature = 10;
    const rows = buildDailyRows(weather);
    expect(rows[0].rangeStart).toBe(0);
    expect(rows[0].rangeEnd).toBe(1);
    expect(rows[0].currentPosition).toBe(0.5);
  });
});

describe('air quality helpers', () => {
  it('categorizes AQI values at every boundary', () => {
    expect(aqiCategory(-5)).toMatchObject({ label: 'Good', index: 0 });
    expect(aqiCategory(50)).toMatchObject({ label: 'Good', index: 0 });
    expect(aqiCategory(51)).toMatchObject({ label: 'Moderate', index: 1 });
    expect(aqiCategory(101)).toMatchObject({ label: 'Unhealthy for Sensitive Groups', index: 2 });
    expect(aqiCategory(151)).toMatchObject({ label: 'Unhealthy', index: 3 });
    expect(aqiCategory(201)).toMatchObject({ label: 'Very Unhealthy', index: 4 });
    expect(aqiCategory(301)).toMatchObject({ label: 'Hazardous', index: 5 });
  });

  it('compares today with yesterday', () => {
    expect(aqiComparison(57, 40)).toBe('worse');
    expect(aqiComparison(40, 57)).toBe('better');
    expect(aqiComparison(52, 50)).toBe('similar');
    expect(aqiComparison(57, null)).toBe('unknown');
    expect(aqiComparison(57, Number.NaN)).toBe('unknown');
  });

  it('builds the AQI summary sentence', () => {
    expect(formatAqiSummary(57, 40)).toBe('Air quality index is 57, which is worse than yesterday at about this time.');
    expect(formatAqiSummary(40, 57)).toBe('Air quality index is 40, which is better than yesterday at about this time.');
    expect(formatAqiSummary(50, 52)).toBe('Air quality index is 50, which is about the same as yesterday at about this time.');
    expect(formatAqiSummary(57, null)).toBe('Air quality index is 57.');
  });
});

describe('buildGridPoints', () => {
  it('creates an 8 by 8 symmetric grid around the center', () => {
    const points = buildGridPoints(37.3229, -122.0322);
    expect(points).toHaveLength(64);
    const lats = points.map((p) => p.lat);
    const lons = points.map((p) => p.lon);
    expect(Math.min(...lats)).toBeCloseTo(33.3229, 4);
    expect(Math.max(...lats)).toBeCloseTo(41.3229, 4);
    expect(Math.min(...lons)).toBeCloseTo(-127.5322, 4);
    expect(Math.max(...lons)).toBeCloseTo(-116.5322, 4);
  });
});
