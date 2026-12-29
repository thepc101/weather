import { describe, expect, it } from 'vitest';
import { skyLabel, themeFor, weatherKind, weatherLabel } from './weatherCodes';

describe('WMO weather codes', () => {
  it('maps codes to day and night icon kinds', () => {
    expect(weatherKind(0, true)).toBe('clear-day');
    expect(weatherKind(0, false)).toBe('clear-night');
    expect(weatherKind(1, true)).toBe('partly-cloudy-day');
    expect(weatherKind(2, false)).toBe('partly-cloudy-night');
    expect(weatherKind(3, true)).toBe('cloudy');
    expect(weatherKind(45, true)).toBe('fog');
    expect(weatherKind(53, true)).toBe('drizzle');
    expect(weatherKind(63, false)).toBe('rain');
    expect(weatherKind(65, true)).toBe('heavy-rain');
    expect(weatherKind(67, true)).toBe('sleet');
    expect(weatherKind(73, true)).toBe('snow');
    expect(weatherKind(86, false)).toBe('snow');
    expect(weatherKind(95, true)).toBe('thunderstorm');
    expect(weatherKind(99, false)).toBe('thunderstorm');
    expect(weatherKind(1234, true)).toBe('cloudy');
  });

  it('gives human labels for WMO codes', () => {
    expect(weatherLabel(0)).toBe('Clear');
    expect(weatherLabel(1)).toBe('Mainly Clear');
    expect(weatherLabel(2)).toBe('Partly Cloudy');
    expect(weatherLabel(3)).toBe('Overcast');
    expect(weatherLabel(45)).toBe('Fog');
    expect(weatherLabel(51)).toBe('Light Drizzle');
    expect(weatherLabel(61)).toBe('Light Rain');
    expect(weatherLabel(63)).toBe('Rain');
    expect(weatherLabel(65)).toBe('Heavy Rain');
    expect(weatherLabel(73)).toBe('Snow');
    expect(weatherLabel(80)).toBe('Light Showers');
    expect(weatherLabel(95)).toBe('Thunderstorm');
    expect(weatherLabel(1234)).toBe('Unknown');
  });

  it('picks a sky theme from condition and daylight', () => {
    expect(themeFor(0, true)).toBe('clear-day');
    expect(themeFor(0, false)).toBe('clear-night');
    expect(themeFor(2, false)).toBe('partly-night');
    expect(themeFor(3, true)).toBe('cloudy-day');
    expect(themeFor(45, true)).toBe('fog');
    expect(themeFor(61, false)).toBe('rain-night');
    expect(themeFor(53, true)).toBe('drizzle-day');
    expect(themeFor(75, false)).toBe('snow-night');
    expect(themeFor(95, true)).toBe('storm-day');
    expect(skyLabel('clear-night')).toBe('Clear');
    expect(skyLabel('rain-day')).toBe('Rain');
    expect(skyLabel('storm-night')).toBe('Thunderstorms');
  });
});
