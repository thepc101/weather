import { formatTime } from '../lib/time';
import type { SavedLocation, UnitSettings, WeatherData } from '../types/weather';
import { Icon } from './icons';

interface ForecastFooterProps {
  data: WeatherData;
  settings: UnitSettings;
  refreshing: boolean;
  refreshError: string | null;
  onRefresh: () => void;
}

export function resolvedLocationLabel(location: SavedLocation): string {
  if (location.name === 'My Location' && location.region) {
    return [location.region, location.admin1, location.country].filter(Boolean).join(', ');
  }
  return [location.name, location.admin1, location.country].filter(Boolean).join(', ');
}

export function ForecastFooter({
  data,
  settings,
  refreshing,
  refreshError,
  onRefresh,
}: ForecastFooterProps) {
  const label = resolvedLocationLabel(data.location);
  const mapsUrl = `https://maps.apple.com/?ll=${data.location.latitude},${data.location.longitude}&q=${encodeURIComponent(label)}`;

  return (
    <footer className="forecast-footer">
      <a className="footer-map-link" href={mapsUrl} target="_blank" rel="noreferrer">
        <span>Open in Maps</span>
        <span className="footer-map-link__icon">
          <Icon name="arrowUpRight" size={15} strokeWidth={2.1} />
        </span>
      </a>
      <p className="footer-weather-for">Weather for {label}</p>
      <p className="footer-credits">
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Weather data by Open-Meteo
        </a>{' '}
        ·{' '}
        <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">
          Radar data by RainViewer
        </a>{' '}
        ·{' '}
        <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
          Maps by OpenFreeMap
        </a>{' '}
        ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap contributors
        </a>
      </p>
      <button type="button" className="footer-updated" onClick={onRefresh} disabled={refreshing}>
        <Icon
          name="refresh"
          size={14}
          strokeWidth={2}
          className={refreshing ? 'is-spinning' : undefined}
        />
        <span>
          {refreshing
            ? 'Updating forecast…'
            : refreshError
              ? 'Update failed · Tap to retry'
              : `Updated ${formatTime(data.current.time, settings.timeFormat)} · Refresh`}
        </span>
      </button>
    </footer>
  );
}
