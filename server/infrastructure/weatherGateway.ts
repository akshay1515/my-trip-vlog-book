import fs from 'fs';
import {
  DATA_DIR,
  OM_CACHE_TTL_MS,
  OWM_CACHE_TTL_MS,
  OWM_DAILY_CALL_LIMIT,
  OWM_QUOTA_PATH,
  WEATHER_STOPS,
} from '../config/constants.ts';
import {
  buildOpenMeteoMultiStopUrl,
  mapOpenMeteoStopsResponse,
} from '../../src/domain/weather/openMeteoMapper.ts';
import type { StopWeatherSnapshot } from '../../src/data/weatherStopsData.ts';

interface OwmDailyQuota {
  date: string;
  count: number;
}

interface CachedWeather {
  expiresAt: number;
  payload: Record<string, unknown>;
}

let owmQuotaMem: OwmDailyQuota | null = null;
let cachedWeather: CachedWeather | null = null;
let inFlightWeather: Promise<Record<string, unknown>> | null = null;

function getIstDateKey(nowMs = Date.now()): string {
  return new Date(nowMs + 19800 * 1000).toISOString().slice(0, 10);
}

function loadOwmDailyQuota(nowMs = Date.now()): OwmDailyQuota {
  const todayIst = getIstDateKey(nowMs);
  if (owmQuotaMem && owmQuotaMem.date === todayIst) {
    return owmQuotaMem;
  }
  try {
    if (fs.existsSync(OWM_QUOTA_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(OWM_QUOTA_PATH, 'utf8')) as Partial<OwmDailyQuota>;
      if (
        parsed.date === todayIst &&
        typeof parsed.count === 'number' &&
        Number.isFinite(parsed.count) &&
        parsed.count >= 0
      ) {
        owmQuotaMem = { date: todayIst, count: Math.min(OWM_DAILY_CALL_LIMIT, Math.floor(parsed.count)) };
        return owmQuotaMem;
      }
    }
  } catch {
    // Ignore corrupt quota file and reset cleanly for today
  }
  owmQuotaMem = { date: todayIst, count: 0 };
  return owmQuotaMem;
}

function persistOwmDailyQuota(quota: OwmDailyQuota): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${OWM_QUOTA_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(quota), 'utf8');
    fs.renameSync(tmpPath, OWM_QUOTA_PATH);
  } catch {
    // Keep in-memory quota authoritative even if disk write fails
  }
}

function reserveOwmCalls(callsNeeded: number, nowMs = Date.now()): { allowed: boolean } {
  const quota = loadOwmDailyQuota(nowMs);
  if (callsNeeded <= 0 || quota.count + callsNeeded > OWM_DAILY_CALL_LIMIT) {
    return { allowed: false };
  }
  const next: OwmDailyQuota = { date: quota.date, count: quota.count + callsNeeded };
  owmQuotaMem = next;
  persistOwmDailyQuota(next);
  return { allowed: true };
}

function mapOwmConditionToWmo(owmId: number | undefined): number {
  if (typeof owmId !== 'number' || !Number.isFinite(owmId)) return 1;
  if (owmId >= 200 && owmId < 300) return 95;
  if (owmId >= 300 && owmId < 400) return 51;
  if (owmId >= 500 && owmId < 600) return 61;
  if (owmId >= 700 && owmId < 800) return 45;
  if (owmId === 800) return 0;
  if (owmId === 801 || owmId === 802) return 2;
  if (owmId === 803 || owmId === 804) return 3;
  return 1;
}

