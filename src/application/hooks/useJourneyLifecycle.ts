import { useCallback, useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { RouteWeatherResponse } from '../../data/weatherStopsData';
import { tripSyncGateway } from '../../infrastructure/api/tripSyncGateway';
import { tripFirestoreRepo } from '../../infrastructure/firebase/tripFirestoreRepository';
import type {
  CachedDayBrief,
  CrossedStopRecord,
  DriverId,
  DriverShiftEntry,
  DriverShiftState,
  ElderComfortNudge,
  ElderComfortState,
  ElderNudgeKind,
  JourneyStatus,
  JourneyWeatherSnapshot,
  JourneyWeatherTrigger,
  Lang,
  LivePulseMode,
  LiveTripPulseState,
  PacePlannerSettings,
  TripConfig,
  TripDay,
} from '../../types/trip';
import {
  buildSnapshotFromWeatherPayload,
  resolveWeatherPayloadForLogging,
} from '../../utils/journeyWeatherLogger';
import {
  DEFAULT_PACE_SETTINGS,
  analyzeDayPaceAndSunset,
  buildCachedDayBrief,
} from '../../utils/paceAndSunsetEngine';
import { readWeatherCache } from '../../utils/weatherCache';
import type { SyncController } from '../tripStorageTypes';

interface UseJourneyLifecycleParams {
  tripConfig: TripConfig;
  tripConfigRef: MutableRefObject<TripConfig>;
  updateTripConfig: (updater: (prev: TripConfig) => TripConfig) => void;
  tripDays: TripDay[];
  crossedStopsRef: MutableRefObject<Record<string, CrossedStopRecord>>;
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
  crossedStopsRef,
  setCrossedStops,
  memoriesLoaded,
  sync,
}: UseJourneyLifecycleParams) {
  const weatherLog: JourneyWeatherSnapshot[] = tripConfig.weatherLog ?? [];
  const { activeTripId, runSync } = sync;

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

  const endTripEarly = useCallback(
    (options: {
      trimMode: 'all_unvisited' | 'after_day' | 'current_day' | 'none';
      activeDayNumber: number;
      markFinished: boolean;
    }) => {
      const crossed = crossedStopsRef.current;
      const idsToHide: string[] = [];

      if (options.trimMode !== 'none') {
        for (const day of tripDays) {
          const matchesDay =
            options.trimMode === 'all_unvisited'
              ? true
              : options.trimMode === 'after_day'
                ? day.dayNumber > options.activeDayNumber
                : day.dayNumber === options.activeDayNumber;

          if (!matchesDay) continue;
          for (const stop of day.stops) {
            if (!crossed[stop.id]) {
              idsToHide.push(stop.id);
            }
          }
        }
      }

      const nowIso = new Date().toISOString();
      const cached = options.markFinished ? readWeatherCache()?.payload ?? null : null;
      const syncEndSnap =
        options.markFinished && cached ? buildSnapshotFromWeatherPayload(cached, 'journey_end') : null;

      updateTripConfig((prev) => {
        const nextHidden =
          idsToHide.length > 0
            ? Array.from(new Set([...prev.hiddenStopIds, ...idsToHide]))
            : prev.hiddenStopIds;

        return {
          ...prev,
          hiddenStopIds: nextHidden,
          ...(options.markFinished
            ? {
                journeyStatus: {
                  ...prev.journeyStatus,
                  isStarted: true,
                  startedAt: prev.journeyStatus.startedAt || nowIso,
                  isFinished: true,
                  finishedAt: prev.journeyStatus.finishedAt || nowIso,
                },
                weatherLog: syncEndSnap
                  ? [...(prev.weatherLog ?? []), syncEndSnap].slice(-250)
                  : prev.weatherLog ?? [],
              }
            : {}),
        };
      });

      if (options.markFinished && !syncEndSnap) {
        void resolveWeatherPayloadForLogging().then((payload) => {
          if (!payload) return;
          const asyncEndSnap = buildSnapshotFromWeatherPayload(payload, 'journey_end');
          if (asyncEndSnap) {
            appendWeatherSnapshot(asyncEndSnap);
          }
        });
      }

      return idsToHide.length;
    },
    [appendWeatherSnapshot, crossedStopsRef, tripDays, updateTripConfig],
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
      const currentMap = crossedStopsRef.current;
      const nextState = !currentMap[stopId];
      const nextCrossedMap = { ...currentMap };
      if (nextState) {
        nextCrossedMap[stopId] = { crossedAt: new Date().toISOString() };
      } else {
        delete nextCrossedMap[stopId];
      }
      crossedStopsRef.current = nextCrossedMap;
      setCrossedStops(nextCrossedMap);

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

      void runSync(() =>
        activeTripId
          ? tripFirestoreRepo.saveCrossedStops(activeTripId, nextCrossedMap)
          : tripSyncGateway.toggleStopCrossed(stopId, nextState),
      );
    },
    [
      activeTripId,
      captureWeatherSnapshot,
      crossedStopsRef,
      runSync,
      setCrossedStops,
      startJourney,
      tripConfigRef,
      tripDays,
    ],
  );

  const driverShift: DriverShiftState = tripConfig.driverShift ?? {
    activeDriver: 'me',
    logs: [],
  };

  const startDriverShift = useCallback(
    (driver?: DriverId) => {
      const nowIso = new Date().toISOString();
      updateTripConfig((prev) => ({
        ...prev,
        driverShift: {
          activeDriver: driver ?? prev.driverShift?.activeDriver ?? 'me',
          shiftStartedAt: nowIso,
          lastBreakAt: nowIso,
          logs: prev.driverShift?.logs ?? [],
        },
      }));
    },
    [updateTripConfig],
  );

  const swapAndLogDriverShift = useCallback(
    (options?: { stopLabel?: string; note?: string; nextDriver?: DriverId }) => {
      const nowIso = new Date().toISOString();
      updateTripConfig((prev) => {
        const cur: DriverShiftState = prev.driverShift ?? { activeDriver: 'me', logs: [] };
        const startedAt = cur.shiftStartedAt || nowIso;
        const durationMinutes = Math.max(
          1,
          Math.round((new Date(nowIso).getTime() - new Date(startedAt).getTime()) / 60000),
        );
        const completedEntry: DriverShiftEntry | null = cur.shiftStartedAt
          ? {
              id: `shift_${Date.now()}`,
              driver: cur.activeDriver,
              startedAt,
              endedAt: nowIso,
              durationMinutes,
              ...(options?.stopLabel ? { stopLabel: options.stopLabel } : {}),
              ...(options?.note ? { note: options.note } : {}),
            }
          : null;

        const nextDriver: DriverId =
          options?.nextDriver ?? (cur.activeDriver === 'me' ? 'fil' : 'me');

        return {
          ...prev,
          driverShift: {
            activeDriver: nextDriver,
            shiftStartedAt: nowIso,
            lastBreakAt: nowIso,
            logs: completedEntry
              ? [...cur.logs, completedEntry].slice(-40)
              : cur.logs,
          },
        };
      });
    },
    [updateTripConfig],
  );

  const logDriverBreakReset = useCallback(
    (note?: string) => {
      const nowIso = new Date().toISOString();
      updateTripConfig((prev) => {
        const cur: DriverShiftState = prev.driverShift ?? { activeDriver: 'me', logs: [] };
        const startedAt = cur.shiftStartedAt || nowIso;
        const durationMinutes = Math.max(
          1,
          Math.round((new Date(nowIso).getTime() - new Date(startedAt).getTime()) / 60000),
        );
        const entry: DriverShiftEntry | null = cur.shiftStartedAt
          ? {
              id: `break_${Date.now()}`,
              driver: cur.activeDriver,
              startedAt,
              endedAt: nowIso,
              durationMinutes,
              note: note || 'Chai & stretch rest break',
            }
          : null;

        return {
          ...prev,
          driverShift: {
            activeDriver: cur.activeDriver,
            shiftStartedAt: nowIso,
            lastBreakAt: nowIso,
            logs: entry ? [...cur.logs, entry].slice(-40) : cur.logs,
          },
        };
      });
    },
    [updateTripConfig],
  );

  const clearDriverShiftLogs = useCallback(() => {
    updateTripConfig((prev) => ({
      ...prev,
      driverShift: {
        activeDriver: prev.driverShift?.activeDriver ?? 'me',
        shiftStartedAt: undefined,
        lastBreakAt: undefined,
        logs: [],
      },
    }));
  }, [updateTripConfig]);

  const markCngRefilled = useCallback(
    (stationName?: string) => {
      const nowIso = new Date().toISOString();
      const crossedCount = Object.keys(crossedStopsRef.current).length;
      updateTripConfig((prev) => ({
        ...prev,
        cngRefill: {
          lastRefilledAt: nowIso,
          lastStationName: stationName || 'Full CNG Tank',
          crossedCountAtFill: crossedCount,
          manualRemainingKm: undefined,
        },
      }));
    },
    [crossedStopsRef, updateTripConfig],
  );

  const setManualCngRangeKm = useCallback(
    (km?: number) => {
      updateTripConfig((prev) => ({
        ...prev,
        cngRefill: {
          ...prev.cngRefill,
          manualRemainingKm:
            typeof km === 'number' && Number.isFinite(km)
              ? Math.max(0, Math.round(km))
              : undefined,
        },
      }));
    },
    [updateTripConfig],
  );

  const liveStatus: LiveTripPulseState | undefined = tripConfig.liveStatus;

  const elderComfort: ElderComfortState = tripConfig.elderComfort ?? {
    recentNudges: [],
  };

  const sendElderComfortNudge = useCallback(
    (
      kind: ElderNudgeKind,
      options?: {
        senderRole?: ElderComfortNudge['senderRole'];
        senderLabel?: string;
        note?: string;
        dayNumber?: number;
        stopId?: string;
        stopTitle?: string;
      },
    ) => {
      const nowIso = new Date().toISOString();
      const nudge: ElderComfortNudge = {
        id: `nudge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        senderRole: options?.senderRole ?? 'elders',
        status: kind === 'all_good' ? 'resolved' : 'active',
        createdAt: nowIso,
        ...(options?.senderLabel?.trim()
          ? { senderLabel: options.senderLabel.trim().slice(0, 60) }
          : {}),
        ...(options?.note?.trim() ? { note: options.note.trim().slice(0, 200) } : {}),
        ...(typeof options?.dayNumber === 'number' ? { dayNumber: options.dayNumber } : {}),
        ...(options?.stopId ? { stopId: options.stopId } : {}),
        ...(options?.stopTitle?.trim() ? { stopTitle: options.stopTitle.trim().slice(0, 140) } : {}),
        ...(kind === 'all_good' ? { resolvedAt: nowIso } : {}),
      };

      updateTripConfig((prev) => {
        const curRecent = prev.elderComfort?.recentNudges ?? [];
        return {
          ...prev,
          elderComfort: {
            currentNudge: nudge,
            recentNudges: [nudge, ...curRecent].slice(0, 12),
          },
        };
      });
    },
    [updateTripConfig],
  );

  const respondToElderNudge = useCallback(
    (
      action: 'acknowledge' | 'resolve',
      options?: {
        driverReply?: string;
        etaMinutes?: number;
        responderLabel?: string;
      },
    ) => {
      const nowIso = new Date().toISOString();
      updateTripConfig((prev) => {
        const prevComfort = prev.elderComfort ?? { recentNudges: [] };
        const target = prevComfort.currentNudge ?? prevComfort.recentNudges[0];
        if (!target) return prev;

        const nextStatus = action === 'resolve' ? 'resolved' : 'acknowledged';
        const updatedNudge: ElderComfortNudge = {
          ...target,
          status: nextStatus,
          acknowledgedAt: target.acknowledgedAt ?? nowIso,
          ...(options?.responderLabel?.trim()
            ? { acknowledgedBy: options.responderLabel.trim().slice(0, 60) }
            : {}),
          ...(options?.driverReply?.trim()
            ? { driverReply: options.driverReply.trim().slice(0, 200) }
            : {}),
          ...(typeof options?.etaMinutes === 'number' && Number.isFinite(options.etaMinutes)
            ? { etaMinutes: Math.max(0, Math.min(180, Math.round(options.etaMinutes))) }
            : {}),
          ...(action === 'resolve' ? { resolvedAt: nowIso } : {}),
        };

        const nextRecent = prevComfort.recentNudges.some((item) => item.id === updatedNudge.id)
          ? prevComfort.recentNudges.map((item) =>
              item.id === updatedNudge.id ? updatedNudge : item,
            )
          : [updatedNudge, ...prevComfort.recentNudges].slice(0, 12);

        return {
          ...prev,
          elderComfort: {
            currentNudge: updatedNudge,
            recentNudges: nextRecent,
          },
        };
      });
    },
    [updateTripConfig],
  );

  const clearElderNudge = useCallback(() => {
    updateTripConfig((prev) => ({
      ...prev,
      elderComfort: {
        recentNudges: prev.elderComfort?.recentNudges ?? [],
      },
    }));
  }, [updateTripConfig]);

  const updateLivePulse = useCallback(
    (
      mode: LivePulseMode,
      options?: {
        dayNumber?: number;
        stopId?: string;
        stopTitle?: string;
        note?: string;
        updatedBy?: string;
      },
    ) => {
      const nowIso = new Date().toISOString();
      updateTripConfig((prev) => ({
        ...prev,
        journeyStatus: {
          ...prev.journeyStatus,
          isStarted: true,
          startedAt: prev.journeyStatus.startedAt || nowIso,
        },
        liveStatus: {
          mode,
          ...(typeof options?.dayNumber === 'number' ? { dayNumber: options.dayNumber } : {}),
          ...(options?.stopId ? { stopId: options.stopId } : {}),
          ...(options?.stopTitle ? { stopTitle: options.stopTitle.trim().slice(0, 140) } : {}),
          ...(options?.note?.trim() ? { note: options.note.trim().slice(0, 200) } : {}),
          updatedAt: nowIso,
          ...(options?.updatedBy ? { updatedBy: options.updatedBy.trim().slice(0, 80) } : {}),
        },
      }));
    },
    [updateTripConfig],
  );

  const paceSettings: PacePlannerSettings = tripConfig.paceSettings ?? DEFAULT_PACE_SETTINGS;
  const cachedDayBriefs: Record<number, CachedDayBrief> = tripConfig.cachedDayBriefs ?? {};

  const setDayDepartureShift = useCallback(
    (dayNumber: number, shiftMinutes: number) => {
      const clamped = Math.max(-90, Math.min(180, Math.round(shiftMinutes)));
      updateTripConfig((prev) => {
        const cur = prev.paceSettings ?? DEFAULT_PACE_SETTINGS;
        return {
          ...prev,
          paceSettings: {
            ...cur,
            departureShiftByDay: {
              ...cur.departureShiftByDay,
              [dayNumber]: clamped,
            },
          },
        };
      });
    },
    [updateTripConfig],
  );

  const setSunsetAlertThreshold = useCallback(
    (minutes: number) => {
      const clamped = Math.max(10, Math.min(90, Math.round(minutes)));
      updateTripConfig((prev) => {
        const cur = prev.paceSettings ?? DEFAULT_PACE_SETTINGS;
        return {
          ...prev,
          paceSettings: {
            ...cur,
            sunsetAlertThresholdMin: clamped,
          },
        };
      });
    },
    [updateTripConfig],
  );

  const cacheDayBrief = useCallback(
    (dayNumber: number, lang: Lang, offlineNote?: string) => {
      const day = tripDays.find((d) => d.dayNumber === dayNumber);
      if (!day) return;
      updateTripConfig((prev) => {
        const curPace = prev.paceSettings ?? DEFAULT_PACE_SETTINGS;
        const analysis = analyzeDayPaceAndSunset(day, crossedStopsRef.current, curPace);
        const existingNote = offlineNote ?? prev.cachedDayBriefs?.[dayNumber]?.offlineNote;
        const brief = buildCachedDayBrief(day, lang, analysis, existingNote);
        return {
          ...prev,
          cachedDayBriefs: {
            ...(prev.cachedDayBriefs ?? {}),
            [dayNumber]: brief,
          },
        };
      });
    },
    [crossedStopsRef, tripDays, updateTripConfig],
  );

  const cacheAllDayBriefs = useCallback(
    (lang: Lang) => {
      updateTripConfig((prev) => {
        const curPace = prev.paceSettings ?? DEFAULT_PACE_SETTINGS;
        const nextBriefs: Record<number, CachedDayBrief> = { ...(prev.cachedDayBriefs ?? {}) };
        for (const day of tripDays) {
          const analysis = analyzeDayPaceAndSunset(day, crossedStopsRef.current, curPace);
          const existingNote = nextBriefs[day.dayNumber]?.offlineNote;
          nextBriefs[day.dayNumber] = buildCachedDayBrief(day, lang, analysis, existingNote);
        }
        return {
          ...prev,
          cachedDayBriefs: nextBriefs,
        };
      });
    },
    [crossedStopsRef, tripDays, updateTripConfig],
  );

  const updateCachedBriefNote = useCallback(
    (dayNumber: number, note: string, lang: Lang) => {
      cacheDayBrief(dayNumber, lang, note);
    },
    [cacheDayBrief],
  );

  return {
    weatherLog,
    captureWeatherSnapshot,
    startJourney,
    setJourneyFinished,
    endTripEarly,
    updateJourneySummary,
    toggleStopCrossed,
    driverShift,
    startDriverShift,
    swapAndLogDriverShift,
    logDriverBreakReset,
    clearDriverShiftLogs,
    markCngRefilled,
    setManualCngRangeKm,
    liveStatus,
    updateLivePulse,
    elderComfort,
    sendElderComfortNudge,
    respondToElderNudge,
    clearElderNudge,
    paceSettings,
    cachedDayBriefs,
    setDayDepartureShift,
    setSunsetAlertThreshold,
    cacheDayBrief,
    cacheAllDayBriefs,
    updateCachedBriefNote,
  };
}
