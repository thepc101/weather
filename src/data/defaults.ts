import type { SavedLocation, UnitSettings } from '../types/weather';

export const DEFAULT_SETTINGS: UnitSettings = {
  temperature: 'f',
  wind: 'mph',
  precipitation: 'in',
  pressure: 'inhg',
  distance: 'mi',
  timeFormat: '12h',
};

export const METRIC_SETTINGS: UnitSettings = {
  temperature: 'c',
  wind: 'kmh',
  precipitation: 'mm',
  pressure: 'hpa',
  distance: 'km',
  timeFormat: '12h',
};

export const DEFAULT_LOCATIONS: SavedLocation[] = [
  {
    id: 'cupertino',
    name: 'Cupertino',
    admin1: 'California',
    country: 'United States',
    countryCode: 'US',
    latitude: 37.3229,
    longitude: -122.0322,
    timezone: 'America/Los_Angeles',
  },
  {
    id: 'new-york',
    name: 'New York',
    admin1: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
  },
  {
    id: 'london',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
];

/** Best guess from the browser locale for first-time visitors. */
export function localeDefaultSettings(): UnitSettings {
  if (typeof navigator === 'undefined') return { ...DEFAULT_SETTINGS };
  const locale = navigator.language || 'en-US';
  const region = locale.split('-')[1]?.toUpperCase();
  const usesImperial = region === 'US' || region === 'LR' || region === 'MM';
  return usesImperial ? { ...DEFAULT_SETTINGS } : { ...METRIC_SETTINGS };
}
