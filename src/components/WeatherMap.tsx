import { useEffect, useRef, useState } from 'react';
import maplibregl, {
  type Map as MapLibreMap,
  type RasterTileSource,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { fetchMapGrid, radarTileUrl } from '../lib/api';
import {
  addWindArrowImage,
  buildGridFeatures,
  createGridRaster,
  firstSymbolLayerId,
  GRID_RASTER_LAYER_ID,
  GRID_RASTER_SOURCE_ID,
  GRID_SOURCE_ID,
  gridLabelLayer,
  RADAR_LAYER_ID,
  RADAR_SOURCE_ID,
  windArrowLayer,
} from '../lib/mapLayers';
import { formatTemp } from '../lib/units';
import type {
  MapGridData,
  MapLayer,
  RadarData,
  SavedLocation,
  UnitSettings,
  WeatherData,
} from '../types/weather';

interface WeatherMapProps {
  mode: 'preview' | 'full';
  location: SavedLocation;
  weather: WeatherData;
  settings: UnitSettings;
  radar: RadarData | null;
  radarFrameIndex?: number;
  layer?: MapLayer;
  recenterSignal?: number;
}

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const TARGET_LON_SPAN = 15;

function removeRadar(map: MapLibreMap): void {
  if (map.getLayer(RADAR_LAYER_ID)) map.removeLayer(RADAR_LAYER_ID);
  if (map.getSource(RADAR_SOURCE_ID)) map.removeSource(RADAR_SOURCE_ID);
}

function removeGrid(map: MapLibreMap): void {
  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    if (layer.id.startsWith('wx-') && map.getLayer(layer.id)) map.removeLayer(layer.id);
  }
  const sources = map.getStyle()?.sources ?? {};
  for (const sourceId of Object.keys(sources)) {
    if (sourceId.startsWith('wx-') && map.getSource(sourceId)) map.removeSource(sourceId);
  }
}

function applyGrid(map: MapLibreMap, data: MapGridData, settings: UnitSettings): void {
  removeGrid(map);
  if (data.points.length === 0) return;

  const raster = createGridRaster(data, settings);
  if (raster) {
    map.addSource(GRID_RASTER_SOURCE_ID, {
      type: 'image',
      url: raster.url,
      coordinates: raster.coordinates,
    });
    map.addLayer(
      {
        id: GRID_RASTER_LAYER_ID,
        type: 'raster',
        source: GRID_RASTER_SOURCE_ID,
        paint: {
          'raster-opacity': 0.94,
          'raster-fade-duration': 0,
          'raster-resampling': 'linear',
        },
      },
      firstSymbolLayerId(map),
    );
  }

  map.addSource(GRID_SOURCE_ID, {
    type: 'geojson',
    data: buildGridFeatures(data),
  });

  if (data.layer === 'temperature' || data.layer === 'airQuality') {
    map.addLayer(gridLabelLayer());
  }
  if (data.layer === 'wind') {
    addWindArrowImage(map);
    map.addLayer(windArrowLayer());
  }
}

