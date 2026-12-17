import { useCallback, useEffect, useMemo, useRef } from 'react';
import { TRIP_DAYS } from '../../data/tripData';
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
  TRIP_STORAGE_KEYS,
  type AddCustomStopInput,
  type SyncController,
} from '../tripStorageTypes';

/**
 * Manages the customized 6-day itinerary, custom stops, crossed checkpoints,
 * toddler routine presets, custom break/activity lists, and vehicle profile.
 */
export function useItinerarySchedule(sync: SyncController) {
  const [crossedStops, setCrossedStops] = usePersistedState<Record<string, CrossedStopRecord>>(
    TRIP_STORAGE_KEYS.crossedStops,
    {},
  );
  const [customStops, setCustomStops] = usePersistedState<CustomTripStop[]>(
    TRIP_STORAGE_KEYS.customStops,
    [],
  );
  const [tripConfig, setTripConfig] = usePersistedState<TripConfig>(
    TRIP_STORAGE_KEYS.tripConfig,
    EMPTY_TRIP_CONFIG,
    (stored, base) => ({ ...base, ...stored }),
  );

  const tripConfigRef = useRef<TripConfig>(tripConfig);
  useEffect(() => {
    tripConfigRef.current = tripConfig;
  }, [tripConfig]);

  const { runSync, bumpRevision } = sync;

  const persistTripConfig = useCallback(
    (nextConfig: TripConfig) => {
      void runSync(() => tripSyncGateway.saveTripConfig(nextConfig));
    },
    [runSync],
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

  const { tripDays, hiddenStopsByDay } = useMemo(
    () => mergeTripItinerary(TRIP_DAYS, customStops, tripConfig),
    [customStops, tripConfig],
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
      const baseDay = TRIP_DAYS.find((d) => d.dayNumber === dayNumber);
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
    [customStops, updateTripConfig],
  );

  const addCustomStop = useCallback(
    async (input: AddCustomStopInput): Promise<CustomTripStop> => {
      const dayObj = TRIP_DAYS.find((d) => d.dayNumber === input.dayNumber) ?? TRIP_DAYS[0];
      const existingCustomCount = customStops.filter((s) => s.dayNumber === input.dayNumber).length;
      const mapCoord = computeCustomStopMapCoord(dayObj, existingCustomCount);

      const data = await tripSyncGateway.createCustomStop({
        dayNumber: input.dayNumber,
        title: input.title,
        time: input.time || 'Flexible',
        kind: input.kind || 'sightseeing',
        note: input.note || '',
        mapsQuery: `${input.title}, Kutch, Gujarat`,
        mapCoord,
        markCrossed: Boolean(input.markCrossed),
      });

      setCustomStops((prev) => [...prev, data.stop]);
      if (data.crossedRecord) {
        setCrossedStops((prev) => ({
          ...prev,
          [data.stop.id]: data.crossedRecord as CrossedStopRecord,
        }));
      }
      bumpRevision();
      return data.stop;
    },
    [bumpRevision, customStops, setCrossedStops, setCustomStops],
  );

  const removeCustomStop = useCallback(
    async (stopId: string) => {
      setCustomStops((prev) => prev.filter((s) => s.id !== stopId));
      setCrossedStops((prev) => {
        const next = { ...prev };
        delete next[stopId];
        return next;
      });
      await tripSyncGateway.deleteCustomStop(stopId).catch(() => {
        // Ignore network errors after optimistic removal
      });
    },
    [setCrossedStops, setCustomStops],
  );

  const hydrateItinerarySchedule = useCallback(
    (data: ServerMemoriesPayload) => {
      if (Array.isArray(data.customStops)) {
        setCustomStops(data.customStops);
      }
      if (data.crossedStops && typeof data.crossedStops === 'object') {
        setCrossedStops(data.crossedStops);
      }
      if (data.tripConfig && typeof data.tripConfig === 'object') {
        setTripConfig({
          vehicle: data.tripConfig.vehicle,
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
    setVehicleProfile,
    resetVehicleProfile,
    updateDayOverride,
    updateStopOverride,
    toggleHideStop,
    moveStopOrder,
    resetDaySchedule,
    crossedStops,
    setCrossedStops,
    customStops,
    addCustomStop,
    removeCustomStop,
    hydrateItinerarySchedule,
  };
}
