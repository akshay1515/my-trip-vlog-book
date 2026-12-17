import type { RouteWeatherResponse } from '../data/weatherStopsData';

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

function readStore(): WeatherCacheStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as WeatherCacheStore;
  } catch {
    return {};
  }
}

export function readWeatherCache(): CachedWeatherEntry | null {
  const store = readStore();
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
  try {
    const nextStore: WeatherCacheStore = { latest: entry };
    window.localStorage.setItem(WEATHER_CACHE_STORAGE_KEY, JSON.stringify(nextStore));
    return entry;
  } catch {
    return entry;
  }
}
