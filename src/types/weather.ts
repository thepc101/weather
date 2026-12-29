export type TempUnit = 'f' | 'c';
export type WindUnit = 'mph' | 'kmh' | 'ms' | 'kn';
export type PrecipUnit = 'in' | 'mm';
export type PressureUnit = 'inhg' | 'hpa' | 'mmhg';
export type DistanceUnit = 'mi' | 'km';
export type TimeFormat = '12h' | '24h';

export interface UnitSettings {
  temperature: TempUnit;
  wind: WindUnit;
  precipitation: PrecipUnit;
  pressure: PressureUnit;
  distance: DistanceUnit;
  timeFormat: TimeFormat;
}

export interface SavedLocation {
  id: string;
  name: string;
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  isCurrentLocation?: boolean;
  region?: string;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  isDay: boolean;
  cloudCover: number;
  pressureMsl: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
  visibility: number | null;
  uvIndex: number | null;
  dewPoint: number | null;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  dewPoint: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  cloudCover: number;
  visibility: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
  uvIndex: number;
  pressure: number;
  isDay: boolean;
}

export interface DailyPoint {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  windDirectionDominant: number;
  moonrise: string | null;
  moonset: string | null;
  moonPhase: number;
}

export interface AirQualityData {
  aqi: number;
  pm2_5: number;
  pm10: number;
  ozone: number;
  nitrogenDioxide: number;
  sulphurDioxide: number;
  carbonMonoxide: number;
  yesterdayAqi: number | null;
}

export interface WeatherData {
  location: SavedLocation;
  fetchedAt: number;
  timezone: string;
  utcOffsetSeconds: number;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  minutely: { time: string; precipitation: number }[];
  airQuality?: AirQualityData;
}

export interface LocationSummary {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  isDay: boolean;
  time: string;
}

export interface HourlyColumn {
  kind: 'hour' | 'sunrise' | 'sunset';
  key: string;
  time: string;
  label: string;
  isNow: boolean;
  temperature?: number;
  apparentTemperature?: number;
  weatherCode?: number;
  isDay?: boolean;
  precipitationProbability?: number;
  precipitation?: number;
  windSpeed?: number;
  windDirection?: number;
  eventLabel?: string;
}

export interface DailyRow {
  date: string;
  dayLabel: string;
  isToday: boolean;
  weatherCode: number;
  low: number;
  high: number;
  precipitationProbability: number;
  precipitationSum: number;
  windSpeedMax: number;
  windDirectionDominant: number;
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
  moonrise: string | null;
  moonset: string | null;
  moonPhase: number;
  rangeStart: number;
  rangeEnd: number;
  currentPosition: number | null;
}

export type WeatherIconKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy-rain'
  | 'sleet'
  | 'snow'
  | 'thunderstorm';

export type ThemeName =
  | 'clear-day'
  | 'clear-night'
  | 'partly-day'
  | 'partly-night'
  | 'cloudy-day'
  | 'cloudy-night'
  | 'fog'
  | 'drizzle-day'
  | 'drizzle-night'
  | 'rain-day'
  | 'rain-night'
  | 'snow-day'
  | 'snow-night'
  | 'storm-day'
  | 'storm-night';

export type HourlyMode = 'conditions' | 'precipitation' | 'wind';

export type DetailKind =
  | 'conditions'
  | 'airQuality'
  | 'feelsLike'
  | 'wind'
  | 'uv'
  | 'moon'
  | 'sunrise'
  | 'cloudCover'
  | 'precipitation'
  | 'visibility'
  | 'humidity'
  | 'pressure';

export type MapLayer = 'precipitation' | 'temperature' | 'airQuality' | 'wind';

export interface GridPoint {
  lat: number;
  lon: number;
}

export interface MapGridPoint extends GridPoint {
  value: number;
  direction?: number;
}

export interface MapGridData {
  layer: MapLayer;
  points: MapGridPoint[];
}

export interface RadarFrame {
  time: number;
  path: string;
}

export interface RadarData {
  host: string;
  generated: number;
  frames: RadarFrame[];
  pastCount: number;
  nowcastCount: number;
}

export interface PersistedState {
  locations: SavedLocation[];
  selectedId: string;
  settings: UnitSettings;
}
