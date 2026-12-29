import { useEffect, useState, type CSSProperties } from 'react';
import { AQI_BAR_GRADIENT, temperatureColor } from '../lib/colors';
import { formatUnixDate, formatUnixTime } from '../lib/time';
import { formatTemp, formatWindValue, windUnitLabel } from '../lib/units';
import type { MapLayer, RadarData, UnitSettings, WeatherData } from '../types/weather';
import { GlassIconButton, GlassSurface } from './GlassSurface';
import { Modal } from './Modal';
import { WeatherMap } from './WeatherMap';
import { Icon, type IconName } from './icons';

export interface MapModalProps {
  data: WeatherData;
  settings: UnitSettings;
  radar: RadarData | null;
  radarLoading: boolean;
  radarError: string | null;
  initialLayer: MapLayer;
  onClose: () => void;
}

interface LayerMeta {
  id: MapLayer;
  label: string;
  subtitle: string;
  icon: IconName;
}

const LAYERS: LayerMeta[] = [
  { id: 'precipitation', label: 'Precipitation', subtitle: 'Radar · past 2 hours', icon: 'umbrella' },
  { id: 'temperature', label: 'Temperature', subtitle: 'Current conditions', icon: 'thermometer' },
  { id: 'airQuality', label: 'Air Quality', subtitle: 'US AQI', icon: 'aqi' },
  { id: 'wind', label: 'Wind', subtitle: 'Speed and direction', icon: 'wind' },
];

const TEMP_STOPS = [-20, -10, 0, 10, 20, 30, 38];
const TEMP_GRADIENT = `linear-gradient(90deg, ${TEMP_STOPS.map(
  (value, index) => `${temperatureColor(value)} ${((index / (TEMP_STOPS.length - 1)) * 100).toFixed(1)}%`,
).join(', ')})`;
const WIND_GRADIENT =
  'linear-gradient(90deg, #55c8f5 0%, #4cd98a 12%, #ffd60a 24%, #ff9f0a 41%, #ff453a 65%, #bf5af2 100%)';

function legendFor(layer: MapLayer, settings: UnitSettings) {
  if (layer === 'precipitation') {
    return {
      title: 'Precipitation',
      subtitle: 'Rain intensity',
      content: (
        <div className="map-legend__precip">
          <span className="map-legend__vbar" aria-hidden="true" />
          <div className="map-legend__vlabels">
            <span>Extreme</span>
            <span>Heavy</span>
            <span>Moderate</span>
            <span>Light</span>
          </div>
        </div>
      ),
    };
  }
  if (layer === 'temperature') {
    return {
      title: 'Temperature',
      subtitle: `Current · °${settings.temperature === 'f' ? 'F' : 'C'}`,
      content: (
        <>
          <span className="map-legend__bar" style={{ background: TEMP_GRADIENT }} aria-hidden="true" />
          <div className="map-legend__labels">
            {[-20, 0, 20, 38].map((value) => (
              <span key={value}>{formatTemp(value, settings.temperature)}</span>
            ))}
          </div>
        </>
      ),
    };
  }
  if (layer === 'airQuality') {
    return {
      title: 'Air Quality',
      subtitle: 'US AQI',
      content: (
        <>
          <span className="map-legend__bar" style={{ background: AQI_BAR_GRADIENT }} aria-hidden="true" />
          <div className="map-legend__labels map-legend__labels--aq">
            <span>Good</span>
            <span>Moderate</span>
            <span>Unhealthy</span>
            <span>Hazardous</span>
          </div>
        </>
      ),
    };
  }
  return {
    title: 'Wind',
    subtitle: `Speed (${windUnitLabel(settings.wind)}) · direction`,
    content: (
      <>
        <span className="map-legend__bar" style={{ background: WIND_GRADIENT }} aria-hidden="true" />
        <div className="map-legend__labels">
          {[0, 20, 55, 85].map((value) => (
            <span key={value}>{formatWindValue(value, settings.wind)}</span>
          ))}
        </div>
      </>
    ),
  };
}

