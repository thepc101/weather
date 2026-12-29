import { useCallback, useEffect, useState } from 'react';
import { fetchWeather, peekWeatherCache } from '../lib/api';
import type { SavedLocation, WeatherData } from '../types/weather';

const REFRESH_INTERVAL = 10 * 60 * 1000;

interface WeatherState {
  key: string;
  data: WeatherData | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

export function makeLocationKey(location: SavedLocation): string {
  return `${location.id}:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong while loading the forecast.';
}

export interface UseWeatherResult {
  data: WeatherData | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => void;
}

export function useWeather(location: SavedLocation): UseWeatherResult {
  const key = makeLocationKey(location);
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<WeatherState>(() => {
    const cached = peekWeatherCache(location);
    return {
      key,
      data: cached ?? null,
      loading: !cached,
      refreshing: false,
      error: null,
    };
  });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const force = reloadToken > 0;
    const cached = peekWeatherCache(location);

    setState((previous) => {
      const previousData = previous.key === key ? previous.data : null;
      const data = cached ?? previousData;
      return {
        key,
        data,
        loading: !data,
        refreshing: Boolean(data),
        error: null,
      };
    });

    fetchWeather(location, controller.signal, { force })
      .then((data) => {
        if (!active) return;
        setState({ key, data, loading: false, refreshing: false, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof Error && error.name === 'AbortError') return;
        setState((previous) =>
          previous.key !== key
            ? previous
            : {
                ...previous,
                loading: false,
                refreshing: false,
                error: errorMessage(error),
              },
        );
      });

    return () => {
      active = false;
      controller.abort();
    };
    // Location coordinates and id are captured by `key`; reloadToken forces a refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reloadToken]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setReloadToken((token) => token + 1);
    }, REFRESH_INTERVAL);
    return () => window.clearInterval(timer);
  }, []);

  const refresh = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const current = state.key === key;
  return {
    data: current ? state.data : null,
    loading: current ? state.loading : true,
    refreshing: current ? state.refreshing : false,
    error: current ? state.error : null,
    refresh,
  };
}
