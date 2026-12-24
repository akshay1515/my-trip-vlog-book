import { lookupLocalCoord, type LatLngPoint } from '../data/kutchCoordinates';
import { t } from '../data/tripData';
import { readLocalJson, writeLocalJson } from '../infrastructure/storage/localJsonStorage';
import { geocodePlaceFree } from '../services/freeNavigationService';
import type { Lang, TripDay } from '../types/trip';

export type ElevationSource = 'satellite_dem' | 'kutch_survey' | 'estimated';

export interface ElevationWaypoint {
  id: string;
  stopId: string | null;
  stopIndex: number | null;
  label: string;
  shortLabel: string;
  time: string;
  kmFromStart: number;
  legKm: number;
  elevationMeters: number;
  deltaFromPrevMeters: number;
  gradePercent: number;
  isStopVertex: boolean;
  isClimbSegment: boolean;
  coords: LatLngPoint | null;
}

export interface DayElevationProfile {
  dayNumber: number;
  points: ElevationWaypoint[];
  totalDistanceKm: number;
  totalGainMeters: number;
  totalLossMeters: number;
  minElevationMeters: number;
  peakElevationMeters: number;
  peakLabel: string;
  steepestClimbLabel: string | null;
  steepestClimbGainMeters: number;
  source: ElevationSource;
}

const ELEVATION_CACHE_KEY = 'travel_route_elevation_dem_cache_v1';

/**
 * Verified SRTM / survey elevations (meters ASL) along the Kutch & Gujarat highway corridor
 * so elevation profiles render accurately offline even in White Rann / Dholavira dead zones.
 */
const KUTCH_SURVEY_ELEVATIONS: Array<[string, number]> = [
  ['changodar', 49],
  ['sg highway', 54],
  ['ahmedabad', 53],
  ['dasada', 28],
  ['halvad', 52],
  ['samakhiali', 24],
  ['chirai', 31],
  ['bhachau', 41],
  ['kukma', 94],
  ['smritivan', 156],
  ['swaminarayan temple bhuj', 112],
  ['prag mahal', 114],
  ['hamirsar', 108],
  ['bhuj', 110],
  ['vandhay', 96],
  ['nakhatrana', 118],
  ['kadiya dhro', 138],
  ['ashapura mata no madh', 84],
  ['mata no madh', 84],
  ['dayapar', 58],
  ['koteshwar', 7],
  ['bauter jinalaya', 24],
  ['koday', 22],
  ['vijay vilas', 9],
  ['shyamji krishna varma', 12],
  ['mandvi windfarm', 8],
  ['mandvi beach', 4],
  ['mandvi', 14],
  ['bhujodi', 102],
  ['bhirandiyara', 22],
  ['kalo dungar', 462],
  ['white rann', 6],
  ['dhordo', 8],
  ['road to heaven', 7],
  ['dholavira', 34],
  ['rapar', 68],
  ['santalpur', 19],
  ['radhanpur', 36],
  ['harij', 48],
  ['modhera', 64],
  ['mehsana', 86],
  ['kalol', 98],
];

function lookupKutchSurveyElevation(queryOrTitle: string): number | null {
  const lower = queryOrTitle.toLowerCase();
  for (const [needle, meters] of KUTCH_SURVEY_ELEVATIONS) {
    if (lower.includes(needle)) {
      return meters;
    }
  }
  return null;
}

function readElevationCache(): Record<string, number> {
  const parsed = readLocalJson<unknown>(ELEVATION_CACHE_KEY, {});
  return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
}

function coordCacheKey(pt: LatLngPoint): string {
  return `${pt.lat.toFixed(3)},${pt.lng.toFixed(3)}`;
}

async function fetchOpenMeteoElevations(points: LatLngPoint[]): Promise<Array<number | null>> {
  if (points.length === 0) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return points.map(() => null);
  }

  const lats = points.map((p) => p.lat.toFixed(4)).join(',');
  const lngs = points.map((p) => p.lng.toFixed(4)).join(',');
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${encodeURIComponent(lats)}&longitude=${encodeURIComponent(lngs)}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5500) });
    if (!res.ok) return points.map(() => null);
    const json = (await res.json()) as { elevation?: unknown };
    if (!Array.isArray(json.elevation)) return points.map(() => null);
    return json.elevation.map((v) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null,
    );
  } catch {
    return points.map(() => null);
  }
}

function estimateFallbackElevation(titleOrKind: string, index: number): number {
  const lower = titleOrKind.toLowerCase();
  if (/beach|coast|sea|port|island|lake/.test(lower)) return 8;
  if (/hill|peak|fort|mountain|pass|dungar|viewpoint|ridge/.test(lower)) return 310 + (index % 3) * 45;
  if (/temple|palace|museum|village/.test(lower)) return 95 + (index % 4) * 18;
  return 65 + (index % 3) * 22;
}

