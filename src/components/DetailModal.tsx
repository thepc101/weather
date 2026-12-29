import { useState, type ReactNode } from 'react';
import { interpolateHex, UV_BAR_GRADIENT, uvMarkerPercent, AQI_BAR_GRADIENT, aqiMarkerPercent } from '../lib/colors';
import {
  cloudCoverInfo,
  feelsLikeSummary,
  precipitationOutlook,
  pressureTrend,
  visibilityInfo,
} from '../lib/metrics';
import { moonInfo } from '../lib/moon';
import {
  dayOfMonth,
  daylightMinutes,
  daylightProgress,
  formatDuration,
  formatFullDate,
  formatHour,
  formatTime,
  formatWeekday,
  formatShortDate,
} from '../lib/time';
import {
  airQualityOrNull,
  aqiCategory,
  buildDailyRows,
  findCurrentHourlyIndex,
  formatAqiSummary,
} from '../lib/transforms';
import {
  convertTemp,
  formatDistanceValue,
  formatPrecipValue,
  formatPressureValue,
  formatTemp,
  formatWindValue,
  precipUnitLabel,
  pressureUnitLabel,
  toDisplayDistance,
  windUnitLabel,
} from '../lib/units';
import { uvInfo, uvSummary } from '../lib/uv';
import { compassDirection, compassWords, weatherKind } from '../lib/weatherCodes';
import type {
  ChartSeries,
} from './LineChart';
import { GlassSurface } from './GlassSurface';
import { LineChart } from './LineChart';
import { MoonDisk } from './MoonDisk';
import { Modal } from './Modal';
import { WeatherIcon } from './WeatherIcon';
import { Icon, type IconName } from './icons';
import type {
  DetailKind,
  DistanceUnit,
  HourlyPoint,
  MapLayer,
  PressureUnit,
  TimeFormat,
  UnitSettings,
  WeatherData,
} from '../types/weather';

export interface DetailModalProps {
  data: WeatherData;
  settings: UnitSettings;
  kind: DetailKind;
  onClose: () => void;
  onOpenMap: (layer?: MapLayer) => void;
}

const META: Record<DetailKind, { title: string; icon: IconName }> = {
  conditions: { title: 'Conditions', icon: 'cloud' },
  airQuality: { title: 'Air Quality', icon: 'aqi' },
  feelsLike: { title: 'Feels Like', icon: 'thermometer' },
  wind: { title: 'Wind', icon: 'wind' },
  uv: { title: 'UV Index', icon: 'uv' },
  moon: { title: 'Moon', icon: 'moon' },
  sunrise: { title: 'Sunrise', icon: 'sunrise' },
  cloudCover: { title: 'Cloud Cover', icon: 'clouds' },
  precipitation: { title: 'Precipitation', icon: 'umbrella' },
  visibility: { title: 'Visibility', icon: 'eye' },
  humidity: { title: 'Humidity', icon: 'droplets' },
  pressure: { title: 'Pressure', icon: 'gauge' },
};

function next24Hours(data: WeatherData): HourlyPoint[] {
  const start = findCurrentHourlyIndex(data);
  return data.hourly.slice(start, start + 24);
}

function hourTicks(hours: HourlyPoint[], timeFormat: TimeFormat) {
  return [0, 6, 12, 18]
    .filter((index) => index < hours.length)
    .map((index) => ({ index, label: formatHour(hours[index].time, timeFormat) }));
}

function hourLabels(hours: HourlyPoint[], timeFormat: TimeFormat): string[] {
  return hours.map((hour) => formatTime(hour.time, timeFormat));
}

function displayPressure(hpa: number, unit: PressureUnit): number {
  if (unit === 'inhg') return hpa * 0.0295299830714;
  if (unit === 'mmhg') return hpa * 0.750061683;
  return hpa;
}

function fromDisplayPressure(value: number, unit: PressureUnit): number {
  if (unit === 'inhg') return value / 0.0295299830714;
  if (unit === 'mmhg') return value / 0.750061683;
  return value;
}

function pressureTick(value: number, unit: PressureUnit): string {
  if (unit === 'inhg') return value.toFixed(2);
  return String(Math.round(value));
}

function valueOrDash(value: string | null | undefined): string {
  return value && value.length > 0 ? value : '—';
}

/* ------------------------------------------------------------------ */
/* Conditions                                                          */
/* ------------------------------------------------------------------ */

function ConditionsDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const [dayIndex, setDayIndex] = useState(0);
  const [tempMode, setTempMode] = useState<'actual' | 'feels'>('actual');
  const { daily, current } = data;
  const safeIndex = Math.min(dayIndex, Math.max(0, daily.length - 1));
  const selectedDay = daily[safeIndex];
  const unit = settings.temperature;
  const timeFormat = settings.timeFormat;
  const currentDate = current.time.slice(0, 10);

  if (!selectedDay) {
    return <DetailEmpty icon="cloud" title="No forecast data" message="The 10-day forecast is unavailable right now." />;
  }

  const hours = data.hourly.filter((hour) => hour.time.slice(0, 10) === selectedDay.date);
  const labels = hourLabels(hours, timeFormat);
  const ticks = hourTicks(hours, timeFormat);
  const actualValues = hours.map((hour) => convertTemp(hour.temperature, unit));
  const feelsValues = hours.map((hour) => convertTemp(hour.apparentTemperature, unit));
  const activeValues = tempMode === 'actual' ? actualValues : feelsValues;

  const chartSeries: ChartSeries[] =
    tempMode === 'actual'
      ? [{ id: 'actual', label: 'Actual', color: '#5ac8fa', values: actualValues, fill: true }]
      : [
          { id: 'feels', label: 'Feels Like', color: '#ffb340', values: feelsValues, fill: true },
          {
            id: 'actual',
            label: 'Actual',
            color: 'rgba(255,255,255,.42)',
            values: actualValues,
            dashed: true,
          },
        ];

  const annotations: { index: number; label: string }[] = [];
  if (activeValues.length > 0) {
    let highIndex = 0;
    let lowIndex = 0;
    activeValues.forEach((value, index) => {
      if (value > activeValues[highIndex]) highIndex = index;
      if (value < activeValues[lowIndex]) lowIndex = index;
    });
    if (highIndex === lowIndex) {
      annotations.push({ index: highIndex, label: 'H/L' });
    } else {
      annotations.push({ index: highIndex, label: 'H' }, { index: lowIndex, label: 'L' });
    }
  }

  const isToday = selectedDay.date === currentDate;
  const currentHourKey = current.time.slice(0, 13);
  const highlightIndex = isToday
    ? Math.max(0, hours.findIndex((hour) => hour.time.slice(0, 13) === currentHourKey))
    : null;
  const displayTemp = isToday ? current.temperature : selectedDay.tempMax;
  const displayKind = isToday
    ? weatherKind(current.weatherCode, current.isDay)
    : weatherKind(selectedDay.weatherCode, true);

  const iconIndices = hours.length
    ? [0, 3, 6, 9, 12, 15, 18, 21].filter((index) => index < hours.length)
    : [];

  const precipValues = hours.map((hour) => hour.precipitationProbability);
  const chanceLabel = isToday
    ? `Today's chance: ${Math.round(selectedDay.precipitationProbabilityMax)}%`
    : `${formatWeekday(selectedDay.date, 'long')}'s chance: ${Math.round(selectedDay.precipitationProbabilityMax)}%`;

  return (
    <>
      <div className="day-strip no-scrollbar" role="tablist" aria-label="Forecast day">
        {daily.map((day, index) => (
          <button
            key={day.date}
            type="button"
            role="tab"
            aria-selected={index === safeIndex}
            className={`day-strip__day${index === safeIndex ? ' is-active' : ''}`}
            onClick={() => setDayIndex(index)}
            aria-label={formatFullDate(day.date)}
          >
            <span className="day-strip__weekday">{formatWeekday(day.date).slice(0, 1)}</span>
            <span className="day-strip__num">{dayOfMonth(day.date)}</span>
          </button>
        ))}
      </div>
      <p className="detail-date">{formatFullDate(selectedDay.date)}</p>

      <div className="detail-conditions-hero">
        <span className="detail-big">{formatTemp(displayTemp, unit)}</span>
        <WeatherIcon kind={displayKind} size={42} />
        <div className="detail-conditions-hero__meta">
          <span className="detail-hilo">
            H:{formatTemp(selectedDay.tempMax, unit)} L:{formatTemp(selectedDay.tempMin, unit)}
          </span>
          {isToday && (
            <span className="detail-sub">
              Now · {formatTime(current.time, timeFormat)}
            </span>
          )}
        </div>
      </div>

      {iconIndices.length > 0 && (
        <div className="detail-icon-strip" aria-hidden="true">
          {iconIndices.map((index) => (
            <span key={index}>
              <WeatherIcon kind={weatherKind(hours[index].weatherCode, hours[index].isDay)} size={23} />
            </span>
          ))}
        </div>
      )}

      <div className="detail-chart-wrap">
        <LineChart
          series={chartSeries}
          labels={labels}
          xTicks={ticks}
          height={230}
          yTickCount={4}
          formatY={(value) => `${Math.round(value)}°`}
          formatValue={(value) => `${Math.round(value)}°`}
          highlightIndex={highlightIndex !== null && highlightIndex >= 0 ? highlightIndex : null}
          annotations={annotations}
          ariaLabel={`${tempMode === 'actual' ? 'Actual' : 'Feels like'} temperature for ${formatFullDate(selectedDay.date)}`}
        />
      </div>

      <div className="detail-segmented-wrap">
        <div className="segmented" role="group" aria-label="Temperature type">
          <button
            type="button"
            aria-pressed={tempMode === 'actual'}
            onClick={() => setTempMode('actual')}
          >
            Actual
          </button>
          <button
            type="button"
            aria-pressed={tempMode === 'feels'}
            onClick={() => setTempMode('feels')}
          >
            Feels Like
          </button>
        </div>
        <p className="detail-segmented-note">
          {tempMode === 'actual'
            ? 'The actual air temperature.'
            : 'The perceived temperature, factoring in humidity, wind and sunshine.'}
        </p>
      </div>

      <div className="detail-divider" />

      <section className="detail-section">
        <h3 className="detail-section-title">Chance of Precipitation</h3>
        <p className="detail-section-sub">{chanceLabel}</p>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              {
                id: 'chance',
                label: 'Chance',
                color: '#5ac8fa',
                values: precipValues,
                fill: true,
              },
            ]}
            labels={labels}
            xTicks={ticks}
            height={170}
            yTickCount={4}
            domain={[0, 100]}
            formatY={(value) => `${Math.round(value)}%`}
            formatValue={(value) => `${Math.round(value)}%`}
            highlightIndex={highlightIndex !== null && highlightIndex >= 0 ? highlightIndex : null}
            ariaLabel={`Chance of precipitation for ${formatFullDate(selectedDay.date)}`}
          />
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Feels Like                                                          */
/* ------------------------------------------------------------------ */

function FeelsLikeDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const unit = settings.temperature;
  const hours = next24Hours(data);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const actual = hours.map((hour) => convertTemp(hour.temperature, unit));
  const feels = hours.map((hour) => convertTemp(hour.apparentTemperature, unit));
  const summary = feelsLikeSummary(
    data.current.temperature,
    data.current.apparentTemperature,
    data.current.windSpeed,
    data.current.humidity,
  );
  const feelsCelsius = hours.map((hour) => hour.apparentTemperature);
  const minFeels = feelsCelsius.length > 0 ? Math.min(...feelsCelsius) : data.current.apparentTemperature;
  const maxFeels = feelsCelsius.length > 0 ? Math.max(...feelsCelsius) : data.current.apparentTemperature;
  const deltaDisplay = Math.abs(summary.diff) * (unit === 'f' ? 9 / 5 : 1);
  const deltaLabel = `${deltaDisplay.toFixed(1).replace(/\.0$/, '')}°`;

  return (
    <>
      <div className="detail-hero">
        <div>
          <span className="detail-big">{formatTemp(data.current.apparentTemperature, unit)}</span>
          <p className="detail-sub">Actual: {formatTemp(data.current.temperature, unit)}</p>
        </div>
        <span className={`detail-delta-pill${summary.isSimilar ? ' is-neutral' : summary.diff < 0 ? ' is-cold' : ' is-warm'}`}>
          {!summary.isSimilar && (
            <Icon name={summary.diff < 0 ? 'arrowDown' : 'arrowUp'} size={13} strokeWidth={2.6} />
          )}
          {deltaLabel} difference
        </span>
      </div>
      <p className="detail-callout">{summary.note}</p>

      <section className="detail-section">
        <div className="detail-legend">
          <span className="detail-legend__item">
            <span className="detail-legend__dot" style={{ background: '#ffb340' }} /> Feels Like
          </span>
          <span className="detail-legend__item">
            <span className="detail-legend__dot" style={{ background: 'rgba(255,255,255,.45)' }} /> Actual
          </span>
        </div>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'feels', label: 'Feels Like', color: '#ffb340', values: feels, fill: true },
              {
                id: 'actual',
                label: 'Actual',
                color: 'rgba(255,255,255,.42)',
                values: actual,
                dashed: true,
              },
            ]}
            labels={labels}
            xTicks={ticks}
            height={220}
            yTickCount={4}
            formatY={(value) => `${Math.round(value)}°`}
            formatValue={(value) => `${Math.round(value)}°`}
            highlightIndex={0}
            ariaLabel="Feels like and actual temperature over the next 24 hours"
          />
        </div>
      </section>

      <p className="detail-callout detail-callout--soft">
        Over the next 24 hours, it will feel like {formatTemp(minFeels, unit)} to {formatTemp(maxFeels, unit)}.
        The perceived temperature accounts for humidity, wind and sunshine.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Wind                                                                */
/* ------------------------------------------------------------------ */

function WindDetail({ data, settings, onOpenMap }: DetailBodyProps) {
  const hours = next24Hours(data);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const unit = settings.wind;
  const unitLabel = windUnitLabel(unit);
  const speedValues = hours.map((hour) => Number(formatWindNumber(hour.windSpeed, unit)));
  const gustValues = hours.map((hour) => Number(formatWindNumber(hour.windGusts, unit)));
  const maxValue = Math.max(1, ...speedValues, ...gustValues);
  const domainMax = unit === 'ms' ? Math.ceil(maxValue * 1.2 + 1) : Math.ceil((maxValue * 1.25) / 5) * 5 || 10;

  const todayDate = data.current.time.slice(0, 10);
  const todayHours = data.hourly.filter((hour) => hour.time.slice(0, 10) === todayDate);
  const sourceHours = todayHours.length > 0 ? todayHours : hours;
  const speeds = sourceHours.map((hour) => hour.windSpeed);
  const minSpeed = speeds.length ? formatWindValue(Math.min(...speeds), unit) : '0';
  const maxSpeed = speeds.length ? formatWindValue(Math.max(...speeds), unit) : '0';
  const maxGust = sourceHours.length
    ? formatWindValue(Math.max(...sourceHours.map((hour) => hour.windGusts)), unit)
    : '0';
  const currentSpeed = formatWindValue(data.current.windSpeed, unit);
  const currentGust = formatWindValue(data.current.windGusts, unit);

  return (
    <>
      <div className="detail-hero">
        <div className="detail-hero-line">
          <span className="detail-big">{currentSpeed}</span>
          <span className="detail-big-unit">
            {unitLabel} {compassDirection(data.current.windDirection)}
          </span>
        </div>
        <span className="detail-delta-pill is-neutral">Gusts {currentGust} {unitLabel}</span>
      </div>

      <div className="detail-legend detail-legend--section">
        <span className="detail-legend__item">
          <span className="detail-legend__dot" style={{ background: '#5ac8fa' }} /> Wind
        </span>
        <span className="detail-legend__item">
          <span className="detail-legend__dot" style={{ background: '#32d583' }} /> Gusts
        </span>
      </div>

      <div className="detail-chart-wrap">
        <LineChart
          series={[
            { id: 'wind', label: 'Wind', color: '#5ac8fa', values: speedValues, fill: true },
            { id: 'gusts', label: 'Gusts', color: '#32d583', values: gustValues },
          ]}
          labels={labels}
          xTicks={ticks}
          height={230}
          yTickCount={4}
          domain={[0, domainMax]}
          formatY={(value) => String(Math.round(value))}
          formatValue={(value) => `${value.toFixed(unit === 'ms' ? 1 : 0)} ${unitLabel}`}
          highlightIndex={0}
          ariaLabel={`Wind speed and gusts in ${unitLabel} over the next 24 hours`}
        />
      </div>

      <h3 className="detail-section-title detail-section-title--spaced">Daily Summary</h3>
      <p className="detail-callout">
        Wind is currently {currentSpeed} {unitLabel} from the {compassWords(data.current.windDirection)}. Today,
        wind speeds are {minSpeed} to {maxSpeed} {unitLabel}, with gusts up to {maxGust} {unitLabel}.
      </p>

      <div className="detail-action-row">
        <button type="button" className="detail-action-button" onClick={() => onOpenMap('wind')}>
          <Icon name="wind" size={16} />
          View Wind Map
        </button>
      </div>
    </>
  );
}

