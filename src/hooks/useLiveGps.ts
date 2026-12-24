import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLngPoint } from '../types/navigation';

export interface LiveGpsState {
  isTracking: boolean;
  coords: LatLngPoint | null;
  speedMetersPerSec: number | null;
  accuracyMeters: number | null;
  updatedAt: string | null;
  error: string | null;
}

export function useLiveGps() {
  const [state, setState] = useState<LiveGpsState>({
    isTracking: false,
    coords: null,
    speedMetersPerSec: null,
    accuracyMeters: null,
    updatedAt: null,
    error: null,
  });

  const watchIdRef = useRef<number | null>(null);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setState((prev) => ({ ...prev, isTracking: false }));
  }, []);

  const startTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        isTracking: false,
        error: 'GPS location is unavailable on this browser.',
      }));
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setState((prev) => ({ ...prev, isTracking: true, error: null }));

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setState({
          isTracking: true,
          coords: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          },
          speedMetersPerSec: pos.coords.speed,
          accuracyMeters: pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null,
          updatedAt: new Date().toISOString(),
          error: null,
        });
      },
      (err) => {
        setState((prev) => ({
          ...prev,
          isTracking: false,
          error:
            err.code === 1
              ? 'Location permission denied. Enable GPS to compute live ETAs.'
              : 'Waiting for GPS satellite fix…',
        }));
        if (err.code === 1 && watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 12000,
      },
    );
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return {
    gps: state,
    startTracking,
    stopTracking,
    toggleTracking: () => (state.isTracking ? stopTracking() : startTracking()),
  };
}
