import {
  WEATHER_ROUTE_STOPS,
  type RouteWeatherResponse,
  type StopWeatherSnapshot,
} from '../data/weatherStopsData';
import { t, tr } from '../data/tripData';
import { readWeatherCache, writeWeatherCache } from './weatherCache';
import type {
  JourneyStatus,
  JourneyWeatherSnapshot,
  JourneyWeatherTrigger,
  Lang,
  WeatherTempReadingStop,
} from '../types/trip';

export type TempUnit = 'C' | 'F';

export function convertCelsius(celsius: number, unit: TempUnit): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatLoggedTemp(celsius: number, unit: TempUnit): string {
  return `${Math.round(convertCelsius(celsius, unit))}°${unit}`;
}

export function buildSnapshotFromWeatherPayload(
  payload: RouteWeatherResponse,
  trigger: JourneyWeatherTrigger,
  options?: { dayNumber?: number; stopId?: string },
): JourneyWeatherSnapshot | null {
  const readings: Record<string, WeatherTempReadingStop> = {};

  for (const meta of WEATHER_ROUTE_STOPS) {
    const snap = payload.stops?.[meta.id] as StopWeatherSnapshot | undefined;
    if (!snap?.current || typeof snap.current.temperature !== 'number') continue;
    const temp = Number(snap.current.temperature);
    if (!Number.isFinite(temp)) continue;

    const apparent = Number(snap.current.apparentTemperature ?? temp);
    readings[meta.id] = {
      stopId: meta.id,
      stopName: meta.name.en,
      tempCelsius: Number(temp.toFixed(1)),
      apparentCelsius: Number.isFinite(apparent) ? Number(apparent.toFixed(1)) : Number(temp.toFixed(1)),
      weatherCode: Number.isFinite(snap.current.weatherCode) ? Math.round(snap.current.weatherCode) : 0,
      ...(typeof snap.current.humidity === 'number' && Number.isFinite(snap.current.humidity)
        ? { humidity: Math.round(snap.current.humidity) }
        : {}),
      ...(typeof snap.current.windSpeed === 'number' && Number.isFinite(snap.current.windSpeed)
        ? { windSpeed: Number(snap.current.windSpeed.toFixed(1)) }
        : {}),
    };
  }

  if (Object.keys(readings).length === 0) {
    return null;
  }

  return {
    id: `wlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recordedAt: new Date().toISOString(),
    trigger,
    ...(options?.dayNumber !== undefined ? { dayNumber: options.dayNumber } : {}),
    ...(options?.stopId ? { stopId: options.stopId } : {}),
    provider: payload.activeProvider,
    readings,
  };
}

async function fetchDirectOpenMeteoFallback(): Promise<RouteWeatherResponse | null> {
  try {
    const lats = WEATHER_ROUTE_STOPS.map((s) => s.lat).join(',');
    const lons = WEATHER_ROUTE_STOPS.map((s) => s.lon).join(',');
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day` +
      `&timezone=Asia%2FKolkata&forecast_days=1`;

    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const raw = (await res.json()) as unknown;
    const list = Array.isArray(raw) ? raw : [raw];
    const stops: Record<string, StopWeatherSnapshot> = {};

    for (let i = 0; i < WEATHER_ROUTE_STOPS.length; i++) {
      const meta = WEATHER_ROUTE_STOPS[i];
      const entry = (list[i] ?? {}) as {
        current?: {
          time?: string;
          temperature_2m?: number;
          apparent_temperature?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
          is_day?: number;
        };
      };
      const cur = entry.current ?? {};
      if (typeof cur.temperature_2m !== 'number') continue;

      stops[meta.id] = {
        stopId: meta.id,
        current: {
          time: cur.time ?? new Date().toISOString(),
          temperature: Number(cur.temperature_2m),
          apparentTemperature: Number(cur.apparent_temperature ?? cur.temperature_2m),
          humidity: Number(cur.relative_humidity_2m ?? 0),
          weatherCode: Number(cur.weather_code ?? 0),
          windSpeed: Number(cur.wind_speed_10m ?? 0),
          isDay: cur.is_day !== 0,
          liveProvider: 'openmeteo',
        },
        daily: [],
      };
    }

    if (Object.keys(stops).length === 0) return null;
    return {
      fetchedAt: new Date().toISOString(),
      activeProvider: 'openmeteo',
      stops,
    };
  } catch {
    return null;
  }
}

