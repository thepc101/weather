import type {
  AirQualityData,
  CurrentWeather,
  DailyPoint,
  GridPoint,
  HourlyPoint,
  LocationSummary,
  MapGridData,
  MapGridPoint,
  MapLayer,
  RadarData,
  RadarFrame,
  SavedLocation,
  UnitSettings,
  WeatherData,
} from '../types/weather';
import { buildGridPoints } from './transforms';
import { convertTemp, toDisplayWind } from './units';

const FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const RADAR_BASE = 'https://api.rainviewer.com/public/weather-maps.json';
const REVERSE_BASE = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

const WEATHER_TTL = 10 * 60 * 1000;
const SUMMARY_TTL = 10 * 60 * 1000;
const RADAR_TTL = 5 * 60 * 1000;
const GRID_TTL = 10 * 60 * 1000;

type Rec = Record<string, unknown>;

interface CacheEntry<T> {
  data: T;
  at: number;
}

const weatherCache = new Map<string, CacheEntry<WeatherData>>();
const summaryCache = new Map<string, CacheEntry<LocationSummary>>();
const gridCache = new Map<string, CacheEntry<MapGridData>>();
let radarCache: CacheEntry<RadarData> | null = null;

export function clearApiCaches(): void {
  weatherCache.clear();
  summaryCache.clear();
  gridCache.clear();
  radarCache = null;
}

function isFresh(entry: CacheEntry<unknown> | null | undefined, ttl: number): boolean {
  return Boolean(entry) && Date.now() - (entry as CacheEntry<unknown>).at < ttl;
}

