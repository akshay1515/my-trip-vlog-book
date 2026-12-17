import type { RouteWeatherResponse } from '../data/weatherStopsData';
import { readLocalJson, writeLocalJson } from '../infrastructure/storage/localJsonStorage';

const WEATHER_CACHE_STORAGE_KEY = 'kutch_yatra_weather_cache_v1';

export interface CachedWeatherEntry {
  savedAt: string;
  payload: RouteWeatherResponse;
}

interface WeatherCacheStore {
  latest?: CachedWeatherEntry;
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

export function readWeatherCache(): CachedWeatherEntry | null {
  const store = readLocalJson<WeatherCacheStore>(WEATHER_CACHE_STORAGE_KEY, {});
  if (store.latest && isValidWeatherPayload(store.latest.payload)) {
    return store.latest;
  }
  return null;
}

export function writeWeatherCache(
  payload: RouteWeatherResponse,
): CachedWeatherEntry | null {
  if (typeof window === 'undefined' || !isValidWeatherPayload(payload)) {
    return null;
  }
  const entry: CachedWeatherEntry = {
    savedAt: new Date().toISOString(),
    payload,
  };
  writeLocalJson(WEATHER_CACHE_STORAGE_KEY, { latest: entry } satisfies WeatherCacheStore);
  return entry;
}
