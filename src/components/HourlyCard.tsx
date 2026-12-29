import { useMemo, useState, type ReactNode } from 'react';
import { useDragScroll } from '../hooks/useDragScroll';
import { buildHourlyColumns } from '../lib/transforms';
import { formatTemp, formatWindValue, windUnitLabel } from '../lib/units';
import { compassDirection, weatherKind, weatherLabel } from '../lib/weatherCodes';
import type { HourlyColumn, HourlyMode, UnitSettings, WeatherData } from '../types/weather';
import { Icon } from './icons';
import { WeatherIcon } from './WeatherIcon';

interface HourlyCardProps {
  data: WeatherData;
  settings: UnitSettings;
  onOpenConditions: () => void;
}

const TAB_ICON: Record<HourlyMode, 'cloud' | 'droplet' | 'wind'> = {
  conditions: 'cloud',
  precipitation: 'droplet',
  wind: 'wind',
};

export function HourlyCard({ data, settings, onOpenConditions }: HourlyCardProps) {
  const [mode, setMode] = useState<HourlyMode>('conditions');
  const scrollRef = useDragScroll<HTMLDivElement>();
  const columns = useMemo(
    () => buildHourlyColumns(data, settings.timeFormat),
    [data, settings.timeFormat],
  );

  const tempLabel = settings.temperature === 'f' ? '°F' : '°C';
  const meta: Record<HourlyMode, { title: string; subtitle: string }> = {
    conditions: { title: 'Conditions', subtitle: `Temperature (${tempLabel})` },
    precipitation: { title: 'Precipitation', subtitle: 'Chance of Precipitation' },
    wind: { title: 'Wind', subtitle: `Wind Speed (${windUnitLabel(settings.wind)})` },
  };
  const activeMeta = meta[mode];

  return (
    <section className="glass-card hourly-card" aria-label="Hourly forecast">
      <div className="hourly-card__head">
        <button
          type="button"
          className="hourly-card__title"
          onClick={onOpenConditions}
          aria-label="Open detailed conditions"
        >
          <span className="card-title">{activeMeta.title}</span>
          <span className="card-subtitle">{activeMeta.subtitle}</span>
        </button>
        <div className="hourly-tabs" role="group" aria-label="Hourly forecast type">
          {(['conditions', 'precipitation', 'wind'] as HourlyMode[]).map((tab) => (
            <button
              key={tab}
              type="button"
              className={mode === tab ? 'is-active' : ''}
              aria-pressed={mode === tab}
              aria-label={tab === 'conditions' ? 'Conditions' : tab === 'precipitation' ? 'Precipitation' : 'Wind'}
              title={tab === 'conditions' ? 'Conditions' : tab === 'precipitation' ? 'Precipitation' : 'Wind'}
              onClick={() => setMode(tab)}
            >
              <Icon name={TAB_ICON[tab]} size={18} strokeWidth={1.9} />
            </button>
          ))}
        </div>
      </div>
      <div className="hourly-card__scroll-wrap">
        <div
          className="hourly-scroll no-scrollbar"
          ref={scrollRef}
          role="list"
          aria-label={`${activeMeta.title}, next 24 hours`}
        >
          {columns.map((column) => (
            <HourlyColumnView
              key={column.key}
              column={column}
              mode={mode}
              settings={settings}
              onOpen={onOpenConditions}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

interface ColumnProps {
  column: HourlyColumn;
  mode: HourlyMode;
  settings: UnitSettings;
  onOpen: () => void;
}

function HourlyColumnView({ column, mode, settings, onOpen }: ColumnProps) {
  if (column.kind !== 'hour') {
    return (
      <button
        type="button"
        role="listitem"
        className="hour-col hour-col--event"
        onClick={onOpen}
        aria-label={`${column.eventLabel} at ${column.label}`}
      >
        <span className="hour-col__label">{column.label}</span>
        <span className="hour-col__icon">
          <Icon
            name={column.kind === 'sunrise' ? 'sunrise' : 'sunset'}
            size={29}
            strokeWidth={1.8}
            className="hour-col__event-icon"
          />
        </span>
        <span className="hour-col__value">{column.eventLabel}</span>
      </button>
    );
  }

  const weatherCode = column.weatherCode ?? 0;
  const isDay = column.isDay ?? true;
  const temperature = column.temperature ?? 0;
  const probability = Math.round(column.precipitationProbability ?? 0);
  const windSpeed = column.windSpeed ?? 0;
  const windDirection = column.windDirection ?? 0;

  let icon: ReactNode;
  let value: string;
  let ariaLabel: string;

  if (mode === 'conditions') {
    icon = <WeatherIcon kind={weatherKind(weatherCode, isDay)} size={31} />;
    value = formatTemp(temperature, settings.temperature);
    ariaLabel = `${column.label}: ${weatherLabel(weatherCode)}, ${value}`;
  } else if (mode === 'precipitation') {
    icon = <WeatherIcon kind={weatherKind(weatherCode, isDay)} size={31} />;
    value = `${probability}%`;
    ariaLabel = `${column.label}: ${probability}% chance of precipitation`;
  } else {
    icon = (
      <span className="hour-col__wind">
        <Icon
          name="arrowUp"
          size={17}
          strokeWidth={2.3}
          style={{ transform: `rotate(${windDirection + 180}deg)` }}
        />
      </span>
    );
    value = formatWindValue(windSpeed, settings.wind);
    ariaLabel = `${column.label}: wind ${value} ${windUnitLabel(settings.wind)} from ${compassDirection(windDirection)}`;
  }

  return (
    <button
      type="button"
      role="listitem"
      className={`hour-col${column.isNow ? ' is-now' : ''}`}
      onClick={onOpen}
      aria-label={ariaLabel}
    >
      <span className="hour-col__label">{column.label}</span>
      <span className="hour-col__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="hour-col__value">{value}</span>
    </button>
  );
}
