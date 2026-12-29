import { useEffect, useState } from 'react';
import { fetchRadarFrames } from '../lib/api';
import type { RadarData } from '../types/weather';

interface RadarState {
  radar: RadarData | null;
  loading: boolean;
  error: string | null;
}

const RADAR_REFRESH = 5 * 60 * 1000;

export function useRadarFrames(): RadarState {
  const [state, setState] = useState<RadarState>({ radar: null, loading: true, error: null });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const load = (force: boolean) => {
      setState((previous) => ({
        radar: previous.radar,
        loading: !previous.radar,
        error: null,
      }));
      fetchRadarFrames(controller.signal, { force })
        .then((radar) => {
          if (!active) return;
          setState({ radar, loading: false, error: null });
        })
        .catch((error: unknown) => {
          if (!active) return;
          if (error instanceof Error && error.name === 'AbortError') return;
          setState((previous) => ({
            radar: previous.radar,
            loading: false,
            error: error instanceof Error ? error.message : 'Radar data is unavailable right now.',
          }));
        });
    };

    load(false);
    const timer = window.setInterval(() => load(true), RADAR_REFRESH);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return state;
}
