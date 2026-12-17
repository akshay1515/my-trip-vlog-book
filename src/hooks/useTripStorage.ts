import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TRIP_DAYS } from '../data/tripData';
import type { RouteWeatherResponse } from '../data/weatherStopsData';
import { DEFAULT_VEHICLE_PROFILE } from '../data/vehiclePresets';
import { DEFAULT_TODDLER_ROUTINE } from '../utils/toddlerRoutineSync';
import {
  buildSnapshotFromWeatherPayload,
  resolveWeatherPayloadForLogging,
} from '../utils/journeyWeatherLogger';
import { readWeatherCache } from '../utils/weatherCache';
import type {
  ChecklistItem,
  CrossedStopRecord,
  CustomBreakCategory,
  CustomBreakPreset,
  CustomRoadTripActivity,
  CustomTripStop,
  DayScheduleOverride,
  DriverId,
  GalleryMediaItem,
  JourneyStatus,
  JourneyWeatherSnapshot,
  JourneyWeatherTrigger,
  Lang,
  ReviewCategory,
  ReviewVerdict,
  RoadTripActivityMode,
  StopKind,
  StopScheduleOverride,
  ToddlerRoutineConfig,
  TripConfig,
  TripDay,
  TripReviewItem,
  TripStop,
  VehicleProfile,
} from '../types/trip';

const STORAGE_KEYS = {
  lang: 'kutch_yatra_lang_v1',
  drivers: 'kutch_yatra_drivers_v4',
  checked: 'kutch_yatra_checked_v1',
  customItems: 'kutch_yatra_custom_items_v1',
  notes: 'kutch_yatra_notes_v1',
  crossedStops: 'kutch_yatra_crossed_stops_v1',
  customStops: 'kutch_yatra_custom_stops_v1',
  tripConfig: 'kutch_yatra_trip_config_v1',
  reviews: 'kutch_yatra_reviews_v1',
};

