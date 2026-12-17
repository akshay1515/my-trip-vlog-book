import { useCallback, useEffect, useRef, useState } from 'react';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
  type SyncRevisionResult,
} from '../../infrastructure/api/tripSyncGateway';
import type { SyncController, SyncStatus } from '../tripStorageTypes';

/**
 * Coordinates cross-device revision tracking, initial hydration, periodic polling,
 * and optimistic background sync status across all trip modules.
 */
export function useTripSyncController(
  onServerSnapshot: (payload: ServerMemoriesPayload) => void,
) {
  const [memoriesLoaded, setMemoriesLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const syncRevisionRef = useRef<number>(0);

  const onSnapshotRef = useRef(onServerSnapshot);
  useEffect(() => {
    onSnapshotRef.current = onServerSnapshot;
  }, [onServerSnapshot]);

  const applyRevisionMeta = useCallback((meta?: SyncRevisionResult | null) => {
    if (typeof meta?.syncRevision === 'number') {
      syncRevisionRef.current = meta.syncRevision;
    }
    setLastSyncedAt(meta?.updatedAt || new Date().toISOString());
    setSyncStatus('synced');
  }, []);

  const bumpRevision = useCallback((updatedAt?: string) => {
    syncRevisionRef.current += 1;
    setLastSyncedAt(updatedAt || new Date().toISOString());
    setSyncStatus('synced');
  }, []);

  const runSync = useCallback(
    async <T extends SyncRevisionResult | void>(
      task: () => Promise<T>,
    ): Promise<T | null> => {
      setSyncStatus('syncing');
      try {
        const result = await task();
        applyRevisionMeta(
          result && typeof result === 'object' ? (result as SyncRevisionResult) : undefined,
        );
        return result;
      } catch {
        setSyncStatus('offline');
        return null;
      }
    },
    [applyRevisionMeta],
  );

  const refreshFromServer = useCallback(async () => {
    try {
      setSyncStatus('syncing');
      const data = await tripSyncGateway.fetchMemories();
      onSnapshotRef.current(data);
      applyRevisionMeta(data);
    } catch {
      setSyncStatus('offline');
    } finally {
      setMemoriesLoaded(true);
    }
  }, [applyRevisionMeta]);

  useEffect(() => {
    let active = true;
    void refreshFromServer();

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

  const syncController: SyncController = {
    runSync,
    bumpRevision,
    setSyncStatus,
  };

  return {
    memoriesLoaded,
    syncStatus,
    lastSyncedAt,
    refreshFromServer,
    syncController,
  };
}
