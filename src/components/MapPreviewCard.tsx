import { WeatherMap } from './WeatherMap';
import { Icon } from './icons';
import type { MapLayer, RadarData, UnitSettings, WeatherData } from '../types/weather';

interface MapPreviewCardProps {
  data: WeatherData;
  settings: UnitSettings;
  radar: RadarData | null;
  radarLoading: boolean;
  radarError: string | null;
  onOpenMap: (layer?: MapLayer) => void;
}

export function MapPreviewCard({
  data,
  settings,
  radar,
  radarLoading,
  radarError,
  onOpenMap,
}: MapPreviewCardProps) {
  const hint = radarError
    ? 'Radar unavailable'
    : radarLoading
      ? 'Loading radar…'
      : 'Live radar · Past 2 hours';

  return (
    <section className="glass-card map-card" aria-label="Precipitation radar map">
      <div className="map-card__head">
        <span className="label">
          <Icon name="map" size={15} />
          Precipitation
        </span>
        <span className="map-card__hint">{hint}</span>
      </div>
      <div className="map-card__map-wrap">
        <WeatherMap
          mode="preview"
          location={data.location}
          weather={data}
          settings={settings}
          radar={radar}
          layer="precipitation"
        />
        <button
          type="button"
          className="map-card__overlay"
          onClick={() => onOpenMap('precipitation')}
          aria-label="Open full weather map"
        >
          <span className="map-card__badge">
            <Icon name="layers" size={14} />
            Open Weather Map
          </span>
        </button>
        {radar && !radarError && (
          <span className="map-card__credit">Radar data by RainViewer</span>
        )}
      </div>
    </section>
  );
}
