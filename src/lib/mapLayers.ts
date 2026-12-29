import type { LayerSpecification, Map as MapLibreMap } from 'maplibre-gl';
import type { MapGridData, MapLayer, UnitSettings } from '../types/weather';
import { interpolateHex } from './colors';
import { convertTemp, toDisplayWind } from './units';

export const GRID_SOURCE_ID = 'wx-grid';
export const GRID_RASTER_SOURCE_ID = 'wx-grid-raster';
export const GRID_RASTER_LAYER_ID = 'wx-grid-raster-layer';
export const GRID_LABEL_ID = 'wx-grid-labels';
export const GRID_WIND_ID = 'wx-wind-arrows';
export const WIND_ARROW_IMAGE = 'wind-arrow';
export const RADAR_SOURCE_ID = 'radar-source';
export const RADAR_LAYER_ID = 'radar-layer';

interface RampStop {
  value: number;
  color: string;
}

const TEMP_RAMP_CELSIUS: RampStop[] = [
  { value: -20, color: '#5f73f4' },
  { value: -8, color: '#4a95f5' },
  { value: 2, color: '#39c4e8' },
  { value: 11, color: '#45d0a0' },
  { value: 19, color: '#b9d65a' },
  { value: 25, color: '#f2be45' },
  { value: 31, color: '#ff9440' },
  { value: 38, color: '#ff5b4d' },
];

const WIND_RAMP_KMH: RampStop[] = [
  { value: 0, color: '#56c8f5' },
  { value: 8, color: '#4cd3c0' },
  { value: 16, color: '#63d68d' },
  { value: 26, color: '#f2d24d' },
  { value: 38, color: '#ff9f43' },
  { value: 56, color: '#ff564a' },
  { value: 80, color: '#d455d8' },
];

const AQI_RAMP: RampStop[] = [
  { value: 0, color: '#2fce62' },
  { value: 35, color: '#bfe04a' },
  { value: 55, color: '#ffd60a' },
  { value: 85, color: '#ffb340' },
  { value: 115, color: '#ff8a3d' },
  { value: 155, color: '#ff453a' },
  { value: 205, color: '#bf5af2' },
  { value: 305, color: '#8c2f8f' },
  { value: 420, color: '#6e1f3a' },
];

function rampFor(layer: MapLayer, settings: UnitSettings): RampStop[] {
  if (layer === 'temperature') {
    return TEMP_RAMP_CELSIUS.map((stop) => ({
      value: convertTemp(stop.value, settings.temperature),
      color: stop.color,
    }));
  }
  if (layer === 'wind') {
    return WIND_RAMP_KMH.map((stop) => ({
      value: toDisplayWind(stop.value, settings.wind),
      color: stop.color,
    }));
  }
  return AQI_RAMP;
}

export function sampleRampColor(stops: RampStop[], value: number): string {
  if (stops.length === 0) return '#55c8f5';
  if (value <= stops[0].value) return stops[0].color;
  const last = stops[stops.length - 1];
  if (value >= last.value) return last.color;
  for (let index = 0; index < stops.length - 1; index++) {
    const from = stops[index];
    const to = stops[index + 1];
    if (value >= from.value && value <= to.value) {
      const amount = (value - from.value) / (to.value - from.value || 1);
      return interpolateHex(from.color, to.color, amount);
    }
  }
  return last.color;
}

