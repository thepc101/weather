import { useId, useMemo, type ReactNode } from 'react';
import {
  AQI_BAR_GRADIENT,
  aqiMarkerPercent,
  FEELS_COLD_COLOR,
  FEELS_WARM_COLOR,
  UV_BAR_GRADIENT,
  uvMarkerPercent,
} from '../lib/colors';
import {
  cloudCoverInfo,
  feelsLikeSummary,
  precipitationOutlook,
  pressureTrend,
  visibilityInfo,
} from '../lib/metrics';
import { moonInfo } from '../lib/moon';
import { daylightProgress, formatTime } from '../lib/time';
import { airQualityOrNull, aqiCategory, formatAqiSummary } from '../lib/transforms';
import {
  formatPrecipValue,
  formatPressureValue,
  formatTemp,
  formatTempDelta,
  formatWindValue,
  precipUnitLabel,
  pressureUnitLabel,
  windUnitLabel,
} from '../lib/units';
import { uvInfo, uvSummary } from '../lib/uv';
import { compassDirection } from '../lib/weatherCodes';
import type { DetailKind, UnitSettings, WeatherData } from '../types/weather';
import { MoonDisk } from './MoonDisk';
import { Icon, type IconName } from './icons';

interface MetricCardsProps {
  data: WeatherData;
  settings: UnitSettings;
  onOpenDetail: (detail: DetailKind) => void;
}

interface MetricCardProps {
  detail: DetailKind;
  label: string;
  icon: IconName;
  onOpen: (detail: DetailKind) => void;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
}

function MetricCard({ detail, label, icon, onOpen, ariaLabel, className, children }: MetricCardProps) {
  return (
    <button
      type="button"
      className={`glass-card metric-card${className ? ` ${className}` : ''}`}
      onClick={() => onOpen(detail)}
      aria-label={ariaLabel}
    >
      <span className="label metric-card__label">
        <Icon name={icon} size={14} strokeWidth={1.9} />
        {label}
      </span>
      {children}
    </button>
  );
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const WIND_TICKS = Array.from({ length: 48 }, (_, index) => {
  const angle = index * 7.5;
  const major = index % 4 === 0;
  return { angle, major, inner: major ? 56.2 : 59.6 };
});

const PRESSURE_TICKS = Array.from({ length: 41 }, (_, index) => {
  const t = index / 40;
  const angle = ((140 + 260 * t) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    t,
    x1: 80 + cos * 45,
    y1: 58 + sin * 45,
    x2: 80 + cos * 51,
    y2: 58 + sin * 51,
  };
});

function quadPoint(t: number) {
  const mt = 1 - t;
  return {
    x: mt * mt * 8 + 2 * mt * t * 80 + t * t * 152,
    y: mt * mt * 44 + 2 * mt * t * -22 + t * t * 44,
  };
}

function quadPolyline(progress: number, segments = 28): string {
  const points: string[] = [];
  for (let index = 0; index <= segments; index++) {
    const point = quadPoint((progress * index) / segments);
    points.push(`${point.x.toFixed(1)},${point.y.toFixed(1)}`);
  }
  return points.join(' ');
}

function WindCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const { current } = data;
  const speedText = formatWindValue(current.windSpeed, settings.wind);
  const unit = windUnitLabel(settings.wind);
  const rotation = (current.windDirection + 180) % 360;
  const gusts = `${formatWindValue(current.windGusts, settings.wind)} ${unit} ${compassDirection(current.windDirection)}`;

  return (
    <MetricCard
      detail="wind"
      label="Wind"
      icon="wind"
      onOpen={onOpen}
      ariaLabel={`Wind ${speedText} ${unit} from ${compassDirection(current.windDirection)}. Gusts ${gusts}. Open details.`}
    >
      <div className="wind-ring" aria-hidden="true">
        <svg className="wind-ring__svg" viewBox="0 0 140 140">
          {WIND_TICKS.map((tick) => (
            <line
              key={tick.angle}
              x1="70"
              y1="6"
              x2="70"
              y2={tick.inner}
              transform={`rotate(${tick.angle} 70 70)`}
              stroke="#ffffff"
              strokeOpacity={tick.major ? 0.56 : 0.22}
              strokeWidth={tick.major ? 1.7 : 1}
              strokeLinecap="round"
            />
          ))}
          <g transform={`rotate(${rotation} 70 70)`}>
            <line x1="70" y1="44" x2="70" y2="31" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d="M63.2 37.2 70 28.4l6.8 8.8"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <text x="70" y="17" textAnchor="middle" dominantBaseline="central" className="wind-ring__cardinal">N</text>
          <text x="123" y="70" textAnchor="middle" dominantBaseline="central" className="wind-ring__cardinal">E</text>
          <text x="70" y="123" textAnchor="middle" dominantBaseline="central" className="wind-ring__cardinal">S</text>
          <text x="17" y="70" textAnchor="middle" dominantBaseline="central" className="wind-ring__cardinal">W</text>
        </svg>
        <div className="wind-ring__center">
          <span className="wind-ring__speed">{speedText}</span>
          <span className="wind-ring__unit">{unit}</span>
        </div>
      </div>
      <p className="metric-note metric-note--center metric-note--gusts">
        <span className="metric-note__muted">Gusts: </span>
        {gusts}
      </p>
    </MetricCard>
  );
}

function FeelsLikeCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const { current } = data;
  const unit = settings.temperature;
  const summary = feelsLikeSummary(
    current.temperature,
    current.apparentTemperature,
    current.windSpeed,
    current.humidity,
  );
  const cold = summary.diff < 0;
  const pillPos = clamp(0.5 + summary.diff / 38, 0.1, 0.9);
  const activeStart = Math.min(0.5, pillPos);
  const activeEnd = Math.max(0.5, pillPos);
  const delta = formatTempDelta(Math.abs(summary.diff), unit).replace('°', '');
  const pillColor = summary.isSimilar
    ? 'rgba(255,255,255,.88)'
    : cold
      ? FEELS_COLD_COLOR
      : FEELS_WARM_COLOR;

  return (
    <MetricCard
      detail="feelsLike"
      label="Feels Like"
      icon="thermometer"
      onOpen={onOpen}
      ariaLabel={`Feels like ${formatTemp(current.apparentTemperature, unit)}, actual ${formatTemp(current.temperature, unit)}. ${summary.note} Open details.`}
    >
      <span className="metric-big">{formatTemp(current.apparentTemperature, unit)}</span>
      <span className="metric-substrong">Actual: {formatTemp(current.temperature, unit)}</span>
      <span className="feels-bar" aria-hidden="true">
        <span className="feels-bar__track">
          {!summary.isSimilar && (
            <span
              className="feels-bar__active"
              style={{
                left: `${activeStart * 100}%`,
                width: `${(activeEnd - activeStart) * 100}%`,
                background: cold
                  ? 'linear-gradient(90deg, #3b9dff, #7bdcff)'
                  : 'linear-gradient(90deg, #ffb15c, #ff8a3d)',
              }}
            />
          )}
          <span className="feels-bar__actual" style={{ left: '50%' }} />
          <span
            className={`feels-bar__pill${summary.isSimilar ? ' is-neutral' : ''}`}
            style={{ left: `${pillPos * 100}%`, background: pillColor }}
          >
            {!summary.isSimilar && (
              <Icon name={cold ? 'arrowDown' : 'arrowUp'} size={11} strokeWidth={2.8} />
            )}
            {delta}°
          </span>
        </span>
      </span>
      <p className="metric-note">{summary.note}</p>
    </MetricCard>
  );
}

function AirQualityCard({ data, onOpen }: { data: WeatherData; onOpen: (d: DetailKind) => void }) {
  const aq = airQualityOrNull(data);
  if (!aq) {
    return (
      <MetricCard
        detail="airQuality"
        label="Air Quality"
        icon="aqi"
        onOpen={onOpen}
        className="metric-card--wide"
        ariaLabel="Air quality unavailable. Open details."
      >
        <span className="metric-big metric-big--muted">—</span>
        <span className="metric-level">Unavailable</span>
        <p className="metric-note">Air quality data isn’t available for this location right now.</p>
      </MetricCard>
    );
  }
  const aqi = Math.round(aq.aqi);
  const category = aqiCategory(aqi);
  return (
    <MetricCard
      detail="airQuality"
      label="Air Quality"
      icon="aqi"
      onOpen={onOpen}
      className="metric-card--wide"
      ariaLabel={`Air quality index ${aqi}, ${category.label}. Open details.`}
    >
      <div className="aq-card__row">
        <span className="metric-big">{aqi}</span>
        <span className="aq-card__category">{category.label}</span>
      </div>
      <span className="aq-scale" aria-hidden="true">
        <span className="aq-scale__bar" style={{ background: AQI_BAR_GRADIENT }} />
        <span className="aq-scale__marker" style={{ left: `${aqiMarkerPercent(aqi)}%` }} />
      </span>
      <p className="aq-card__summary">{formatAqiSummary(aqi, aq.yesterdayAqi)}</p>
    </MetricCard>
  );
}

function MoonCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const today = data.daily[0];
  const phase = today?.moonPhase ?? 0;
  const info = moonInfo(phase);
  const footer = today?.moonrise
    ? `Moonrise: ${formatTime(today.moonrise, settings.timeFormat)}`
    : `Illumination: ${Math.round(info.illumination)}%`;
  return (
    <MetricCard
      detail="moon"
      label={info.name}
      icon="moon"
      onOpen={onOpen}
      ariaLabel={`${info.name}, ${Math.round(info.illumination)}% illuminated. ${footer}. Open details.`}
    >
      <div className="moon-card__disk">
        <MoonDisk phase={phase} size={112} />
      </div>
      <p className="metric-note metric-note--center metric-note--footer">{footer}</p>
    </MetricCard>
  );
}

function SunriseCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const today = data.daily[0];
  const gradientId = useId().replace(/:/g, '');
  if (!today) return null;
  const progress = daylightProgress(data.current.time, today.sunrise, today.sunset);
  const showSun = data.current.isDay && progress > 0 && progress < 1;
  const point = quadPoint(progress);
  const sunrise = formatTime(today.sunrise, settings.timeFormat, true);
  const sunset = formatTime(today.sunset, settings.timeFormat, true);
  return (
    <MetricCard
      detail="sunrise"
      label="Sunrise"
      icon="sunrise"
      onOpen={onOpen}
      ariaLabel={`Sunrise at ${sunrise}, sunset at ${sunset}. Open details.`}
    >
      <span className="metric-big metric-big--compact">{sunrise}</span>
      <div className="sunrise-visual" aria-hidden="true">
        <svg className="sunrise-visual__svg" viewBox="0 0 160 60" preserveAspectRatio="none">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffd60a" />
              <stop offset="1" stopColor="#ff9f43" />
            </linearGradient>
          </defs>
          <line
            x1="2"
            y1="44"
            x2="158"
            y2="44"
            stroke="rgba(255,255,255,.4)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M8 44 Q80 -22 152 44"
            fill="none"
            stroke="rgba(255,255,255,.25)"
            strokeWidth="2.4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {showSun && (
            <polyline
              points={quadPolyline(progress)}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {showSun && (
          <span
            className="sunrise-visual__dot"
            style={{ left: `${(point.x / 160) * 100}%`, top: `${(point.y / 60) * 100}%` }}
          />
        )}
      </div>
      <p className="metric-note metric-note--center metric-note--footer">Sunset: {sunset}</p>
    </MetricCard>
  );
}

function UvCard({ data, onOpen }: { data: WeatherData; onOpen: (d: DetailKind) => void }) {
  const uv = data.current.uvIndex ?? data.daily[0]?.uvIndexMax ?? 0;
  const info = uvInfo(uv);
  const maxUv = data.daily[0]?.uvIndexMax ?? uv;
  const advice = uvSummary(uv, maxUv);
  const value = Math.round(uv);
  return (
    <MetricCard
      detail="uv"
      label="UV Index"
      icon="uv"
      onOpen={onOpen}
      ariaLabel={`UV index ${value}, ${info.label}. ${advice} Open details.`}
    >
      <span className="metric-big">{value}</span>
      <span className="metric-level">{info.label}</span>
      <span className="simple-scale" aria-hidden="true">
        <span className="simple-scale__bar" style={{ background: UV_BAR_GRADIENT }} />
        <span className="simple-scale__marker" style={{ left: `${uvMarkerPercent(uv)}%` }} />
      </span>
      <p className="metric-note">{advice}</p>
    </MetricCard>
  );
}

function CloudCoverCard({ data, onOpen }: { data: WeatherData; onOpen: (d: DetailKind) => void }) {
  const info = cloudCoverInfo(data.current.cloudCover);
  return (
    <MetricCard
      detail="cloudCover"
      label="Cloud Cover"
      icon="clouds"
      onOpen={onOpen}
      ariaLabel={`Cloud cover ${info.percent}%, ${info.label}. ${info.note} Open details.`}
    >
      <span className="metric-big">{info.percent}%</span>
      <span className="metric-level">{info.label}</span>
      <span className="simple-scale simple-scale--cloud" aria-hidden="true">
        <span className="simple-scale__bar" />
        <span className="simple-scale__fill" style={{ width: `${info.percent}%` }} />
        <span className="simple-scale__marker" style={{ left: `${clamp(info.percent, 1, 99)}%` }} />
      </span>
      <p className="metric-note">{info.note}</p>
    </MetricCard>
  );
}

function PrecipitationCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const outlook = precipitationOutlook(data, settings.precipitation);
  const value = formatPrecipValue(outlook.todaySum, settings.precipitation);
  const unit = precipUnitLabel(settings.precipitation);
  return (
    <MetricCard
      detail="precipitation"
      label="Precipitation"
      icon="umbrella"
      onOpen={onOpen}
      ariaLabel={`${value} ${unit} of precipitation today. ${outlook.note} Open details.`}
    >
      <span className="metric-measure">
        <span className="metric-big">{value}</span>
        <span className="metric-unit metric-unit--small">{unit}</span>
      </span>
      <span className="metric-substrong">Today</span>
      <p className="metric-note">{outlook.note}</p>
    </MetricCard>
  );
}

function VisibilityCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const info = visibilityInfo(data.current.visibility, settings.distance);
  return (
    <MetricCard
      detail="visibility"
      label="Visibility"
      icon="eye"
      onOpen={onOpen}
      ariaLabel={`Visibility ${info.value} ${info.unitLabel}. ${info.note} Open details.`}
    >
      <span className="metric-measure">
        <span className="metric-big">{info.value}</span>
        <span className="metric-unit">{info.unitLabel}</span>
      </span>
      <p className="metric-note">{info.note}</p>
    </MetricCard>
  );
}

function HumidityCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const humidity = Math.round(data.current.humidity);
  const dewPoint = data.current.dewPoint;
  const dewText = dewPoint !== null ? formatTemp(dewPoint, settings.temperature) : '—';
  return (
    <MetricCard
      detail="humidity"
      label="Humidity"
      icon="droplets"
      onOpen={onOpen}
      ariaLabel={`Humidity ${humidity}%. The dew point is ${dewText} right now. Open details.`}
    >
      <span className="metric-big">{humidity}%</span>
      <p className="metric-note">The dew point is {dewText} right now.</p>
    </MetricCard>
  );
}

function PressureCard({ data, settings, onOpen }: { data: WeatherData; settings: UnitSettings; onOpen: (d: DetailKind) => void }) {
  const value = formatPressureValue(data.current.pressureMsl, settings.pressure);
  const unit = pressureUnitLabel(settings.pressure);
  const trend = pressureTrend(data);
  const fraction = clamp((data.current.pressureMsl - 980) / 70, 0, 1);
  const trendIcon: IconName = trend.direction === 'rising' ? 'arrowUp' : trend.direction === 'falling' ? 'arrowDown' : 'minus';
  return (
    <MetricCard
      detail="pressure"
      label="Pressure"
      icon="gauge"
      onOpen={onOpen}
      ariaLabel={`Pressure ${value} ${unit}. ${trend.note} Open details.`}
    >
      <div className="pressure-gauge" aria-hidden="true">
        <svg className="pressure-gauge__svg" viewBox="0 0 160 100">
          {PRESSURE_TICKS.map((tick) => (
            <line
              key={tick.t}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke="#ffffff"
              strokeOpacity={tick.t <= fraction ? 0.94 : 0.24}
              strokeWidth={tick.t <= fraction ? 1.8 : 1.4}
              strokeLinecap="round"
            />
          ))}
        </svg>
        <div className="pressure-gauge__center">
          <Icon name={trendIcon} size={15} strokeWidth={2.4} className="pressure-gauge__trend" />
          <span className="pressure-gauge__value">{value}</span>
          <span className="pressure-gauge__unit">{unit}</span>
        </div>
        <span className="pressure-gauge__low">Low</span>
        <span className="pressure-gauge__high">High</span>
      </div>
    </MetricCard>
  );
}

export function MetricCards({ data, settings, onOpenDetail }: MetricCardsProps) {
  const cardData = useMemo(() => data, [data]);
  return (
    <div className="metric-grid">
      <FeelsLikeCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <WindCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <AirQualityCard data={cardData} onOpen={onOpenDetail} />
      <MoonCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <SunriseCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <UvCard data={cardData} onOpen={onOpenDetail} />
      <CloudCoverCard data={cardData} onOpen={onOpenDetail} />
      <PrecipitationCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <VisibilityCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <HumidityCard data={cardData} settings={settings} onOpen={onOpenDetail} />
      <PressureCard data={cardData} settings={settings} onOpen={onOpenDetail} />
    </div>
  );
}
