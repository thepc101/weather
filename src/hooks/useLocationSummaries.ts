import { useEffect, useRef, useState } from 'react';
import { fetchLocationSummary, peekSummaryCache } from '../lib/api';
import type { LocationSummary, SavedLocation } from '../types/weather';

export interface SummaryState {
  summary?: LocationSummary;
  loading: boolean;
  error: boolean;
}

const SUMMARY_REFRESH = 10 * 60 * 1000;

function buildInitialState(locations: SavedLocation[], previous: Record<string, SummaryState> = {}) {
  const next: Record<string, SummaryState> = {};
  for (const location of locations) {
    const cached = peekSummaryCache(location);
    if (cached) {
      next[location.id] = { summary: cached, loading: false, error: false };
    } else if (previous[location.id]?.summary) {
      next[location.id] = { ...previous[location.id], loading: true, error: false };
    } else {
      next[location.id] = { loading: true, error: false };
    }
  }
  return next;
}

export function useLocationSummaries(locations: SavedLocation[]): Record<string, SummaryState> {
  const [summaries, setSummaries] = useState<Record<string, SummaryState>>(() =>
    buildInitialState(locations),
  );
  const [tick, setTick] = useState(0);
  const locationsRef = useRef(locations);
  locationsRef.current = locations;
  const key = locations
    .map((location) => `${location.id}:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`)
    .join('|');

  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), SUMMARY_REFRESH);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const current = locationsRef.current;

    setSummaries((previous) => buildInitialState(current, previous));

    for (const location of current) {
      if (peekSummaryCache(location)) continue;
      fetchLocationSummary(location, controller.signal)
        .then((summary) => {
          if (!active) return;
          setSummaries((previous) => ({
            ...previous,
            [location.id]: { summary, loading: false, error: false },
          }));
        })
        .catch((error: unknown) => {
          if (!active) return;
          if (error instanceof Error && error.name === 'AbortError') return;
          setSummaries((previous) => ({
            ...previous,
            [location.id]: {
              summary: previous[location.id]?.summary,
              loading: false,
              error: true,
            },
          }));
        });
    }

    return () => {
      active = false;
      controller.abort();
    };
  }, [key, tick]);

  return summaries;
}
