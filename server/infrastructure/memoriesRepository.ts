import fs from 'fs';
import { MEMORIES_JSON_PATH, UPLOADS_DIR } from '../config/constants.ts';
import {
  defaultToddlerRoutine,
  defaultTripConfig,
  sanitizeCheckedMap,
  sanitizeDayNotes,
  sanitizeDriverMap,
  sanitizeToddlerRoutine,
} from '../domain/validators.ts';
import type { StoredTripConfig, TripMemoriesStore } from '../domain/types.ts';

export function ensureDataDirs(): void {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function emptyMemoriesStore(): TripMemoriesStore {
  return {
    gallery: [],
    customStops: [],
    crossedStops: {},
    tripConfig: defaultTripConfig(),
    reviews: [],
    expenses: [],
    driverByStop: {},
    checkedIds: {},
    customItems: [],
    dayNotes: {},
    syncRevision: 1,
    updatedAt: new Date().toISOString(),
  };
}

export function readMemoriesStore(): TripMemoriesStore {
  ensureDataDirs();
  try {
    if (!fs.existsSync(MEMORIES_JSON_PATH)) {
      return emptyMemoriesStore();
    }
    const rawParsed = JSON.parse(fs.readFileSync(MEMORIES_JSON_PATH, 'utf8')) as Record<
      string,
      unknown
    >;

    // Unwrap v2 multi-trip wrapper gracefully if present
    let parsed: Partial<TripMemoriesStore>;
    if (rawParsed.version === 2 && Array.isArray(rawParsed.trips) && rawParsed.trips.length > 0) {
      const trips = rawParsed.trips as Array<Partial<TripMemoriesStore> & { meta?: { id?: string } }>;
      parsed = trips.find((vol) => vol.meta?.id === 'kutch-2026') ?? trips[0];
    } else {
      parsed = rawParsed as Partial<TripMemoriesStore>;
    }

    const rawConfig = parsed.tripConfig;
    const toddlerRoutine = sanitizeToddlerRoutine(rawConfig?.toddlerRoutine, defaultToddlerRoutine());

    const tripConfig: StoredTripConfig = {
      vehicle: rawConfig?.vehicle,
      dayOverrides:
        rawConfig?.dayOverrides && typeof rawConfig.dayOverrides === 'object'
          ? rawConfig.dayOverrides
          : {},
      stopOverrides:
        rawConfig?.stopOverrides && typeof rawConfig.stopOverrides === 'object'
          ? rawConfig.stopOverrides
          : {},
      hiddenStopIds: Array.isArray(rawConfig?.hiddenStopIds) ? rawConfig.hiddenStopIds : [],
      stopOrderByDay:
        rawConfig?.stopOrderByDay && typeof rawConfig.stopOrderByDay === 'object'
          ? rawConfig.stopOrderByDay
          : {},
      journeyStatus:
        rawConfig?.journeyStatus && typeof rawConfig.journeyStatus === 'object'
          ? {
              isStarted: Boolean(rawConfig.journeyStatus.isStarted),
              startedAt: rawConfig.journeyStatus.startedAt,
              isFinished: Boolean(rawConfig.journeyStatus.isFinished),
              finishedAt: rawConfig.journeyStatus.finishedAt,
              overallRating: rawConfig.journeyStatus.overallRating,
              actualKm: rawConfig.journeyStatus.actualKm,
              actualFuelSpend: rawConfig.journeyStatus.actualFuelSpend,
              favoriteHighlight: rawConfig.journeyStatus.favoriteHighlight,
              closingNote: rawConfig.journeyStatus.closingNote,
            }
          : { isStarted: false, isFinished: false },
      weatherLog: Array.isArray(rawConfig?.weatherLog) ? rawConfig.weatherLog : [],
      toddlerRoutine,
      customBreaks: Array.isArray(rawConfig?.customBreaks) ? rawConfig.customBreaks : [],
      customActivities: Array.isArray(rawConfig?.customActivities) ? rawConfig.customActivities : [],
      ...(rawConfig?.driverShift ? { driverShift: rawConfig.driverShift } : {}),
      ...(rawConfig?.cngRefill ? { cngRefill: rawConfig.cngRefill } : {}),
      ...(rawConfig?.liveStatus ? { liveStatus: rawConfig.liveStatus } : {}),
      ...(rawConfig?.elderComfort ? { elderComfort: rawConfig.elderComfort } : {}),
      ...(rawConfig?.paceSettings ? { paceSettings: rawConfig.paceSettings } : {}),
      ...(rawConfig?.cachedDayBriefs ? { cachedDayBriefs: rawConfig.cachedDayBriefs } : {}),
      ...(Array.isArray(rawConfig?.tastedDishIds) ? { tastedDishIds: rawConfig.tastedDishIds } : {}),
      ...(rawConfig?.dailyHighlights ? { dailyHighlights: rawConfig.dailyHighlights } : {}),
      ...(rawConfig?.preflightChecks ? { preflightChecks: rawConfig.preflightChecks } : {}),
    };

    const driverByStop =
      parsed.driverByStop && typeof parsed.driverByStop === 'object'
        ? sanitizeDriverMap(parsed.driverByStop as Record<string, unknown>)
        : {};
    const checkedIds =
      parsed.checkedIds && typeof parsed.checkedIds === 'object'
        ? sanitizeCheckedMap(parsed.checkedIds as Record<string, unknown>)
        : {};
    const dayNotes =
      parsed.dayNotes && typeof parsed.dayNotes === 'object'
        ? sanitizeDayNotes(parsed.dayNotes as Record<string, unknown>)
        : {};

    return {
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : [],
      customStops: Array.isArray(parsed.customStops) ? parsed.customStops : [],
      crossedStops:
        parsed.crossedStops && typeof parsed.crossedStops === 'object' ? parsed.crossedStops : {},
      tripConfig,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      driverByStop,
      checkedIds,
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
      dayNotes,
      syncRevision:
        typeof parsed.syncRevision === 'number' && Number.isFinite(parsed.syncRevision)
          ? parsed.syncRevision
          : 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return emptyMemoriesStore();
  }
}

export function writeMemoriesStore(store: TripMemoriesStore): void {
  ensureDataDirs();
  store.syncRevision = (typeof store.syncRevision === 'number' ? store.syncRevision : 0) + 1;
  store.updatedAt = new Date().toISOString();
  const tmpPath = `${MEMORIES_JSON_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, MEMORIES_JSON_PATH);
}
