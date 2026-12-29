import { useId } from 'react';
import type { WeatherIconKind } from '../types/weather';

interface WeatherIconProps {
  kind: WeatherIconKind;
  size?: number;
  className?: string;
  title?: string;
}

const CLOUD_PATH =
  'M19 44C12.4 44 7 38.6 7 32c0-6.1 4.6-11.1 10.6-11.8C19.9 12.4 27 7 35.3 7 44.5 7 52 13.5 53.7 22.3 59 23.5 63 28.2 63 33.8 63 40.1 58 44 51.5 44Z';

function SunRays({ cx, cy, r, width = 3 }: { cx: number; cy: number; r: number; width?: number }) {
  return (
    <>
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index * Math.PI) / 4 - Math.PI / 2;
        const inner = r + Math.max(2.6, r * 0.26);
        const outer = inner + Math.max(3.2, r * 0.32);
        return (
          <line
            key={index}
            x1={cx + Math.cos(angle) * inner}
            y1={cy + Math.sin(angle) * inner}
            x2={cx + Math.cos(angle) * outer}
            y2={cy + Math.sin(angle) * outer}
            stroke="#ffd60a"
            strokeWidth={width}
            strokeLinecap="round"
          />
        );
      })}
    </>
  );
}

function Sparkle({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) {
  return (
    <path
      d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`}
      fill="#f6f8ff"
    />
  );
}

function Cloud({
  prefix,
  transform,
  dark = false,
  opacity = 1,
}: {
  prefix: string;
  transform?: string;
  dark?: boolean;
  opacity?: number;
}) {
  return (
    <g transform={transform} opacity={opacity}>
      <path d={CLOUD_PATH} fill={`url(#${prefix}-cloud${dark ? 'Dark' : ''})`} />
      <path
        d="M19 44C12.4 44 7 38.6 7 32c0-.4 0-.8.1-1.2 1.2 4.8 5.5 8.2 10.8 8.2h31.5c-.9 3-3.8 5-7.9 5Z"
        fill="#7f98b8"
        opacity={dark ? 0.32 : 0.24}
      />
    </g>
  );
}

function Drop({ x, y1, y2, prefix, width = 3.7 }: { x: number; y1: number; y2: number; prefix: string; width?: number }) {
  return (
    <line
      x1={x}
      y1={y1}
      x2={x - 2}
      y2={y2}
      stroke={`url(#${prefix}-rain)`}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}

function Snowflake({ x, y, prefix, r = 4 }: { x: number; y: number; prefix: string; r?: number }) {
  return (
    <g stroke={`url(#${prefix}-snow)`} strokeWidth="2.15" strokeLinecap="round">
      <line x1={x} y1={y - r} x2={x} y2={y + r} />
      <line x1={x - r * 0.87} y1={y - r * 0.5} x2={x + r * 0.87} y2={y + r * 0.5} />
      <line x1={x - r * 0.87} y1={y + r * 0.5} x2={x + r * 0.87} y2={y - r * 0.5} />
      <circle cx={x} cy={y} r="1.2" fill="#ffffff" stroke="none" />
    </g>
  );
}

function BigMoon({ prefix, transform, mask }: { prefix: string; transform?: string; mask?: boolean }) {
  return (
    <g transform={transform}>
      <circle cx="32" cy="32" r="27" fill={`url(#${prefix}-moonGlow)`} opacity="0.65" />
      <circle
        cx="32"
        cy="32"
        r="20"
        fill={`url(#${prefix}-moon)`}
        mask={mask === false ? undefined : `url(#${prefix}-moonMask)`}
      />
      <Sparkle x={47} y={12} r={3.1} />
      <Sparkle x={53.5} y={24} r={2.1} />
      <Sparkle x={39} y={8.3} r={1.7} />
      <circle cx="51" cy="37" r="1.15" fill="#f2f5ff" opacity="0.9" />
    </g>
  );
}

export function WeatherIcon({ kind, size = 32, className, title }: WeatherIconProps) {
  const prefix = useId().replace(/:/g, '');

  return (
    <svg
      className={className ? `weather-icon ${className}` : 'weather-icon'}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <radialGradient id={`${prefix}-sun`} cx="34%" cy="28%" r="78%">
          <stop offset="0" stopColor="#fff8b8" />
          <stop offset="0.45" stopColor="#ffd84a" />
          <stop offset="1" stopColor="#ff9f0a" />
        </radialGradient>
        <radialGradient id={`${prefix}-sunGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe36b" stopOpacity="0.46" />
          <stop offset="0.55" stopColor="#ffc83d" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffc83d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${prefix}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.58" stopColor="#eef5fd" />
          <stop offset="1" stopColor="#c6d8ec" />
        </linearGradient>
        <linearGradient id={`${prefix}-cloudDark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbe6f3" />
          <stop offset="0.55" stopColor="#aebfd6" />
          <stop offset="1" stopColor="#7b91af" />
        </linearGradient>
        <linearGradient id={`${prefix}-rain`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ade9ff" />
          <stop offset="1" stopColor="#2e9cff" />
        </linearGradient>
        <linearGradient id={`${prefix}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#a9dcff" />
        </linearGradient>
        <linearGradient id={`${prefix}-moon`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#e1e8fb" />
          <stop offset="1" stopColor="#bdc9ec" />
        </linearGradient>
        <radialGradient id={`${prefix}-moonGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#d2dcff" stopOpacity="0.42" />
          <stop offset="1" stopColor="#d2dcff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${prefix}-bolt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff08a" />
          <stop offset="1" stopColor="#ffb300" />
        </linearGradient>
        <mask id={`${prefix}-moonMask`} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <circle cx="32" cy="32" r="21" fill="#ffffff" />
          <circle cx="45" cy="22" r="18.5" fill="#000000" />
        </mask>
      </defs>

      {kind === 'clear-day' && (
        <>
          <circle cx="32" cy="32" r="28" fill={`url(#${prefix}-sunGlow)`} />
          <SunRays cx={32} cy={32} r={13} width={3.3} />
          <circle cx="32" cy="32" r="13" fill={`url(#${prefix}-sun)`} />
          <ellipse cx="27.5" cy="27" rx="4.5" ry="2.8" fill="#ffffff" opacity="0.26" transform="rotate(-28 27.5 27)" />
        </>
      )}

      {kind === 'clear-night' && <BigMoon prefix={prefix} />}

      {kind === 'partly-cloudy-day' && (
        <>
          <circle cx="23" cy="23" r="19" fill={`url(#${prefix}-sunGlow)`} />
          <SunRays cx={23} cy={23} r={9.4} width={2.8} />
          <circle cx="23" cy="23" r="9.4" fill={`url(#${prefix}-sun)`} />
          <Cloud prefix={prefix} transform="translate(1 4) scale(0.82)" />
        </>
      )}

      {kind === 'partly-cloudy-night' && (
        <>
          <BigMoon prefix={prefix} transform="translate(-10 -12) scale(0.84)" />
          <Cloud prefix={prefix} transform="translate(1 5) scale(0.82)" />
        </>
      )}

      {kind === 'cloudy' && (
        <>
          <Cloud prefix={prefix} transform="translate(9 -3) scale(0.7)" opacity={0.62} />
          <Cloud prefix={prefix} transform="translate(0 7) scale(0.87)" />
        </>
      )}

      {kind === 'fog' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 -2) scale(0.86)" opacity={0.92} />
          <g stroke="#eef5fd" strokeWidth="3" strokeLinecap="round" opacity="0.86">
            <line x1="12" y1="48" x2="50" y2="48" />
            <line x1="19" y1="53.5" x2="46" y2="53.5" opacity="0.72" />
            <line x1="13" y1="59" x2="39" y2="59" opacity="0.58" />
          </g>
        </>
      )}

      {kind === 'drizzle' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 0) scale(0.88)" />
          <g stroke={`url(#${prefix}-rain)`} strokeWidth="3" strokeLinecap="round">
            <line x1="24" y1="47" x2="23" y2="50.2" />
            <line x1="35" y1="47" x2="34" y2="50.2" />
            <line x1="46" y1="47" x2="45" y2="50.2" />
            <line x1="30" y1="54" x2="29" y2="57" opacity="0.85" />
            <line x1="41" y1="54" x2="40" y2="57" opacity="0.85" />
          </g>
        </>
      )}

      {kind === 'rain' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 0) scale(0.88)" />
          <Drop x={22} y1={47} y2={56} prefix={prefix} />
          <Drop x={34} y1={47} y2={58} prefix={prefix} />
          <Drop x={46} y1={47} y2={56} prefix={prefix} />
        </>
      )}

      {kind === 'heavy-rain' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 -2) scale(0.86)" dark />
          <Drop x={20} y1={44} y2={53} prefix={prefix} width={3.5} />
          <Drop x={29} y1={48} y2={58} prefix={prefix} width={3.5} />
          <Drop x={38} y1={44} y2={54} prefix={prefix} width={3.5} />
          <Drop x={47} y1={48} y2={58} prefix={prefix} width={3.5} />
          <Drop x={55} y1={44} y2={52} prefix={prefix} width={3.2} />
        </>
      )}

      {kind === 'sleet' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 -1) scale(0.87)" />
          <Drop x={24} y1={46} y2={55} prefix={prefix} />
          <Drop x={35} y1={48} y2={57} prefix={prefix} />
          <Snowflake x={47} y={51} prefix={prefix} r={4.2} />
        </>
      )}

      {kind === 'snow' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 0) scale(0.88)" />
          <Snowflake x={21} y={49} prefix={prefix} r={4} />
          <Snowflake x={34} y={54} prefix={prefix} r={4.2} />
          <Snowflake x={47} y={49} prefix={prefix} r={4} />
          <circle cx="28" cy="59" r="1.2" fill="#ffffff" opacity="0.8" />
          <circle cx="42" cy="60" r="1.1" fill="#ffffff" opacity="0.7" />
        </>
      )}

      {kind === 'thunderstorm' && (
        <>
          <Cloud prefix={prefix} transform="translate(1 -3) scale(0.86)" dark />
          <Drop x={20} y1={44} y2={52} prefix={prefix} width={3.2} />
          <Drop x={49} y1={44} y2={53} prefix={prefix} width={3.2} />
          <path
            d="M35.2 37 25 51.8h7.2L29.8 62 44.5 45.6h-8.3L39.8 37Z"
            fill={`url(#${prefix}-bolt)`}
            stroke="#ffd23f"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </>
      )}

    </svg>
  );
}
