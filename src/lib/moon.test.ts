import { describe, expect, it } from 'vitest';
import { moonInfo } from './moon';

describe('moonInfo', () => {
  it('names the four primary phases', () => {
    expect(moonInfo(0).name).toBe('New Moon');
    expect(moonInfo(0.25).name).toBe('First Quarter');
    expect(moonInfo(0.5).name).toBe('Full Moon');
    expect(moonInfo(0.75).name).toBe('Last Quarter');
    expect(moonInfo(1).name).toBe('New Moon');
  });

  it('names the intermediate phases and computes illumination', () => {
    const waxing = moonInfo(0.125);
    expect(waxing.name).toBe('Waxing Crescent');
    expect(waxing.illumination).toBeCloseTo(14.64, 1);
    const gibbous = moonInfo(0.375);
    expect(gibbous.name).toBe('Waxing Gibbous');
    expect(gibbous.illumination).toBeCloseTo(85.36, 1);
    expect(moonInfo(0.625).name).toBe('Waning Gibbous');
    expect(moonInfo(0.875).name).toBe('Waning Crescent');
  });

  it('normalizes out-of-range phase values', () => {
    expect(moonInfo(-0.25).name).toBe('Last Quarter');
    expect(moonInfo(1.5).name).toBe('Full Moon');
  });
});
