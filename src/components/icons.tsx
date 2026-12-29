import type { CSSProperties, ReactNode } from 'react';

export type IconName =
  | 'search'
  | 'location'
  | 'list'
  | 'gear'
  | 'xmark'
  | 'plus'
  | 'minus'
  | 'map'
  | 'layers'
  | 'chevronDown'
  | 'chevronUp'
  | 'chevronLeft'
  | 'chevronRight'
  | 'play'
  | 'pause'
  | 'arrowUp'
  | 'arrowDown'
  | 'arrowUpRight'
  | 'thermometer'
  | 'droplet'
  | 'droplets'
  | 'wind'
  | 'sun'
  | 'sunrise'
  | 'sunset'
  | 'moon'
  | 'uv'
  | 'eye'
  | 'gauge'
  | 'umbrella'
  | 'cloud'
  | 'clouds'
  | 'aqi'
  | 'check'
  | 'refresh'
  | 'compass'
  | 'trash'
  | 'grip'
  | 'info'
  | 'alert'
  | 'ellipsis';

const AQI_DOTS: [number, number][] = [
  [12, 2.6], [17.4, 4.3], [20.7, 8.3], [21.3, 13.5], [18.6, 17.8],
  [14.5, 20.5], [9.4, 21.2], [5, 19.1], [2.2, 14.8], [1.8, 9.7],
  [4.4, 5.4], [9, 8], [14.8, 7.8], [16.1, 12.7], [12.4, 15.6],
  [7.4, 12.9], [12.7, 11.7],
];