function hexToRgb(color: string): [number, number, number] {
  const clean = color.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

export interface GridRaster {
  url: string;
  coordinates: [[number, number], [number, number], [number, number], [number, number]];
}

/**
 * Turns the 8×8 sample grid into a smooth, georeferenced heat-map image using
 * inverse-distance weighting. This gives Apple Maps–style continuous fields
 * instead of visible circles around each sample point.
 */
export function createGridRaster(data: MapGridData, settings: UnitSettings): GridRaster | null {
  if (data.points.length === 0 || typeof document === 'undefined') return null;
  const stops = rampFor(data.layer, settings);
  const lons = data.points.map((point) => point.lon);
  const lats = data.points.map((point) => point.lat);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  if (!(maxLon > minLon) || !(maxLat > minLat)) return null;

  const width = 200;
  const height = 156;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(width, height);
  const pixels = image.data;
  const cosLat = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180) || 1;
  const points = data.points;

  for (let y = 0; y < height; y++) {
    const lat = maxLat - ((y + 0.5) / height) * (maxLat - minLat);
    for (let x = 0; x < width; x++) {
      const lon = minLon + ((x + 0.5) / width) * (maxLon - minLon);
      let weightSum = 0;
      let valueSum = 0;
      for (const point of points) {
        const dx = (point.lon - lon) * cosLat;
        const dy = point.lat - lat;
        const distance = Math.sqrt(dx * dx + dy * dy) + 0.09;
        const weight = 1 / (distance * distance);
        weightSum += weight;
        valueSum += weight * point.value;
      }
      const value = weightSum > 0 ? valueSum / weightSum : 0;
      const [r, g, b] = hexToRgb(sampleRampColor(stops, value));

      // Feather the image border so the overlay dissolves into the base map.
      const edge = Math.min(x, width - 1 - x, y, height - 1 - y);
      const feather = Math.min(1, edge / (width * 0.055));
      const fade = feather * feather * (3 - 2 * feather);
      const alpha = Math.round(226 * fade);

      const offset = (y * width + x) * 4;
      pixels[offset] = r;
      pixels[offset + 1] = g;
      pixels[offset + 2] = b;
      pixels[offset + 3] = alpha;
    }
  }
  context.putImageData(image, 0, 0);

  return {
    url: canvas.toDataURL('image/png'),
    coordinates: [
      [minLon, maxLat],
      [maxLon, maxLat],
      [maxLon, minLat],
      [minLon, minLat],
    ],
  };
}

export function gridLabelLayer(): LayerSpecification {
  return {
    id: GRID_LABEL_ID,
    type: 'symbol',
    source: GRID_SOURCE_ID,
    layout: {
      'text-field': ['get', 'label'],
      'text-font': ['Noto Sans Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 4, 9.5, 7, 12.5],
      'text-allow-overlap': true,
      'text-ignore-placement': true,
      'text-padding': 2,
    },
    paint: {
      'text-color': '#17263f',
      'text-halo-color': 'rgba(255,255,255,.92)',
      'text-halo-width': 1.5,
    },
  } as unknown as LayerSpecification;
}

export function windArrowLayer(): LayerSpecification {
  return {
    id: GRID_WIND_ID,
    type: 'symbol',
    source: GRID_SOURCE_ID,
    layout: {
      'icon-image': WIND_ARROW_IMAGE,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.5, 7, 0.92],
      'icon-rotate': ['get', 'directionTo'],
      'icon-rotation-alignment': 'map',
      'icon-pitch-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-opacity': 0.95,
    },
  } as unknown as LayerSpecification;
}

export interface GridFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: {
      value: number;
      label: string;
      directionTo: number;
    };
  }>;
}

export function buildGridFeatures(data: MapGridData): GridFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: data.points.map((point) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [point.lon, point.lat] },
      properties: {
        value: point.value,
        label:
          data.layer === 'temperature'
            ? `${Math.round(point.value)}°`
            : data.layer === 'airQuality'
              ? `${Math.round(point.value)}`
              : '',
        directionTo: ((point.direction ?? 0) + 180) % 360,
      },
    })),
  };
}

/** Adds the wind arrow sprite to the map style once. */
export function addWindArrowImage(map: MapLibreMap): void {
  if (map.hasImage(WIND_ARROW_IMAGE)) return;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.translate(size / 2, size / 2);
  context.beginPath();
  context.moveTo(0, -27);
  context.lineTo(13, -8);
  context.lineTo(5, -8);
  context.lineTo(5, 23);
  context.lineTo(-5, 23);
  context.lineTo(-5, -8);
  context.lineTo(-13, -8);
  context.closePath();
  context.lineJoin = 'round';
  context.strokeStyle = 'rgba(9,22,44,.72)';
  context.lineWidth = 5;
  context.stroke();
  context.fillStyle = '#ffffff';
  context.fill();
  const imageData = context.getImageData(0, 0, size, size);
  map.addImage(WIND_ARROW_IMAGE, imageData, { pixelRatio: 2 });
}

/** Finds the first symbol layer in the base style so overlays sit under labels. */
export function firstSymbolLayerId(map: MapLibreMap): string | undefined {
  const layers = map.getStyle()?.layers ?? [];
  return layers.find((layer) => layer.type === 'symbol')?.id;
}
