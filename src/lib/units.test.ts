import { describe, expect, it } from 'vitest';
import {
  convertTemp,
  formatDistanceValue,
  formatPrecipValue,
  formatPressureValue,
  formatTemp,
  formatTempDelta,
  formatWindValue,
  distanceUnitLabel,
  precipUnitLabel,
  pressureUnitLabel,
  windUnitLabel,
} from './units';

describe('units', () => {
  it('formats Celsius and Fahrenheit temperatures', () => {
    expect(formatTemp(20, 'c')).toBe('20°');
    expect(formatTemp(20, 'f')).toBe('68°');
    expect(formatTemp(0, 'f')).toBe('32°');
    expect(formatTemp(-40, 'c')).toBe('−40°');
    expect(formatTemp(-0.2, 'c')).toBe('0°');
  });

  it('formats temperature without the degree sign when asked', () => {
    expect(formatTemp(37.3229, 'f', { degree: false })).toBe('99');
    expect(formatTemp(37.3229, 'c', { degree: false })).toBe('37');
  });

  it('converts temperature deltas without the offset', () => {
    expect(formatTempDelta(5, 'f')).toBe('9°');
    expect(formatTempDelta(5, 'c')).toBe('5°');
    expect(convertTemp(0, 'f')).toBe(32);
    expect(convertTemp(100, 'c')).toBe(100);
  });

  it('formats wind speeds in every supported unit', () => {
    expect(formatWindValue(18.4, 'mph')).toBe('11');
    expect(formatWindValue(18.4, 'kmh')).toBe('18');
    expect(formatWindValue(18.4, 'ms')).toBe('5.1');
    expect(formatWindValue(18.4, 'kn')).toBe('10');
    expect(windUnitLabel('mph')).toBe('mph');
    expect(windUnitLabel('kmh')).toBe('km/h');
    expect(windUnitLabel('ms')).toBe('m/s');
    expect(windUnitLabel('kn')).toBe('kn');
  });

  it('formats precipitation in inches and millimetres', () => {
    expect(formatPrecipValue(2.54, 'in')).toBe('0.10');
    expect(formatPrecipValue(12.7, 'in')).toBe('0.50');
    expect(formatPrecipValue(0, 'in')).toBe('0.00');
    expect(formatPrecipValue(0.01, 'in')).toBe('<0.01');
    expect(formatPrecipValue(12.7, 'mm')).toBe('13');
    expect(precipUnitLabel('in')).toBe('in');
    expect(precipUnitLabel('mm')).toBe('mm');
  });

  it('formats pressure in inHg, hPa and mmHg', () => {
    expect(formatPressureValue(1018.6, 'inhg')).toBe('30.08');
    expect(formatPressureValue(1018.6, 'hpa')).toBe('1019');
    expect(formatPressureValue(1018.6, 'mmhg')).toBe('764');
    expect(pressureUnitLabel('inhg')).toBe('inHg');
    expect(pressureUnitLabel('hpa')).toBe('hPa');
    expect(pressureUnitLabel('mmhg')).toBe('mmHg');
  });

  it('formats visibility distances', () => {
    expect(formatDistanceValue(16093.4, 'mi')).toBe('10');
    expect(formatDistanceValue(24140, 'mi')).toBe('15');
    expect(formatDistanceValue(1609.34, 'mi')).toBe('1.0');
    expect(formatDistanceValue(500, 'mi')).toBe('0.3');
    expect(formatDistanceValue(16093.4, 'km')).toBe('16');
    expect(distanceUnitLabel('mi')).toBe('mi');
    expect(distanceUnitLabel('km')).toBe('km');
  });
});