export async function resolveWeatherPayloadForLogging(
  preferredPayload?: RouteWeatherResponse | null,
): Promise<RouteWeatherResponse | null> {
  if (preferredPayload && Object.keys(preferredPayload.stops ?? {}).length > 0) {
    return preferredPayload;
  }

  const cached = readWeatherCache();
  const TEN_MIN_MS = 10 * 60 * 1000;
  if (cached) {
    const ageMs = Date.now() - new Date(cached.savedAt).getTime();
    if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= TEN_MIN_MS) {
      return cached.payload;
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return cached?.payload ?? null;
  }

  try {
    const apiRes = await fetch('/api/weather', { headers: { Accept: 'application/json' } });
    if (apiRes.ok) {
      const parsed = (await apiRes.json()) as RouteWeatherResponse;
      if (parsed && parsed.stops && Object.keys(parsed.stops).length > 0) {
        writeWeatherCache(parsed);
        return parsed;
      }
    }
  } catch {
    // Fall through to direct Open-Meteo or cache
  }

  const direct = await fetchDirectOpenMeteoFallback();
  if (direct) {
    return direct;
  }

  return cached?.payload ?? null;
}

export interface StopWeatherLogSummary {
  stopId: string;
  stopName: string;
  dayNumber: number;
  count: number;
  minC: number;
  maxC: number;
  avgC: number;
  latestC: number;
  latestWeatherCode: number;
  latestAt: string;
}

export interface JourneyWeatherLogStats {
  snapshotCount: number;
  totalReadingsCount: number;
  firstRecordedAt: string | null;
  lastRecordedAt: string | null;
  overallAvgC: number | null;
  coldest: {
    stopId: string;
    stopName: string;
    tempCelsius: number;
    recordedAt: string;
  } | null;
  warmest: {
    stopId: string;
    stopName: string;
    tempCelsius: number;
    recordedAt: string;
  } | null;
  byStop: StopWeatherLogSummary[];
}

export function computeJourneyWeatherStats(
  weatherLog: JourneyWeatherSnapshot[],
  lang: Lang,
): JourneyWeatherLogStats {
  if (weatherLog.length === 0) {
    return {
      snapshotCount: 0,
      totalReadingsCount: 0,
      firstRecordedAt: null,
      lastRecordedAt: null,
      overallAvgC: null,
      coldest: null,
      warmest: null,
      byStop: [],
    };
  }

  const sorted = [...weatherLog].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
  );

  let coldest: JourneyWeatherLogStats['coldest'] = null;
  let warmest: JourneyWeatherLogStats['warmest'] = null;
  let sumC = 0;
  let totalReadingsCount = 0;

  const stopMetaMap = new Map(WEATHER_ROUTE_STOPS.map((s) => [s.id, s]));
  const perStopAccum = new Map<
    string,
    {
      sum: number;
      count: number;
      min: number;
      max: number;
      latestC: number;
      latestWeatherCode: number;
      latestAt: string;
      fallbackName: string;
    }
  >();

  for (const snap of sorted) {
    for (const reading of Object.values(snap.readings)) {
      const meta = stopMetaMap.get(reading.stopId);
      const displayName = meta ? t(meta.name, lang) : reading.stopName;
      sumC += reading.tempCelsius;
      totalReadingsCount += 1;

      if (!coldest || reading.tempCelsius < coldest.tempCelsius) {
        coldest = {
          stopId: reading.stopId,
          stopName: displayName,
          tempCelsius: reading.tempCelsius,
          recordedAt: snap.recordedAt,
        };
      }
      if (!warmest || reading.tempCelsius > warmest.tempCelsius) {
        warmest = {
          stopId: reading.stopId,
          stopName: displayName,
          tempCelsius: reading.tempCelsius,
          recordedAt: snap.recordedAt,
        };
      }

      const existing = perStopAccum.get(reading.stopId);
      if (!existing) {
        perStopAccum.set(reading.stopId, {
          sum: reading.tempCelsius,
          count: 1,
          min: reading.tempCelsius,
          max: reading.tempCelsius,
          latestC: reading.tempCelsius,
          latestWeatherCode: reading.weatherCode,
          latestAt: snap.recordedAt,
          fallbackName: displayName,
        });
      } else {
        existing.sum += reading.tempCelsius;
        existing.count += 1;
        existing.min = Math.min(existing.min, reading.tempCelsius);
        existing.max = Math.max(existing.max, reading.tempCelsius);
        existing.latestC = reading.tempCelsius;
        existing.latestWeatherCode = reading.weatherCode;
        existing.latestAt = snap.recordedAt;
      }
    }
  }

  const byStop: StopWeatherLogSummary[] = [];
  for (const meta of WEATHER_ROUTE_STOPS) {
    const acc = perStopAccum.get(meta.id);
    if (!acc) continue;
    byStop.push({
      stopId: meta.id,
      stopName: t(meta.name, lang),
      dayNumber: meta.dayNumber,
      count: acc.count,
      minC: acc.min,
      maxC: acc.max,
      avgC: Number((acc.sum / acc.count).toFixed(1)),
      latestC: acc.latestC,
      latestWeatherCode: acc.latestWeatherCode,
      latestAt: acc.latestAt,
    });
  }

  return {
    snapshotCount: sorted.length,
    totalReadingsCount,
    firstRecordedAt: sorted[0]?.recordedAt ?? null,
    lastRecordedAt: sorted[sorted.length - 1]?.recordedAt ?? null,
    overallAvgC: totalReadingsCount > 0 ? Number((sumC / totalReadingsCount).toFixed(1)) : null,
    coldest,
    warmest,
    byStop,
  };
}

