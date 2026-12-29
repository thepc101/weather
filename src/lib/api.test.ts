import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../data/defaults';
import type { SavedLocation } from '../types/weather';
import {
  clearApiCaches,
  fetchLocationSummary,
  fetchMapGrid,
  fetchRadarFrames,
  fetchWeather,
  radarTileUrl,
  searchLocations,
} from './api';

const location: SavedLocation = {
  id: 'cupertino',
  name: 'Cupertino',
  latitude: 37.3229,
  longitude: -122.0322,
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

const forecastRaw = {
  timezone: 'America/Los_Angeles',
  utc_offset_seconds: -28800,
  current: {
    time: '2026-12-29T14:30',
    temperature_2m: 12,
    relative_humidity_2m: 86,
    apparent_temperature: 9.3,
    is_day: 1,
    precipitation: 0.5,
    weather_code: 61,
    cloud_cover: 100,
    pressure_msl: 1004,
    wind_speed_10m: 18.4,
    wind_direction_10m: 153,
    wind_gusts_10m: 55.1,
  },
  hourly: {
    time: ['2026-12-29T13:00', '2026-12-29T14:00', '2026-12-29T15:00'],
    temperature_2m: [11.5, 12, 12.4],
    relative_humidity_2m: [87, 86, 84],
    dew_point_2m: [6, 6.1, 6.2],
    apparent_temperature: [8.8, 9.3, 9.8],
    precipitation_probability: [60, 70, 65],
    precipitation: [0.2, 0.5, 0.4],
    weather_code: [61, 61, 80],
    cloud_cover: [100, 100, 95],
    visibility: [18000, 20000, 21000],
    wind_speed_10m: [17, 18.4, 19],
    wind_direction_10m: [150, 153, 160],
    wind_gusts_10m: [50, 55.1, 48],
    uv_index: [1, 1.2, 1.1],
    pressure_msl: [1004.2, 1004, 1003.8],
    is_day: [1, 1, 1],
  },
  daily: {
    time: ['2026-12-29', '2026-12-30'],
    weather_code: [61, 3],
    temperature_2m_max: [14, 13],
    temperature_2m_min: [8, 7],
    sunrise: ['2026-12-29T07:22', '2026-12-30T07:22'],
    sunset: ['2026-12-29T16:59', '2026-12-30T17:00'],
    uv_index_max: [2.1, 1.8],
    precipitation_sum: [4.2, 0.4],
    precipitation_probability_max: [80, 40],
    wind_speed_10m_max: [28, 19],
    wind_direction_10m_dominant: [170, 220],
    moonrise: ['2026-12-29T23:52', null],
    moonset: ['2026-12-29T11:11', '2026-12-30T11:37'],
    moon_phase: [0.72, 0.75],
  },
  minutely_15: {
    time: ['2026-12-29T14:45', '2026-12-29T15:00'],
    precipitation: [0.2, 0.3],
  },
};

function makeAqRaw() {
  const time: string[] = [];
  const us_aqi: number[] = [];
  for (let hour = 0; hour < 48; hour++) {
    const date = new Date(Date.UTC(2026, 11, 28, hour, 0));
    time.push(date.toISOString().slice(0, 16));
    us_aqi.push(hour === 14 ? 40 : 30);
  }
  // 2026-12-29T14:00 is index 24 + 14 = 38
  us_aqi[38] = 57;
  return {
    current: {
      time: '2026-12-29T14:00',
      us_aqi: 57,
      pm2_5: 12.1,
      pm10: 18.4,
      carbon_monoxide: 180,
      nitrogen_dioxide: 9.2,
      sulphur_dioxide: 0.8,
      ozone: 71,
    },
    hourly: { time, us_aqi },
  };
}

const fetchMock = vi.fn();

beforeEach(() => {
  clearApiCaches();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

function mockWeatherApis() {
  fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('air-quality-api')) return jsonResponse(makeAqRaw());
    return jsonResponse(forecastRaw);
  });
}