function cacheKey(location: SavedLocation): string {
  return `${location.id}:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
}

export function peekWeatherCache(location: SavedLocation): WeatherData | undefined {
  const entry = weatherCache.get(cacheKey(location));
  return isFresh(entry, WEATHER_TTL) ? entry?.data : undefined;
}

export function peekSummaryCache(location: SavedLocation): LocationSummary | undefined {
  const entry = summaryCache.get(cacheKey(location));
  return isFresh(entry, SUMMARY_TTL) ? entry?.data : undefined;
}

function rec(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function at(container: Rec, key: string, index: number): unknown {
  const values = container[key];
  return Array.isArray(values) ? values[index] : undefined;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

async function requestJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new Error('Weather service is unreachable. Check your connection and try again.');
  }
  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Weather service is busy. Please try again in a moment.');
    }
    throw new Error(`Weather service returned an error (${response.status}). Please try again.`);
  }
  try {
    return await response.json();
  } catch {
    throw new Error('Weather service returned an unreadable response.');
  }
}

function parseForecast(rawJson: unknown, location: SavedLocation): WeatherData {
  const raw = rec(rawJson);
  const currentRaw = rec(raw.current);
  const hourlyRaw = rec(raw.hourly);
  const dailyRaw = rec(raw.daily);
  const minutelyRaw = rec(raw.minutely_15);

  const hourlyTimes = list(hourlyRaw.time).map((value) => str(value));
  const hourly: HourlyPoint[] = hourlyTimes.map((time, index) => ({
    time,
    temperature: num(at(hourlyRaw, 'temperature_2m', index)),
    apparentTemperature: num(at(hourlyRaw, 'apparent_temperature', index)),
    humidity: num(at(hourlyRaw, 'relative_humidity_2m', index)),
    dewPoint: num(at(hourlyRaw, 'dew_point_2m', index)),
    precipitationProbability: num(at(hourlyRaw, 'precipitation_probability', index)),
    precipitation: num(at(hourlyRaw, 'precipitation', index)),
    weatherCode: num(at(hourlyRaw, 'weather_code', index)),
    cloudCover: num(at(hourlyRaw, 'cloud_cover', index)),
    visibility: num(at(hourlyRaw, 'visibility', index)),
    windSpeed: num(at(hourlyRaw, 'wind_speed_10m', index)),
    windDirection: num(at(hourlyRaw, 'wind_direction_10m', index)),
    windGusts: num(at(hourlyRaw, 'wind_gusts_10m', index)),
    uvIndex: num(at(hourlyRaw, 'uv_index', index)),
    pressure: num(at(hourlyRaw, 'pressure_msl', index)),
    isDay: num(at(hourlyRaw, 'is_day', index)) === 1,
  }));

  const dailyTimes = list(dailyRaw.time).map((value) => str(value));
  const daily: DailyPoint[] = dailyTimes.map((date, index) => ({
    date,
    weatherCode: num(at(dailyRaw, 'weather_code', index)),
    tempMax: num(at(dailyRaw, 'temperature_2m_max', index)),
    tempMin: num(at(dailyRaw, 'temperature_2m_min', index)),
    sunrise: str(at(dailyRaw, 'sunrise', index)),
    sunset: str(at(dailyRaw, 'sunset', index)),
    uvIndexMax: num(at(dailyRaw, 'uv_index_max', index)),
    precipitationSum: num(at(dailyRaw, 'precipitation_sum', index)),
    precipitationProbabilityMax: num(at(dailyRaw, 'precipitation_probability_max', index)),
    windSpeedMax: num(at(dailyRaw, 'wind_speed_10m_max', index)),
    windDirectionDominant: num(at(dailyRaw, 'wind_direction_10m_dominant', index)),
    moonrise: typeof at(dailyRaw, 'moonrise', index) === 'string' ? str(at(dailyRaw, 'moonrise', index)) : null,
    moonset: typeof at(dailyRaw, 'moonset', index) === 'string' ? str(at(dailyRaw, 'moonset', index)) : null,
    moonPhase: num(at(dailyRaw, 'moon_phase', index)),
  }));

  const currentTime = str(currentRaw.time, hourly[0]?.time ?? '');
  const currentHourKey = currentTime.slice(0, 13);
  let hourIndex = hourly.findIndex((point) => point.time.slice(0, 13) === currentHourKey);
  if (hourIndex < 0) hourIndex = 0;
  const hourPoint = hourly[hourIndex];

  const current: CurrentWeather = {
    time: currentTime,
    temperature: num(currentRaw.temperature_2m, hourPoint?.temperature ?? 0),
    apparentTemperature: num(currentRaw.apparent_temperature, hourPoint?.apparentTemperature ?? 0),
    humidity: num(currentRaw.relative_humidity_2m, hourPoint?.humidity ?? 0),
    precipitation: num(currentRaw.precipitation, 0),
    weatherCode: num(currentRaw.weather_code, hourPoint?.weatherCode ?? 0),
    isDay: num(currentRaw.is_day, hourPoint?.isDay ? 1 : 0) === 1,
    cloudCover: num(currentRaw.cloud_cover, hourPoint?.cloudCover ?? 0),
    pressureMsl: num(currentRaw.pressure_msl, hourPoint?.pressure ?? 0),
    windSpeed: num(currentRaw.wind_speed_10m, hourPoint?.windSpeed ?? 0),
    windDirection: num(currentRaw.wind_direction_10m, hourPoint?.windDirection ?? 0),
    windGusts: num(currentRaw.wind_gusts_10m, hourPoint?.windGusts ?? 0),
    visibility: hourPoint ? hourPoint.visibility : null,
    uvIndex: hourPoint ? hourPoint.uvIndex : (daily[0]?.uvIndexMax ?? null),
    dewPoint: hourPoint ? hourPoint.dewPoint : null,
  };

  const minutelyTimes = list(minutelyRaw.time).map((value) => str(value));
  const minutely = minutelyTimes.map((time, index) => ({
    time,
    precipitation: num(at(minutelyRaw, 'precipitation', index)),
  }));

  return {
    location,
    fetchedAt: Date.now(),
    timezone: str(raw.timezone, location.timezone ?? 'auto'),
    utcOffsetSeconds: num(raw.utc_offset_seconds, 0),
    current,
    hourly,
    daily,
    minutely,
  };
}

async function fetchAirQuality(latitude: number, longitude: number, signal?: AbortSignal): Promise<AirQualityData> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
    hourly: 'us_aqi',
    past_days: '1',
    forecast_days: '2',
    timezone: 'auto',
  });
  const raw = rec(await requestJson(`${AIR_QUALITY_BASE}?${params.toString()}`, signal));
  const current = rec(raw.current);
  const aqi = numOrNull(current.us_aqi);
  if (aqi === null) throw new Error('Air quality data is unavailable for this location.');

  const hourlyRaw = rec(raw.hourly);
  const times = list(hourlyRaw.time).map((value) => str(value));
  const values = list(hourlyRaw.us_aqi);
  const currentHourKey = str(current.time).slice(0, 13);
  const index = times.findIndex((time) => time.slice(0, 13) === currentHourKey);
  let yesterdayAqi: number | null = null;
  if (index >= 24) {
    const yesterdayValue = values[index - 24];
    yesterdayAqi = typeof yesterdayValue === 'number' && Number.isFinite(yesterdayValue) ? yesterdayValue : null;
  }

  return {
    aqi,
    pm2_5: num(current.pm2_5),
    pm10: num(current.pm10),
    ozone: num(current.ozone),
    nitrogenDioxide: num(current.nitrogen_dioxide),
    sulphurDioxide: num(current.sulphur_dioxide),
    carbonMonoxide: num(current.carbon_monoxide),
    yesterdayAqi,
  };
}

export async function fetchWeather(
  location: SavedLocation,
  signal?: AbortSignal,
  options: { force?: boolean } = {},
): Promise<WeatherData> {
  const key = cacheKey(location);
  if (!options.force) {
    const cached = weatherCache.get(key);
    if (isFresh(cached, WEATHER_TTL) && cached) return cached.data;
  }

  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(','),
    hourly: [
      'temperature_2m',
      'relative_humidity_2m',
      'dew_point_2m',
      'apparent_temperature',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'visibility',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'uv_index',
      'pressure_msl',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_direction_10m_dominant',
      'moonrise',
      'moonset',
      'moon_phase',
    ].join(','),
    minutely_15: 'precipitation',
    forecast_minutely_15: '8',
    timezone: 'auto',
    forecast_days: '10',
  });

  const [forecastResult, airResult] = await Promise.allSettled([
    requestJson(`${FORECAST_BASE}?${params.toString()}`, signal),
    fetchAirQuality(location.latitude, location.longitude, signal),
  ]);

  if (forecastResult.status === 'rejected') {
    throw forecastResult.reason;
  }
  if (signal?.aborted) {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';
    throw abortError;
  }

  const data = parseForecast(forecastResult.value, location);
  if (airResult.status === 'fulfilled') {
    data.airQuality = airResult.value;
  }
  weatherCache.set(key, { data, at: Date.now() });
  return data;
}

export async function fetchLocationSummary(
  location: SavedLocation,
  signal?: AbortSignal,
): Promise<LocationSummary> {
  const key = cacheKey(location);
  const cached = summaryCache.get(key);
  if (isFresh(cached, SUMMARY_TTL) && cached) return cached.data;

  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,apparent_temperature,weather_code,is_day',
    timezone: 'auto',
  });
  const raw = rec(await requestJson(`${FORECAST_BASE}?${params.toString()}`, signal));
  const current = rec(raw.current);
  const summary: LocationSummary = {
    temperature: num(current.temperature_2m),
    apparentTemperature: num(current.apparent_temperature),
    weatherCode: num(current.weather_code),
    isDay: num(current.is_day) === 1,
    time: str(current.time),
  };
  summaryCache.set(key, { data: summary, at: Date.now() });
  return summary;
}

export async function searchLocations(query: string, signal?: AbortSignal): Promise<SavedLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: '8',
    language: 'en',
    format: 'json',
  });
  const raw = rec(await requestJson(`${GEOCODING_BASE}?${params.toString()}`, signal));
  const results = list(raw.results);
  const locations: SavedLocation[] = [];
  results.forEach((value, index) => {
    const item = rec(value);
    const latitude = numOrNull(item.latitude);
    const longitude = numOrNull(item.longitude);
    const name = str(item.name);
    if (latitude === null || longitude === null || !name) return;
    const idValue = item.id;
    locations.push({
      id: `geo-${typeof idValue === 'number' || typeof idValue === 'string' ? idValue : `${index}-${latitude.toFixed(2)}`}`,
      name,
      admin1: str(item.admin1) || undefined,
      country: str(item.country) || undefined,
      countryCode: str(item.country_code) || undefined,
      latitude,
      longitude,
      timezone: str(item.timezone) || undefined,
    });
  });
  return locations;
}

export interface ReverseGeocodeResult {
  admin1?: string;
  country?: string;
  countryCode?: string;
  region?: string;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: 'en',
  });
  const raw = rec(await requestJson(`${REVERSE_BASE}?${params.toString()}`, signal));
  const locality = str(raw.locality) || str(raw.city);
  return {
    admin1: str(raw.principalSubdivision) || undefined,
    country: str(raw.countryName) || undefined,
    countryCode: str(raw.countryCode) || undefined,
    region: locality || undefined,
  };
}

function parseRadarFrames(rawJson: unknown): RadarData {
  const raw = rec(rawJson);
  const radar = rec(raw.radar);
  const parseFrames = (value: unknown): RadarFrame[] =>
    list(value)
      .map((item) => {
        const frame = rec(item);
        const time = num(frame.time, Number.NaN);
        const path = str(frame.path);
        if (!Number.isFinite(time) || !path) return null;
        return { time, path };
      })
      .filter((frame): frame is RadarFrame => frame !== null);

  const past = parseFrames(radar.past);
  const nowcast = parseFrames(radar.nowcast);
  const frames = [...past, ...nowcast].sort((a, b) => a.time - b.time);
  if (frames.length === 0) throw new Error('Radar data is unavailable right now.');
  return {
    host: str(raw.host, 'https://tilecache.rainviewer.com'),
    generated: num(raw.generated),
    frames,
    pastCount: past.length,
    nowcastCount: nowcast.length,
  };
}

export async function fetchRadarFrames(
  signal?: AbortSignal,
  options: { force?: boolean } = {},
): Promise<RadarData> {
  if (!options.force && isFresh(radarCache, RADAR_TTL) && radarCache) return radarCache.data;
  const raw = await requestJson(RADAR_BASE, signal);
  const radar = parseRadarFrames(raw);
  radarCache = { data: radar, at: Date.now() };
  return radar;
}

export function radarTileUrl(radar: RadarData, frame: RadarFrame, size: 256 | 512 = 256): string {
  return `${radar.host}${frame.path}/${size}/{z}/{x}/{y}/2/1_1.png`;
}

export async function fetchMapGrid(
  layer: MapLayer,
  center: { latitude: number; longitude: number },
  settings: UnitSettings,
  signal?: AbortSignal,
): Promise<MapGridData> {
  if (layer === 'precipitation') return { layer, points: [] };
  // A wide latitude span keeps the overlay covering the map in portrait on
  // phones, where a 16°-wide window shows ~26° of latitude.
  const points: GridPoint[] = buildGridPoints(center.latitude, center.longitude, 8, 8, 26, 16);
  const unitPart =
    layer === 'temperature' ? settings.temperature : layer === 'wind' ? settings.wind : 'aqi';
  const key = `${layer}:${center.latitude.toFixed(2)},${center.longitude.toFixed(2)}:${unitPart}`;
  const cached = gridCache.get(key);
  if (isFresh(cached, GRID_TTL) && cached) return cached.data;

  const latParam = points.map((point) => point.lat).join(',');
  const lonParam = points.map((point) => point.lon).join(',');
  const params = new URLSearchParams({
    latitude: latParam,
    longitude: lonParam,
    timezone: 'auto',
  });

  let url: string;
  if (layer === 'airQuality') {
    params.set('current', 'us_aqi');
    url = `${AIR_QUALITY_BASE}?${params.toString()}`;
  } else {
    params.set(
      'current',
      layer === 'temperature'
        ? 'temperature_2m'
        : 'wind_speed_10m,wind_direction_10m',
    );
    url = `${FORECAST_BASE}?${params.toString()}`;
  }

  const raw = await requestJson(url, signal);
  const results = Array.isArray(raw) ? raw : [raw];
  const mapped: MapGridPoint[] = [];
  results.forEach((value, index) => {
    const point = points[index];
    if (!point) return;
    const item = rec(value);
    const current = rec(item.current);
    const returnedLat = numOrNull(item.latitude) ?? point.lat;
    const returnedLon = numOrNull(item.longitude) ?? point.lon;
    if (layer === 'temperature') {
      const temperature = numOrNull(current.temperature_2m);
      if (temperature === null) return;
      mapped.push({
        lat: returnedLat,
        lon: returnedLon,
        value: convertTemp(temperature, settings.temperature),
      });
    } else if (layer === 'wind') {
      const speed = numOrNull(current.wind_speed_10m);
      if (speed === null) return;
      mapped.push({
        lat: returnedLat,
        lon: returnedLon,
        value: Math.round(toDisplayWind(speed, settings.wind) * 10) / 10,
        direction: num(current.wind_direction_10m),
      });
    } else {
      const aqi = numOrNull(current.us_aqi);
      if (aqi === null) return;
      mapped.push({ lat: returnedLat, lon: returnedLon, value: aqi });
    }
  });

  const data: MapGridData = { layer, points: mapped };
  gridCache.set(key, { data, at: Date.now() });
  return data;
}
