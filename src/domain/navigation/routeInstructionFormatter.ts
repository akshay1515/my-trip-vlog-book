import {
  formatDistanceMeters,
  formatDurationSeconds,
  haversineMeters,
} from '../shared/geo';
import type { Lang } from '../../types/trip';

export interface RouteGeoPoint {
  lat: number;
  lng: number;
}

export interface OsrmRawManeuver {
  type?: string;
  modifier?: string;
  exit?: number;
  location?: [number, number];
}

export interface OsrmRawStep {
  distance?: number;
  duration?: number;
  name?: string;
  ref?: string;
  maneuver?: OsrmRawManeuver;
  geometry?: { coordinates?: Array<[number, number]> };
}

export interface OsrmRawLeg {
  distance?: number;
  duration?: number;
  steps?: OsrmRawStep[];
}

export interface FormattedRouteStep {
  index: number;
  legIndex: number;
  instructions: string;
  maneuver: string;
  distanceMeters: number;
  distanceText: string;
  durationSeconds: number;
  durationText: string;
  startLocation?: RouteGeoPoint;
  path: RouteGeoPoint[];
}

export interface FormattedRouteLeg {
  legIndex: number;
  distanceMeters: number;
  distanceText: string;
  durationText: string;
  startLocation?: RouteGeoPoint;
  endLocation?: RouteGeoPoint;
}

export interface FormattedRouteSummary {
  distanceMeters: number;
  distanceText: string;
  durationSeconds: number;
  durationText: string;
  path: RouteGeoPoint[];
  legs: FormattedRouteLeg[];
  steps: FormattedRouteStep[];
  isFallbackStraightLine: boolean;
}

export function mapOsrmManeuverToKey(type?: string, modifier?: string): string {
  const tUpper = (type || '').toUpperCase();
  const mUpper = (modifier || '').toUpperCase();
  if (tUpper === 'ARRIVE') return 'ARRIVE';
  if (tUpper === 'DEPART') return 'DEPART';
  if (tUpper === 'ROUNDABOUT' || tUpper === 'ROTARY') return 'ROUNDABOUT';
  if (mUpper.includes('UTURN')) return 'UTURN';
  if (mUpper.includes('SLIGHT LEFT')) return 'SLIGHT_LEFT';
  if (mUpper.includes('SLIGHT RIGHT')) return 'SLIGHT_RIGHT';
  if (mUpper.includes('LEFT')) return 'TURN_LEFT';
  if (mUpper.includes('RIGHT')) return 'TURN_RIGHT';
  return 'STRAIGHT';
}

export function formatOsrmStepInstruction(
  step: Pick<OsrmRawStep, 'name' | 'ref' | 'maneuver'>,
  lang: Lang,
): string {
  const type = step.maneuver?.type ?? '';
  const mod = step.maneuver?.modifier ?? '';
  const exitNum = step.maneuver?.exit;
  const roadLabel = step.name?.trim() || step.ref?.trim() || '';

  const modEn =
    mod === 'slight left'
      ? 'Keep left'
      : mod === 'slight right'
        ? 'Keep right'
        : mod === 'sharp left'
          ? 'Turn sharp left'
          : mod === 'sharp right'
            ? 'Turn sharp right'
            : mod === 'left'
              ? 'Turn left'
              : mod === 'right'
                ? 'Turn right'
                : mod === 'uturn'
                  ? 'Make a U-turn'
                  : 'Continue straight';

  const modGu =
    mod === 'slight left'
      ? 'ડાબી બાજુ રહો'
      : mod === 'slight right'
        ? 'જમણી બાજુ રહો'
        : mod.includes('left')
          ? 'ડાબે વળો'
          : mod.includes('right')
            ? 'જમણે વળો'
            : mod === 'uturn'
              ? 'યુ-ટર્ન લો'
              : 'સીધા આગળ વધો';

  const modHi =
    mod === 'slight left'
      ? 'बाईं ओर रहें'
      : mod === 'slight right'
        ? 'दाईं ओर रहें'
        : mod.includes('left')
          ? 'बाएँ मुड़ें'
          : mod.includes('right')
            ? 'दाएँ मुड़ें'
            : mod === 'uturn'
              ? 'यू-टर्न लें'
              : 'सीधे आगे बढ़ें';

  if (type === 'arrive') {
    return lang === 'gu'
      ? 'તમારા ગંતવ્ય સ્થળે પહોંચી ગયા છો'
      : lang === 'hi'
        ? 'आप अपने गंतव्य पर पहुँच गए हैं'
        : 'Arrive at your destination';
  }
  if (type === 'depart') {
    if (lang === 'gu') return roadLabel ? `${roadLabel} પર પ્રસ્થાન કરો` : 'મુખ્ય રસ્તા પર આગળ વધો';
    if (lang === 'hi') return roadLabel ? `${roadLabel} से प्रस्थान करें` : 'मार्ग पर आगे बढ़ें';
    return roadLabel ? `Head out on ${roadLabel}` : 'Depart onto the route';
  }
  if (type === 'roundabout' || type === 'rotary') {
    const ex = exitNum ? `${exitNum}` : 'next';
    if (lang === 'gu') {
      return roadLabel
        ? `રાઉન્ડઅબાઉટ પરથી ${ex} એક્ઝિટ લઈ ${roadLabel} પર જાઓ`
        : `રાઉન્ડઅબાઉટ પરથી ${ex} એક્ઝિટ લો`;
    }
    if (lang === 'hi') {
      return roadLabel
        ? `राउंडअबाउट से ${ex} निकास लेकर ${roadLabel} पर जाएँ`
        : `राउंडअबाउट से ${ex} निकास लें`;
    }
    return roadLabel
      ? `At roundabout, take exit ${ex} onto ${roadLabel}`
      : `At roundabout, take exit ${ex}`;
  }
  if (type === 'fork') {
    const forkEn = mod.includes('left') ? 'Keep left at the fork' : 'Keep right at the fork';
    const forkGu = mod.includes('left') ? 'ફોર્ક પર ડાબી બાજુ રહો' : 'ફોર્ક પર જમણી બાજુ રહો';
    const forkHi = mod.includes('left') ? 'मोड़ पर बाईं ओर रहें' : 'मोड़ पर दाईं ओर रहें';
    if (lang === 'gu') return roadLabel ? `${forkGu} · ${roadLabel}` : forkGu;
    if (lang === 'hi') return roadLabel ? `${forkHi} · ${roadLabel}` : forkHi;
    return roadLabel ? `${forkEn} onto ${roadLabel}` : forkEn;
  }

  if (lang === 'gu') return roadLabel ? `${modGu} (${roadLabel})` : modGu;
  if (lang === 'hi') return roadLabel ? `${modHi} (${roadLabel})` : modHi;
  return roadLabel ? `${modEn} onto ${roadLabel}` : modEn;
}