export function WeatherMap({
  mode,
  location,
  weather,
  settings,
  radar,
  radarFrameIndex,
  layer = 'precipitation',
  recenterSignal = 0,
}: WeatherMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const styleReadyRef = useRef(false);
  const fullZoomRef = useRef(5.2);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [gridStatus, setGridStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [gridRetry, setGridRetry] = useState(0);

  // Create the map instance (recreated when mode or coordinates change).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const full = mode === 'full';
    styleReadyRef.current = false;
    setMapLoaded(false);
    setMapError(false);
    setGridStatus('idle');

    const width = Math.max(container.clientWidth || (full ? window.innerWidth : 520), 280);
    let zoom: number;
    if (full) {
      // MapLibre's world is 512px per tile at zoom 0; target ~14° of longitude
      // so the 8×8 sampled grid fills the viewport on any screen size.
      zoom = Math.log2((width * 360) / (TARGET_LON_SPAN * 512));
      zoom = Math.min(7, Math.max(3.8, zoom));
    } else {
      zoom = 4.85;
    }
    fullZoomRef.current = zoom;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: STYLE_URL,
        center: [location.longitude, location.latitude],
        zoom,
        interactive: full,
        attributionControl: false,
        fadeDuration: 0,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        maxPitch: 0,
        minZoom: full ? 3 : 3,
        maxZoom: full ? 12 : 7,
      });
    } catch {
      setMapError(true);
      return undefined;
    }
    mapRef.current = map;

    map.on('load', () => {
      if (mapRef.current !== map) return;
      styleReadyRef.current = true;
      setMapLoaded(true);
    });
    map.on('error', () => {
      // Individual tile failures are non-fatal; MapLibre continues rendering.
    });

    const observer = new ResizeObserver(() => {
      map.resize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      styleReadyRef.current = false;
      markerRef.current?.remove();
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [mode, location.latitude, location.longitude]);

  // Temperature/location marker.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !styleReadyRef.current) return;

    const bubbleText = formatTemp(weather.current.temperature, settings.temperature);
    const labelText = weather.location.name;
    const existing = markerRef.current;
    if (existing) {
      const element = existing.getElement();
      const bubble = element.querySelector('.map-marker__bubble');
      const label = element.querySelector('.map-marker__label');
      if (bubble) bubble.textContent = bubbleText;
      if (label) label.textContent = labelText;
      return;
    }

    const element = document.createElement('div');
    element.className = `map-marker map-marker--${mode}`;
    const bubble = document.createElement('span');
    bubble.className = 'map-marker__bubble';
    bubble.textContent = bubbleText;
    const label = document.createElement('span');
    label.className = 'map-marker__label';
    label.textContent = labelText;
    element.append(bubble, label);

    markerRef.current = new maplibregl.Marker({ element, anchor: 'center' })
      .setLngLat([weather.location.longitude, weather.location.latitude])
      .addTo(map);
  }, [
    mapLoaded,
    mode,
    settings.temperature,
    weather.current.temperature,
    weather.location.latitude,
    weather.location.longitude,
    weather.location.name,
  ]);

  // Radar raster overlay.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !styleReadyRef.current) return;

    if (layer !== 'precipitation' || !radar || radar.frames.length === 0) {
      removeRadar(map);
      return;
    }
    const maxIndex = radar.frames.length - 1;
    const index = Math.min(Math.max(radarFrameIndex ?? maxIndex, 0), maxIndex);
    const frame = radar.frames[index];
    if (!frame) {
      removeRadar(map);
      return;
    }
    const url = radarTileUrl(radar, frame, 256);
    const source = map.getSource(RADAR_SOURCE_ID) as RasterTileSource | undefined;
    if (source && typeof source.setTiles === 'function') {
      source.setTiles([url]);
      return;
    }
    removeRadar(map);
    map.addSource(RADAR_SOURCE_ID, {
      type: 'raster',
      tiles: [url],
      tileSize: 256,
      minzoom: 0,
      maxzoom: 7,
    });
    const beforeId = firstSymbolLayerId(map);
    map.addLayer(
      {
        id: RADAR_LAYER_ID,
        type: 'raster',
        source: RADAR_SOURCE_ID,
        paint: {
          'raster-opacity': 0.86,
          'raster-fade-duration': 0,
          'raster-resampling': 'linear',
        },
      },
      beforeId,
    );
  }, [mapLoaded, layer, radar, radarFrameIndex]);

  // Temperature, AQI and wind grid overlays (full map only).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !styleReadyRef.current) return undefined;
    if (mode !== 'full' || layer === 'precipitation') {
      removeGrid(map);
      setGridStatus('idle');
      return undefined;
    }

    removeGrid(map);
    setGridStatus('loading');
    const controller = new AbortController();
    let active = true;

    fetchMapGrid(
      layer,
      { latitude: location.latitude, longitude: location.longitude },
      settings,
      controller.signal,
    )
      .then((grid) => {
        if (!active || mapRef.current !== map) return;
        applyGrid(map, grid, settings);
        setGridStatus(grid.points.length > 0 ? 'ready' : 'error');
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof Error && error.name === 'AbortError') return;
        setGridStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
    // Fetch is keyed on layer, center and the units used by that layer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLoaded, mode, layer, location.latitude, location.longitude, settings.temperature, settings.wind, gridRetry]);

  // Fly back to the selected location when requested by the full map UI.
  useEffect(() => {
    if (!recenterSignal) return;
    const map = mapRef.current;
    if (!map || mode !== 'full') return;
    map.flyTo({
      center: [location.longitude, location.latitude],
      zoom: fullZoomRef.current,
      speed: 1.5,
      essential: true,
    });
    // Only react to explicit recenter clicks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterSignal]);

  return (
    <div className={`weather-map weather-map--${mode}`} data-grid-status={gridStatus}>
      <div ref={containerRef} className="weather-map__canvas" />
      {mode === 'full' && gridStatus === 'loading' && (
        <div className="weather-map__status" role="status">
          <span className="spinner spinner--sm" />
          <span>Loading {layer === 'airQuality' ? 'air quality' : layer} layer…</span>
        </div>
      )}
      {mode === 'full' && gridStatus === 'error' && (
        <div className="weather-map__status weather-map__status--error" role="status">
          <span>Layer data is unavailable right now.</span>
          <button type="button" onClick={() => setGridRetry((value) => value + 1)}>
            Retry
          </button>
        </div>
      )}
      {mapError && (
        <div className="weather-map__fallback">
          <span>Map tiles couldn’t be loaded.</span>
        </div>
      )}
    </div>
  );
}
