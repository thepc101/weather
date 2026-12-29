import { useMemo, type CSSProperties } from 'react';
import type { ThemeName } from '../types/weather';

interface WeatherBackgroundProps {
  theme: ThemeName;
}

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20261229);

const STARS = Array.from({ length: 86 }, () => ({
  left: random() * 100,
  top: random() * 82,
  size: 0.9 + random() * 1.9,
  delay: -random() * 6,
  duration: 2.6 + random() * 4.4,
  opacity: 0.35 + random() * 0.65,
}));

const STREAKS = Array.from({ length: 64 }, () => ({
  left: random() * 114 - 7,
  delay: -random() * 1.5,
  duration: 0.55 + random() * 0.6,
  length: 20 + random() * 22,
  width: 1.2 + random() * 1.1,
  opacity: 0.42 + random() * 0.44,
}));

const FLAKES = Array.from({ length: 46 }, () => ({
  left: random() * 100,
  delay: -random() * 12,
  duration: 7 + random() * 7,
  size: 2.4 + random() * 3.6,
  drift: -36 + random() * 72,
  opacity: 0.45 + random() * 0.5,
}));

export function WeatherBackground({ theme }: WeatherBackgroundProps) {
  const isNight = theme.endsWith('-night');
  const isDrizzle = theme.startsWith('drizzle');
  const isRain =
    theme.startsWith('rain') || theme.startsWith('storm') || theme.startsWith('drizzle');
  const isSnow = theme.startsWith('snow');
  const isStorm = theme.startsWith('storm');
  const isFog = theme === 'fog';

  const streaks = useMemo(() => {
    if (isDrizzle) {
      return STREAKS.slice(0, 38).map((drop) => ({
        ...drop,
        length: drop.length * 0.52,
        width: drop.width * 0.9,
        duration: drop.duration * 1.18,
        opacity: Math.min(0.72, drop.opacity * 0.82),
      }));
    }
    if (isStorm) return STREAKS.map((drop) => ({ ...drop, length: drop.length * 1.25, duration: drop.duration * 0.82, opacity: Math.min(0.95, drop.opacity * 1.2) }));
    return STREAKS;
  }, [isDrizzle, isStorm]);

  return (
    <div className={`sky sky--${theme}`} aria-hidden="true">
      <div className="sky__base" key={theme} />
      <div className="sky__effects" key={`fx-${theme}`}>
        {theme === 'clear-day' && <div className="sky__sun" />}
        {theme === 'clear-night' && <div className="sky__moon-glow" />}
        {isNight && (
          <div className="sky__stars">
            {STARS.map((star, index) => (
              <span
                key={index}
                className="star"
                style={{
                  left: `${star.left}%`,
                  top: `${star.top}%`,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  opacity: star.opacity,
                  animationDelay: `${star.delay}s`,
                  animationDuration: `${star.duration}s`,
                }}
              />
            ))}
          </div>
        )}

        {isRain && (
          <div className="sky__rain">
            {streaks.map((drop, index) => (
              <span
                key={index}
                className="rain-drop"
                style={{
                  left: `${drop.left}%`,
                  height: `${drop.length}px`,
                  width: `${drop.width}px`,
                  opacity: drop.opacity,
                  animationDelay: `${drop.delay}s`,
                  animationDuration: `${drop.duration}s`,
                }}
              />
            ))}
          </div>
        )}

        {isSnow && (
          <div className="sky__snow">
            {FLAKES.map((flake, index) => (
              <span
                key={index}
                className="snow-flake"
                style={
                  {
                    left: `${flake.left}%`,
                    width: `${flake.size}px`,
                    height: `${flake.size}px`,
                    opacity: flake.opacity,
                    animationDelay: `${flake.delay}s`,
                    animationDuration: `${flake.duration}s`,
                    '--drift': `${flake.drift}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {isFog && (
          <div className="sky__fog">
            <span className="fog-band fog-band--one" />
            <span className="fog-band fog-band--two" />
            <span className="fog-band fog-band--three" />
          </div>
        )}

        {isStorm && <div className="sky__lightning" />}
        <div className="sky__vignette" />
      </div>
    </div>
  );
}