const EMPTY_TRIP_CONFIG: TripConfig = {
  dayOverrides: {},
  stopOverrides: {},
  hiddenStopIds: [],
  stopOrderByDay: {},
  journeyStatus: { isStarted: false, isFinished: false },
  weatherLog: [],
  toddlerRoutine: DEFAULT_TODDLER_ROUTINE,
  customBreaks: [],
  customActivities: [],
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getDefaultDriverMap(): Record<string, DriverId> {
  const map: Record<string, DriverId> = {};
  for (const day of TRIP_DAYS) {
    for (const stop of day.stops) {
      if (stop.defaultDriver) {
        map[stop.id] = stop.defaultDriver;
      }
    }
  }
  return map;
}

export interface AddCustomStopInput {
  dayNumber: number;
  title: string;
  time?: string;
  kind?: StopKind;
  note?: string;
  markCrossed?: boolean;
}

export interface UploadGalleryFilesInput {
  files: File[];
  dayNumber: number;
  stopId: string;
  caption?: string;
  onProgress?: (completed: number, total: number) => void;
}

export interface AddTripReviewInput {
  category: ReviewCategory;
  title: string;
  content: string;
  rating: number;
  author: string;
  verdict: ReviewVerdict;
  dayNumber?: number;
  stopId?: string;
}

export type SyncStatus = 'synced' | 'syncing' | 'offline';

interface ServerMemoriesPayload {
  gallery?: GalleryMediaItem[];
  customStops?: CustomTripStop[];
  crossedStops?: Record<string, CrossedStopRecord>;
  tripConfig?: Partial<TripConfig>;
  reviews?: TripReviewItem[];
  driverByStop?: Record<string, DriverId>;
  checkedIds?: Record<string, boolean>;
  customItems?: ChecklistItem[];
  dayNotes?: Record<number, string>;
  syncRevision?: number;
  updatedAt?: string;
}

export function useTripStorage() {
  const [lang, setLangState] = useState<Lang>(() => readStorage<Lang>(STORAGE_KEYS.lang, 'en'));
  const [driverByStop, setDriverByStop] = useState<Record<string, DriverId>>(() => ({
    ...getDefaultDriverMap(),
    ...readStorage<Record<string, DriverId>>(STORAGE_KEYS.drivers, {}),
  }));
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEYS.checked, {}),
  );
  const [customItems, setCustomItems] = useState<ChecklistItem[]>(() =>
    readStorage<ChecklistItem[]>(STORAGE_KEYS.customItems, []),
  );
  const [dayNotes, setDayNotes] = useState<Record<number, string>>(() =>
    readStorage<Record<number, string>>(STORAGE_KEYS.notes, {}),
  );
  const [crossedStops, setCrossedStops] = useState<Record<string, CrossedStopRecord>>(() =>
    readStorage<Record<string, CrossedStopRecord>>(STORAGE_KEYS.crossedStops, {}),
  );
  const [customStops, setCustomStops] = useState<CustomTripStop[]>(() =>
    readStorage<CustomTripStop[]>(STORAGE_KEYS.customStops, []),
  );
  const [tripConfig, setTripConfig] = useState<TripConfig>(() => ({
    ...EMPTY_TRIP_CONFIG,
    ...readStorage<Partial<TripConfig>>(STORAGE_KEYS.tripConfig, {}),
  }));
  const [reviews, setReviews] = useState<TripReviewItem[]>(() =>
    readStorage<TripReviewItem[]>(STORAGE_KEYS.reviews, []),
  );
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([]);
  const [memoriesLoaded, setMemoriesLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const syncRevisionRef = useRef<number>(0);
  const notesSaveTimerRef = useRef<number | null>(null);

  const applyServerSnapshot = useCallback((data: ServerMemoriesPayload) => {
    if (Array.isArray(data.gallery)) {
      setGalleryItems(data.gallery);
    }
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
    if (Array.isArray(data.reviews)) {
      setReviews(data.reviews);
    }
    if (data.driverByStop && typeof data.driverByStop === 'object' && Object.keys(data.driverByStop).length > 0) {
      setDriverByStop({
        ...getDefaultDriverMap(),
        ...data.driverByStop,
      });
    }
    if (data.checkedIds && typeof data.checkedIds === 'object') {
      setCheckedIds((prev) =>
        Object.keys(data.checkedIds || {}).length > 0 || (data.syncRevision ?? 0) > 1
          ? (data.checkedIds as Record<string, boolean>)
          : prev,
      );
    }
    if (Array.isArray(data.customItems)) {
      setCustomItems((prev) =>
        (data.customItems?.length ?? 0) > 0 || (data.syncRevision ?? 0) > 1
          ? (data.customItems as ChecklistItem[])
          : prev,
      );
    }
    if (data.dayNotes && typeof data.dayNotes === 'object') {
      setDayNotes((prev) =>
        Object.keys(data.dayNotes || {}).length > 0 || (data.syncRevision ?? 0) > 1
          ? (data.dayNotes as Record<number, string>)
          : prev,
      );
    }
    if (typeof data.syncRevision === 'number') {
      syncRevisionRef.current = data.syncRevision;
    }
    setLastSyncedAt(data.updatedAt || new Date().toISOString());
    setSyncStatus('synced');
  }, []);

  const refreshFromServer = useCallback(async () => {
    try {
      setSyncStatus('syncing');
      const res = await fetch('/api/memories', { cache: 'no-store' });
      if (!res.ok) {
        setSyncStatus('offline');
        return;
      }
      const data = (await res.json()) as ServerMemoriesPayload;
      applyServerSnapshot(data);
    } catch {
      setSyncStatus('offline');
    } finally {
      setMemoriesLoaded(true);
    }
  }, [applyServerSnapshot]);

  const persistTripConfig = useCallback((nextConfig: TripConfig) => {
    setSyncStatus('syncing');
    void fetch('/api/trip-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextConfig),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('sync_err');
        const payload = (await res.json().catch(() => null)) as
          | { syncRevision?: number; updatedAt?: string }
          | null;
        if (payload?.syncRevision) syncRevisionRef.current = payload.syncRevision;
        setLastSyncedAt(payload?.updatedAt || new Date().toISOString());
        setSyncStatus('synced');
      })
      .catch(() => {
        setSyncStatus('offline');
      });
  }, []);

  const persistDrivers = useCallback((nextDrivers: Record<string, DriverId>) => {
    setSyncStatus('syncing');
    void fetch('/api/trip-sync/drivers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ driverByStop: nextDrivers }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('sync_err');
        const payload = (await res.json().catch(() => null)) as
          | { syncRevision?: number; updatedAt?: string }
          | null;
        if (payload?.syncRevision) syncRevisionRef.current = payload.syncRevision;
        setLastSyncedAt(payload?.updatedAt || new Date().toISOString());
        setSyncStatus('synced');
      })
      .catch(() => {
        setSyncStatus('offline');
      });
  }, []);

  const persistChecklist = useCallback(
    (nextChecked: Record<string, boolean>, nextCustomItems: ChecklistItem[]) => {
      setSyncStatus('syncing');
      void fetch('/api/trip-sync/checklist', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkedIds: nextChecked, customItems: nextCustomItems }),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error('sync_err');
          const payload = (await res.json().catch(() => null)) as
            | { syncRevision?: number; updatedAt?: string }
            | null;
          if (payload?.syncRevision) syncRevisionRef.current = payload.syncRevision;
          setLastSyncedAt(payload?.updatedAt || new Date().toISOString());
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('offline');
        });
    },
    [],
  );

  const persistDayNotes = useCallback((nextNotes: Record<number, string>) => {
    if (notesSaveTimerRef.current) {
      window.clearTimeout(notesSaveTimerRef.current);
    }
    notesSaveTimerRef.current = window.setTimeout(() => {
      setSyncStatus('syncing');
      void fetch('/api/trip-sync/notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dayNotes: nextNotes }),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error('sync_err');
          const payload = (await res.json().catch(() => null)) as
            | { syncRevision?: number; updatedAt?: string }
            | null;
          if (payload?.syncRevision) syncRevisionRef.current = payload.syncRevision;
          setLastSyncedAt(payload?.updatedAt || new Date().toISOString());
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('offline');
        });
    }, 550);
  }, []);

  // Initial hydration + Cross-Device Live Revision Polling
  useEffect(() => {
    let active = true;
    void refreshFromServer();

    const checkForUpdates = async () => {
      if (!active || document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/sync-version', { cache: 'no-store' });
        if (!res.ok) return;
        const info = (await res.json()) as { syncRevision?: number; updatedAt?: string };
        if (
          typeof info.syncRevision === 'number' &&
          info.syncRevision > syncRevisionRef.current
        ) {
          await refreshFromServer();
        } else {
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus('offline');
      }
    };

    const intervalId = window.setInterval(() => {
      void checkForUpdates();
    }, 12000);

    const onFocusOrOnline = () => {
      void checkForUpdates();
    };
    window.addEventListener('focus', onFocusOrOnline);
    window.addEventListener('online', onFocusOrOnline);
    document.addEventListener('visibilitychange', onFocusOrOnline);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
      document.removeEventListener('visibilitychange', onFocusOrOnline);
    };
  }, [refreshFromServer]);

  useEffect(() => {
    document.documentElement.lang = lang;
    delete document.documentElement.dataset.diaryTheme;
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.drivers, JSON.stringify(driverByStop));
    } catch {
      // Ignore storage quota errors
    }
  }, [driverByStop]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.checked, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customItems, JSON.stringify(customItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [customItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(dayNotes));
    } catch {
      // Ignore storage quota errors
    }
  }, [dayNotes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.crossedStops, JSON.stringify(crossedStops));
    } catch {
      // Ignore storage quota errors
    }
  }, [crossedStops]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customStops, JSON.stringify(customStops));
    } catch {
      // Ignore storage quota errors
    }
  }, [customStops]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.tripConfig, JSON.stringify(tripConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [tripConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [reviews]);

  const activeVehicle: VehicleProfile = tripConfig.vehicle ?? DEFAULT_VEHICLE_PROFILE;
  const toddlerRoutine: ToddlerRoutineConfig = tripConfig.toddlerRoutine ?? DEFAULT_TODDLER_ROUTINE;
  const customBreaks: CustomBreakPreset[] = tripConfig.customBreaks ?? [];
  const customActivities: CustomRoadTripActivity[] = tripConfig.customActivities ?? [];
  const weatherLog: JourneyWeatherSnapshot[] = tripConfig.weatherLog ?? [];
  const tripConfigRef = useRef<TripConfig>(tripConfig);
  useEffect(() => {
    tripConfigRef.current = tripConfig;
  }, [tripConfig]);

  // Combined 6-day itinerary merging built-in stops, family-added stops, schedule overrides, custom order, and hidden filters
  const { tripDays, hiddenStopsByDay } = useMemo(() => {
    const hiddenSet = new Set(tripConfig.hiddenStopIds);
    const hiddenMap: Record<number, TripStop[]> = {};

    const days: TripDay[] = TRIP_DAYS.map((day) => {
      const dayOverride = tripConfig.dayOverrides[day.dayNumber];
      const additions = customStops.filter((s) => s.dayNumber === day.dayNumber);
      const allRawStops: TripStop[] = [...day.stops, ...additions].map((stop) => {
        const ov = tripConfig.stopOverrides[stop.id];
        if (!ov) return stop;
        return {
          ...stop,
          time: ov.time ?? stop.time,
          title: ov.title ? { en: ov.title, gu: ov.title } : stop.title,
          subtitle: ov.subtitle !== undefined ? { en: ov.subtitle, gu: ov.subtitle } : stop.subtitle,
          durationLabel: ov.durationLabel
            ? { en: ov.durationLabel, gu: ov.durationLabel }
            : stop.durationLabel,
          kind: ov.kind ?? stop.kind,
        };
      });

      const visibleRaw = allRawStops.filter((s) => !hiddenSet.has(s.id));
      hiddenMap[day.dayNumber] = allRawStops.filter((s) => hiddenSet.has(s.id));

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
          ? { en: dayOverride.dateShort, gu: dayOverride.dateShort }
          : day.dateShort,
        title: dayOverride?.title ? { en: dayOverride.title, gu: dayOverride.title } : day.title,
        stayBase: dayOverride?.stayBase
          ? { en: dayOverride.stayBase, gu: dayOverride.stayBase }
          : day.stayBase,
        stayStatus: dayOverride?.stayStatus ?? day.stayStatus,
        totalKm: typeof dayOverride?.totalKm === 'number' ? dayOverride.totalKm : day.totalKm,
        stops: orderedVisible,
      };
    });

    return { tripDays: days, hiddenStopsByDay: hiddenMap };
  }, [customStops, tripConfig]);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'gu' : prev === 'gu' ? 'hi' : 'en'));
  }, []);

  const toggleDriverForStop = useCallback(
    (stopId: string) => {
      setDriverByStop((prev) => {
        const next: Record<string, DriverId> = {
          ...prev,
          [stopId]: prev[stopId] === 'me' ? 'fil' : 'me',
        };
        persistDrivers(next);
        return next;
      });
    },
    [persistDrivers],
  );

  const resetDrivers = useCallback(() => {
    const defaults = getDefaultDriverMap();
    setDriverByStop(defaults);
    persistDrivers(defaults);
  }, [persistDrivers]);

  const toggleChecked = useCallback(
    (itemId: string) => {
      setCheckedIds((prev) => {
        const next = { ...prev, [itemId]: !prev[itemId] };
        persistChecklist(next, customItems);
        return next;
      });
    },
    [customItems, persistChecklist],
  );

  const clearAllChecked = useCallback(() => {
    setCheckedIds({});
    persistChecklist({}, customItems);
  }, [customItems, persistChecklist]);

  const addCustomItem = useCallback(
    (item: ChecklistItem) => {
      setCustomItems((prev) => {
        const next = [item, ...prev];
        persistChecklist(checkedIds, next);
        return next;
      });
    },
    [checkedIds, persistChecklist],
  );

  const removeCustomItem = useCallback(
    (itemId: string) => {
      const nextCustom = customItems.filter((item) => item.id !== itemId);
      const nextChecked = { ...checkedIds };
      delete nextChecked[itemId];
      setCustomItems(nextCustom);
      setCheckedIds(nextChecked);
      persistChecklist(nextChecked, nextCustom);
    },
    [checkedIds, customItems, persistChecklist],
  );

  const updateDayNote = useCallback(
    (dayNumber: number, text: string) => {
      setDayNotes((prev) => {
        const next = { ...prev, [dayNumber]: text };
        persistDayNotes(next);
        return next;
      });
    },
    [persistDayNotes],
  );

  // --- Toddler Routine Sync Actions ---
  const updateToddlerRoutine = useCallback(
    (patch: Partial<ToddlerRoutineConfig>) => {
      setTripConfig((prev) => {
        const current = prev.toddlerRoutine ?? DEFAULT_TODDLER_ROUTINE;
        const next: TripConfig = {
          ...prev,
          toddlerRoutine: { ...current, ...patch },
        };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  const resetToddlerRoutine = useCallback(() => {
    setTripConfig((prev) => {
      const next: TripConfig = {
        ...prev,
        toddlerRoutine: DEFAULT_TODDLER_ROUTINE,
      };
      persistTripConfig(next);
      return next;
    });
  }, [persistTripConfig]);

  // --- Custom Breaks, Halts & Activities Sync Actions ---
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
      setTripConfig((prev) => {
        const current = prev.customBreaks ?? [];
        const next: TripConfig = {
          ...prev,
          customBreaks: [...current, created].slice(-30),
        };
        persistTripConfig(next);
        return next;
      });
      return created;
    },
    [persistTripConfig],
  );

  const removeCustomBreak = useCallback(
    (id: string) => {
      setTripConfig((prev) => {
        const next: TripConfig = {
          ...prev,
          customBreaks: (prev.customBreaks ?? []).filter((item) => item.id !== id),
        };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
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
      setTripConfig((prev) => {
        const current = prev.customActivities ?? [];
        const next: TripConfig = {
          ...prev,
          customActivities: [created, ...current].slice(0, 50),
        };
        persistTripConfig(next);
        return next;
      });
      return created;
    },
    [persistTripConfig],
  );

  const removeCustomActivity = useCallback(
    (id: string) => {
      setTripConfig((prev) => {
        const next: TripConfig = {
          ...prev,
          customActivities: (prev.customActivities ?? []).filter((item) => item.id !== id),
        };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  // --- Vehicle Customization Actions ---
  const setVehicleProfile = useCallback(
    (vehicle: VehicleProfile) => {
      setTripConfig((prev) => {
        const next: TripConfig = { ...prev, vehicle };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  const resetVehicleProfile = useCallback(() => {
    setTripConfig((prev) => {
      const next: TripConfig = { ...prev, vehicle: DEFAULT_VEHICLE_PROFILE };
      persistTripConfig(next);
      return next;
    });
  }, [persistTripConfig]);

  // --- Schedule Customization Actions ---
  const updateDayOverride = useCallback(
    (dayNumber: number, override: DayScheduleOverride) => {
      setTripConfig((prev) => {
        const nextDays = { ...prev.dayOverrides, [dayNumber]: { ...prev.dayOverrides[dayNumber], ...override } };
        const next: TripConfig = { ...prev, dayOverrides: nextDays };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  const updateStopOverride = useCallback(
    (stopId: string, override: StopScheduleOverride) => {
      setTripConfig((prev) => {
        const nextStops = {
          ...prev.stopOverrides,
          [stopId]: { ...prev.stopOverrides[stopId], ...override },
        };
        const next: TripConfig = { ...prev, stopOverrides: nextStops };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  const toggleHideStop = useCallback(
    (stopId: string) => {
      setTripConfig((prev) => {
        const exists = prev.hiddenStopIds.includes(stopId);
        const hiddenStopIds = exists
          ? prev.hiddenStopIds.filter((id) => id !== stopId)
          : [...prev.hiddenStopIds, stopId];
        const next: TripConfig = { ...prev, hiddenStopIds };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  const moveStopOrder = useCallback(
    (dayNumber: number, stopId: string, direction: 'up' | 'down') => {
      const day = tripDays.find((d) => d.dayNumber === dayNumber);
      if (!day) return;
      const ids = day.stops.map((s) => s.id);
      const idx = ids.indexOf(stopId);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= ids.length) return;
      const swapped = [...ids];
      [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];

      setTripConfig((prev) => {
        const next: TripConfig = {
          ...prev,
          stopOrderByDay: { ...prev.stopOrderByDay, [dayNumber]: swapped },
        };
        persistTripConfig(next);
        return next;
      });
    },
    [tripDays, persistTripConfig],
  );

  const resetDaySchedule = useCallback(
    (dayNumber: number) => {
      const baseDay = TRIP_DAYS.find((d) => d.dayNumber === dayNumber);
      const dayStopIds = new Set([
        ...(baseDay?.stops.map((s) => s.id) ?? []),
        ...customStops.filter((s) => s.dayNumber === dayNumber).map((s) => s.id),
      ]);

      setTripConfig((prev) => {
        const nextDayOverrides = { ...prev.dayOverrides };
        delete nextDayOverrides[dayNumber];

        const nextStopOverrides = { ...prev.stopOverrides };
        for (const id of dayStopIds) {
          delete nextStopOverrides[id];
        }

        const nextOrder = { ...prev.stopOrderByDay };
        delete nextOrder[dayNumber];

        const nextHidden = prev.hiddenStopIds.filter((id) => !dayStopIds.has(id));

        const next: TripConfig = {
          ...prev,
          dayOverrides: nextDayOverrides,
          stopOverrides: nextStopOverrides,
          stopOrderByDay: nextOrder,
          hiddenStopIds: nextHidden,
        };
        persistTripConfig(next);
        return next;
      });
    },
    [customStops, persistTripConfig],
  );

  // --- Journey Lifecycle & Weather Temperature Archiving ---
  const appendWeatherSnapshot = useCallback(
    (snapshot: JourneyWeatherSnapshot) => {
      setTripConfig((prev) => {
        const existing = prev.weatherLog ?? [];
        const nextLog = [...existing, snapshot].slice(-250);
        const next: TripConfig = {
          ...prev,
          weatherLog: nextLog,
        };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  const captureWeatherSnapshot = useCallback(
    async (
      trigger: JourneyWeatherTrigger,
      options?: {
        dayNumber?: number;
        stopId?: string;
        preferredPayload?: RouteWeatherResponse | null;
        forceEvenIfFinished?: boolean;
      },
    ): Promise<JourneyWeatherSnapshot | null> => {
      const currentStatus = tripConfigRef.current.journeyStatus;
      if (!options?.forceEvenIfFinished && (!currentStatus.isStarted || currentStatus.isFinished)) {
        return null;
      }
      const payload = await resolveWeatherPayloadForLogging(options?.preferredPayload);
      if (!payload) return null;
      const snapshot = buildSnapshotFromWeatherPayload(payload, trigger, {
        dayNumber: options?.dayNumber,
        stopId: options?.stopId,
      });
      if (!snapshot) return null;
      appendWeatherSnapshot(snapshot);
      return snapshot;
    },
    [appendWeatherSnapshot],
  );

  const startJourney = useCallback(
    (options?: { preferredPayload?: RouteWeatherResponse | null; dayNumber?: number; stopId?: string }) => {
      const nowIso = new Date().toISOString();
      const cached = options?.preferredPayload ?? readWeatherCache()?.payload ?? null;
      const syncSnap = cached
        ? buildSnapshotFromWeatherPayload(cached, 'journey_start', {
            dayNumber: options?.dayNumber,
            stopId: options?.stopId,
          })
        : null;

      setTripConfig((prev) => {
        const nextStatus: JourneyStatus = {
          ...prev.journeyStatus,
          isStarted: true,
          startedAt: prev.journeyStatus.startedAt || nowIso,
          isFinished: false,
          finishedAt: undefined,
        };
        const nextLog = syncSnap
          ? [...(prev.weatherLog ?? []), syncSnap].slice(-250)
          : prev.weatherLog ?? [];
        const next: TripConfig = {
          ...prev,
          journeyStatus: nextStatus,
          weatherLog: nextLog,
        };
        persistTripConfig(next);
        return next;
      });

      if (!syncSnap) {
        void resolveWeatherPayloadForLogging(options?.preferredPayload).then((payload) => {
          if (!payload) return;
          const asyncSnap = buildSnapshotFromWeatherPayload(payload, 'journey_start', {
            dayNumber: options?.dayNumber,
            stopId: options?.stopId,
          });
          if (asyncSnap) {
            appendWeatherSnapshot(asyncSnap);
          }
        });
      }
    },
    [appendWeatherSnapshot, persistTripConfig],
  );

  const setJourneyFinished = useCallback(
    (isFinished: boolean, preferredPayload?: RouteWeatherResponse | null) => {
      const nowIso = new Date().toISOString();
      const cached = isFinished
        ? preferredPayload ?? readWeatherCache()?.payload ?? null
        : null;
      const syncEndSnap =
        isFinished && cached ? buildSnapshotFromWeatherPayload(cached, 'journey_end') : null;

      setTripConfig((prev) => {
        const nextStatus: JourneyStatus = {
          ...prev.journeyStatus,
          isStarted: isFinished ? true : prev.journeyStatus.isStarted,
          startedAt: isFinished ? prev.journeyStatus.startedAt || nowIso : prev.journeyStatus.startedAt,
          isFinished,
          finishedAt: isFinished ? prev.journeyStatus.finishedAt || nowIso : undefined,
        };
        const nextLog = syncEndSnap
          ? [...(prev.weatherLog ?? []), syncEndSnap].slice(-250)
          : prev.weatherLog ?? [];
        const next: TripConfig = {
          ...prev,
          journeyStatus: nextStatus,
          weatherLog: nextLog,
        };
        persistTripConfig(next);
        return next;
      });

      if (isFinished && !syncEndSnap) {
        void resolveWeatherPayloadForLogging(preferredPayload).then((payload) => {
          if (!payload) return;
          const asyncEndSnap = buildSnapshotFromWeatherPayload(payload, 'journey_end');
          if (asyncEndSnap) {
            appendWeatherSnapshot(asyncEndSnap);
          }
        });
      }
    },
    [appendWeatherSnapshot, persistTripConfig],
  );

  // Periodic automatic weather temperature capture while the journey is active (every 30 minutes)
  useEffect(() => {
    const status = tripConfig.journeyStatus;
    if (!memoriesLoaded || !status.isStarted || status.isFinished) return;

    const INTERVAL_MS = 30 * 60 * 1000;
    const maybeCapturePeriodic = () => {
      const log = tripConfigRef.current.weatherLog ?? [];
      const latest = log[log.length - 1];
      const latestMs = latest ? new Date(latest.recordedAt).getTime() : 0;
      const ageMs = Date.now() - latestMs;
      if (!latest || !Number.isFinite(ageMs) || ageMs >= INTERVAL_MS - 60_000) {
        void captureWeatherSnapshot('auto_interval');
      }
    };

    maybeCapturePeriodic();
    const timerId = window.setInterval(maybeCapturePeriodic, INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, [memoriesLoaded, tripConfig.journeyStatus.isStarted, tripConfig.journeyStatus.isFinished, captureWeatherSnapshot]);

  const updateJourneySummary = useCallback(
    (updates: Partial<JourneyStatus>) => {
      setTripConfig((prev) => {
        const nextStatus: JourneyStatus = {
          ...prev.journeyStatus,
          ...updates,
        };
        const next: TripConfig = { ...prev, journeyStatus: nextStatus };
        persistTripConfig(next);
        return next;
      });
    },
    [persistTripConfig],
  );

  // --- Post-Trip Reviews & Tips CRUD ---
  const addTripReview = useCallback(async (input: AddTripReviewInput): Promise<TripReviewItem> => {
    const res = await fetch('/api/trip-reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Could not save review or tip.');
    }

    const created = (await res.json()) as TripReviewItem;
    setReviews((prev) => [created, ...prev]);
    syncRevisionRef.current += 1;
    setLastSyncedAt(new Date().toISOString());
    return created;
  }, []);

  const deleteTripReview = useCallback(async (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
    await fetch(`/api/trip-reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {
      // Optimistically removed
    });
  }, []);

  const toggleStopCrossed = useCallback(
    (stopId: string) => {
      let nextState = true;
      setCrossedStops((prev) => {
        const currentlyCrossed = Boolean(prev[stopId]);
        nextState = !currentlyCrossed;
        const updated = { ...prev };
        if (nextState) {
          updated[stopId] = { crossedAt: new Date().toISOString() };
        } else {
          delete updated[stopId];
        }
        return updated;
      });

      if (nextState) {
        const matchingDay = tripDays.find((d) => d.stops.some((s) => s.id === stopId));
        const dayNumber = matchingDay?.dayNumber;
        const currentStatus = tripConfigRef.current.journeyStatus;

        if (!currentStatus.isStarted && !currentStatus.isFinished) {
          startJourney({ dayNumber, stopId });
        } else if (currentStatus.isStarted && !currentStatus.isFinished) {
          const log = tripConfigRef.current.weatherLog ?? [];
          const recentForStop = [...log]
            .reverse()
            .find((entry) => entry.stopId === stopId && entry.trigger === 'stop_crossed');
          const ageMs = recentForStop
            ? Date.now() - new Date(recentForStop.recordedAt).getTime()
            : Number.POSITIVE_INFINITY;
          if (ageMs > 5 * 60 * 1000) {
            void captureWeatherSnapshot('stop_crossed', { dayNumber, stopId });
          }
        }
      }

      void fetch(`/api/trip-progress/crossed/${encodeURIComponent(stopId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crossed: nextState }),
      })
        .then(() => {
          syncRevisionRef.current += 1;
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('offline');
        });
    },
    [tripDays, startJourney, captureWeatherSnapshot],
  );

  const addCustomStop = useCallback(
    async (input: AddCustomStopInput): Promise<CustomTripStop> => {
      const dayObj = TRIP_DAYS.find((d) => d.dayNumber === input.dayNumber) ?? TRIP_DAYS[0];
      const existingCustomCount = customStops.filter((s) => s.dayNumber === input.dayNumber).length;
      const anchorStop = dayObj.stops[Math.max(0, dayObj.stops.length - 1)];
      const offsetAngle = (existingCustomCount + 1) * 1.15;
      const mapCoord = {
        x: Math.max(55, Math.min(785, Math.round(anchorStop.mapCoord.x + Math.cos(offsetAngle) * 28))),
        y: Math.max(55, Math.min(375, Math.round(anchorStop.mapCoord.y + Math.sin(offsetAngle) * 22))),
      };

      const res = await fetch('/api/trip-progress/custom-stops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dayNumber: input.dayNumber,
          title: input.title,
          time: input.time || 'Flexible',
          kind: input.kind || 'sightseeing',
          note: input.note || '',
          mapsQuery: `${input.title}, Kutch, Gujarat`,
          mapCoord,
          markCrossed: Boolean(input.markCrossed),
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Could not add custom place to timeline.');
      }

      const data = (await res.json()) as {
        stop: CustomTripStop;
        crossedRecord: CrossedStopRecord | null;
      };

      setCustomStops((prev) => [...prev, data.stop]);
      if (data.crossedRecord) {
        setCrossedStops((prev) => ({
          ...prev,
          [data.stop.id]: data.crossedRecord as CrossedStopRecord,
        }));
      }
      syncRevisionRef.current += 1;
      setLastSyncedAt(new Date().toISOString());
      return data.stop;
    },
    [customStops],
  );

  const removeCustomStop = useCallback(async (stopId: string) => {
    setCustomStops((prev) => prev.filter((s) => s.id !== stopId));
    setCrossedStops((prev) => {
      const next = { ...prev };
      delete next[stopId];
      return next;
    });

    await fetch(`/api/trip-progress/custom-stops/${encodeURIComponent(stopId)}`, {
      method: 'DELETE',
    }).catch(() => {
      // Ignore network errors after optimistic removal
    });
  }, []);

  const uploadGalleryFiles = useCallback(
    async ({ files, dayNumber, stopId, caption = '', onProgress }: UploadGalleryFilesInput) => {
      const uploaded: GalleryMediaItem[] = [];
      let completed = 0;

      for (const file of files) {
        const mimeType = file.type || (file.name.toLowerCase().endsWith('.mov') ? 'video/quicktime' : '');
        const metaHeader = encodeURIComponent(
          JSON.stringify({
            dayNumber,
            stopId,
            caption,
          }),
        );

        const res = await fetch('/api/gallery/upload', {
          method: 'POST',
          headers: {
            'Content-Type': mimeType,
            'X-Gallery-Meta': metaHeader,
          },
          body: file,
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || `Failed to upload ${file.name}`);
        }

        const item = (await res.json()) as GalleryMediaItem;
        uploaded.push(item);
        completed += 1;
        setGalleryItems((prev) => [item, ...prev]);
        onProgress?.(completed, files.length);
      }

      syncRevisionRef.current += 1;
      setLastSyncedAt(new Date().toISOString());
      return uploaded;
    },
    [],
  );

  const updateGalleryItem = useCallback(
    async (
      id: string,
      updates: { caption?: string; dayNumber?: number; stopId?: string },
    ): Promise<GalleryMediaItem> => {
      const res = await fetch(`/api/gallery/items/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Could not update photo/video details.');
      }

      const updated = (await res.json()) as GalleryMediaItem;
      setGalleryItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return updated;
    },
    [],
  );

  const deleteGalleryItem = useCallback(async (id: string) => {
    const res = await fetch(`/api/gallery/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error('Could not delete media item.');
    }
    setGalleryItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    lang,
    setLang: setLangState,
    toggleLang,
    tripDays,
    hiddenStopsByDay,
    tripConfig,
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
    journeyStatus: tripConfig.journeyStatus,
    weatherLog,
    startJourney,
    captureWeatherSnapshot,
    setJourneyFinished,
    updateJourneySummary,
    reviews,
    addTripReview,
    deleteTripReview,
    driverByStop,
    toggleDriverForStop,
    resetDrivers,
    checkedIds,
    toggleChecked,
    clearAllChecked,
    customItems,
    addCustomItem,
    removeCustomItem,
    dayNotes,
    updateDayNote,
    crossedStops,
    toggleStopCrossed,
    customStops,
    addCustomStop,
    removeCustomStop,
    galleryItems,
    memoriesLoaded,
    syncStatus,
    lastSyncedAt,
    refreshFromServer,
    uploadGalleryFiles,
    updateGalleryItem,
    deleteGalleryItem,
  };
}
