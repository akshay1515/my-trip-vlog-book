import { useCallback, useEffect, useRef, useState } from 'react';
import { useFirebaseAuth } from '../../context/FirebaseContext';
import { formatFirestoreErrorMessage } from '../../firebase';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
  type SyncRevisionResult,
} from '../../infrastructure/api/tripSyncGateway';
import { subscribeTripWorkspace } from '../../infrastructure/firebase/tripFirestoreRepository';
import type { SyncController, SyncStatus } from '../tripStorageTypes';

function hasAnyServerMemories(data: ServerMemoriesPayload): boolean {
  if (Array.isArray(data.gallery) && data.gallery.length > 0) return true;
  if (Array.isArray(data.customStops) && data.customStops.length > 0) return true;
  if (Array.isArray(data.reviews) && data.reviews.length > 0) return true;
  if (Array.isArray(data.expenses) && data.expenses.length > 0) return true;
  if (Array.isArray(data.customItems) && data.customItems.length > 0) return true;
  if (data.crossedStops && Object.keys(data.crossedStops).length > 0) return true;
  if (data.checkedIds && Object.keys(data.checkedIds).length > 0) return true;
  if (data.dayNotes && Object.keys(data.dayNotes).length > 0) return true;
  const cfg = data.tripConfig;
  if (cfg) {
    if (cfg.journeyStatus?.isStarted || cfg.journeyStatus?.isFinished) return true;
    if (Array.isArray(cfg.weatherLog) && cfg.weatherLog.length > 0) return true;
    if (Array.isArray(cfg.tastedDishIds) && cfg.tastedDishIds.length > 0) return true;
    if (cfg.dailyHighlights && Object.keys(cfg.dailyHighlights).length > 0) return true;
    if (cfg.preflightChecks && Object.keys(cfg.preflightChecks).length > 0) return true;
    if (cfg.elderComfort?.currentNudge || (cfg.elderComfort?.recentNudges?.length ?? 0) > 0) return true;
    if (cfg.cachedDayBriefs && Object.keys(cfg.cachedDayBriefs).length > 0) return true;
    if (cfg.cngRefill || cfg.liveStatus) return true;
  }
  return false;
}

/**
 * Coordinates cross-device Firestore real-time snapshots (when Google signed-in)
 * with durable offline localStorage + optional server sync when unauthenticated.
 */
export function useTripSyncController(
  onServerSnapshot: (payload: ServerMemoriesPayload, isAuthoritativeCloud: boolean) => void,
) {
  const { authReady, activeTripId, selectedTripId, setWorkspaceMeta } = useFirebaseAuth();
  const [memoriesLoaded, setMemoriesLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const syncRevisionRef = useRef<number>(0);

  const onSnapshotRef = useRef(onServerSnapshot);
  useEffect(() => {
    onSnapshotRef.current = onServerSnapshot;
  }, [onServerSnapshot]);

  const clearSyncError = useCallback(() => {
    setSyncError(null);
  }, []);

  const reportSyncError = useCallback((err: unknown) => {
    const msg = formatFirestoreErrorMessage(err);
    setSyncError(msg);
    setSyncStatus('offline');
  }, []);

  const applyRevisionMeta = useCallback((meta?: SyncRevisionResult | null) => {
    if (typeof meta?.syncRevision === 'number') {
      syncRevisionRef.current = meta.syncRevision;
    }
    setLastSyncedAt(meta?.updatedAt || new Date().toISOString());
    setSyncError(null);
    setSyncStatus('synced');
  }, []);

  const bumpRevision = useCallback((updatedAt?: string) => {
    syncRevisionRef.current += 1;
    setLastSyncedAt(updatedAt || new Date().toISOString());
    setSyncError(null);
    setSyncStatus('synced');
  }, []);

  const runSync = useCallback(
    async (task: () => Promise<unknown>): Promise<void> => {
      setSyncStatus('syncing');
      try {
        const result = await task();
        applyRevisionMeta(
          result && typeof result === 'object' ? (result as SyncRevisionResult) : undefined,
        );
      } catch (err) {
        if (activeTripId) {
          setSyncError(formatFirestoreErrorMessage(err));
        }
        setSyncStatus('offline');
      }
    },
    [activeTripId, applyRevisionMeta],
  );

  const refreshFromServer = useCallback(async () => {
    if (activeTripId) {
      setSyncStatus('synced');
      setSyncError(null);
      setLastSyncedAt(new Date().toISOString());
      return;
    }
    if (selectedTripId !== 'kutch-yatra-2026') {
      setSyncStatus('synced');
      setSyncError(null);
      setMemoriesLoaded(true);
      return;
    }
    try {
      setSyncStatus('syncing');
      const data = await tripSyncGateway.fetchMemories();
      if (hasAnyServerMemories(data)) {
        onSnapshotRef.current(data, false);
      }
      applyRevisionMeta(data);
    } catch {
      setSyncStatus('offline');
    } finally {
      setMemoriesLoaded(true);
    }
  }, [activeTripId, applyRevisionMeta, selectedTripId]);

  useEffect(() => {
    if (!authReady) return;

    if (activeTripId) {
      setSyncStatus('syncing');
      const unsub = subscribeTripWorkspace(activeTripId, {
        onData: (snapshot, fromCache) => {
          setWorkspaceMeta(snapshot.meta ?? null);
          onSnapshotRef.current(
            {
              ...snapshot,
              syncRevision: Date.now(),
            },
            true,
          );
          setLastSyncedAt(snapshot.updatedAt || new Date().toISOString());
          setSyncError(null);
          setSyncStatus(fromCache && !navigator.onLine ? 'offline' : 'synced');
          setMemoriesLoaded(true);
        },
        onError: (err) => {
          setSyncError(formatFirestoreErrorMessage(err));
          setSyncStatus('offline');
          setMemoriesLoaded(true);
        },
      });
      return () => unsub();
    }

    let active = true;
    void refreshFromServer();

    if (selectedTripId !== 'kutch-yatra-2026') {
      return () => {
        active = false;
      };
    }

    const checkForUpdates = async () => {
      if (!active || document.visibilityState === 'hidden') return;
      try {
        const info = await tripSyncGateway.fetchSyncVersion();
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
    }, 15000);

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
  }, [activeTripId, authReady, refreshFromServer, setWorkspaceMeta]);

  const syncController: SyncController = {
    activeTripId,
    storageScopeKey: selectedTripId,
    runSync,
    bumpRevision,
    setSyncStatus,
    reportSyncError,
    clearSyncError,
  };

  return {
    memoriesLoaded,
    syncStatus,
    syncError,
    clearSyncError,
    lastSyncedAt,
    refreshFromServer,
    syncController,
  };
}