async function enrichWithOpenWeatherMap(
  stops: Record<string, StopWeatherSnapshot>,
  owmApiKey: string,
  signal: AbortSignal,
): Promise<boolean> {
  const currentQuota = loadOwmDailyQuota(Date.now());
  const remainingBefore = OWM_DAILY_CALL_LIMIT - currentQuota.count;
  const fullBatchCalls = WEATHER_STOPS.length * 2;
  const currentOnlyCalls = WEATHER_STOPS.length;

  const includeOwmForecast = remainingBefore >= fullBatchCalls;
  const callsToReserve = includeOwmForecast
    ? fullBatchCalls
    : remainingBefore >= currentOnlyCalls
      ? currentOnlyCalls
      : 0;

  if (!reserveOwmCalls(callsToReserve, Date.now()).allowed) {
    return false;
  }

  const owmResults = await Promise.all(
    WEATHER_STOPS.map(async (stopMeta) => {
      const currentUrl = new URL('https://api.openweathermap.org/data/2.5/weather');
      currentUrl.searchParams.set('lat', String(stopMeta.lat));
      currentUrl.searchParams.set('lon', String(stopMeta.lon));
      currentUrl.searchParams.set('units', 'metric');
      currentUrl.searchParams.set('appid', owmApiKey);

      const curPromise = fetch(currentUrl.toString(), { signal, headers: { Accept: 'application/json' } });

      let fcPromise: Promise<Response | null> = Promise.resolve(null);
      if (includeOwmForecast) {
        const forecastUrl = new URL('https://api.openweathermap.org/data/2.5/forecast');
        forecastUrl.searchParams.set('lat', String(stopMeta.lat));
        forecastUrl.searchParams.set('lon', String(stopMeta.lon));
        forecastUrl.searchParams.set('units', 'metric');
        forecastUrl.searchParams.set('appid', owmApiKey);
        fcPromise = fetch(forecastUrl.toString(), { signal, headers: { Accept: 'application/json' } });
      }

      const [curRes, fcRes] = await Promise.all([curPromise, fcPromise]);
      if (!curRes.ok) {
        throw new Error(`OpenWeatherMap current status ${curRes.status}`);
      }
      const owmCurrent = (await curRes.json()) as {
        dt?: number;
        visibility?: number;
        main?: { temp?: number; feels_like?: number; humidity?: number; pressure?: number };
        wind?: { speed?: number; deg?: number; gust?: number };
        weather?: Array<{ id?: number }>;
      };
      const owmForecast =
        fcRes && fcRes.ok
          ? ((await fcRes.json()) as {
              list?: Array<{
                dt?: number;
                pop?: number;
                main?: { temp_min?: number; temp_max?: number };
                wind?: { speed?: number };
                weather?: Array<{ id?: number }>;
              }>;
            })
          : null;
      return { id: stopMeta.id, owmCurrent, owmForecast };
    }),
  );

  for (const { id, owmCurrent, owmForecast } of owmResults) {
    const target = stops[id];
    if (!target) continue;
    const speedMs = owmCurrent.wind?.speed;
    const gustMs = owmCurrent.wind?.gust;
    const owmCondId = owmCurrent.weather?.[0]?.id;

    target.current = {
      ...target.current,
      time:
        typeof owmCurrent.dt === 'number'
          ? new Date(owmCurrent.dt * 1000).toISOString()
          : target.current.time,
      temperature: owmCurrent.main?.temp ?? target.current.temperature,
      apparentTemperature: owmCurrent.main?.feels_like ?? target.current.apparentTemperature,
      humidity: owmCurrent.main?.humidity ?? target.current.humidity,
      windSpeed:
        typeof speedMs === 'number' ? Number((speedMs * 3.6).toFixed(1)) : target.current.windSpeed,
      windDirection: owmCurrent.wind?.deg ?? target.current.windDirection,
      windGusts:
        typeof gustMs === 'number' ? Number((gustMs * 3.6).toFixed(1)) : target.current.windGusts,
      pressureHpa:
        typeof owmCurrent.main?.pressure === 'number' ? Math.round(owmCurrent.main.pressure) : undefined,
      visibilityKm:
        typeof owmCurrent.visibility === 'number'
          ? Number((owmCurrent.visibility / 1000).toFixed(1))
          : undefined,
      weatherCode:
        typeof owmCondId === 'number' ? mapOwmConditionToWmo(owmCondId) : target.current.weatherCode,
      liveProvider: 'openweather',
    };

    if (Array.isArray(owmForecast?.list) && owmForecast.list.length > 0) {
      const byIstDate = new Map<
        string,
        { min: number; max: number; maxPop: number; maxWindKmh: number; wmoCodes: number[] }
      >();
      for (const slot of owmForecast.list) {
        if (typeof slot.dt !== 'number') continue;
        const istDate = new Date((slot.dt + 19800) * 1000).toISOString().slice(0, 10);
        const tMin = typeof slot.main?.temp_min === 'number' ? slot.main.temp_min : undefined;
        const tMax = typeof slot.main?.temp_max === 'number' ? slot.main.temp_max : undefined;
        const popPct = typeof slot.pop === 'number' ? Math.round(slot.pop * 100) : 0;
        const windKmh =
          typeof slot.wind?.speed === 'number' ? Number((slot.wind.speed * 3.6).toFixed(1)) : 0;
        const code = mapOwmConditionToWmo(slot.weather?.[0]?.id);
        const bucket = byIstDate.get(istDate);
        if (!bucket) {
          byIstDate.set(istDate, {
            min: tMin ?? tMax ?? 20,
            max: tMax ?? tMin ?? 20,
            maxPop: popPct,
            maxWindKmh: windKmh,
            wmoCodes: [code],
          });
        } else {
          if (tMin !== undefined) bucket.min = Math.min(bucket.min, tMin);
          if (tMax !== undefined) bucket.max = Math.max(bucket.max, tMax);
          bucket.maxPop = Math.max(bucket.maxPop, popPct);
          bucket.maxWindKmh = Math.max(bucket.maxWindKmh, windKmh);
          bucket.wmoCodes.push(code);
        }
      }

      target.daily = target.daily.map((dayRow) => {
        const agg = byIstDate.get(dayRow.date);
        if (!agg) return dayRow;
        const middayCode = agg.wmoCodes[Math.floor(agg.wmoCodes.length / 2)] ?? dayRow.weatherCode;
        return {
          ...dayRow,
          tempMin: Math.min(dayRow.tempMin, agg.min),
          tempMax: Math.max(dayRow.tempMax, agg.max),
          precipProbMax: agg.maxPop,
          windSpeedMax: Math.max(dayRow.windSpeedMax, agg.maxWindKmh),
          weatherCode: middayCode,
        };
      });
    }
  }

  return true;
}

