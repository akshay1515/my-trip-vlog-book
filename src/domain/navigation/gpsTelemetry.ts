import { lookupLocalCoord } from '../../data/kutchCoordinates';
import { CNG_STATIONS } from '../../data/tripData';
import type { LatLngPoint } from '../../types/navigation';
import type {
  CngRefillState,
  CngStation,
  CrossedStopRecord,
  TripDay,
  TripStop,
  VehicleProfile,
} from '../../types/trip';
import { haversineMeters } from '../shared/geo';

export interface StopEtaResult {
  distanceKm: number;
  etaMinutes: number;
  speedKmh: number;
  isUsingLiveSpeed: boolean;
}

export interface NearestCngResult {
  station: CngStation;
  distanceKm: number;
  etaMinutes: number;
}

export interface CngRangeAssessment {
  fullTankRangeKm: number;
  estimatedRemainingKm: number;
  pctRemaining: number;
  alertLevel: 'ok' | 'low' | 'critical' | 'non_cng';
  kmToNextStation: number | null;
  nearestStation: NearestCngResult | null;
}

const WINDING_FACTOR = 1.18;

export function estimateStopEta(
  from: LatLngPoint,
  stop: TripStop,
  gpsSpeedMetersPerSec?: number | null,
  cngZoneStatus?: TripDay['cngStatus'],
): StopEtaResult | null {
  const target = lookupLocalCoord(stop.mapsQuery);
  if (!target) return null;

  const straightKm = haversineMeters(from, target) / 1000;
  const roadKm = Math.max(0.2, Number((straightKm * WINDING_FACTOR).toFixed(1)));

  const measuredKmh =
    gpsSpeedMetersPerSec !== null &&
    gpsSpeedMetersPerSec !== undefined &&
    Number.isFinite(gpsSpeedMetersPerSec) &&
    gpsSpeedMetersPerSec >= 4.2
      ? Math.min(100, Math.round(gpsSpeedMetersPerSec * 3.6))
      : null;

  const fallbackKmh = cngZoneStatus === 'desert_no_cng' ? 38 : cngZoneStatus === 'caution' ? 45 : 54;
  const speedKmh = measuredKmh ?? fallbackKmh;
  const etaMinutes = Math.max(1, Math.round((roadKm / speedKmh) * 60));

  return {
    distanceKm: roadKm,
    etaMinutes,
    speedKmh,
    isUsingLiveSpeed: measuredKmh !== null,
  };
}

export function findNearestCngStation(
  from: LatLngPoint,
  gpsSpeedMetersPerSec?: number | null,
): NearestCngResult | null {
  let best: NearestCngResult | null = null;
  const speedKmh =
    gpsSpeedMetersPerSec && gpsSpeedMetersPerSec >= 4.2
      ? Math.min(95, gpsSpeedMetersPerSec * 3.6)
      : 48;

  for (const station of CNG_STATIONS) {
    if (station.reliability === 'desert_no_cng') continue;
    const coord = lookupLocalCoord(station.mapsQuery);
    if (!coord) continue;
    const roadKm = Number(((haversineMeters(from, coord) / 1000) * WINDING_FACTOR).toFixed(1));
    const etaMinutes = Math.max(1, Math.round((roadKm / speedKmh) * 60));
    if (!best || roadKm < best.distanceKm) {
      best = { station, distanceKm: roadKm, etaMinutes };
    }
  }
  return best;
}

export function assessCngRange(params: {
  vehicle: VehicleProfile;
  cngRefill?: CngRefillState;
  tripDays: TripDay[];
  crossedStops: Record<string, CrossedStopRecord>;
  currentOrigin?: LatLngPoint | null;
  gpsSpeedMetersPerSec?: number | null;
  activeStop?: TripStop | null;
}): CngRangeAssessment {
  const {
    vehicle,
    cngRefill,
    tripDays,
    crossedStops,
    currentOrigin,
    gpsSpeedMetersPerSec,
    activeStop,
  } = params;

  const origin =
    currentOrigin ?? (activeStop ? lookupLocalCoord(activeStop.mapsQuery) : null);
  const nearestStation = origin ? findNearestCngStation(origin, gpsSpeedMetersPerSec) : null;

  if (vehicle.fuelType !== 'cng_petrol' || vehicle.usableCngKg <= 0 || vehicle.cngMileage <= 0) {
    return {
      fullTankRangeKm: 0,
      estimatedRemainingKm: 0,
      pctRemaining: 100,
      alertLevel: 'non_cng',
      kmToNextStation: nearestStation?.distanceKm ?? null,
      nearestStation,
    };
  }

  const fullTankRangeKm = Math.round(vehicle.usableCngKg * vehicle.cngMileage);

  let estimatedRemainingKm = fullTankRangeKm;
  if (typeof cngRefill?.manualRemainingKm === 'number' && Number.isFinite(cngRefill.manualRemainingKm)) {
    estimatedRemainingKm = Math.max(0, Math.min(fullTankRangeKm, Math.round(cngRefill.manualRemainingKm)));
  } else {
    // Estimate distance driven since last CNG refill across itinerary stops
    let drivenKm = 0;
    const refillAtMs = cngRefill?.lastRefilledAt ? new Date(cngRefill.lastRefilledAt).getTime() : 0;
    for (const day of tripDays) {
      for (const stop of day.stops) {
        const rec = crossedStops[stop.id];
        if (!rec) continue;
        const crossedMs = new Date(rec.crossedAt).getTime();
        if (!refillAtMs || crossedMs > refillAtMs) {
          drivenKm += stop.distanceFromPrevKm;
        }
      }
    }
    estimatedRemainingKm = Math.max(0, fullTankRangeKm - Math.round(drivenKm));
  }

  const pctRemaining = Math.max(
    0,
    Math.min(100, Math.round((estimatedRemainingKm / Math.max(1, fullTankRangeKm)) * 100)),
  );

  const kmToNextStation = nearestStation?.distanceKm ?? null;
  const safetyBufferKm = kmToNextStation !== null ? kmToNextStation * 1.25 + 25 : 45;

  let alertLevel: CngRangeAssessment['alertLevel'] = 'ok';
  if (estimatedRemainingKm <= 35 || (kmToNextStation !== null && estimatedRemainingKm < kmToNextStation + 15)) {
    alertLevel = 'critical';
  } else if (estimatedRemainingKm <= safetyBufferKm || pctRemaining <= 30) {
    alertLevel = 'low';
  }

  return {
    fullTankRangeKm,
    estimatedRemainingKm,
    pctRemaining,
    alertLevel,
    kmToNextStation,
    nearestStation,
  };
}
