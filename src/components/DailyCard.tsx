import { useMemo, useState } from 'react';
import { temperatureColor } from '../lib/colors';
import { formatTime } from '../lib/time';
import { buildDailyRows } from '../lib/transforms';
import {
  formatPrecipValue,
  formatTemp,
  formatWindValue,
  precipUnitLabel,
  windUnitLabel,
} from '../lib/units';
import { compassDirection, weatherKind, weatherLabel } from '../lib/weatherCodes';
import type { UnitSettings, WeatherData } from '../types/weather';
import { Icon } from './icons';
import { WeatherIcon } from './WeatherIcon';

interface DailyCardProps {
  data: WeatherData;
  settings: UnitSettings;
}

export function DailyCard({ data, settings }: DailyCardProps) {
  const rows = useMemo(() => buildDailyRows(data), [data]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const unit = settings.temperature;

  return (
    <section className="glass-card daily-card" aria-label="10-day forecast">
      <div className="daily-card__head">
        <span className="label">
          <Icon name="list" size={13} />
          10-Day Forecast
        </span>
      </div>
      <ul className="daily-list">
        {rows.map((row) => {
          const expanded = expandedDate === row.date;
          const detailsId = `daily-details-${row.date}`;
          const chance = Math.round(row.precipitationProbability);
          return (
            <li key={row.date} className={`daily-row-wrap${expanded ? ' is-expanded' : ''}`}>
              <button
                type="button"
                className="daily-row"
                onClick={() => setExpandedDate(expanded ? null : row.date)}
                aria-expanded={expanded}
                aria-controls={detailsId}
                aria-label={`${row.dayLabel}, ${weatherLabel(row.weatherCode)}, low ${formatTemp(row.low, unit)}, high ${formatTemp(row.high, unit)}, ${chance}% chance of precipitation`}
              >
                <span className="daily-row__day">{row.dayLabel}</span>
                <span className="daily-row__icon-col">
                  <WeatherIcon kind={weatherKind(row.weatherCode, true)} size={28} />
                  {chance >= 15 && <span className="daily-row__precip">{chance}%</span>}
                </span>
                <span className="daily-row__low">{formatTemp(row.low, unit)}</span>
                <span className="daily-row__range" aria-hidden="true">
                  <span className="range-track">
                    <span
                      className="range-fill"
                      style={{
                        left: `${row.rangeStart * 100}%`,
                        width: `${Math.max(2, (row.rangeEnd - row.rangeStart) * 100)}%`,
                        background: `linear-gradient(90deg, ${temperatureColor(row.low)}, ${temperatureColor(row.high)})`,
                      }}
                    />
                  </span>
                  {row.currentPosition !== null && (
                    <span
                      className="range-now"
                      style={{ left: `${Math.max(1.5, Math.min(98.5, row.currentPosition * 100))}%` }}
                    />
                  )}
                </span>
                <span className="daily-row__high">{formatTemp(row.high, unit)}</span>
              </button>
              {expanded && (
                <div className="daily-details" id={detailsId}>
                  <div className="daily-details__grid">
                    <div className="daily-detail">
                      <span className="daily-detail__label">Condition</span>
                      <span className="daily-detail__value">{weatherLabel(row.weatherCode)}</span>
                    </div>
                    <div className="daily-detail">
                      <span className="daily-detail__label">Chance of Precipitation</span>
                      <span className="daily-detail__value">{chance}%</span>
                    </div>
                    <div className="daily-detail">
                      <span className="daily-detail__label">Precipitation</span>
                      <span className="daily-detail__value">
                        {formatPrecipValue(row.precipitationSum, settings.precipitation)}{' '}
                        {precipUnitLabel(settings.precipitation)}
                      </span>
                    </div>
                    <div className="daily-detail">
                      <span className="daily-detail__label">Wind</span>
                      <span className="daily-detail__value">
                        {formatWindValue(row.windSpeedMax, settings.wind)} {windUnitLabel(settings.wind)}{' '}
                        {compassDirection(row.windDirectionDominant)}
                      </span>
                    </div>
                    <div className="daily-detail">
                      <span className="daily-detail__label">UV Index</span>
                      <span className="daily-detail__value">{Math.round(row.uvIndexMax)}</span>
                    </div>
                    <div className="daily-detail">
                      <span className="daily-detail__label">Sunrise</span>
                      <span className="daily-detail__value">{formatTime(row.sunrise, settings.timeFormat)}</span>
                    </div>
                    <div className="daily-detail">
                      <span className="daily-detail__label">Sunset</span>
                      <span className="daily-detail__value">{formatTime(row.sunset, settings.timeFormat)}</span>
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
