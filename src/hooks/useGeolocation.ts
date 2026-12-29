import { useCallback, useState } from 'react';
import { reverseGeocode } from '../lib/api';
import type { SavedLocation } from '../types/weather';

interface Options {
  onFound: (location: SavedLocation) => void;
  onError: (message: string) => void;
}

const GEO_ERRORS: Record<number, string> = {
  1: 'Location access is off. Allow location access in your browser to use My Location.',
  2: 'Your location is unavailable right now. Please try again.',
  3: 'The location request timed out. Please try again.',
};

export function useGeolocation({ onFound, onError }: Options) {
  const [locating, setLocating] = useState(false);

  const locate = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      onError('Location services are not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let details: Awaited<ReturnType<typeof reverseGeocode>> = {};
        try {
          details = await reverseGeocode(latitude, longitude);
        } catch {
          // Reverse geocoding is optional; coordinates are enough for a forecast.
        }
        let timezone: string | undefined;
        try {
          timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch {
          timezone = undefined;
        }
        setLocating(false);
        onFound({
          id: 'my-location',
          name: 'My Location',
          latitude,
          longitude,
          isCurrentLocation: true,
          timezone,
          ...details,
        });
      },
      (error) => {
        setLocating(false);
        onError(GEO_ERRORS[error.code] ?? 'Unable to determine your location.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }, [onError, onFound]);

  return { locate, locating };
}
