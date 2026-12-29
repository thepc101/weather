import { useId } from 'react';
import { normalizePhase } from '../lib/moon';

interface MoonDiskProps {
  phase: number;
  size?: number;
  className?: string;
}

/**
 * Draws the moon with an accurate terminator for the given phase (0 = new,
 * 0.25 = first quarter, 0.5 = full, 0.75 = last quarter).
 */
export function MoonDisk({ phase, size = 120, className }: MoonDiskProps) {
  const prefix = useId().replace(/:/g, '');
  const p = normalizePhase(phase);
  const mirror = p > 0.5;
  const effective = mirror ? 1 - p : p;
  const cos = Math.cos(2 * Math.PI * effective);
  const rx = Math.min(50, Math.max(0, Math.abs(cos) * 50));
  const innerSweep = cos < 0 ? 1 : 0;
  const shadowPath = `M60 10 A50 50 0 0 0 60 110 A${rx.toFixed(2)} 50 0 0 ${innerSweep} 60 10 Z`;
  const rimOpacity = 0.16;
  const simple = size < 44;

  return (
    <svg
      className={className ? `moon-disk ${className}` : 'moon-disk'}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${prefix}-lit`} cx="36%" cy="30%" r="82%">
          <stop offset="0" stopColor="#fbfcff" />
          <stop offset="0.5" stopColor="#e1e6f5" />
          <stop offset="1" stopColor="#b6c1dc" />
        </radialGradient>
        <radialGradient id={`${prefix}-shade`} cx="50%" cy="50%" r="55%">
          <stop offset="0" stopColor="#0a1226" stopOpacity="0.62" />
          <stop offset="0.8" stopColor="#0a1226" stopOpacity="0.8" />
          <stop offset="1" stopColor="#070d1d" stopOpacity="0.9" />
        </radialGradient>
        <radialGradient id={`${prefix}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#bfd0ff" stopOpacity="0.28" />
          <stop offset="0.62" stopColor="#bfd0ff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#bfd0ff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${prefix}-clip`}>
          <circle cx="60" cy="60" r="50" />
        </clipPath>
      </defs>

      <circle cx="60" cy="60" r="59" fill={`url(#${prefix}-halo)`} />
      <g clipPath={`url(#${prefix}-clip)`}>
        <circle cx="60" cy="60" r="50" fill={`url(#${prefix}-lit)`} />
        {!simple && (
          <g fill="#6c7a9c" opacity="0.22">
            <circle cx="42" cy="38" r="10" />
            <circle cx="72" cy="46" r="7" />
            <circle cx="53" cy="73" r="13" />
            <circle cx="80" cy="80" r="6" />
            <circle cx="35" cy="82" r="5" />
            <circle cx="66" cy="24" r="4.5" />
            <circle cx="31" cy="58" r="3.5" />
            <circle cx="87" cy="58" r="3" />
          </g>
        )}
        <path
          d={shadowPath}
          fill={`url(#${prefix}-shade)`}
          transform={mirror ? 'matrix(-1 0 0 1 120 0)' : undefined}
        />
        {/* Soft highlight on the lit edge */}
        <circle cx="60" cy="60" r="49" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.5" />
      </g>
      <circle cx="60" cy="60" r="50" fill="none" stroke="#ffffff" strokeOpacity={rimOpacity} strokeWidth="1.2" />
    </svg>
  );
}
