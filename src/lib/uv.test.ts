import { describe, expect, it } from 'vitest';
import { uvInfo, uvSummary } from './uv';

describe('UV index helpers', () => {
  it('categorizes UV values at boundaries', () => {
    expect(uvInfo(-1).label).toBe('Low');
    expect(uvInfo(2).label).toBe('Low');
    expect(uvInfo(3).label).toBe('Moderate');
    expect(uvInfo(5).label).toBe('Moderate');
    expect(uvInfo(6).label).toBe('High');
    expect(uvInfo(7).label).toBe('High');
    expect(uvInfo(8).label).toBe('Very High');
    expect(uvInfo(10).label).toBe('Very High');
    expect(uvInfo(11).label).toBe('Extreme');
  });

  it('produces contextual advice', () => {
    expect(uvSummary(1, 2)).toBe('Low levels all day.');
    expect(uvSummary(1, 8)).toBe('Low levels now. Use sun protection during midday.');
    expect(uvSummary(4, 5)).toBe("Use sun protection if you're outside.");
    expect(uvSummary(7, 8)).toBe('Use sun protection from 10AM to 4PM.');
    expect(uvSummary(9, 9)).toMatch(/Extra protection/);
    expect(uvSummary(11, 11)).toMatch(/Avoid sun exposure/);
  });
});