const ICONS: Record<IconName, ReactNode> = {
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.3 4.3" />
    </>
  ),
  location: <path d="M20.4 3.6 3.7 10.7l6.9 2.7 2.7 6.9 7.1-16.7Z" fill="currentColor" stroke="none" />,
  list: (
    <>
      <circle cx="4.3" cy="6.2" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="4.3" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="4.3" cy="17.8" r="1.25" fill="currentColor" stroke="none" />
      <path d="M8.8 6.2H21M8.8 12H21M8.8 17.8H21" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.56-1.1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08A1.7 1.7 0 0 0 10.1 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5.87Z" />
    </>
  ),
  xmark: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  map: <path d="M9 4 3.5 6.2v13.6L9 17.6l6 2.1 5.5-2.1V4L15 6.1 9 4Zm0 0v13.6m6-11.5v13.5" />,
  layers: (
    <>
      <path d="M12 3.2 3 8l9 4.8L21 8l-9-4.8Z" />
      <path d="m3 12 9 4.8 9-4.8" />
      <path d="m3 16 9 4.8 9-4.8" opacity=".55" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronUp: <path d="m6 15 6-6 6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  play: <path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.5-6.8c.6-.4.6-1.3 0-1.7L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  arrowUp: <path d="M12 19V5m-5.5 5.5L12 5l5.5 5.5" />,
  arrowDown: <path d="M12 5v14m-5.5-5.5L12 19l5.5-5.5" />,
  arrowUpRight: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  thermometer: (
    <>
      <path d="M14 14.8V5.2a2 2 0 0 0-4 0v9.6a4.2 4.2 0 1 0 4 0Z" />
      <path d="M12 9v8" />
    </>
  ),
  droplet: <path d="M12 3.2c3.2 3.8 5.6 6.6 5.6 10a5.6 5.6 0 0 1-11.2 0c0-3.4 2.4-6.2 5.6-10Z" />,
  droplets: (
    <>
      <path d="M9.5 4.2c2.6 3.1 4.5 5.4 4.5 8.1a4.5 4.5 0 0 1-9 0c0-2.7 1.9-5 4.5-8.1Z" />
      <path d="M17.3 11.5c1.5 1.9 2.6 3.3 2.6 5a2.6 2.6 0 0 1-5.2 0" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8.2h10.4a2.8 2.8 0 1 0-2.7-3.6" />
      <path d="M3 12.2h15.2a2.7 2.7 0 1 1-2.6 3.4" />
      <path d="M3 16.2h6.6a2.4 2.4 0 1 1-2.3 3.1" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </>
  ),
  sunrise: (
    <>
      <path d="M3.5 19h17" />
      <path d="M7.4 19a4.6 4.6 0 0 1 9.2 0Z" fill="currentColor" stroke="none" />
      <path d="M4.8 11.6 6.4 13.2M19.2 11.6 17.6 13.2" />
      <path d="M12 7.6V3.2M9.9 5.3 12 3.2l2.1 2.1" />
    </>
  ),
  sunset: (
    <>
      <path d="M3.5 19h17" />
      <path d="M7.4 19a4.6 4.6 0 0 1 9.2 0Z" fill="currentColor" stroke="none" />
      <path d="M4.8 11.6 6.4 13.2M19.2 11.6 17.6 13.2" />
      <path d="M12 3.2v4.4M9.9 5.5 12 7.6l2.1-2.1" />
    </>
  ),
  moon: <path d="M20.2 14.7A8.7 8.7 0 0 1 9.3 3.8a8.7 8.7 0 1 0 10.9 10.9Z" />,
  uv: (
    <>
      <circle cx="8.2" cy="8" r="2.7" />
      <path d="M8.2 2.3v1.2M8.2 12.5v1.2M2.5 8h1.2M4.2 4l.9.9M12.2 4l-.9.9M2.5 11.2l.9-.9" />
      <circle cx="5.7" cy="17.3" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="9.6" cy="19.6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="14.1" cy="19.7" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="18" cy="17.6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="20.2" cy="14" r="1.15" fill="currentColor" stroke="none" />
    </>
  ),
  eye: (
    <>
      <path d="M2.4 12S6 5.6 12 5.6 21.6 12 21.6 12 18 18.4 12 18.4 2.4 12 2.4 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  gauge: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 13.6 16.2 9" />
      <circle cx="12" cy="13.8" r="1.3" fill="currentColor" stroke="none" />
      <path d="M6.2 16.6h.01M17.8 16.6h.01M5.2 12h.01M18.8 12h.01M7.6 7.4h.01M16.4 7.4h.01" />
    </>
  ),
  umbrella: (
    <>
      <path d="M12 3.2A9 9 0 0 1 21 12H3a9 9 0 0 1 9-8.8Z" />
      <path d="M12 12v5.8a2.1 2.1 0 0 0 4.2 0" />
      <path d="M12 3.2V12" />
    </>
  ),
  cloud: <path d="M17.4 19H7.1a4.6 4.6 0 0 1-.7-9.1A6.1 6.1 0 0 1 18.2 10.5 4.25 4.25 0 0 1 17.4 19Z" />,
  clouds: (
    <>
      <path d="M16.5 17.5H6.3a3.8 3.8 0 0 1-.6-7.55A5.2 5.2 0 0 1 15.9 9.2a4.2 4.2 0 0 1 .6 8.3Z" />
      <path d="M8.6 6.2a5.5 5.5 0 0 1 9.9 1.5A4.4 4.4 0 0 1 20 15.5" opacity=".55" />
    </>
  ),
  aqi: (
    <>
      {AQI_DOTS.map(([cx, cy], index) => (
        <circle key={index} cx={cx} cy={cy} r="1.12" fill="currentColor" stroke="none" />
      ))}
    </>
  ),
  check: <path d="m5 12.6 4.4 4.4L19 7.4" />,
  refresh: (
    <>
      <path d="M20 11.5a8 8 0 0 0-14.2-4.4L4 9" />
      <path d="M4 4.5V9h4.5" />
      <path d="M4 12.5a8 8 0 0 0 14.2 4.4L20 15" />
      <path d="M20 19.5V15h-4.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="m15.8 8.2-2 5.6-5.6 2 2-5.6 5.6-2Z" fill="currentColor" stroke="none" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9.5 7V4.5h5V7M6.3 7l.9 12.5h9.6L17.7 7" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  grip: (
    <>
      {[9, 15].flatMap((x) =>
        [6, 12, 18].map((y) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.25" fill="currentColor" stroke="none" />
        )),
      )}
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5.2M12 7.6v.1" />
    </>
  ),
  alert: (
    <>
      <path d="M10.3 4.3 2.7 17.5a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4.6M12 16.8v.1" />
    </>
  ),
  ellipsis: (
    <>
      <circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
};

export interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 20, strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg
      className={className ? `ui-icon ${className}` : 'ui-icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      {ICONS[name]}
    </svg>
  );
}
