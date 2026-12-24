import {
  WEATHER_ROUTE_STOPS,
  type RouteWeatherResponse,
  type WeatherRouteStop,
} from '../../data/weatherStopsData';
import {
  buildOpenMeteoMultiStopUrl,
  mapOpenMeteoStopsResponse,
} from '../../domain/weather/openMeteoMapper';

/** Fetches 7-day multi-stop weather directly from Open-Meteo using the shared domain mapper. */
export async function fetchDirectOpenMeteoForecast(
  forecastDays = 7,
  stopsList: WeatherRouteStop[] = WEATHER_ROUTE_STOPS,
): Promise<RouteWeatherResponse> {
  const targetStops = stopsList.length > 0 ? stopsList : WEATHER_ROUTE_STOPS;
  const res = await fetch(buildOpenMeteoMultiStopUrl(targetStops, forecastDays), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }
  const raw = (await res.json()) as unknown;
  const stops = mapOpenMeteoStopsResponse(raw, targetStops);
  if (Object.keys(stops).length === 0) {
    throw new Error('Open-Meteo returned no stop readings.');
  }
  return {
    fetchedAt: new Date().toISOString(),
    activeProvider: 'openmeteo',
    stops,
  };
}

export interface FetchWeatherOptions {
  forceRefresh?: boolean;
  directDays?: number;
  provider?: string;
  stops?: WeatherRouteStop[];
  isKutchTrip?: boolean;
}

/** Fetches backend-cached weather (OpenWeatherMap/Open-Meteo) with direct Open-Meteo fallback. */
export async function fetchRouteWeatherWithFallback(
  options: FetchWeatherOptions = {},
): Promise<RouteWeatherResponse> {
  const {
    forceRefresh = false,
    directDays = 7,
    provider,
    stops,
    isKutchTrip = true,
  } = options;

  if (!isKutchTrip && stops && stops.length > 0) {
    return fetchDirectOpenMeteoForecast(directDays, stops);
  }

  const params = new URLSearchParams();
  if (forceRefresh) params.set('refresh', '1');
  if (provider) params.set('provider', provider);
  const query = params.toString();
  const endpoint = query ? `/api/weather?${query}` : '/api/weather';

  try {
    const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const parsed = (await res.json()) as RouteWeatherResponse;
      if (parsed?.stops && Object.keys(parsed.stops).length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to direct Open-Meteo when backend proxy is unavailable (e.g. static preview)
  }
  return fetchDirectOpenMeteoForecast(directDays, stops);
}
