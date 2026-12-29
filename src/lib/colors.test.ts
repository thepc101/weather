import { describe, expect, it } from 'vitest';
import {
  aqiMarkerPercent,
  interpolateHex,
  temperatureColor,
  uvMarkerPercent,
} from './colors';

describe('color helpers', () => {
  it('interpolates hex colors', () => {
    expect(interpolateHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(interpolateHex('#ff0000', '#0000ff', 0)).toBe('#ff0000');
    expect(interpolateHex('#ff0000', '#0000ff', 1)).toBe('#0000ff');
  });

  it('maps temperatures to colors from cold blue to hot orange', () => {
    const cold = temperatureColor(-20);
    const mild = temperatureColor(15);
    const hot = temperatureColor(36);
    expect(cold).toMatch(/^#[0-9a-f]{6}$/);
    expect(mild).not.toBe(cold);
    expect(hot).not.toBe(mild);
    expect(temperatureColor(-100)).toBe(temperatureColor(-20));
    expect(temperatureColor(100)).toBe(temperatureColor(36));
  });

  it('places AQI and UV markers on their scales', () => {
    expect(aqiMarkerPercent(0)).toBe(0.5);
    expect(aqiMarkerPercent(57)).toBeCloseTo(11.4, 1);
    expect(aqiMarkerPercent(500)).toBe(99.5);
    expect(uvMarkerPercent(0)).toBe(0.5);
    expect(uvMarkerPercent(6)).toBe(50);
    expect(uvMarkerPercent(20)).toBe(99.5);
  });
});