function formatWindNumber(kmh: number, unit: UnitSettings['wind']): string {
  // Display-unit numeric string without thousands separators or signs.
  return formatWindValue(kmh, unit);
}

/* ------------------------------------------------------------------ */
/* Air Quality                                                         */
/* ------------------------------------------------------------------ */

interface PollutantRow {
  key: string;
  name: string;
  full: string;
  value: number;
  max: number;
  digits: number;
}

function AirQualityDetail({ data, onOpenMap }: DetailBodyProps) {
  const aq = airQualityOrNull(data);
  if (!aq) {
    return (
      <>
        <DetailEmpty
          icon="aqi"
          title="Air quality is unavailable"
          message="Air quality data isn’t available for this location right now. Try again later or explore the air quality map."
        />
        <div className="detail-action-row detail-action-row--center">
          <button type="button" className="detail-action-button" onClick={() => onOpenMap('airQuality')}>
            <Icon name="map" size={16} />
            Open Air Quality Map
          </button>
        </div>
      </>
    );
  }

  const aqi = Math.round(aq.aqi);
  const category = aqiCategory(aqi);
  const pollutants: PollutantRow[] = [
    { key: 'pm2_5', name: 'PM2.5', full: 'Fine Particulate Matter', value: aq.pm2_5, max: 100, digits: 1 },
    { key: 'pm10', name: 'PM10', full: 'Coarse Particulate Matter', value: aq.pm10, max: 200, digits: 1 },
    { key: 'ozone', name: 'O₃', full: 'Ozone', value: aq.ozone, max: 200, digits: 0 },
    { key: 'no2', name: 'NO₂', full: 'Nitrogen Dioxide', value: aq.nitrogenDioxide, max: 200, digits: 1 },
    { key: 'so2', name: 'SO₂', full: 'Sulfur Dioxide', value: aq.sulphurDioxide, max: 350, digits: 1 },
    { key: 'co', name: 'CO', full: 'Carbon Monoxide', value: aq.carbonMonoxide, max: 4000, digits: 0 },
  ];

  return (
    <>
      <div className="detail-aq-hero">
        <span className="detail-big detail-big--xl">{aqi}</span>
        <div>
          <span className="detail-level">{category.label}</span>
          <p className="detail-sub">Scale: United States (AQI)</p>
        </div>
      </div>

      <span className="detail-scale" aria-hidden="true">
        <span className="detail-scale__bar" style={{ background: AQI_BAR_GRADIENT }} />
        <span className="detail-scale__marker" style={{ left: `${aqiMarkerPercent(aqi)}%` }} />
      </span>

      <p className="detail-callout">{formatAqiSummary(aqi, aq.yesterdayAqi)}</p>

      <div className="detail-callout detail-callout--soft detail-callout--row detail-callout--top-gap">
        <Icon name="info" size={18} />
        <span>{category.advice}</span>
      </div>

      <section className="detail-section">
        <h3 className="detail-section-title">Pollutants</h3>
        <p className="detail-section-sub">Current ground-level concentrations</p>
        <div className="pollutant-list">
          {pollutants.map((pollutant) => {
            const ratio = Math.min(1, Math.max(0, pollutant.value / pollutant.max));
            const color = interpolateHex(
              '#30d158',
              '#ff453a',
              Math.min(1, Math.max(0, (ratio - 0.35) / 0.65)),
            );
            return (
              <div key={pollutant.key} className="pollutant-row">
                <div className="pollutant-row__head">
                  <span className="pollutant-row__name">
                    {pollutant.name}
                    <span className="pollutant-row__full">{pollutant.full}</span>
                  </span>
                  <span className="pollutant-row__value">
                    {pollutant.value.toFixed(pollutant.digits)}
                    <span> µg/m³</span>
                  </span>
                </div>
                <span className="pollutant-row__track" aria-hidden="true">
                  <span
                    className="pollutant-row__fill"
                    style={{ width: `${Math.max(3, ratio * 100)}%`, background: color }}
                  />
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="detail-action-row">
        <button type="button" className="detail-action-button" onClick={() => onOpenMap('airQuality')}>
          <Icon name="map" size={16} />
          View Air Quality Map
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* UV Index                                                            */
/* ------------------------------------------------------------------ */

function UvDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const hours = next24Hours(data);
  const values = hours.map((hour) => hour.uvIndex);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const currentUv = data.current.uvIndex ?? data.daily[0]?.uvIndexMax ?? 0;
  const info = uvInfo(currentUv);
  const maxUv = data.daily[0]?.uvIndexMax ?? currentUv;
  let peakIndex = 0;
  values.forEach((value, index) => {
    if (value > values[peakIndex]) peakIndex = index;
  });
  const peak = values[peakIndex] ?? currentUv;
  const peakHour = hours[peakIndex];

  return (
    <>
      <div className="detail-hero">
        <div>
          <span className="detail-big">{Math.round(currentUv)}</span>
          <span className="detail-level">{info.label}</span>
          <p className="detail-sub">{uvSummary(currentUv, maxUv)}</p>
        </div>
      </div>

      <span className="detail-scale" aria-hidden="true">
        <span className="detail-scale__bar" style={{ background: UV_BAR_GRADIENT }} />
        <span className="detail-scale__marker" style={{ left: `${uvMarkerPercent(currentUv)}%` }} />
      </span>

      <section className="detail-section">
        <h3 className="detail-section-title">Next 24 Hours</h3>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'uv', label: 'UV Index', color: '#ffd60a', values, fill: true },
            ]}
            labels={labels}
            xTicks={ticks}
            height={210}
            yTickCount={4}
            domain={[0, 12]}
            formatY={(value) => String(Math.round(value))}
            formatValue={(value) => value.toFixed(1)}
            highlightIndex={0}
            annotations={
              peakHour && peak > currentUv
                ? [{ index: peakIndex, label: 'Peak' }]
                : []
            }
            ariaLabel="UV index over the next 24 hours"
          />
        </div>
      </section>

      <p className="detail-callout detail-callout--soft">
        {peak > 0
          ? `UV index will peak at ${Math.round(peak)} around ${formatTime(peakHour.time, settings.timeFormat)}. ${uvInfo(peak).advice}`
          : 'UV index will stay at zero. No sun protection is needed while the sun is down.'}
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Moon                                                                */
/* ------------------------------------------------------------------ */

function MoonDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const today = data.daily[0];
  if (!today) return <DetailEmpty icon="moon" title="Moon data unavailable" />;
  const info = moonInfo(today.moonPhase);
  const fullMoon = data.daily.reduce(
    (best, day) =>
      Math.abs(day.moonPhase - 0.5) < Math.abs(best.moonPhase - 0.5) ? day : best,
    today,
  );

  return (
    <>
      <div className="detail-moon-hero">
        <MoonDisk phase={today.moonPhase} size={142} />
        <div className="detail-moon-hero__copy">
          <h3 className="detail-moon-name">{info.name}</h3>
          <p className="detail-sub">{Math.round(info.illumination)}% illuminated</p>
          <div className="detail-stat-stack">
            <div>
              <span className="detail-stat__label">Moonrise</span>
              <span className="detail-stat__value detail-stat__value--sm">
                {valueOrDash(today.moonrise ? formatTime(today.moonrise, settings.timeFormat) : null)}
              </span>
            </div>
            <div>
              <span className="detail-stat__label">Moonset</span>
              <span className="detail-stat__value detail-stat__value--sm">
                {valueOrDash(today.moonset ? formatTime(today.moonset, settings.timeFormat) : null)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-two-col detail-two-col--top">
        <div className="detail-stat">
          <span className="detail-stat__label">Illumination</span>
          <span className="detail-stat__value">{Math.round(info.illumination)}%</span>
          <span className="detail-stat__sub">of the visible disc is lit</span>
        </div>
        <div className="detail-stat">
          <span className="detail-stat__label">Full Moon</span>
          <span className="detail-stat__value detail-stat__value--sm">{formatShortDate(fullMoon.date)}</span>
          <span className="detail-stat__sub">closest full phase in this forecast</span>
        </div>
      </div>

      <section className="detail-section">
        <h3 className="detail-section-title">Moon Phases</h3>
        <p className="detail-section-sub">Next 10 days</p>
        <div className="moon-strip">
          {data.daily.map((day, index) => (
            <div
              key={day.date}
              className={`moon-strip__day${index === 0 ? ' is-today' : ''}`}
              title={`${formatFullDate(day.date)} · ${moonInfo(day.moonPhase).name}`}
            >
              <span className="moon-strip__weekday">{formatWeekday(day.date).slice(0, 1)}</span>
              <MoonDisk phase={day.moonPhase} size={30} />
              <span className="moon-strip__date">{dayOfMonth(day.date)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sunrise & Sunset                                                    */
/* ------------------------------------------------------------------ */

function SunriseDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const today = data.daily[0];
  if (!today) return <DetailEmpty icon="sunrise" title="Sun data unavailable" />;
  const progress = daylightProgress(data.current.time, today.sunrise, today.sunset);
  const showSun = data.current.isDay;
  const p0 = { x: 16, y: 88 };
  const p1 = { x: 160, y: -30 };
  const p2 = { x: 304, y: 88 };
  const pointAt = (t: number) => {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    };
  };
  const partialPoints = Array.from({ length: 29 }, (_, index) =>
    pointAt((progress * index) / 28),
  )
    .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(' ');
  const activePoint = pointAt(progress);
  const dayLength = formatDuration(daylightMinutes(today.sunrise, today.sunset));

  return (
    <>
      <div className="detail-two-col">
        <div className="detail-stat detail-stat--sun">
          <span className="detail-stat__label">
            <Icon name="sunrise" size={14} /> Sunrise
          </span>
          <span className="detail-stat__value">{formatTime(today.sunrise, settings.timeFormat)}</span>
        </div>
        <div className="detail-stat detail-stat--sun">
          <span className="detail-stat__label">
            <Icon name="sunset" size={14} /> Sunset
          </span>
          <span className="detail-stat__value">{formatTime(today.sunset, settings.timeFormat)}</span>
        </div>
      </div>

      <div className="detail-sun-arc" aria-hidden="true">
        <svg viewBox="0 0 320 108" className="detail-sun-arc__svg">
          <defs>
            <linearGradient id="detail-sun-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffd60a" />
              <stop offset="1" stopColor="#ff9f43" />
            </linearGradient>
          </defs>
          <line x1="4" y1="88" x2="316" y2="88" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" />
          <path
            d="M16 88 Q160 -30 304 88"
            fill="none"
            stroke="rgba(255,255,255,.22)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {showSun && (
            <>
              <polyline
                points={partialPoints}
                fill="none"
                stroke="url(#detail-sun-grad)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={activePoint.x} cy={activePoint.y} r="6" fill="#ffe17a" />
              <circle cx={activePoint.x} cy={activePoint.y} r="12" fill="rgba(255,214,10,.2)" />
            </>
          )}
        </svg>
      </div>

      <div className="detail-callout detail-callout--soft">
        {showSun
          ? `The sun is above the horizon for ${dayLength} today. Daylight is ${Math.round(progress * 100)}% through.`
          : `Daylight today lasts ${dayLength}. The sun is currently below the horizon.`}
      </div>

      <section className="detail-section">
        <h3 className="detail-section-title">10-Day Daylight</h3>
        <div className="detail-list">
          {data.daily.map((day, index) => (
            <div key={day.date} className={`detail-list__row${index === 0 ? ' is-today' : ''}`}>
              <span className="detail-list__day">
                {index === 0 ? 'Today' : formatWeekday(day.date)}
                <span className="detail-list__date">{formatShortDate(day.date)}</span>
              </span>
              <span className="detail-list__col">
                <span className="detail-list__label">Sunrise</span>
                {formatTime(day.sunrise, settings.timeFormat)}
              </span>
              <span className="detail-list__col">
                <span className="detail-list__label">Sunset</span>
                {formatTime(day.sunset, settings.timeFormat)}
              </span>
              <span className="detail-list__col detail-list__col--end">
                <span className="detail-list__label">Daylight</span>
                {formatDuration(daylightMinutes(day.sunrise, day.sunset))}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Cloud Cover                                                         */
/* ------------------------------------------------------------------ */

function CloudCoverDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const info = cloudCoverInfo(data.current.cloudCover);
  const hours = next24Hours(data);
  const values = hours.map((hour) => hour.cloudCover);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const min = values.length ? Math.min(...values) : info.percent;
  const max = values.length ? Math.max(...values) : info.percent;

  return (
    <>
      <div className="detail-hero">
        <div>
          <span className="detail-big">{info.percent}%</span>
          <span className="detail-level">{info.label}</span>
          <p className="detail-sub">{info.note}</p>
        </div>
      </div>

      <section className="detail-section">
        <h3 className="detail-section-title">Next 24 Hours</h3>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'clouds', label: 'Cloud Cover', color: '#dfe9f7', values, fill: true },
            ]}
            labels={labels}
            xTicks={ticks}
            height={220}
            yTickCount={4}
            domain={[0, 100]}
            formatY={(value) => `${Math.round(value)}%`}
            formatValue={(value) => `${Math.round(value)}%`}
            highlightIndex={0}
            ariaLabel="Cloud cover over the next 24 hours"
          />
        </div>
      </section>

      <p className="detail-callout detail-callout--soft">
        Cloud cover will range from {Math.round(min)}% to {Math.round(max)}% over the next 24 hours. The sky
        is currently {info.label.toLowerCase()}.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Precipitation                                                       */
/* ------------------------------------------------------------------ */

function PrecipitationDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const hours = next24Hours(data);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const chanceValues = hours.map((hour) => hour.precipitationProbability);
  const outlook = precipitationOutlook(data, settings.precipitation);
  const rows = buildDailyRows(data);
  const maxSum = Math.max(0.1, ...rows.map((row) => row.precipitationSum));
  const unit = settings.precipitation;

  return (
    <>
      <div className="detail-hero">
        <div className="detail-hero-line">
          <span className="detail-big">{formatPrecipValue(outlook.todaySum, unit)}</span>
          <span className="detail-big-unit">{precipUnitLabel(unit)}</span>
        </div>
        <span className="detail-sub">Today’s total</span>
      </div>
      <p className="detail-callout">{outlook.note}</p>

      <section className="detail-section">
        <h3 className="detail-section-title">Chance of Precipitation</h3>
        <p className="detail-section-sub">Next 24 hours</p>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'chance', label: 'Chance', color: '#5ac8fa', values: chanceValues, fill: true },
            ]}
            labels={labels}
            xTicks={ticks}
            height={190}
            yTickCount={4}
            domain={[0, 100]}
            formatY={(value) => `${Math.round(value)}%`}
            formatValue={(value) => `${Math.round(value)}%`}
            highlightIndex={0}
            ariaLabel="Chance of precipitation over the next 24 hours"
          />
        </div>
      </section>

      <section className="detail-section">
        <h3 className="detail-section-title">10-Day Precipitation</h3>
        <p className="detail-section-sub">Expected totals in {precipUnitLabel(unit)}</p>
        <div className="precip-bars">
          {rows.map((row, index) => {
            const amount = formatPrecipValue(row.precipitationSum, unit);
            const height = row.precipitationSum > 0 ? Math.max(6, (row.precipitationSum / maxSum) * 100) : 0;
            return (
              <div
                key={row.date}
                className={`precip-bar-col${index === 0 ? ' is-today' : ''}`}
                title={`${formatFullDate(row.date)}: ${amount} ${precipUnitLabel(unit)} (${Math.round(row.precipitationProbability)}% chance)`}
              >
                <span className="precip-bar-col__amount">
                  {row.precipitationSum > 0 ? amount : ''}
                </span>
                <span className="precip-bar-col__track">
                  <span className="precip-bar-col__fill" style={{ height: `${height}%` }} />
                </span>
                <span className="precip-bar-col__day">
                  {index === 0 ? 'Today' : formatWeekday(row.date).slice(0, 1)}
                </span>
                <span className="precip-bar-col__prob">{Math.round(row.precipitationProbability)}%</span>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Visibility                                                          */
/* ------------------------------------------------------------------ */

function visibilityValueText(value: number): string {
  return value >= 9.95 ? String(Math.round(value)) : value.toFixed(1);
}

function VisibilityDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const info = visibilityInfo(data.current.visibility, settings.distance);
  const hours = next24Hours(data);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const unit = settings.distance;
  const values = hours.map((hour) => toDisplayDistance(hour.visibility, unit));
  const unitLabel = unit === 'mi' ? 'mi' : 'km';
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;

  return (
    <>
      <div className="detail-hero">
        <div className="detail-hero-line">
          <span className="detail-big">{info.value}</span>
          <span className="detail-big-unit">{info.unitLabel}</span>
        </div>
        <span className="detail-sub">{info.label}</span>
      </div>
      <p className="detail-callout">{info.note}</p>

      <section className="detail-section">
        <h3 className="detail-section-title">Next 24 Hours</h3>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'visibility', label: 'Visibility', color: '#5ac8fa', values, fill: true },
            ]}
            labels={labels}
            xTicks={ticks}
            height={210}
            yTickCount={4}
            formatY={(value) => visibilityValueText(value)}
            formatValue={(value) => `${visibilityValueText(value)} ${unitLabel}`}
            highlightIndex={0}
            ariaLabel={`Visibility in ${unitLabel} over the next 24 hours`}
          />
        </div>
      </section>

      <p className="detail-callout detail-callout--soft">
        Visibility ranges from {formatDistanceValue(toMeters(min, unit), unit)} {unitLabel} to{' '}
        {formatDistanceValue(toMeters(max, unit), unit)} {unitLabel} over the next 24 hours.
      </p>
    </>
  );
}

function toMeters(value: number, unit: DistanceUnit): number {
  return unit === 'mi' ? value * 1609.344 : value * 1000;
}

/* ------------------------------------------------------------------ */
/* Humidity                                                            */
/* ------------------------------------------------------------------ */

function dewPointComfort(dewPointC: number | null): string {
  if (dewPointC === null) return 'Dew point data is unavailable right now.';
  if (dewPointC < 10) return 'The air feels dry and comfortable.';
  if (dewPointC < 16) return 'It feels comfortable outside.';
  if (dewPointC < 21) return 'It feels slightly humid.';
  if (dewPointC < 24) return 'It feels humid.';
  return 'It feels oppressive and muggy.';
}

function HumidityDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const humidity = Math.round(data.current.humidity);
  const dewPoint = data.current.dewPoint;
  const dewText = dewPoint !== null ? formatTemp(dewPoint, settings.temperature) : '—';
  const hours = next24Hours(data);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const values = hours.map((hour) => hour.humidity);

  return (
    <>
      <div className="detail-hero">
        <div>
          <span className="detail-big">{humidity}%</span>
          <p className="detail-sub">The dew point is {dewText} right now.</p>
        </div>
      </div>
      <p className="detail-callout">{dewPointComfort(dewPoint)}</p>

      <section className="detail-section">
        <h3 className="detail-section-title">Next 24 Hours</h3>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'humidity', label: 'Humidity', color: '#5ac8fa', values, fill: true },
            ]}
            labels={labels}
            xTicks={ticks}
            height={210}
            yTickCount={4}
            domain={[0, 100]}
            formatY={(value) => `${Math.round(value)}%`}
            formatValue={(value) => `${Math.round(value)}%`}
            highlightIndex={0}
            ariaLabel="Relative humidity over the next 24 hours"
          />
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Pressure                                                            */
/* ------------------------------------------------------------------ */

function PressureDetail({ data, settings }: { data: WeatherData; settings: UnitSettings }) {
  const unit = settings.pressure;
  const value = formatPressureValue(data.current.pressureMsl, unit);
  const unitLabel = pressureUnitLabel(unit);
  const trend = pressureTrend(data);
  const trendIcon: IconName = trend.direction === 'rising' ? 'arrowUp' : trend.direction === 'falling' ? 'arrowDown' : 'minus';
  const trendWord = trend.direction === 'rising' ? 'Rising' : trend.direction === 'falling' ? 'Falling' : 'Steady';
  const hours = next24Hours(data);
  const labels = hourLabels(hours, settings.timeFormat);
  const ticks = hourTicks(hours, settings.timeFormat);
  const values = hours.map((hour) => displayPressure(hour.pressure, unit));

  return (
    <>
      <div className="detail-hero">
        <div className="detail-hero-line">
          <span className="detail-big">{value}</span>
          <span className="detail-big-unit">{unitLabel}</span>
        </div>
        <span className="detail-delta-pill is-neutral">
          <Icon name={trendIcon} size={13} strokeWidth={2.6} />
          {trendWord}
        </span>
      </div>
      <p className="detail-callout">{trend.note}</p>

      <section className="detail-section">
        <h3 className="detail-section-title">Next 24 Hours</h3>
        <div className="detail-chart-wrap">
          <LineChart
            series={[
              { id: 'pressure', label: 'Pressure', color: '#c2a6ff', values, fill: true },
            ]}
            labels={labels}
            xTicks={ticks}
            height={210}
            yTickCount={4}
            formatY={(tick) => pressureTick(tick, unit)}
            formatValue={(tick) =>
              `${formatPressureValue(fromDisplayPressure(tick, unit), unit)} ${unitLabel}`
            }
            highlightIndex={0}
            ariaLabel={`Barometric pressure in ${unitLabel} over the next 24 hours`}
          />
        </div>
      </section>

      <p className="detail-callout detail-callout--soft">
        Pressure is measured at mean sea level. Rapid changes can signal shifting weather; a steady reading
        usually means calm, settled conditions.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Shared shell                                                         */
/* ------------------------------------------------------------------ */

interface DetailBodyProps {
  data: WeatherData;
  settings: UnitSettings;
  onOpenMap: (layer?: MapLayer) => void;
}

function DetailEmpty({
  icon,
  title,
  message,
}: {
  icon: IconName;
  title: string;
  message?: string;
}) {
  return (
    <div className="detail-empty">
      <span className="detail-empty__icon">
        <Icon name={icon} size={30} />
      </span>
      <p className="detail-empty__title">{title}</p>
      {message && <p>{message}</p>}
    </div>
  );
}

export function DetailModal({ data, settings, kind, onClose, onOpenMap }: DetailModalProps) {
  const meta = META[kind];

  let body: ReactNode = null;
  switch (kind) {
    case 'conditions':
      body = <ConditionsDetail data={data} settings={settings} />;
      break;
    case 'airQuality':
      body = <AirQualityDetail data={data} settings={settings} onOpenMap={onOpenMap} />;
      break;
    case 'feelsLike':
      body = <FeelsLikeDetail data={data} settings={settings} />;
      break;
    case 'wind':
      body = <WindDetail data={data} settings={settings} onOpenMap={onOpenMap} />;
      break;
    case 'uv':
      body = <UvDetail data={data} settings={settings} />;
      break;
    case 'moon':
      body = <MoonDetail data={data} settings={settings} />;
      break;
    case 'sunrise':
      body = <SunriseDetail data={data} settings={settings} />;
      break;
    case 'cloudCover':
      body = <CloudCoverDetail data={data} settings={settings} />;
      break;
    case 'precipitation':
      body = <PrecipitationDetail data={data} settings={settings} />;
      break;
    case 'visibility':
      body = <VisibilityDetail data={data} settings={settings} />;
      break;
    case 'humidity':
      body = <HumidityDetail data={data} settings={settings} />;
      break;
    case 'pressure':
      body = <PressureDetail data={data} settings={settings} />;
      break;
  }

  return (
    <Modal onClose={onClose} ariaLabel={`${meta.title} details`} variant="detail" className="detail-panel">
      <GlassSurface hostClassName="detail-sheet-host" cornerRadius={32}>
        <div className="detail-sheet">
          <span className="detail-sheet__grab" aria-hidden="true" />
          <header className="detail-sheet__header">
            <button
              type="button"
              className="icon-button icon-button--sheet icon-button--sm detail-sheet__close"
              onClick={onClose}
              aria-label="Close details"
            >
              <Icon name="xmark" size={17} strokeWidth={2.1} />
            </button>
            <div className="detail-sheet__heading">
              <Icon name={meta.icon} size={20} />
              <h2>{meta.title}</h2>
            </div>
            <span className="detail-sheet__spacer" aria-hidden="true" />
          </header>
          <div className="detail-sheet__body" key={kind}>
            {body}
          </div>
        </div>
      </GlassSurface>
    </Modal>
  );
}