function buildMetricsFromWaypoints(
  dayNumber: number,
  rawNodes: Array<{
    id: string;
    stopId: string | null;
    stopIndex: number | null;
    label: string;
    shortLabel: string;
    time: string;
    kmFromStart: number;
    legKm: number;
    elevationMeters: number;
    isStopVertex: boolean;
    coords: LatLngPoint | null;
  }>,
  source: ElevationSource,
): DayElevationProfile {
  let totalGainMeters = 0;
  let totalLossMeters = 0;
  let minElevationMeters = rawNodes[0]?.elevationMeters ?? 0;
  let peakElevationMeters = rawNodes[0]?.elevationMeters ?? 0;
  let peakLabel = rawNodes[0]?.shortLabel ?? '';
  let steepestClimbLabel: string | null = null;
  let steepestClimbGainMeters = 0;

  const points: ElevationWaypoint[] = rawNodes.map((node, idx) => {
    const prev = idx > 0 ? rawNodes[idx - 1] : null;
    const deltaFromPrevMeters = prev ? node.elevationMeters - prev.elevationMeters : 0;
    const legDistKm = prev ? Math.max(0.5, node.kmFromStart - prev.kmFromStart) : 0;
    const gradePercent =
      prev && legDistKm > 0
        ? Number(((deltaFromPrevMeters / (legDistKm * 1000)) * 100).toFixed(1))
        : 0;

    if (deltaFromPrevMeters > 0) {
      totalGainMeters += deltaFromPrevMeters;
    } else if (deltaFromPrevMeters < 0) {
      totalLossMeters += Math.abs(deltaFromPrevMeters);
    }

    if (node.elevationMeters < minElevationMeters) {
      minElevationMeters = node.elevationMeters;
    }
    if (node.elevationMeters >= peakElevationMeters) {
      peakElevationMeters = node.elevationMeters;
      peakLabel = node.shortLabel;
    }
    if (deltaFromPrevMeters > steepestClimbGainMeters) {
      steepestClimbGainMeters = deltaFromPrevMeters;
      steepestClimbLabel = node.shortLabel;
    }

    return {
      ...node,
      deltaFromPrevMeters,
      gradePercent,
      isClimbSegment: deltaFromPrevMeters >= 15,
    };
  });

  const totalDistanceKm = points[points.length - 1]?.kmFromStart ?? 0;

  return {
    dayNumber,
    points,
    totalDistanceKm,
    totalGainMeters,
    totalLossMeters,
    minElevationMeters,
    peakElevationMeters,
    peakLabel,
    steepestClimbLabel,
    steepestClimbGainMeters,
    source,
  };
}

/**
 * Builds an instant synchronous elevation profile (using verified Kutch survey altitudes,
 * cached DEM values, or terrain estimates) so the chart renders immediately offline.
 */
export function buildInstantElevationProfile(
  day: TripDay,
  lang: Lang,
): DayElevationProfile {
  const cache = readElevationCache();
  let sawSurvey = false;
  let sawDemCache = false;

  const stopElevations = day.stops.map((stop, idx) => {
    const coords = lookupLocalCoord(stop.mapsQuery);
    const cached = coords ? cache[coordCacheKey(coords)] : undefined;
    if (typeof cached === 'number') {
      sawDemCache = true;
      return { coords, elev: cached };
    }
    const survey =
      lookupKutchSurveyElevation(stop.mapsQuery) ??
      lookupKutchSurveyElevation(t(stop.title, 'en'));
    if (survey !== null) {
      sawSurvey = true;
      return { coords, elev: survey };
    }
    return {
      coords,
      elev: estimateFallbackElevation(`${t(stop.title, 'en')} ${stop.mapsQuery}`, idx),
    };
  });

  const rawNodes: Array<{
    id: string;
    stopId: string | null;
    stopIndex: number | null;
    label: string;
    shortLabel: string;
    time: string;
    kmFromStart: number;
    legKm: number;
    elevationMeters: number;
    isStopVertex: boolean;
    coords: LatLngPoint | null;
  }> = [];

  let cumulativeKm = 0;
  day.stops.forEach((stop, idx) => {
    const legKm = idx === 0 ? 0 : Math.max(0, Number(stop.distanceFromPrevKm) || 0);
    const prevElev = idx > 0 ? stopElevations[idx - 1].elev : stopElevations[idx].elev;
    const currElev = stopElevations[idx].elev;
    const fullTitle = t(stop.title, lang);
    const shortLabel =
      fullTitle.length > 22 ? `${fullTitle.slice(0, 20).trim()}…` : fullTitle;

    // Insert a smooth highway climb/descent midpoint for longer road legs (>= 12 km)
    if (idx > 0 && legKm >= 12) {
      const midKm = Math.round((cumulativeKm + legKm * 0.52) * 10) / 10;
      const elevationJump = currElev - prevElev;
      const ridgeShape = Math.abs(elevationJump) >= 80 ? 0.42 : 0.54;
      const midElev = Math.round(prevElev + elevationJump * ridgeShape);
      const prevCoords = stopElevations[idx - 1].coords;
      const currCoords = stopElevations[idx].coords;
      const midCoords =
        prevCoords && currCoords
          ? {
              lat: (prevCoords.lat + currCoords.lat) / 2,
              lng: (prevCoords.lng + currCoords.lng) / 2,
            }
          : null;
      const cachedMid = midCoords ? cache[coordCacheKey(midCoords)] : undefined;

      rawNodes.push({
        id: `${stop.id}-mid`,
        stopId: null,
        stopIndex: null,
        label: `${t(day.stops[idx - 1].title, lang)} → ${fullTitle}`,
        shortLabel: `${Math.round(legKm)} km stretch`,
        time: stop.time,
        kmFromStart: midKm,
        legKm: Math.round(legKm * 0.52),
        elevationMeters: typeof cachedMid === 'number' ? cachedMid : midElev,
        isStopVertex: false,
        coords: midCoords,
      });
    }

    cumulativeKm = Math.round((cumulativeKm + legKm) * 10) / 10;
    rawNodes.push({
      id: stop.id,
      stopId: stop.id,
      stopIndex: idx,
      label: fullTitle,
      shortLabel,
      time: stop.time,
      kmFromStart: cumulativeKm,
      legKm,
      elevationMeters: currElev,
      isStopVertex: true,
      coords: stopElevations[idx].coords,
    });
  });

  const source: ElevationSource = sawDemCache
    ? 'satellite_dem'
    : sawSurvey
      ? 'kutch_survey'
      : 'estimated';

  return buildMetricsFromWaypoints(day.dayNumber, rawNodes, source);
}