async function fetchLiveWeatherPayload(): Promise<Record<string, unknown>> {
  const owmApiKey = (process.env.OPENWEATHERMAP_API_KEY ?? '').trim();
  const shouldTryOwm = owmApiKey.length >= 16 && owmApiKey !== 'MY_OPENWEATHERMAP_API_KEY';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);

  try {
    const upstream = await fetch(buildOpenMeteoMultiStopUrl(WEATHER_STOPS, 7), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!upstream.ok) {
      throw new Error(`Open-Meteo HTTP ${upstream.status}`);
    }

    const raw = (await upstream.json()) as unknown;
    const list = Array.isArray(raw) ? raw : [raw];
    if (list.length !== WEATHER_STOPS.length) {
      throw new Error(`Unexpected weather location count: ${list.length}`);
    }

    const stops = mapOpenMeteoStopsResponse(list, WEATHER_STOPS);
    let activeProvider: 'openweather' | 'openmeteo' = 'openmeteo';

    if (shouldTryOwm) {
      try {
        const enriched = await enrichWithOpenWeatherMap(stops, owmApiKey, controller.signal);
        if (enriched) activeProvider = 'openweather';
      } catch {
        activeProvider = 'openmeteo';
      }
    }

    const payload = {
      fetchedAt: new Date().toISOString(),
      activeProvider,
      stops,
    };
    cachedWeather = {
      expiresAt: Date.now() + (activeProvider === 'openweather' ? OWM_CACHE_TTL_MS : OM_CACHE_TTL_MS),
      payload,
    };
    return payload;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function getWeatherSnapshot(
  forceRefresh: boolean,
): Promise<{ payload: Record<string, unknown>; cached: boolean }> {
  if (!forceRefresh && cachedWeather && cachedWeather.expiresAt > Date.now()) {
    return { payload: cachedWeather.payload, cached: true };
  }

  if (inFlightWeather) {
    try {
      const shared = await inFlightWeather;
      return { payload: shared, cached: true };
    } catch {
      // Fall through to a fresh fetch
    }
  }

  const promise = fetchLiveWeatherPayload();
  inFlightWeather = promise;
  try {
    const payload = await promise;
    return { payload, cached: false };
  } catch (err) {
    if (cachedWeather) {
      return { payload: cachedWeather.payload, cached: true };
    }
    throw err;
  } finally {
    if (inFlightWeather === promise) {
      inFlightWeather = null;
    }
  }
}
