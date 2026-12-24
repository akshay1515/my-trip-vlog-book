import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFirebaseAuth } from '../../context/FirebaseContext';
import { TRIP_DAYS } from '../../data/tripData';
import { createBlankTripDay } from '../../data/tripPresets';
import { DEFAULT_VEHICLE_PROFILE } from '../../data/vehiclePresets';
import {
  computeCustomStopMapCoord,
  computeReorderedDayStopIds,
  mergeTripItinerary,
} from '../../domain/itinerary/itineraryMerger';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
} from '../../infrastructure/api/tripSyncGateway';
import { tripFirestoreRepo } from '../../infrastructure/firebase/tripFirestoreRepository';
import { usePersistedState } from '../../infrastructure/storage/usePersistedState';
import type {
  CrossedStopRecord,
  CustomBreakCategory,
  CustomBreakPreset,
  CustomRoadTripActivity,
  CustomTripStop,
  DayScheduleOverride,
  RoadTripActivityMode,
  StopScheduleOverride,
  ToddlerRoutineConfig,
  TripConfig,
  VehicleProfile,
} from '../../types/trip';
import { DEFAULT_TODDLER_ROUTINE } from '../../utils/toddlerRoutineSync';
import {
  EMPTY_TRIP_CONFIG,
  getTripStorageKeys,
  type AddCustomStopInput,
  type SyncController,
} from '../tripStorageTypes';

/**
 * Manages the customized multi-day itinerary, adding/removing days & custom stops,
 * crossed checkpoints, comfort routines, and vehicle profile for the active trip.
 */