/**
 * Enriches the day's elevation profile with live Open-Meteo SRTM/DEM elevations
 * for both stop vertices and highway midpoints (persisted in localStorage for offline reuse).
 */
export async function resolveLiveElevationProfile(
  day: TripDay,
  lang: Lang,
  signal?: { cancelled: boolean },
): Promise<DayElevationProfile> {
  const baseline = buildInstantElevationProfile(day, lang);
  if (baseline.points.length === 0) return baseline;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return baseline;
  }

  const cache = readElevationCache();
  const nextPoints = [...baseline.points];

  // Ensure every stop vertex has a geographic coordinate (geocode non-Kutch stops when online)
  const resolvedStopCoords = new Map<string, LatLngPoint>();
  await Promise.all(
    day.stops.map(async (stop) => {
      const local = lookupLocalCoord(stop.mapsQuery);
      if (local) {
        resolvedStopCoords.set(stop.id, local);
        return;
      }
      if (stop.mapsQuery.trim()) {
        const pt = await geocodePlaceFree(stop.mapsQuery);
        if (pt) resolvedStopCoords.set(stop.id, pt);
      }
    }),
  );
  if (signal?.cancelled) return baseline;

  // Populate midpoint coordinates once adjacent stops are resolved
  for (let i = 0; i < nextPoints.length; i++) {
    const pt = nextPoints[i];
    if (pt.coords) continue;
    if (pt.stopId && resolvedStopCoords.has(pt.stopId)) {
      nextPoints[i] = { ...pt, coords: resolvedStopCoords.get(pt.stopId) ?? null };
    } else if (!pt.isStopVertex && i > 0 && i < nextPoints.length - 1) {
      const prevPt = nextPoints[i - 1];
      const nextPt = nextPoints[i + 1];
      const c1 = prevPt.coords ?? (prevPt.stopId ? resolvedStopCoords.get(prevPt.stopId) : null);
      const c2 = nextPt.coords ?? (nextPt.stopId ? resolvedStopCoords.get(nextPt.stopId) : null);
      if (c1 && c2) {
        nextPoints[i] = {
          ...pt,
          coords: { lat: (c1.lat + c2.lat) / 2, lng: (c1.lng + c2.lng) / 2 },
        };
      }
    }
  }

  // Batch fetch missing coordinates from Open-Meteo Elevation API
  const missingIndices: number[] = [];
  const missingCoords: LatLngPoint[] = [];

  nextPoints.forEach((pt, idx) => {
    if (!pt.coords) return;
    const key = coordCacheKey(pt.coords);
    if (typeof cache[key] === 'number') {
      nextPoints[idx] = { ...pt, elevationMeters: cache[key] };
    } else {
      missingIndices.push(idx);
      missingCoords.push(pt.coords);
    }
  });

  if (missingCoords.length > 0) {
    const fetched = await fetchOpenMeteoElevations(missingCoords);
    if (signal?.cancelled) return baseline;

    let updatedCache = false;
    fetched.forEach((elev, idx) => {
      if (elev === null) return;
      const pointIdx = missingIndices[idx];
      const pt = nextPoints[pointIdx];
      if (!pt.coords) return;
      cache[coordCacheKey(pt.coords)] = elev;
      nextPoints[pointIdx] = { ...pt, elevationMeters: elev };
      updatedCache = true;
    });

    if (updatedCache) {
      writeLocalJson(ELEVATION_CACHE_KEY, cache);
    }
  }

  const anyDemHit = nextPoints.some((pt) => pt.coords && typeof cache[coordCacheKey(pt.coords)] === 'number');
  return buildMetricsFromWaypoints(
    day.dayNumber,
    nextPoints,
    anyDemHit ? 'satellite_dem' : baseline.source,
  );
}
