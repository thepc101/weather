export interface MoonPhaseInfo {
  name: string;
  /** Fraction of the visible disc that is illuminated, 0–100. */
  illumination: number;
  /** Normalized phase, 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
  phase: number;
}

export function normalizePhase(phase: number): number {
  if (!Number.isFinite(phase)) return 0;
  return ((phase % 1) + 1) % 1;
}

export function moonInfo(phase: number): MoonPhaseInfo {
  const p = normalizePhase(phase);
  const illumination = ((1 - Math.cos(2 * Math.PI * p)) / 2) * 100;
  let name: string;
  if (p < 0.02 || p >= 0.98) name = 'New Moon';
  else if (p < 0.23) name = 'Waxing Crescent';
  else if (p <= 0.27) name = 'First Quarter';
  else if (p < 0.48) name = 'Waxing Gibbous';
  else if (p <= 0.52) name = 'Full Moon';
  else if (p < 0.73) name = 'Waning Gibbous';
  else if (p <= 0.77) name = 'Last Quarter';
  else name = 'Waning Crescent';
  return { name, illumination, phase: p };
}