describe('fetchWeather', () => {
  it('parses forecast, hourly, daily, minutely and air quality into metric domain data', async () => {
    mockWeatherApis();
    const data = await fetchWeather(location);
    expect(String(fetchMock.mock.calls[0][0])).toContain('forecast_minutely_15=8');
    expect(String(fetchMock.mock.calls[0][0])).toContain('moon_phase');
    expect(data.timezone).toBe('America/Los_Angeles');
    expect(data.current).toMatchObject({
      temperature: 12,
      apparentTemperature: 9.3,
      humidity: 86,
      weatherCode: 61,
      isDay: true,
      visibility: 20000,
      uvIndex: 1.2,
      dewPoint: 6.1,
      windGusts: 55.1,
    });
    expect(data.hourly).toHaveLength(3);
    expect(data.hourly[1]).toMatchObject({ time: '2026-12-29T14:00', temperature: 12, pressure: 1004 });
    expect(data.daily[0]).toMatchObject({
      date: '2026-12-29',
      tempMax: 14,
      tempMin: 8,
      sunrise: '2026-12-29T07:22',
      moonrise: '2026-12-29T23:52',
      moonPhase: 0.72,
    });
    expect(data.daily[1].moonrise).toBeNull();
    expect(data.minutely).toHaveLength(2);
    expect(data.airQuality).toMatchObject({ aqi: 57, yesterdayAqi: 40, pm2_5: 12.1, ozone: 71 });
  });

  it('still resolves when air quality is unavailable', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).includes('air-quality-api')) throw new Error('AQ down');
      return jsonResponse(forecastRaw);
    });
    const data = await fetchWeather(location);
    expect(data.current.temperature).toBe(12);
    expect(data.airQuality).toBeUndefined();
  });

  it('uses a ten minute cache and bypasses it when forced', async () => {
    mockWeatherApis();
    await fetchWeather(location);
    await fetchWeather(location);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await fetchWeather(location, undefined, { force: true });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('throws a friendly error for failed forecast requests', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 503));
    await expect(fetchWeather(location)).rejects.toThrow(/Weather service/i);
  });
});

describe('fetchLocationSummary', () => {
  it('maps current conditions and caches them', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        current: {
          time: '2026-12-29T14:30',
          temperature_2m: 12,
          apparent_temperature: 9.3,
          weather_code: 61,
          is_day: 1,
        },
      }),
    );
    const summary = await fetchLocationSummary(location);
    expect(summary).toEqual({
      temperature: 12,
      apparentTemperature: 9.3,
      weatherCode: 61,
      isDay: true,
      time: '2026-12-29T14:30',
    });
    await fetchLocationSummary(location);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('searchLocations', () => {
  it('skips the network for short queries and maps geocoding results', async () => {
    expect(await searchLocations('a')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(
      jsonResponse({
        results: [
          {
            id: 123,
            name: 'Paris',
            admin1: 'Île-de-France',
            country: 'France',
            country_code: 'FR',
            latitude: 48.8566,
            longitude: 2.3522,
            timezone: 'Europe/Paris',
          },
        ],
      }),
    );
    const results = await searchLocations('Paris');
    expect(results).toEqual([
      {
        id: 'geo-123',
        name: 'Paris',
        admin1: 'Île-de-France',
        country: 'France',
        countryCode: 'FR',
        latitude: 48.8566,
        longitude: 2.3522,
        timezone: 'Europe/Paris',
      },
    ]);
  });
});

describe('radar', () => {
  it('loads frames, caches them and builds tile URLs', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        version: '2.0',
        generated: 1,
        host: 'https://tilecache.rainviewer.com',
        radar: {
          past: [
            { time: 100, path: '/v2/radar/a' },
            { time: 200, path: '/v2/radar/b' },
          ],
          nowcast: [],
        },
      }),
    );
    const radar = await fetchRadarFrames();
    expect(radar.frames).toHaveLength(2);
    expect(radar.pastCount).toBe(2);
    expect(radar.nowcastCount).toBe(0);
    expect(radarTileUrl(radar, radar.frames[1])).toBe(
      'https://tilecache.rainviewer.com/v2/radar/b/256/{z}/{x}/{y}/2/1_1.png',
    );
    await fetchRadarFrames();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('fetchMapGrid', () => {
  it('samples a 64 point grid and converts temperature values to display units', async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse(Array.from({ length: 64 }, () => ({ current: { temperature_2m: 20 } }))),
    );
    const grid = await fetchMapGrid('temperature', { latitude: 37.3229, longitude: -122.0322 }, DEFAULT_SETTINGS);
    expect(grid.layer).toBe('temperature');
    expect(grid.points).toHaveLength(64);
    expect(grid.points[0].value).toBe(68);
    expect(String(fetchMock.mock.calls[0][0])).toContain('latitude=');
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/temperature_2m/);
  });

  it('supports air quality and wind grids', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).includes('air-quality')) {
        return jsonResponse(Array.from({ length: 64 }, (_, i) => ({ current: { us_aqi: 40 + i } })));
      }
      return jsonResponse(
        Array.from({ length: 64 }, () => ({
          current: { wind_speed_10m: 18.4, wind_direction_10m: 225 },
        })),
      );
    });
    const aqi = await fetchMapGrid('airQuality', { latitude: 37, longitude: -122 }, DEFAULT_SETTINGS);
    expect(aqi.points[3].value).toBe(43);
    const wind = await fetchMapGrid('wind', { latitude: 37, longitude: -122 }, DEFAULT_SETTINGS);
    expect(wind.points[0].value).toBe(11.4);
    expect(wind.points[0].direction).toBe(225);
  });
});
