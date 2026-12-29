export type UvLevel = 'Low' | 'Moderate' | 'High' | 'Very High' | 'Extreme';

export interface UvInfo {
  label: UvLevel;
  color: string;
  advice: string;
}

export function uvInfo(uv: number): UvInfo {
  const value = Number.isFinite(uv) ? uv : 0;
  if (value <= 2) {
    return { label: 'Low', color: '#30d158', advice: 'Low levels all day.' };
  }
  if (value <= 5) {
    return {
      label: 'Moderate',
      color: '#ffd60a',
      advice: "Use sun protection if you're outside.",
    };
  }
  if (value <= 7) {
    return {
      label: 'High',
      color: '#ff9f0a',
      advice: 'Use sun protection from 10AM to 4PM.',
    };
  }
  if (value <= 10) {
    return {
      label: 'Very High',
      color: '#ff453a',
      advice: 'Extra protection needed. Avoid direct sun around midday.',
    };
  }
  return {
    label: 'Extreme',
    color: '#bf5af2',
    advice: 'Avoid sun exposure during midday. Extra protection needed.',
  };
}

/** Contextual advice that accounts for both current UV and the day's peak. */
export function uvSummary(uv: number, maxUv: number): string {
  if (maxUv <= 2) return 'Low levels all day.';
  if (uv <= 2) return 'Low levels now. Use sun protection during midday.';
  return uvInfo(uv).advice;
}
