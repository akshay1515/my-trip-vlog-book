import type {
  CustomTripStop,
  DriverId,
  TripConfig,
  TripDay,
  TripStop,
} from '../../types/trip';

/** Builds the default driver assignment map across all built-in stops. */
export function buildDefaultDriverMap(baseDays: ReadonlyArray<TripDay>): Record<string, DriverId> {
  const map: Record<string, DriverId> = {};
  for (const day of baseDays) {
    for (const stop of day.stops) {
      if (stop.defaultDriver) {
        map[stop.id] = stop.defaultDriver;
      }
    }
  }
  return map;
}

/** Merges itinerary base days with customBaseDays, removed days, custom stops, schedule overrides, and custom ordering. */
export function mergeTripItinerary(
  baseDays: ReadonlyArray<TripDay>,
  customStops: ReadonlyArray<CustomTripStop>,
  tripConfig: TripConfig,
): { tripDays: TripDay[]; hiddenStopsByDay: Record<number, TripStop[]> } {
  const hiddenSet = new Set(tripConfig.hiddenStopIds);
  const hiddenStopsByDay: Record<number, TripStop[]> = {};
  const removedSet = new Set(tripConfig.removedDayNumbers ?? []);

  const effectiveBaseDays = (
    Array.isArray(tripConfig.customBaseDays) && tripConfig.customBaseDays.length > 0
      ? tripConfig.customBaseDays
      : baseDays
  ).filter((d) => !removedSet.has(d.dayNumber));

  const tripDays: TripDay[] = effectiveBaseDays.map((day) => {
    const dayOverride = tripConfig.dayOverrides[day.dayNumber];
    const additions = customStops.filter((s) => s.dayNumber === day.dayNumber);

    const allRawStops: TripStop[] = [...day.stops, ...additions].map((stop) => {
      const ov = tripConfig.stopOverrides[stop.id];
      if (!ov) return stop;
      return {
        ...stop,
        time: ov.time ?? stop.time,
        title: ov.title ? { en: ov.title, gu: ov.title, hi: ov.title } : stop.title,
        subtitle:
          ov.subtitle !== undefined
            ? { en: ov.subtitle, gu: ov.subtitle, hi: ov.subtitle }
            : stop.subtitle,
        durationLabel: ov.durationLabel
          ? { en: ov.durationLabel, gu: ov.durationLabel, hi: ov.durationLabel }
          : stop.durationLabel,
        kind: ov.kind ?? stop.kind,
      };
    });

    const visibleRaw = allRawStops.filter((s) => !hiddenSet.has(s.id));
    hiddenStopsByDay[day.dayNumber] = allRawStops.filter((s) => hiddenSet.has(s.id));

    const orderIds = tripConfig.stopOrderByDay[day.dayNumber];
    let orderedVisible = visibleRaw;
    if (orderIds && orderIds.length > 0) {
      const orderIndex = new Map(orderIds.map((id, idx) => [id, idx]));
      orderedVisible = [...visibleRaw].sort((a, b) => {
        const ia = orderIndex.has(a.id) ? (orderIndex.get(a.id) as number) : 9999;
        const ib = orderIndex.has(b.id) ? (orderIndex.get(b.id) as number) : 9999;
        return ia - ib;
      });
    }

    return {
      ...day,
      dateShort: dayOverride?.dateShort
        ? { en: dayOverride.dateShort, gu: dayOverride.dateShort, hi: dayOverride.dateShort }
        : day.dateShort,
      title: dayOverride?.title
        ? { en: dayOverride.title, gu: dayOverride.title, hi: dayOverride.title }
        : day.title,
      stayBase: dayOverride?.stayBase
        ? { en: dayOverride.stayBase, gu: dayOverride.stayBase, hi: dayOverride.stayBase }
        : day.stayBase,
      stayStatus: dayOverride?.stayStatus ?? day.stayStatus,
      totalKm: typeof dayOverride?.totalKm === 'number' ? dayOverride.totalKm : day.totalKm,
      stops: orderedVisible,
    };
  });

  return { tripDays, hiddenStopsByDay };
}

/** Swaps a stop ID up or down within a day's visible stop IDs. */
export function computeReorderedDayStopIds(
  day: TripDay | undefined,
  stopId: string,
  direction: 'up' | 'down',
): string[] | null {
  if (!day) return null;
  const ids = day.stops.map((s) => s.id);
  const idx = ids.indexOf(stopId);
  if (idx === -1) return null;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= ids.length) return null;
  const swapped = [...ids];
  [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
  return swapped;
}

/** Computes a deterministic map pin coordinate near a day's last stop for newly added custom stops. */
export function computeCustomStopMapCoord(
  baseDay: TripDay | undefined,
  existingCustomCountForDay: number,
): { x: number; y: number } {
  const anchorStop = baseDay?.stops?.[Math.max(0, (baseDay?.stops?.length ?? 1) - 1)];
  const baseX = anchorStop?.mapCoord?.x ?? 220;
  const baseY = anchorStop?.mapCoord?.y ?? 200;
  const offsetAngle = (existingCustomCountForDay + 1) * 1.15;
  return {
    x: Math.max(55, Math.min(785, Math.round(baseX + Math.cos(offsetAngle) * 28))),
    y: Math.max(55, Math.min(375, Math.round(baseY + Math.sin(offsetAngle) * 22))),
  };
}