export function buildJourneyWeatherSummaryText(
  weatherLog: JourneyWeatherSnapshot[],
  journeyStatus: JourneyStatus,
  lang: Lang,
  unit: TempUnit = 'C',
): string {
  const stats = computeJourneyWeatherStats(weatherLog, lang);
  if (stats.snapshotCount === 0) return '';

  const header = tr(
    lang,
    'KUTCH YATRA — Recorded Journey Temperatures',
    'કચ્છ યાત્રા — પ્રવાસ દરમિયાન નોંધાયેલ તાપમાન',
    'कच्छ यात्रा — यात्रा के दौरान दर्ज तापमान',
  );

  const windowLine = journeyStatus.startedAt
    ? `${tr(lang, 'Window', 'સમયગાળો', 'अवधि')}: ${new Date(journeyStatus.startedAt).toLocaleString(
        lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
      )}${
        journeyStatus.finishedAt
          ? ` → ${new Date(journeyStatus.finishedAt).toLocaleString(
              lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
            )}`
          : ''
      }`
    : '';

  const highlightsLine = [
    stats.coldest
      ? `${tr(lang, 'Coldest', 'સૌથી ઠંડું', 'सबसे ठंडा')}: ${formatLoggedTemp(stats.coldest.tempCelsius, unit)} (${stats.coldest.stopName})`
      : '',
    stats.warmest
      ? `${tr(lang, 'Warmest', 'સૌથી ગરમ', 'सबसे गर्म')}: ${formatLoggedTemp(stats.warmest.tempCelsius, unit)} (${stats.warmest.stopName})`
      : '',
    stats.overallAvgC !== null
      ? `${tr(lang, 'Average', 'સરેરાશ', 'औसत')}: ${formatLoggedTemp(stats.overallAvgC, unit)}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const stopLines = stats.byStop.map(
    (s) =>
      `• ${s.stopName}: ${formatLoggedTemp(s.minC, unit)} – ${formatLoggedTemp(s.maxC, unit)} (${tr(lang, 'avg', 'સરેરાશ', 'औसत')} ${formatLoggedTemp(s.avgC, unit)}, ${s.count}x)`,
  );

  return [header, windowLine, highlightsLine, '', ...stopLines].filter(Boolean).join('\n');
}

function escapeCsvField(val: string): string {
  if (/[",\n\r]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function buildJourneyWeatherCsv(weatherLog: JourneyWeatherSnapshot[]): string {
  const header = [
    'Snapshot ID',
    'Recorded At (ISO)',
    'Local Time (IST)',
    'Trigger',
    'Day',
    'Stop ID',
    'Stop Name',
    'Temp (C)',
    'Temp (F)',
    'Feels Like (C)',
    'Humidity (%)',
    'Wind (km/h)',
    'Provider',
  ].join(',');

  const rows: string[] = [header];
  const sorted = [...weatherLog].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
  );

  for (const snap of sorted) {
    const localTime = (() => {
      try {
        return new Date(snap.recordedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      } catch {
        return snap.recordedAt;
      }
    })();

    for (const r of Object.values(snap.readings)) {
      const tempF = Math.round(((r.tempCelsius * 9) / 5 + 32) * 10) / 10;
      rows.push(
        [
          escapeCsvField(snap.id),
          escapeCsvField(snap.recordedAt),
          escapeCsvField(localTime),
          escapeCsvField(snap.trigger),
          snap.dayNumber !== undefined ? String(snap.dayNumber) : '',
          escapeCsvField(r.stopId),
          escapeCsvField(r.stopName),
          String(r.tempCelsius),
          String(tempF),
          String(r.apparentCelsius),
          r.humidity !== undefined ? String(r.humidity) : '',
          r.windSpeed !== undefined ? String(r.windSpeed) : '',
          escapeCsvField(snap.provider ?? 'openmeteo'),
        ].join(','),
      );
    }
  }

  return rows.join('\n');
}