export function MapModal({
  data,
  settings,
  radar,
  radarLoading,
  radarError,
  initialLayer,
  onClose,
}: MapModalProps) {
  const [layer, setLayer] = useState<MapLayer>(initialLayer);
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [frameIndex, setFrameIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(initialLayer === 'precipitation');
  const [recenterSignal, setRecenterSignal] = useState(0);

  const frames = radar?.frames ?? [];
  const effectiveFrame =
    frames.length > 0 ? Math.min(frameIndex ?? frames.length - 1, frames.length - 1) : 0;
  const activeMeta = LAYERS.find((item) => item.id === layer) ?? LAYERS[0];
  const legend = legendFor(layer, settings);

  useEffect(() => {
    setLayerMenuOpen(false);
    setPlaying(layer === 'precipitation');
  }, [layer]);

  // Close the layer menu on Escape before the dialog itself closes.
  useEffect(() => {
    if (!layerMenuOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setLayerMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [layerMenuOpen]);

  // Radar playback loop.
  useEffect(() => {
    if (layer !== 'precipitation' || !playing || frames.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setFrameIndex((previous) => {
        const current = previous === null ? frames.length - 1 : Math.min(previous, frames.length - 1);
        return (current + 1) % frames.length;
      });
    }, 720);
    return () => window.clearInterval(timer);
  }, [layer, playing, frames.length]);

  const currentFrame = frames[effectiveFrame];
  const frameDate = currentFrame ? formatUnixDate(currentFrame.time, data.timezone) : '';
  const frameTime = currentFrame
    ? formatUnixTime(currentFrame.time, data.timezone, settings.timeFormat)
    : '';
  const progress = frames.length > 1 ? (effectiveFrame / (frames.length - 1)) * 100 : 100;

  return (
    <Modal onClose={onClose} ariaLabel="Weather map" variant="map" className="map-panel">
      <div className="map-shell">
        <WeatherMap
          mode="full"
          location={data.location}
          weather={data}
          settings={settings}
          radar={radar}
          radarFrameIndex={effectiveFrame}
          layer={layer}
          recenterSignal={recenterSignal}
        />

        {layerMenuOpen && (
          <button
            type="button"
            className="map-layer-dismiss"
            aria-label="Close layer menu"
            tabIndex={-1}
            onClick={() => setLayerMenuOpen(false)}
          />
        )}

        <div className="map-controls-left">
          <GlassIconButton label="Close map" onClick={onClose} size={46}>
            <Icon name="xmark" size={19} strokeWidth={2.1} />
          </GlassIconButton>

          <aside className="map-legend" aria-label={`${legend.title} legend`}>
            <div className="map-legend__head">
              <span className="map-legend__title">{legend.title}</span>
              <span className="map-legend__sub">{legend.subtitle}</span>
            </div>
            {legend.content}
            <p className="map-legend__credit">
              Map data ©{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                OpenStreetMap
              </a>{' '}
              ·{' '}
              <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
                OpenFreeMap
              </a>
            </p>
          </aside>
        </div>

        <div className="map-controls-right">
          <div className="map-layer-control">
            <GlassSurface hostClassName="map-layer-button-host" cornerRadius={999}>
              <button
                type="button"
                className="map-layer-button"
                onClick={() => setLayerMenuOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={layerMenuOpen}
              >
                <Icon name="layers" size={17} strokeWidth={1.9} />
                <span>{activeMeta.label}</span>
                <Icon
                  name="chevronDown"
                  size={15}
                  strokeWidth={2}
                  className={layerMenuOpen ? 'is-open' : undefined}
                />
              </button>
            </GlassSurface>

            {layerMenuOpen && (
              <div className="map-layer-menu" role="listbox" aria-label="Map layer">
                {LAYERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={item.id === layer}
                    className={`map-layer-option${item.id === layer ? ' is-active' : ''}`}
                    onClick={() => setLayer(item.id)}
                  >
                    <span className="map-layer-option__icon">
                      <Icon name={item.icon} size={18} strokeWidth={1.8} />
                    </span>
                    <span className="map-layer-option__copy">
                      <span className="map-layer-option__label">{item.label}</span>
                      <span className="map-layer-option__sub">{item.subtitle}</span>
                    </span>
                    {item.id === layer && <Icon name="check" size={16} strokeWidth={2.2} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <GlassIconButton
            label={`Recenter map on ${data.location.name}`}
            onClick={() => setRecenterSignal((value) => value + 1)}
            size={46}
          >
            <Icon name="compass" size={19} strokeWidth={1.9} />
          </GlassIconButton>
        </div>

        {layer === 'precipitation' && (
          <div className="map-timeline-wrap">
            <GlassSurface hostClassName="map-timeline-host" cornerRadius={26}>
              {radar && frames.length > 0 ? (
                <div className="map-timeline">
                  <div className="map-timeline__top">
                    <button
                      type="button"
                      className="map-timeline__play"
                      onClick={() => setPlaying((value) => !value)}
                      aria-label={playing ? 'Pause radar animation' : 'Play radar animation'}
                    >
                      <Icon name={playing ? 'pause' : 'play'} size={16} />
                    </button>
                    <div className="map-timeline__copy">
                      <span className="map-timeline__title">Precipitation</span>
                      <span className="map-timeline__date">
                        {frameDate}
                        {frameTime ? ` · ${frameTime}` : ''}
                      </span>
                    </div>
                    <span className="map-timeline__badge">Past 2 hours</span>
                  </div>

                  <input
                    type="range"
                    className="map-timeline__slider"
                    min={0}
                    max={Math.max(0, frames.length - 1)}
                    step={1}
                    value={effectiveFrame}
                    onChange={(event) => {
                      setPlaying(false);
                      setFrameIndex(Number(event.target.value));
                    }}
                    aria-label="Radar frame time"
                    style={{ '--progress': `${progress}%` } as CSSProperties}
                  />

                  <div className="map-timeline__labels">
                    <span>
                      {frames[0]
                        ? formatUnixTime(frames[0].time, data.timezone, settings.timeFormat)
                        : ''}
                    </span>
                    <a
                      className="map-timeline__credit"
                      href="https://www.rainviewer.com/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Radar data by RainViewer
                    </a>
                    <span>{radar.nowcastCount > 0 ? 'Forecast' : 'Now'}</span>
                  </div>
                </div>
              ) : (
                <div className="map-timeline map-timeline--empty" role="status">
                  {radarLoading ? (
                    <>
                      <span className="spinner spinner--sm" />
                      <span>Loading radar…</span>
                    </>
                  ) : (
                    <>
                      <Icon name="alert" size={16} />
                      <span>
                        {radarError
                          ? 'Radar is temporarily unavailable. The map still shows your location.'
                          : 'Radar data is temporarily unavailable.'}
                      </span>
                    </>
                  )}
                </div>
              )}
            </GlassSurface>
          </div>
        )}
      </div>
    </Modal>
  );
}
