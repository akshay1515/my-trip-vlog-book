import { useCallback, useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { RouteWeatherResponse } from '../../data/weatherStopsData';
import { tripSyncGateway } from '../../infrastructure/api/tripSyncGateway';
import type {
  CrossedStopRecord,
  JourneyStatus,
  JourneyWeatherSnapshot,
  JourneyWeatherTrigger,
  TripConfig,
  TripDay,
} from '../../types/trip';
import {
  buildSnapshotFromWeatherPayload,
  resolveWeatherPayloadForLogging,
} from '../../utils/journeyWeatherLogger';
import { readWeatherCache } from '../../utils/weatherCache';
import type { SyncController } from '../tripStorageTypes';

interface UseJourneyLifecycleParams {
  tripConfig: TripConfig;
  tripConfigRef: MutableRefObject<TripConfig>;
  updateTripConfig: (updater: (prev: TripConfig) => TripConfig) => void;
  tripDays: TripDay[];
  setCrossedStops: Dispatch<SetStateAction<Record<string, CrossedStopRecord>>>;
  memoriesLoaded: boolean;
  sync: SyncController;
}

/**
 * Manages active journey state (started/finished/summary), periodic + event-triggered
 * weather snapshots, and checkpoint crossing actions.
 */
export function useJourneyLifecycle({
  tripConfig,
  tripConfigRef,
  updateTripConfig,
  tripDays,
  setCrossedStops,
  memoriesLoaded,
  sync,
}: UseJourneyLifecycleParams) {
  const weatherLog: JourneyWeatherSnapshot[] = tripConfig.weatherLog ?? [];
  const { runSync } = sync;

  const appendWeatherSnapshot = useCallback(
    (snapshot: JourneyWeatherSnapshot) => {
      updateTripConfig((prev) => ({
        ...prev,
        weatherLog: [...(prev.weatherLog ?? []), snapshot].slice(-250),
      }));
    },
    [updateTripConfig],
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
    [appendWeatherSnapshot, tripConfigRef],
  );

  const startJourney = useCallback(
    (options?: {
      preferredPayload?: RouteWeatherResponse | null;
      dayNumber?: number;
      stopId?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const cached = options?.preferredPayload ?? readWeatherCache()?.payload ?? null;
      const syncSnap = cached
        ? buildSnapshotFromWeatherPayload(cached, 'journey_start', {
            dayNumber: options?.dayNumber,
            stopId: options?.stopId,
          })
        : null;

      updateTripConfig((prev) => ({
        ...prev,
        journeyStatus: {
          ...prev.journeyStatus,
          isStarted: true,
          startedAt: prev.journeyStatus.startedAt || nowIso,
          isFinished: false,
          finishedAt: undefined,
        },
        weatherLog: syncSnap
          ? [...(prev.weatherLog ?? []), syncSnap].slice(-250)
          : prev.weatherLog ?? [],
      }));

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
    [appendWeatherSnapshot, updateTripConfig],
  );

  const setJourneyFinished = useCallback(
    (isFinished: boolean, preferredPayload?: RouteWeatherResponse | null) => {
      const nowIso = new Date().toISOString();
      const cached = isFinished
        ? preferredPayload ?? readWeatherCache()?.payload ?? null
        : null;
      const syncEndSnap =
        isFinished && cached ? buildSnapshotFromWeatherPayload(cached, 'journey_end') : null;

      updateTripConfig((prev) => ({
        ...prev,
        journeyStatus: {
          ...prev.journeyStatus,
          isStarted: isFinished ? true : prev.journeyStatus.isStarted,
          startedAt: isFinished ? prev.journeyStatus.startedAt || nowIso : prev.journeyStatus.startedAt,
          isFinished,
          finishedAt: isFinished ? prev.journeyStatus.finishedAt || nowIso : undefined,
        },
        weatherLog: syncEndSnap
          ? [...(prev.weatherLog ?? []), syncEndSnap].slice(-250)
          : prev.weatherLog ?? [],
      }));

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
    [appendWeatherSnapshot, updateTripConfig],
  );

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
  }, [
    memoriesLoaded,
    tripConfig.journeyStatus.isStarted,
    tripConfig.journeyStatus.isFinished,
    captureWeatherSnapshot,
    tripConfigRef,
  ]);

  const updateJourneySummary = useCallback(
    (updates: Partial<JourneyStatus>) => {
      updateTripConfig((prev) => ({
        ...prev,
        journeyStatus: { ...prev.journeyStatus, ...updates },
      }));
    },
    [updateTripConfig],
  );

  const toggleStopCrossed = useCallback(
    (stopId: string) => {
      let nextState = true;
      setCrossedStops((prev) => {
        nextState = !prev[stopId];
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

      void runSync(() => tripSyncGateway.toggleStopCrossed(stopId, nextState));
    },
    [captureWeatherSnapshot, runSync, setCrossedStops, startJourney, tripConfigRef, tripDays],
  );

  return {
    weatherLog,
    captureWeatherSnapshot,
    startJourney,
    setJourneyFinished,
    updateJourneySummary,
    toggleStopCrossed,
  };
}
