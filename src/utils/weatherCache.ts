import type { RouteWeatherResponse } from '../data/weatherStopsData';
import { readLocalJson, writeLocalJson } from '../infrastructure/storage/localJsonStorage';

const WEATHER_CACHE_STORAGE_KEY = 'kutch_yatra_weather_cache_v1';

export interface CachedWeatherEntry {
  savedAt: string;
  payload: RouteWeatherResponse;
}

interface WeatherCacheStore {
  latest?: CachedWeatherEntry;
  byScope?: Record<string, CachedWeatherEntry>;
}

function isValidWeatherPayload(value: unknown): value is RouteWeatherResponse {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<RouteWeatherResponse>;
  return (
    typeof candidate.fetchedAt === 'string' &&
    Boolean(candidate.stops) &&
    typeof candidate.stops === 'object' &&
    Object.keys(candidate.stops as Record<string, unknown>).length > 0
  );
}

export function readWeatherCache(scopeKey = 'kutch-yatra-2026'): CachedWeatherEntry | null {
  const store = readLocalJson<WeatherCacheStore>(WEATHER_CACHE_STORAGE_KEY, {});
  const scoped = store.byScope?.[scopeKey];
  if (scoped && isValidWeatherPayload(scoped.payload)) {
    return scoped;
  }
  if (scopeKey === 'kutch-yatra-2026' && store.latest && isValidWeatherPayload(store.latest.payload)) {
    return store.latest;
  }
  return null;
}

export function writeWeatherCache(
  payload: RouteWeatherResponse,
  scopeKey = 'kutch-yatra-2026',
): CachedWeatherEntry | null {
  if (typeof window === 'undefined' || !isValidWeatherPayload(payload)) {
    return null;
  }
  const existing = readLocalJson<WeatherCacheStore>(WEATHER_CACHE_STORAGE_KEY, {});
  const entry: CachedWeatherEntry = {
    savedAt: new Date().toISOString(),
    payload,
  };
  const nextStore: WeatherCacheStore = {
    latest: scopeKey === 'kutch-yatra-2026' ? entry : existing.latest,
    byScope: {
      ...(existing.byScope ?? {}),
      [scopeKey]: entry,
    },
  };
  writeLocalJson(WEATHER_CACHE_STORAGE_KEY, nextStore);
  return entry;
}
