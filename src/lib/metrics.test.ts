import { describe, expect, it } from 'vitest';
import type { WeatherData } from '../types/weather';
import {
  cloudCoverInfo,
  feelsLikeSummary,
  precipitationOutlook,
  pressureTrend,
  visibilityInfo,
} from './metrics';

describe('feelsLikeSummary', () => {
  it('explains when wind makes it feel colder', () => {
    expect(feelsLikeSummary(2.8, -1.1, 17.7, 86)).toEqual({
      diff: -3.9,
      isSimilar: false,
      note: 'Wind is making it feel colder.',
    });
  });

  it('calls small differences similar and explains warmth and humidity', () => {
    expect(feelsLikeSummary(3, 2, 5, 50)).toMatchObject({
      isSimilar: true,
      note: 'Similar to the actual temperature.',
    });
    expect(feelsLikeSummary(30, 35, 5, 70).note).toBe('Humidity is making it feel warmer.');
    expect(feelsLikeSummary(15, 19, 5, 40).note).toBe('It feels warmer than the actual temperature.');
    expect(feelsLikeSummary(0, -4, 4, 40).note).toBe('It feels colder than the actual temperature.');
  });
});

describe('cloudCoverInfo', () => {
  it('labels sky cover and clamps percentages', () => {
    expect(cloudCoverInfo(0)).toMatchObject({ percent: 0, label: 'Clear' });
    expect(cloudCoverInfo(20).label).toBe('Mostly Clear');
    expect(cloudCoverInfo(50).label).toBe('Partly Cloudy');
    expect(cloudCoverInfo(80).label).toBe('Mostly Cloudy');
    expect(cloudCoverInfo(150)).toMatchObject({
      percent: 100,
      label: 'Overcast',
      note: '100% of the sky is covered by clouds.',
    });
  });
});

describe('visibilityInfo', () => {
  it('formats distance and describes clarity', () => {
    expect(visibilityInfo(20000, 'mi')).toMatchObject({
      value: '12',
      unitLabel: 'mi',
      note: 'Perfectly clear view.',
    });
    expect(visibilityInfo(8000, 'mi')).toMatchObject({
      value: '5.0',
      unitLabel: 'mi',
      note: 'Good visibility.',
    });
    expect(visibilityInfo(800, 'km')).toMatchObject({
      value: '0.8',
      unitLabel: 'km',
      note: 'Poor visibility.',
    });
    expect(visibilityInfo(null, 'mi').note).toBe('Poor visibility.');
  });
});

describe('precipitationOutlook', () => {
  const base = {
    daily: [
      { date: '2026-12-29', precipitationSum: 0.8 },
      { date: '2026-12-30', precipitationSum: 0 },
      { date: '2026-12-31', precipitationSum: 3.2 },
    ],
  } as unknown as WeatherData;

  it('finds the next measurable precipitation day', () => {
    const outlook = precipitationOutlook(base, 'in');
    expect(outlook.todaySum).toBe(0.8);
    expect(outlook.nextIndex).toBe(2);
    expect(outlook.note).toBe('0.13 in expected Thursday.');
    expect(precipitationOutlook(base, 'mm').note).toBe('3 mm expected Thursday.');
  });

  it('reports dry outlooks and tomorrow', () => {
    const dry = {
      daily: [
        { date: '2026-12-29', precipitationSum: 0 },
        { date: '2026-12-30', precipitationSum: 0 },
        { date: '2026-12-31', precipitationSum: 0 },
      ],
    } as unknown as WeatherData;
    expect(precipitationOutlook(dry, 'in')).toMatchObject({
      nextIndex: null,
      note: 'No precipitation expected in the next 10 days.',
    });
    const tomorrow = {
      daily: [
        { date: '2026-12-29', precipitationSum: 0 },
        { date: '2026-12-30', precipitationSum: 2.54 },
      ],
    } as unknown as WeatherData;
    expect(precipitationOutlook(tomorrow, 'in').note).toBe('0.10 in expected tomorrow.');
  });
});

describe('pressureTrend', () => {
  function dataWithPressures(pressures: number[]): WeatherData {
    return {
      current: { time: '2026-12-29T14:30', pressureMsl: 1015 },
      hourly: pressures.map((pressure, index) => ({
        time: `2026-12-29T${String(12 + index).padStart(2, '0')}:00`,
        pressure,
      })),
    } as unknown as WeatherData;
  }

  it('detects rising, falling and steady pressure', () => {
    const rising = [1012, 1012.5, 1013.2, 1013, 1014, 1015];
    expect(pressureTrend(dataWithPressures(rising))).toMatchObject({
      direction: 'rising',
      note: 'Pressure is rising over the last three hours.',
    });
    const falling = [1018, 1017.8, 1016.5, 1015, 1013, 1012];
    expect(pressureTrend(dataWithPressures(falling)).direction).toBe('falling');
    const steady = [1015, 1015.1, 1014.9, 1015, 1015.1, 1015];
    expect(pressureTrend(dataWithPressures(steady)).direction).toBe('steady');
  });
});
