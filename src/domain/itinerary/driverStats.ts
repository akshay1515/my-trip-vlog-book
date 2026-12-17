import type { DriverId, LocalizedText, TripDay } from '../../types/trip';

export const FIL_MAX_PCT = 25;

export interface DrivingLegItem {
  stopId: string;
  dayNumber: number;
  dateShort: LocalizedText;
  time: string;
  title: LocalizedText;
  km: number;
  minutes: number;
  driver: DriverId;
}

export interface DayDriverStat {
  dayNumber: number;
  filMin: number;
  meMin: number;
  totalMin: number;
  filPct: number;
  isOverCap: boolean;
}

export interface DriverRotationStats {
  meMin: number;
  filMin: number;
  totalMin: number;
  meHours: string;
  filHours: string;
  mePct: number;
  filPct: number;
  filExactPct: number;
  meLegs: number;
  filLegs: number;
  perDay: DayDriverStat[];
  overCapDays: number[];
  isOverallOverCap: boolean;
  isAllDaysCompliant: boolean;
  remainingFilMinBeforeCap: number;
}

/** Extracts all drivable highway legs from the built-in 6-day itinerary with active driver assignments. */
export function computeDrivingLegs(
  tripDays: ReadonlyArray<TripDay>,
  driverByStop: Readonly<Record<string, DriverId>>,
): DrivingLegItem[] {
  const legs: DrivingLegItem[] = [];
  for (const day of tripDays) {
    for (const stop of day.stops) {
      if (stop.defaultDriver && (stop.driveMinutes ?? 0) > 0) {
        legs.push({
          stopId: stop.id,
          dayNumber: day.dayNumber,
          dateShort: day.dateShort,
          time: stop.time,
          title: stop.title,
          km: Math.max(stop.distanceFromPrevKm, 25),
          minutes: stop.driveMinutes ?? 0,
          driver: driverByStop[stop.id] ?? stop.defaultDriver,
        });
      }
    }
  }
  return legs;
}

/** Computes cumulative and per-day driver split metrics against the <25% FIL driving cap. */
export function computeDriverRotationStats(
  tripDays: ReadonlyArray<TripDay>,
  drivingLegs: ReadonlyArray<DrivingLegItem>,
): DriverRotationStats {
  let meMin = 0;
  let filMin = 0;
  let meLegs = 0;
  let filLegs = 0;

  const perDayMap = new Map<number, { dayNumber: number; meMin: number; filMin: number }>();
  for (const day of tripDays) {
    perDayMap.set(day.dayNumber, { dayNumber: day.dayNumber, meMin: 0, filMin: 0 });
  }

  for (const leg of drivingLegs) {
    const bucket = perDayMap.get(leg.dayNumber);
    if (leg.driver === 'me') {
      meMin += leg.minutes;
      meLegs += 1;
      if (bucket) bucket.meMin += leg.minutes;
    } else {
      filMin += leg.minutes;
      filLegs += 1;
      if (bucket) bucket.filMin += leg.minutes;
    }
  }

  const totalMin = Math.max(meMin + filMin, 1);
  const filExactPct = (filMin / totalMin) * 100;
  const filPct = Math.round(filExactPct);
  const mePct = 100 - filPct;

  const perDay: DayDriverStat[] = Array.from(perDayMap.values()).map((d) => {
    const dayTotal = Math.max(d.meMin + d.filMin, 1);
    const dayFilExact = (d.filMin / dayTotal) * 100;
    return {
      dayNumber: d.dayNumber,
      filMin: d.filMin,
      meMin: d.meMin,
      totalMin: d.meMin + d.filMin,
      filPct: Math.round(dayFilExact),
      isOverCap: dayFilExact >= FIL_MAX_PCT,
    };
  });

  const overCapDays = perDay.filter((d) => d.isOverCap).map((d) => d.dayNumber);
  const isOverallOverCap = filExactPct >= FIL_MAX_PCT;
  const remainingFilMinBeforeCap = Math.max(0, Math.floor(totalMin * 0.25 - 0.001) - filMin);

  return {
    meMin,
    filMin,
    totalMin,
    meHours: (meMin / 60).toFixed(1),
    filHours: (filMin / 60).toFixed(1),
    mePct,
    filPct,
    filExactPct,
    meLegs,
    filLegs,
    perDay,
    overCapDays,
    isOverallOverCap,
    isAllDaysCompliant: !isOverallOverCap && overCapDays.length === 0,
    remainingFilMinBeforeCap,
  };
}