/** Transforms raw OSRM route geometry and legs into localized step-by-step navigation output. */
export function buildFormattedOsrmRoute(params: {
  route: {
    distance?: number;
    duration?: number;
    geometry: { coordinates: Array<[number, number]> };
    legs?: OsrmRawLeg[];
  };
  waypoints: Array<{ point: RouteGeoPoint }>;
  lang: Lang;
}): FormattedRouteSummary {
  const { route, waypoints, lang } = params;
  const path: RouteGeoPoint[] = route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
  const rawLegs = Array.isArray(route.legs) ? route.legs : [];
  const legs: FormattedRouteLeg[] = [];
  const steps: FormattedRouteStep[] = [];
  let globalStepIdx = 0;

  rawLegs.forEach((leg, legIdx) => {
    const legDist = Number(leg.distance ?? 0);
    const legDur = Number(leg.duration ?? 0);
    legs.push({
      legIndex: legIdx,
      distanceMeters: legDist,
      distanceText: formatDistanceMeters(legDist),
      durationText: formatDurationSeconds(legDur),
      startLocation: waypoints[legIdx]?.point,
      endLocation: waypoints[legIdx + 1]?.point,
    });

    for (const st of leg.steps ?? []) {
      const stDist = Number(st.distance ?? 0);
      const stDur = Number(st.duration ?? 0);
      const stLoc = st.maneuver?.location
        ? { lat: Number(st.maneuver.location[1]), lng: Number(st.maneuver.location[0]) }
        : undefined;
      const stPath = (st.geometry?.coordinates ?? []).map(([lng, lat]) => ({ lat, lng }));
      steps.push({
        index: globalStepIdx,
        legIndex: legIdx,
        instructions: formatOsrmStepInstruction(st, lang),
        maneuver: mapOsrmManeuverToKey(st.maneuver?.type, st.maneuver?.modifier),
        distanceMeters: stDist,
        distanceText: formatDistanceMeters(stDist),
        durationSeconds: stDur,
        durationText: formatDurationSeconds(stDur),
        startLocation: stLoc,
        path: stPath,
      });
      globalStepIdx += 1;
    }
  });

  const totalMeters = Number(route.distance ?? 0);
  const totalSeconds = Number(route.duration ?? 0);

  return {
    distanceMeters: totalMeters,
    distanceText: formatDistanceMeters(totalMeters),
    durationSeconds: totalSeconds,
    durationText: formatDurationSeconds(totalSeconds),
    path,
    legs,
    steps,
    isFallbackStraightLine: false,
  };
}

/** Direct geodesic offline route estimate when road routing APIs are unreachable. */
export function buildOfflineGeodesicRoute(params: {
  waypoints: Array<{ label: string; point: RouteGeoPoint }>;
  mode: 'DRIVING' | 'WALKING';
  lang: Lang;
}): FormattedRouteSummary {
  const { waypoints, mode, lang } = params;
  const legs: FormattedRouteLeg[] = [];
  const steps: FormattedRouteStep[] = [];
  let totalMeters = 0;
  const avgSpeedMps = mode === 'WALKING' ? 1.3 : 13.8; // ~50 km/h highway average

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dist = haversineMeters(a.point, b.point);
    const dur = dist / avgSpeedMps;
    totalMeters += dist;
    legs.push({
      legIndex: i,
      distanceMeters: dist,
      distanceText: formatDistanceMeters(dist),
      durationText: formatDurationSeconds(dur),
      startLocation: a.point,
      endLocation: b.point,
    });
    steps.push({
      index: i,
      legIndex: i,
      instructions:
        lang === 'gu'
          ? `${b.label} તરફ આગળ વધો (ઓફલાઇન સીધો અંદાજ)`
          : lang === 'hi'
            ? `${b.label} की ओर बढ़ें (ऑफ़लाइन सीधा अनुमान)`
            : `Head toward ${b.label} (direct route estimate)`,
      maneuver: i === waypoints.length - 2 ? 'ARRIVE' : 'STRAIGHT',
      distanceMeters: dist,
      distanceText: formatDistanceMeters(dist),
      durationSeconds: dur,
      durationText: formatDurationSeconds(dur),
      startLocation: a.point,
      path: [a.point, b.point],
    });
  }

  const totalSeconds = totalMeters / avgSpeedMps;
  return {
    distanceMeters: totalMeters,
    distanceText: formatDistanceMeters(totalMeters),
    durationSeconds: totalSeconds,
    durationText: formatDurationSeconds(totalSeconds),
    path: waypoints.map((w) => w.point),
    legs,
    steps,
    isFallbackStraightLine: true,
  };
}
