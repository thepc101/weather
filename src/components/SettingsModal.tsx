import type { ReactNode } from 'react';
import {
  DEFAULT_SETTINGS,
  METRIC_SETTINGS,
} from '../data/defaults';
import type {
  DistanceUnit,
  PrecipUnit,
  PressureUnit,
  TempUnit,
  TimeFormat,
  UnitSettings,
  WindUnit,
} from '../types/weather';
import { Icon, type IconName } from './icons';
import { GlassSurface } from './GlassSurface';
import { Modal } from './Modal';

interface SettingsModalProps {
  settings: UnitSettings;
  onChange: (settings: UnitSettings) => void;
  onClose: () => void;
}

interface Option<T extends string> {
  value: T;
  label: string;
}

interface SettingRowProps<T extends string> {
  icon: IconName;
  title: string;
  description: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

function SettingRow<T extends string>({
  icon,
  title,
  description,
  value,
  options,
  onChange,
}: SettingRowProps<T>) {
  return (
    <div className="settings-row">
      <div className="settings-row__copy">
        <span className="settings-row__icon">
          <Icon name={icon} size={18} />
        </span>
        <span>
          <span className="settings-row__title">{title}</span>
          <span className="settings-row__desc">{description}</span>
        </span>
      </div>
      <div className="segmented segmented--sheet settings-row__control" role="group" aria-label={title}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="settings-section">
      <h3 className="settings-section__title">{title}</h3>
      <div className="settings-card">{children}</div>
    </section>
  );
}

const TEMP_OPTIONS: Option<TempUnit>[] = [
  { value: 'f', label: '°F' },
  { value: 'c', label: '°C' },
];

const WIND_OPTIONS: Option<WindUnit>[] = [
  { value: 'mph', label: 'mph' },
  { value: 'kmh', label: 'km/h' },
  { value: 'ms', label: 'm/s' },
  { value: 'kn', label: 'kn' },
];

const PRECIP_OPTIONS: Option<PrecipUnit>[] = [
  { value: 'in', label: 'in' },
  { value: 'mm', label: 'mm' },
];

const PRESSURE_OPTIONS: Option<PressureUnit>[] = [
  { value: 'inhg', label: 'inHg' },
  { value: 'hpa', label: 'hPa' },
  { value: 'mmhg', label: 'mmHg' },
];

const DISTANCE_OPTIONS: Option<DistanceUnit>[] = [
  { value: 'mi', label: 'mi' },
  { value: 'km', label: 'km' },
];

const TIME_OPTIONS: Option<TimeFormat>[] = [
  { value: '12h', label: '12-Hour' },
  { value: '24h', label: '24-Hour' },
];

export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  const update = <K extends keyof UnitSettings>(key: K, value: UnitSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const isImperial =
    settings.temperature === 'f' &&
    settings.wind === 'mph' &&
    settings.precipitation === 'in' &&
    settings.pressure === 'inhg' &&
    settings.distance === 'mi';
  const isMetric =
    settings.temperature === 'c' &&
    settings.wind === 'kmh' &&
    settings.precipitation === 'mm' &&
    settings.pressure === 'hpa' &&
    settings.distance === 'km';

  return (
    <Modal onClose={onClose} ariaLabel="Units and Settings" variant="settings" className="settings-panel-host">
      <GlassSurface hostClassName="settings-glass-host" cornerRadius={30}>
        <div className="settings-panel">
          <div className="sheet-header settings-panel__header">
            <span className="sheet-header__title">
              <Icon name="gear" size={19} />
              Units &amp; Settings
            </span>
            <button type="button" className="icon-button icon-button--sheet icon-button--sm" onClick={onClose} aria-label="Close settings">
              <Icon name="xmark" size={17} />
            </button>
          </div>

          <div className="settings-panel__body">
        <section className="settings-section">
          <h3 className="settings-section__title">Quick Presets</h3>
          <div className="settings-presets">
            <button
              type="button"
              className={`settings-preset${isImperial ? ' is-active' : ''}`}
              onClick={() => onChange({ ...DEFAULT_SETTINGS, timeFormat: settings.timeFormat })}
              aria-pressed={isImperial}
            >
              <span className="settings-preset__title">Imperial</span>
              <span className="settings-preset__sub">°F · mph · in · inHg · mi</span>
            </button>
            <button
              type="button"
              className={`settings-preset${isMetric ? ' is-active' : ''}`}
              onClick={() => onChange({ ...METRIC_SETTINGS, timeFormat: settings.timeFormat })}
              aria-pressed={isMetric}
            >
              <span className="settings-preset__title">Metric</span>
              <span className="settings-preset__sub">°C · km/h · mm · hPa · km</span>
            </button>
          </div>
        </section>

        <Section title="Temperature">
          <SettingRow
            icon="thermometer"
            title="Temperature"
            description="Current, hourly and daily temperatures"
            value={settings.temperature}
            options={TEMP_OPTIONS}
            onChange={(value) => update('temperature', value)}
          />
        </Section>

        <Section title="Wind & Pressure">
          <SettingRow
            icon="wind"
            title="Wind Speed"
            description="Sustained wind and gusts"
            value={settings.wind}
            options={WIND_OPTIONS}
            onChange={(value) => update('wind', value)}
          />
          <SettingRow
            icon="gauge"
            title="Pressure"
            description="Barometric pressure at sea level"
            value={settings.pressure}
            options={PRESSURE_OPTIONS}
            onChange={(value) => update('pressure', value)}
          />
        </Section>

        <Section title="Precipitation & Visibility">
          <SettingRow
            icon="umbrella"
            title="Precipitation"
            description="Rainfall amounts and forecasts"
            value={settings.precipitation}
            options={PRECIP_OPTIONS}
            onChange={(value) => update('precipitation', value)}
          />
          <SettingRow
            icon="eye"
            title="Distance"
            description="Visibility and map distances"
            value={settings.distance}
            options={DISTANCE_OPTIONS}
            onChange={(value) => update('distance', value)}
          />
        </Section>

        <Section title="Time">
          <SettingRow
            icon="sun"
            title="Time Format"
            description="Sunrise, sunset and hourly labels"
            value={settings.timeFormat}
            options={TIME_OPTIONS}
            onChange={(value) => update('timeFormat', value)}
          />
        </Section>

            <div className="settings-panel__footer">
              <button type="button" className="pill-button settings-panel__reset" onClick={() => onChange({ ...DEFAULT_SETTINGS })}>
                Reset to Defaults
              </button>
              <button type="button" className="pill-button pill-button--solid" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        </div>
      </GlassSurface>
    </Modal>
  );
}
