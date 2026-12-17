import { useCallback, useEffect, useRef } from 'react';
import { TRIP_DAYS } from '../../data/tripData';
import { buildDefaultDriverMap } from '../../domain/itinerary/itineraryMerger';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
} from '../../infrastructure/api/tripSyncGateway';
import { usePersistedState } from '../../infrastructure/storage/usePersistedState';
import type { ChecklistItem, DriverId, Lang } from '../../types/trip';
import { TRIP_STORAGE_KEYS, type SyncController } from '../tripStorageTypes';

/**
 * Manages language preference, driver assignments per stop, packing checklist items,
 * and debounced per-day family notes.
 */
export function usePackingAndNotes(sync: SyncController) {
  const [lang, setLang] = usePersistedState<Lang>(TRIP_STORAGE_KEYS.lang, 'en');
  const [driverByStop, setDriverByStop] = usePersistedState<Record<string, DriverId>>(
    TRIP_STORAGE_KEYS.drivers,
    () => buildDefaultDriverMap(TRIP_DAYS),
    (stored, base) => ({ ...base, ...stored }),
  );
  const [checkedIds, setCheckedIds] = usePersistedState<Record<string, boolean>>(
    TRIP_STORAGE_KEYS.checked,
    {},
  );
  const [customItems, setCustomItems] = usePersistedState<ChecklistItem[]>(
    TRIP_STORAGE_KEYS.customItems,
    [],
  );
  const [dayNotes, setDayNotes] = usePersistedState<Record<number, string>>(
    TRIP_STORAGE_KEYS.notes,
    {},
  );

  const notesSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    delete document.documentElement.dataset.diaryTheme;
  }, [lang]);

  useEffect(
    () => () => {
      if (notesSaveTimerRef.current) {
        window.clearTimeout(notesSaveTimerRef.current);
      }
    },
    [],
  );

  const { runSync } = sync;

  const persistDrivers = useCallback(
    (nextDrivers: Record<string, DriverId>) => {
      void runSync(() => tripSyncGateway.saveDrivers(nextDrivers));
    },
    [runSync],
  );

  const persistChecklist = useCallback(
    (nextChecked: Record<string, boolean>, nextCustom: ChecklistItem[]) => {
      void runSync(() => tripSyncGateway.saveChecklist(nextChecked, nextCustom));
    },
    [runSync],
  );

  const persistDayNotes = useCallback(
    (nextNotes: Record<number, string>) => {
      if (notesSaveTimerRef.current) {
        window.clearTimeout(notesSaveTimerRef.current);
      }
      notesSaveTimerRef.current = window.setTimeout(() => {
        void runSync(() => tripSyncGateway.saveDayNotes(nextNotes));
      }, 550);
    },
    [runSync],
  );

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'gu' : prev === 'gu' ? 'hi' : 'en'));
  }, [setLang]);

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
    [persistDrivers, setDriverByStop],
  );

  const resetDrivers = useCallback(() => {
    const defaults = buildDefaultDriverMap(TRIP_DAYS);
    setDriverByStop(defaults);
    persistDrivers(defaults);
  }, [persistDrivers, setDriverByStop]);

  const toggleChecked = useCallback(
    (id: string) => {
      setCheckedIds((prev) => {
        const next = { ...prev, [id]: !prev[id] };
        persistChecklist(next, customItems);
        return next;
      });
    },
    [customItems, persistChecklist, setCheckedIds],
  );

  const clearAllChecked = useCallback(() => {
    setCheckedIds({});
    persistChecklist({}, customItems);
  }, [customItems, persistChecklist, setCheckedIds]);

  const addCustomItem = useCallback(
    (label: string) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const newItem: ChecklistItem = {
        id: `custom-${Date.now()}`,
        category: 'custom',
        label: { en: trimmed, gu: trimmed },
        custom: true,
      };
      setCustomItems((prev) => {
        const next = [...prev, newItem];
        persistChecklist(checkedIds, next);
        return next;
      });
    },
    [checkedIds, persistChecklist, setCustomItems],
  );

  const removeCustomItem = useCallback(
    (id: string) => {
      const nextChecked = { ...checkedIds };
      delete nextChecked[id];
      setCustomItems((prev) => {
        const nextCustom = prev.filter((i) => i.id !== id);
        persistChecklist(nextChecked, nextCustom);
        return nextCustom;
      });
      setCheckedIds(nextChecked);
    },
    [checkedIds, persistChecklist, setCheckedIds, setCustomItems],
  );

  const updateDayNote = useCallback(
    (dayNumber: number, text: string) => {
      setDayNotes((prev) => {
        const next = { ...prev, [dayNumber]: text };
        persistDayNotes(next);
        return next;
      });
    },
    [persistDayNotes, setDayNotes],
  );

  const hydratePackingAndNotes = useCallback(
    (data: ServerMemoriesPayload) => {
      if (
        data.driverByStop &&
        typeof data.driverByStop === 'object' &&
        Object.keys(data.driverByStop).length > 0
      ) {
        setDriverByStop({
          ...buildDefaultDriverMap(TRIP_DAYS),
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
    },
    [setCheckedIds, setCustomItems, setDayNotes, setDriverByStop],
  );

  return {
    lang,
    setLang,
    toggleLang,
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
    hydratePackingAndNotes,
  };
}
