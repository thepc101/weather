import type {
  DistanceUnit,
  PersistedState,
  PrecipUnit,
  PressureUnit,
  SavedLocation,
  TempUnit,
  TimeFormat,
  UnitSettings,
  WindUnit,
} from '../types/weather';
import { DEFAULT_LOCATIONS } from '../data/defaults';
import { DEFAULT_SETTINGS } from '../data/defaults';

export const STORAGE_KEY = 'weather.state.v1';

const TEMP_UNITS: TempUnit[] = ['f', 'c'];
const WIND_UNITS: WindUnit[] = ['mph', 'kmh', 'ms', 'kn'];
const PRECIP_UNITS: PrecipUnit[] = ['in', 'mm'];
const PRESSURE_UNITS: PressureUnit[] = ['inhg', 'hpa', 'mmhg'];
const DISTANCE_UNITS: DistanceUnit[] = ['mi', 'km'];
const TIME_FORMATS: TimeFormat[] = ['12h', '24h'];

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeLocation(value: unknown): SavedLocation | null {
  if (!isRecord(value)) return null;
  const { id, name, latitude, longitude } = value;
  if (typeof id !== 'string' || id.trim() === '') return null;
  if (typeof name !== 'string' || name.trim() === '') return null;
  if (typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return null;
  }
  if (typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return null;
  }
  const location: SavedLocation = {
    id,
    name,
    latitude,
    longitude,
  };
  for (const key of ['admin1', 'country', 'countryCode', 'timezone', 'region'] as const) {
    const field = value[key];
    if (typeof field === 'string' && field.length > 0) location[key] = field;
  }
  if (value.isCurrentLocation === true) location.isCurrentLocation = true;
  return location;
}

function sanitizeSettings(value: unknown): UnitSettings {
  const source = isRecord(value) ? value : {};
  return {
    temperature: pick(source.temperature, TEMP_UNITS, DEFAULT_SETTINGS.temperature),
    wind: pick(source.wind, WIND_UNITS, DEFAULT_SETTINGS.wind),
    precipitation: pick(source.precipitation, PRECIP_UNITS, DEFAULT_SETTINGS.precipitation),
    pressure: pick(source.pressure, PRESSURE_UNITS, DEFAULT_SETTINGS.pressure),
    distance: pick(source.distance, DISTANCE_UNITS, DEFAULT_SETTINGS.distance),
    timeFormat: pick(source.timeFormat, TIME_FORMATS, DEFAULT_SETTINGS.timeFormat),
  };
}

function defaultState(): PersistedState {
  return {
    locations: DEFAULT_LOCATIONS.map((location) => ({ ...location })),
    selectedId: DEFAULT_LOCATIONS[0].id,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadPersistedState(storage: Storage = localStorage): PersistedState {
  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return defaultState();
  }
  if (!raw) return defaultState();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaultState();
  }
  if (!isRecord(parsed)) return defaultState();

  const seen = new Set<string>();
  const locations = Array.isArray(parsed.locations)
    ? parsed.locations
        .map(sanitizeLocation)
        .filter((location): location is SavedLocation => {
          if (!location || seen.has(location.id)) return false;
          seen.add(location.id);
          return true;
        })
    : [];

  const resolvedLocations =
    locations.length > 0 ? locations : DEFAULT_LOCATIONS.map((location) => ({ ...location }));
  const selectedId =
    typeof parsed.selectedId === 'string' && resolvedLocations.some((l) => l.id === parsed.selectedId)
      ? parsed.selectedId
      : resolvedLocations[0].id;

  return {
    locations: resolvedLocations,
    selectedId,
    settings: sanitizeSettings(parsed.settings),
  };
}

export function savePersistedState(state: PersistedState, storage: Storage = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private browsing or full quota — persistence is best-effort.
  }
}