export function useItinerarySchedule(sync: SyncController) {
  const { activeTripMeta, isKutchTrip } = useFirebaseAuth();
  const keys = useMemo(() => getTripStorageKeys(sync.storageScopeKey), [sync.storageScopeKey]);

  const [crossedStops, setCrossedStops] = usePersistedState<Record<string, CrossedStopRecord>>(
    keys.crossedStops,
    {},
  );
  const [customStops, setCustomStops] = usePersistedState<CustomTripStop[]>(
    keys.customStops,
    [],
  );
  const [tripConfig, setTripConfig] = usePersistedState<TripConfig>(
    keys.tripConfig,
    EMPTY_TRIP_CONFIG,
    (stored, base) => ({ ...base, ...stored }),
  );

  const tripConfigRef = useRef<TripConfig>(tripConfig);
  useEffect(() => {
    tripConfigRef.current = tripConfig;
  }, [tripConfig]);

  const crossedStopsRef = useRef<Record<string, CrossedStopRecord>>(crossedStops);
  useEffect(() => {
    crossedStopsRef.current = crossedStops;
  }, [crossedStops]);

  const { activeTripId, runSync, bumpRevision, setSyncStatus } = sync;

  const persistTripConfig = useCallback(
    (nextConfig: TripConfig) => {
      void runSync(() =>
        activeTripId
          ? tripFirestoreRepo.saveTripConfig(activeTripId, nextConfig)
          : tripSyncGateway.saveTripConfig(nextConfig),
      );
    },
    [activeTripId, runSync],
  );

  const updateTripConfig = useCallback(
    (updater: (prev: TripConfig) => TripConfig) => {
      setTripConfig((prev) => {
        const next = updater(prev);
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig, setTripConfig],
  );

  const activeVehicle: VehicleProfile = tripConfig.vehicle ?? DEFAULT_VEHICLE_PROFILE;
  const toddlerRoutine: ToddlerRoutineConfig = tripConfig.toddlerRoutine ?? DEFAULT_TODDLER_ROUTINE;
  const customBreaks: CustomBreakPreset[] = tripConfig.customBreaks ?? [];
  const customActivities: CustomRoadTripActivity[] = tripConfig.customActivities ?? [];

  const fallbackBaseDays = useMemo(() => {
    if (isKutchTrip) return TRIP_DAYS;
    return [
      createBlankTripDay(
        1,
        activeTripMeta.startDate,
        activeTripMeta.destination,
        activeTripMeta.origin,
        1,
      ),
    ];
  }, [activeTripMeta.destination, activeTripMeta.origin, activeTripMeta.startDate, isKutchTrip]);

  const { tripDays, hiddenStopsByDay } = useMemo(
    () => mergeTripItinerary(fallbackBaseDays, customStops, tripConfig),
    [customStops, fallbackBaseDays, tripConfig],
  );

  const updateToddlerRoutine = useCallback(
    (updates: Partial<ToddlerRoutineConfig>) => {
      updateTripConfig((prev) => ({
        ...prev,
        toddlerRoutine: {
          ...(prev.toddlerRoutine ?? DEFAULT_TODDLER_ROUTINE),
          ...updates,
        },
      }));
    },
    [updateTripConfig],
  );

  const resetToddlerRoutine = useCallback(() => {
    updateTripConfig((prev) => ({
      ...prev,
      toddlerRoutine: DEFAULT_TODDLER_ROUTINE,
    }));
  }, [updateTripConfig]);

  const addCustomBreak = useCallback(
    (input: { label: string; minutes: number; category: CustomBreakCategory }): CustomBreakPreset => {
      const cleanMinutes = Math.max(1, Math.min(240, Math.round(input.minutes || 20)));
      const cleanLabel =
        input.label.trim().slice(0, 60) ||
        (input.category === 'halt' ? 'Custom Halt' : 'Custom Break');
      const created: CustomBreakPreset = {
        id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: cleanLabel,
        minutes: cleanMinutes,
        category: input.category,
      };
      updateTripConfig((prev) => ({
        ...prev,
        customBreaks: [...(prev.customBreaks ?? []), created].slice(-30),
      }));
      return created;
    },
    [updateTripConfig],
  );

  const removeCustomBreak = useCallback(
    (id: string) => {
      updateTripConfig((prev) => ({
        ...prev,
        customBreaks: (prev.customBreaks ?? []).filter((item) => item.id !== id),
      }));
    },
    [updateTripConfig],
  );

  const addCustomActivity = useCallback(
    (input: {
      mode: RoadTripActivityMode;
      title: string;
      durationMinutes: number;
      description: string;
      bestForDay: string;
    }): CustomRoadTripActivity => {
      const created: CustomRoadTripActivity = {
        id: `ca-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: input.mode,
        title: input.title.trim().slice(0, 100),
        durationMinutes: Math.max(1, Math.min(360, Math.round(input.durationMinutes || 25))),
        description: input.description.trim().slice(0, 320),
        bestForDay: input.bestForDay.trim().slice(0, 48) || 'Any Day',
        createdAt: new Date().toISOString(),
      };
      updateTripConfig((prev) => ({
        ...prev,
        customActivities: [created, ...(prev.customActivities ?? [])].slice(0, 50),
      }));
      return created;
    },
    [updateTripConfig],
  );

  const removeCustomActivity = useCallback(
    (id: string) => {
      updateTripConfig((prev) => ({
        ...prev,
        customActivities: (prev.customActivities ?? []).filter((item) => item.id !== id),
      }));
    },
    [updateTripConfig],
  );

  const setVehicleProfile = useCallback(
    (vehicle: VehicleProfile) => {
      updateTripConfig((prev) => ({ ...prev, vehicle }));
    },
    [updateTripConfig],
  );

  const resetVehicleProfile = useCallback(() => {
    updateTripConfig((prev) => ({ ...prev, vehicle: DEFAULT_VEHICLE_PROFILE }));
  }, [updateTripConfig]);

  const updateDayOverride = useCallback(
    (dayNumber: number, override: DayScheduleOverride) => {
      updateTripConfig((prev) => ({
        ...prev,
        dayOverrides: {
          ...prev.dayOverrides,
          [dayNumber]: { ...prev.dayOverrides[dayNumber], ...override },
        },
      }));
    },
    [updateTripConfig],
  );

  const updateStopOverride = useCallback(
    (stopId: string, override: StopScheduleOverride) => {
      updateTripConfig((prev) => ({
        ...prev,
        stopOverrides: {
          ...prev.stopOverrides,
          [stopId]: { ...prev.stopOverrides[stopId], ...override },
        },
      }));
    },
    [updateTripConfig],
  );

  const toggleHideStop = useCallback(
    (stopId: string) => {
      updateTripConfig((prev) => {
        const exists = prev.hiddenStopIds.includes(stopId);
        return {
          ...prev,
          hiddenStopIds: exists
            ? prev.hiddenStopIds.filter((id) => id !== stopId)
            : [...prev.hiddenStopIds, stopId],
        };
      });
    },
    [updateTripConfig],
  );

  const hideStops = useCallback(
    (stopIds: string[]) => {
      const cleanIds = stopIds.filter((id) => typeof id === 'string' && id.trim().length > 0);
      if (cleanIds.length === 0) return;
      updateTripConfig((prev) => {
        const existing = new Set(prev.hiddenStopIds);
        for (const id of cleanIds) {
          existing.add(id);
        }
        return {
          ...prev,
          hiddenStopIds: Array.from(existing),
        };
      });
    },
    [updateTripConfig],
  );

  const restoreHiddenStops = useCallback(
    (stopIds?: string[]) => {
      updateTripConfig((prev) => {
        if (!stopIds) {
          if (prev.hiddenStopIds.length === 0) return prev;
          return {
            ...prev,
            hiddenStopIds: [],
          };
        }
        const toRestore = new Set(stopIds);
        return {
          ...prev,
          hiddenStopIds: prev.hiddenStopIds.filter((id) => !toRestore.has(id)),
        };
      });
    },
    [updateTripConfig],
  );

  const moveStopOrder = useCallback(
    (dayNumber: number, stopId: string, direction: 'up' | 'down') => {
      const day = tripDays.find((d) => d.dayNumber === dayNumber);
      const swapped = computeReorderedDayStopIds(day, stopId, direction);
      if (!swapped) return;
      updateTripConfig((prev) => ({
        ...prev,
        stopOrderByDay: { ...prev.stopOrderByDay, [dayNumber]: swapped },
      }));
    },
    [tripDays, updateTripConfig],
  );

  const resetDaySchedule = useCallback(
    (dayNumber: number) => {
      const baseList =
        tripConfigRef.current.customBaseDays && tripConfigRef.current.customBaseDays.length > 0
          ? tripConfigRef.current.customBaseDays
          : fallbackBaseDays;
      const baseDay = baseList.find((d) => d.dayNumber === dayNumber);
      const dayStopIds = new Set([
        ...(baseDay?.stops.map((s) => s.id) ?? []),
        ...customStops.filter((s) => s.dayNumber === dayNumber).map((s) => s.id),
      ]);

      updateTripConfig((prev) => {
        const nextDayOverrides = { ...prev.dayOverrides };
        delete nextDayOverrides[dayNumber];

        const nextStopOverrides = { ...prev.stopOverrides };
        for (const id of dayStopIds) {
          delete nextStopOverrides[id];
        }

        const nextOrder = { ...prev.stopOrderByDay };
        delete nextOrder[dayNumber];

        return {
          ...prev,
          dayOverrides: nextDayOverrides,
          stopOverrides: nextStopOverrides,
          stopOrderByDay: nextOrder,
          hiddenStopIds: prev.hiddenStopIds.filter((id) => !dayStopIds.has(id)),
        };
      });
    },
    [customStops, fallbackBaseDays, updateTripConfig],
  );

  const addTripDay = useCallback(
    (options?: { title?: string; stayBase?: string; totalKm?: number }) => {
      updateTripConfig((prev) => {
        const removedSet = new Set(prev.removedDayNumbers ?? []);
        const currentList = (
          prev.customBaseDays && prev.customBaseDays.length > 0
            ? prev.customBaseDays
            : fallbackBaseDays
        ).filter((d) => !removedSet.has(d.dayNumber));

        if (currentList.length >= 14) return prev;

        const maxDay = currentList.reduce((m, d) => Math.max(m, d.dayNumber), 0);
        const nextDayNum = Math.min(30, maxDay + 1);
        const generated = createBlankTripDay(
          nextDayNum,
          activeTripMeta.startDate,
          options?.stayBase?.trim() || activeTripMeta.destination,
          activeTripMeta.origin,
        );
        if (options?.title?.trim()) {
          generated.title = {
            en: options.title.trim(),
            gu: options.title.trim(),
            hi: options.title.trim(),
          };
        }
        if (options?.stayBase?.trim()) {
          generated.stayBase = {
            en: options.stayBase.trim(),
            gu: options.stayBase.trim(),
            hi: options.stayBase.trim(),
          };
        }
        if (typeof options?.totalKm === 'number' && options.totalKm > 0) {
          generated.totalKm = Math.round(options.totalKm);
        }

        return {
          ...prev,
          customBaseDays: [...currentList, generated],
          removedDayNumbers: (prev.removedDayNumbers ?? []).filter((n) => n !== nextDayNum),
        };
      });
    },
    [activeTripMeta.destination, activeTripMeta.origin, activeTripMeta.startDate, fallbackBaseDays, updateTripConfig],
  );

  const removeTripDay = useCallback(
    (dayNumber: number) => {
      updateTripConfig((prev) => {
        const removedSet = new Set(prev.removedDayNumbers ?? []);
        const currentList = (
          prev.customBaseDays && prev.customBaseDays.length > 0
            ? prev.customBaseDays
            : fallbackBaseDays
        ).filter((d) => !removedSet.has(d.dayNumber));

        if (currentList.length <= 1) return prev;

        if (prev.customBaseDays && prev.customBaseDays.length > 0) {
          return {
            ...prev,
            customBaseDays: prev.customBaseDays.filter((d) => d.dayNumber !== dayNumber),
          };
        }

        return {
          ...prev,
          removedDayNumbers: Array.from(new Set([...(prev.removedDayNumbers ?? []), dayNumber])),
        };
      });
    },
    [fallbackBaseDays, updateTripConfig],
  );

  const addCustomStop = useCallback(
    async (input: AddCustomStopInput): Promise<CustomTripStop> => {
      const baseList =
        tripConfigRef.current.customBaseDays && tripConfigRef.current.customBaseDays.length > 0
          ? tripConfigRef.current.customBaseDays
          : fallbackBaseDays;
      const dayObj = baseList.find((d) => d.dayNumber === input.dayNumber) ?? baseList[0];
      const existingCustomCount = customStops.filter((s) => s.dayNumber === input.dayNumber).length;
      const mapCoord = computeCustomStopMapCoord(dayObj, existingCustomCount);
      const destContext = activeTripMeta.destination?.trim();
      const resolvedMapsQuery =
        input.mapsQuery?.trim() ||
        (destContext ? `${input.title}, ${destContext}` : input.title);

      const nowIso = new Date().toISOString();
      const stopId = `custom-d${input.dayNumber}-${crypto.randomUUID().slice(0, 8)}`;
      const localDraft: CustomTripStop = {
        id: stopId,
        dayNumber: input.dayNumber,
        time: input.time || 'Flexible',
        durationLabel: { en: 'Added Stop', gu: 'ઉમેરેલું સ્થળ', hi: 'जोड़ा गया स्टॉप' },
        title: { en: input.title, gu: input.title, hi: input.title },
        subtitle: {
          en: input.note || 'Custom stop added to itinerary',
          gu: input.note || 'પ્રવાસ ટાઇમલાઇનમાં ઉમેરેલું સ્થળ',
          hi: input.note || 'यात्रा कार्यक्रम में जोड़ा गया स्टॉप',
        },
        description: {
          en: input.note || `Custom stop added for Day ${input.dayNumber} in ${destContext || 'your trip'}.`,
          gu: input.note || `દિવસ ${input.dayNumber} દરમિયાન ઉમેરેલું ખાસ સ્થળ.`,
          hi: input.note || `दिन ${input.dayNumber} के लिए जोड़ा गया कस्टम स्टॉप।`,
        },
        kind: input.kind || 'sightseeing',
        distanceFromPrevKm: 0,
        toddlerTip: {
          en: 'Keep water, light snacks & camera handy while exploring this stop.',
          gu: 'આ સ્થળે ફરતી વખતે પાણી, હળવો નાસ્તો અને કેમેરા સાથે રાખો.',
          hi: 'इस स्टॉप पर घूमते समय पानी, हल्का नाश्ता और कैमरा साथ रखें।',
        },
        mapsQuery: resolvedMapsQuery,
        mapCoord,
        isCustom: true,
        addedAt: nowIso,
      };
      const crossedRecord: CrossedStopRecord | null = input.markCrossed ? { crossedAt: nowIso } : null;
      const nextCrossedMap: Record<string, CrossedStopRecord> | undefined = crossedRecord
        ? { ...crossedStopsRef.current, [stopId]: crossedRecord }
        : undefined;

      if (activeTripId) {
        if (nextCrossedMap) {
          crossedStopsRef.current = nextCrossedMap;
          setCrossedStops(nextCrossedMap);
        }
        setCustomStops((prev) => [...prev, localDraft]);
        await tripFirestoreRepo.createCustomStop(activeTripId, localDraft, crossedRecord, nextCrossedMap);
        bumpRevision();
        return localDraft;
      }

      setCustomStops((prev) => [...prev, localDraft]);
      if (nextCrossedMap) {
        crossedStopsRef.current = nextCrossedMap;
        setCrossedStops(nextCrossedMap);
      }

      if (sync.storageScopeKey !== 'kutch-yatra-2026') {
        bumpRevision();
        return localDraft;
      }

      try {
        const data = await tripSyncGateway.createCustomStop({
          dayNumber: input.dayNumber,
          title: input.title,
          time: input.time || 'Flexible',
          kind: input.kind || 'sightseeing',
          note: input.note || '',
          mapsQuery: resolvedMapsQuery,
          mapCoord,
          markCrossed: Boolean(input.markCrossed),
        });
        setCustomStops((prev) => [...prev.filter((s) => s.id !== localDraft.id), data.stop]);
        if (data.crossedRecord) {
          setCrossedStops((prev) => {
            const updated = { ...prev };
            delete updated[localDraft.id];
            updated[data.stop.id] = data.crossedRecord as CrossedStopRecord;
            crossedStopsRef.current = updated;
            return updated;
          });
        }
        bumpRevision();
        return data.stop;
      } catch {
        setSyncStatus('offline');
        return localDraft;
      }
    },
    [
      activeTripId,
      activeTripMeta.destination,
      bumpRevision,
      customStops,
      fallbackBaseDays,
      setCrossedStops,
      setCustomStops,
      setSyncStatus,
      sync.storageScopeKey,
    ],
  );

  const removeCustomStop = useCallback(
    async (stopId: string) => {
      setCustomStops((prev) => prev.filter((s) => s.id !== stopId));
      const nextCrossedMap = { ...crossedStopsRef.current };
      delete nextCrossedMap[stopId];
      crossedStopsRef.current = nextCrossedMap;
      setCrossedStops(nextCrossedMap);
      if (activeTripId) {
        await tripFirestoreRepo.deleteCustomStop(activeTripId, stopId, nextCrossedMap).catch(() => {});
        return;
      }
      await tripSyncGateway.deleteCustomStop(stopId).catch(() => {
        // Ignore network errors after optimistic removal
      });
    },
    [activeTripId, setCrossedStops, setCustomStops],
  );

  const tastedDishIds = tripConfig.tastedDishIds ?? [];
  const dailyHighlights = tripConfig.dailyHighlights ?? {};
  const preflightChecks = tripConfig.preflightChecks ?? {};

  const toggleDishTasted = useCallback(
    (dishId: string) => {
      updateTripConfig((prev) => {
        const current = Array.isArray(prev.tastedDishIds) ? prev.tastedDishIds : [];
        const exists = current.includes(dishId);
        return {
          ...prev,
          tastedDishIds: exists
            ? current.filter((id) => id !== dishId)
            : [...current, dishId].slice(0, 40),
        };
      });
    },
    [updateTripConfig],
  );

  const resetTastedDishes = useCallback(() => {
    updateTripConfig((prev) => ({
      ...prev,
      tastedDishIds: [],
    }));
  }, [updateTripConfig]);

  const seedTastedDishesIfEmpty = useCallback(
    (legacyIds: string[]) => {
      if (!Array.isArray(legacyIds) || legacyIds.length === 0) return;
      updateTripConfig((prev) => {
        const current = Array.isArray(prev.tastedDishIds) ? prev.tastedDishIds : [];
        if (current.length > 0) return prev;
        return {
          ...prev,
          tastedDishIds: Array.from(new Set(legacyIds)).slice(0, 40),
        };
      });
    },
    [updateTripConfig],
  );

  const updateDailyHighlight = useCallback(
    (dayNumber: number, highlight: string) => {
      updateTripConfig((prev) => {
        const nextHighlights = { ...(prev.dailyHighlights ?? {}) };
        const cleaned = highlight.trim().slice(0, 480);
        if (cleaned) {
          nextHighlights[dayNumber] = cleaned;
        } else {
          delete nextHighlights[dayNumber];
        }
        return {
          ...prev,
          dailyHighlights: nextHighlights,
        };
      });
    },
    [updateTripConfig],
  );

  const togglePreflightCheck = useCallback(
    (checkId: string) => {
      updateTripConfig((prev) => {
        const current = { ...(prev.preflightChecks ?? {}) };
        if (current[checkId]) {
          delete current[checkId];
        } else {
          current[checkId] = true;
        }
        return {
          ...prev,
          preflightChecks: current,
        };
      });
    },
    [updateTripConfig],
  );

  const resetPreflightChecks = useCallback(() => {
    updateTripConfig((prev) => ({
      ...prev,
      preflightChecks: {},
    }));
  }, [updateTripConfig]);

  const hydrateItinerarySchedule = useCallback(
    (data: ServerMemoriesPayload, isAuthoritativeCloud = false) => {
      if (Array.isArray(data.customStops)) {
        setCustomStops((prev) =>
          isAuthoritativeCloud || data.customStops!.length > 0 || prev.length === 0
            ? data.customStops!
            : prev,
        );
      }
      if (data.crossedStops && typeof data.crossedStops === 'object') {
        setCrossedStops((prev) =>
          isAuthoritativeCloud ||
          Object.keys(data.crossedStops || {}).length > 0 ||
          Object.keys(prev).length === 0
            ? (data.crossedStops as Record<string, CrossedStopRecord>)
            : prev,
        );
      }
      if (data.tripConfig && typeof data.tripConfig === 'object') {
        const cleanHighlights: Record<number, string> = {};
        if (data.tripConfig.dailyHighlights && typeof data.tripConfig.dailyHighlights === 'object') {
          for (const [k, v] of Object.entries(data.tripConfig.dailyHighlights)) {
            const num = Number.parseInt(k, 10);
            if (Number.isInteger(num) && num >= 1 && num <= 30 && typeof v === 'string' && v.trim()) {
              cleanHighlights[num] = v;
            }
          }
        }
        const cleanShifts: Record<number, number> = {};
        if (
          data.tripConfig.paceSettings?.departureShiftByDay &&
          typeof data.tripConfig.paceSettings.departureShiftByDay === 'object'
        ) {
          for (const [k, v] of Object.entries(data.tripConfig.paceSettings.departureShiftByDay)) {
            const num = Number.parseInt(k, 10);
            if (Number.isInteger(num) && num >= 1 && num <= 30 && typeof v === 'number' && Number.isFinite(v)) {
              cleanShifts[num] = v;
            }
          }
        }
        const cleanBriefs: NonNullable<TripConfig['cachedDayBriefs']> = {};
        if (data.tripConfig.cachedDayBriefs && typeof data.tripConfig.cachedDayBriefs === 'object') {
          for (const [k, v] of Object.entries(data.tripConfig.cachedDayBriefs)) {
            const num = Number.parseInt(k, 10);
            if (Number.isInteger(num) && num >= 1 && num <= 30 && v && typeof v === 'object') {
              cleanBriefs[num] = v;
            }
          }
        }
        setTripConfig({
          ...(data.tripConfig.meta ? { meta: data.tripConfig.meta } : {}),
          ...(Array.isArray(data.tripConfig.customBaseDays)
            ? { customBaseDays: data.tripConfig.customBaseDays }
            : {}),
          ...(Array.isArray(data.tripConfig.removedDayNumbers)
            ? { removedDayNumbers: data.tripConfig.removedDayNumbers }
            : {}),
          ...(data.tripConfig.vehicle ? { vehicle: data.tripConfig.vehicle } : {}),
          dayOverrides: data.tripConfig.dayOverrides ?? {},
          stopOverrides: data.tripConfig.stopOverrides ?? {},
          hiddenStopIds: Array.isArray(data.tripConfig.hiddenStopIds)
            ? data.tripConfig.hiddenStopIds
            : [],
          stopOrderByDay: data.tripConfig.stopOrderByDay ?? {},
          journeyStatus: data.tripConfig.journeyStatus ?? { isStarted: false, isFinished: false },
          weatherLog: Array.isArray(data.tripConfig.weatherLog) ? data.tripConfig.weatherLog : [],
          toddlerRoutine: data.tripConfig.toddlerRoutine ?? DEFAULT_TODDLER_ROUTINE,
          customBreaks: Array.isArray(data.tripConfig.customBreaks) ? data.tripConfig.customBreaks : [],
          customActivities: Array.isArray(data.tripConfig.customActivities)
            ? data.tripConfig.customActivities
            : [],
          ...(data.tripConfig.driverShift ? { driverShift: data.tripConfig.driverShift } : {}),
          ...(data.tripConfig.cngRefill ? { cngRefill: data.tripConfig.cngRefill } : {}),
          ...(data.tripConfig.liveStatus ? { liveStatus: data.tripConfig.liveStatus } : {}),
          ...(data.tripConfig.elderComfort ? { elderComfort: data.tripConfig.elderComfort } : {}),
          ...(data.tripConfig.paceSettings
            ? {
                paceSettings: {
                  departureShiftByDay: cleanShifts,
                  sunsetAlertThresholdMin:
                    typeof data.tripConfig.paceSettings.sunsetAlertThresholdMin === 'number'
                      ? data.tripConfig.paceSettings.sunsetAlertThresholdMin
                      : 35,
                },
              }
            : {}),
          ...(Object.keys(cleanBriefs).length > 0 ? { cachedDayBriefs: cleanBriefs } : {}),
          tastedDishIds: Array.isArray(data.tripConfig.tastedDishIds)
            ? data.tripConfig.tastedDishIds
            : [],
          dailyHighlights: cleanHighlights,
          preflightChecks:
            data.tripConfig.preflightChecks && typeof data.tripConfig.preflightChecks === 'object'
              ? data.tripConfig.preflightChecks
              : {},
        });
      }
    },
    [setCrossedStops, setCustomStops, setTripConfig],
  );

  return {
    tripConfig,
    tripConfigRef,
    updateTripConfig,
    tripDays,
    hiddenStopsByDay,
    activeVehicle,
    toddlerRoutine,
    updateToddlerRoutine,
    resetToddlerRoutine,
    customBreaks,
    addCustomBreak,
    removeCustomBreak,
    customActivities,
    addCustomActivity,
    removeCustomActivity,
    tastedDishIds,
    toggleDishTasted,
    resetTastedDishes,
    seedTastedDishesIfEmpty,
    dailyHighlights,
    updateDailyHighlight,
    preflightChecks,
    togglePreflightCheck,
    resetPreflightChecks,
    setVehicleProfile,
    resetVehicleProfile,
    updateDayOverride,
    updateStopOverride,
    toggleHideStop,
    hideStops,
    restoreHiddenStops,
    moveStopOrder,
    resetDaySchedule,
    addTripDay,
    removeTripDay,
    crossedStops,
    crossedStopsRef,
    setCrossedStops,
    customStops,
    addCustomStop,
    removeCustomStop,
    hydrateItinerarySchedule,
  };
}
