import {
  SAFE_ACTIVITY_MODES,
  SAFE_CHECKLIST_CATEGORIES,
  SAFE_EXPENSE_CATEGORIES,
  SAFE_EXPENSE_PAYERS,
  SAFE_FUEL_TYPES,
  SAFE_ID_RE,
  SAFE_REVIEW_CATEGORIES,
  SAFE_REVIEW_VERDICTS,
  SAFE_STAY_STATUSES,
  SAFE_STOP_KINDS,
  SAFE_WEATHER_TRIGGERS,
  TIME_24_RE,
} from '../config/constants.ts';
import type {
  ExpenseCategory,
  ExpensePayer,
  StopKind,
  StoredChecklistItem,
  StoredExpenseItem,
  StoredReviewItem,
  StoredToddlerRoutine,
  StoredTripConfig,
  StoredVehicleProfile,
  StoredWeatherLogSnapshot,
} from './types.ts';

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

export function isValidDayNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 30;
}

export function isSafeId(value: unknown): value is string {
  return typeof value === 'string' && SAFE_ID_RE.test(value);
}

export function clampRounded(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function clampFixed(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
  decimals = 1,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Number(value.toFixed(decimals))));
}

/** Table-driven binary signature verifier for uploaded image/video buffers. */
const MAGIC_BYTE_VERIFIERS: Record<string, (buf: Buffer) => boolean> = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  gif: (b) => {
    const hdr = b.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  },
  webp: (b) =>
    b.subarray(0, 4).toString('ascii') === 'RIFF' &&
    b.subarray(8, 12).toString('ascii') === 'WEBP',
  mp4: (b) => b.subarray(4, 8).toString('ascii') === 'ftyp',
  mov: (b) => b.subarray(4, 8).toString('ascii') === 'ftyp',
  webm: (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
};

export function verifyMediaMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  const verifier = MAGIC_BYTE_VERIFIERS[ext];
  return verifier ? verifier(buf) : false;
}

export function defaultToddlerRoutine(): StoredToddlerRoutine {
  return {
    enabled: true,
    morningMilkTime: '07:00',
    lunchTime: '12:00',
    napStartTime: '13:45',
    napDurationMin: 90,
    eveningSnackTime: '17:00',
    dinnerTime: '19:45',
  };
}

export function defaultTripConfig(): StoredTripConfig {
  return {
    dayOverrides: {},
    stopOverrides: {},
    hiddenStopIds: [],
    stopOrderByDay: {},
    journeyStatus: { isStarted: false, isFinished: false },
    weatherLog: [],
    toddlerRoutine: defaultToddlerRoutine(),
    customBreaks: [],
    customActivities: [],
  };
}

export function sanitizeToddlerRoutine(
  raw: unknown,
  fallback: StoredToddlerRoutine = defaultToddlerRoutine(),
): StoredToddlerRoutine {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const input = raw as Partial<StoredToddlerRoutine>;
  const pickTime = (val: unknown, fb: string) =>
    typeof val === 'string' && TIME_24_RE.test(val) ? val : fb;

  return {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : fallback.enabled,
    morningMilkTime: pickTime(input.morningMilkTime, fallback.morningMilkTime),
    lunchTime: pickTime(input.lunchTime, fallback.lunchTime),
    napStartTime: pickTime(input.napStartTime, fallback.napStartTime),
    napDurationMin: clampRounded(input.napDurationMin, 30, 240, fallback.napDurationMin),
    eveningSnackTime: pickTime(input.eveningSnackTime, fallback.eveningSnackTime),
    dinnerTime: pickTime(input.dinnerTime, fallback.dinnerTime),
  };
}

export function sanitizeVehicleProfile(raw: unknown): StoredVehicleProfile | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const v = raw as Partial<StoredVehicleProfile>;
  const name = sanitizeText(v.name, 80);
  if (name.length < 2) return undefined;
  const fuelType =
    typeof v.fuelType === 'string' && SAFE_FUEL_TYPES.has(v.fuelType)
      ? (v.fuelType as StoredVehicleProfile['fuelType'])
      : 'cng_petrol';

  return {
    id: sanitizeText(v.id, 60) || 'custom-vehicle',
    name,
    fuelType,
    seats: clampRounded(v.seats, 2, 12, 5),
    bootLiters: clampRounded(v.bootLiters, 50, 2500, 210),
    cngMileage: clampFixed(v.cngMileage, 0, 60, 24),
    liquidMileage: clampFixed(v.liquidMileage, 1, 60, 17.5),
    usableCngKg: clampFixed(v.usableCngKg, 0, 40, 8.5),
    tankCapacity: clampRounded(v.tankCapacity, 5, 200, 37),
    defaultCngSharePct: clampRounded(
      v.defaultCngSharePct,
      0,
      100,
      fuelType === 'cng_petrol' ? 75 : 0,
    ),
    luggageNote: sanitizeText(v.luggageNote, 240),
    isCustom: Boolean(v.isCustom),
  };
}

export function sanitizeWeatherLog(rawList: unknown[]): StoredWeatherLogSnapshot[] {
  const cleanLog: StoredWeatherLogSnapshot[] = [];
  for (const rawSnap of rawList.slice(-250)) {
    if (!rawSnap || typeof rawSnap !== 'object') continue;
    const snap = rawSnap as Partial<StoredWeatherLogSnapshot>;
    const id = sanitizeText(snap.id, 80);
    const recordedAt = sanitizeText(snap.recordedAt, 40);
    const trigger =
      typeof snap.trigger === 'string' && SAFE_WEATHER_TRIGGERS.has(snap.trigger)
        ? snap.trigger
        : 'manual';
    if (!id || !recordedAt || !snap.readings || typeof snap.readings !== 'object') continue;

    const cleanReadings: StoredWeatherLogSnapshot['readings'] = {};
    for (const [rKey, rVal] of Object.entries(snap.readings)) {
      const cleanKey = sanitizeText(rKey, 60);
      if (!cleanKey || !rVal || typeof rVal !== 'object') continue;
      const tempC = Number(rVal.tempCelsius);
      if (!Number.isFinite(tempC) || tempC < -40 || tempC > 65) continue;
      const apparentC = Number(rVal.apparentCelsius);
      const wCode = Number(rVal.weatherCode);
      const humidityVal = rVal.humidity !== undefined ? Number(rVal.humidity) : undefined;
      const windVal = rVal.windSpeed !== undefined ? Number(rVal.windSpeed) : undefined;

      cleanReadings[cleanKey] = {
        stopId: sanitizeText(rVal.stopId, 60) || cleanKey,
        stopName: sanitizeText(rVal.stopName, 80) || cleanKey,
        tempCelsius: Number(tempC.toFixed(1)),
        apparentCelsius: Number.isFinite(apparentC)
          ? Number(apparentC.toFixed(1))
          : Number(tempC.toFixed(1)),
        weatherCode: Number.isFinite(wCode) ? Math.max(0, Math.round(wCode)) : 0,
        ...(humidityVal !== undefined && Number.isFinite(humidityVal)
          ? { humidity: Math.max(0, Math.min(100, Math.round(humidityVal))) }
          : {}),
        ...(windVal !== undefined && Number.isFinite(windVal)
          ? { windSpeed: Number(Math.max(0, windVal).toFixed(1)) }
          : {}),
      };
    }

    if (Object.keys(cleanReadings).length === 0) continue;

    const stopId = typeof snap.stopId === 'string' ? sanitizeText(snap.stopId, 80) : '';
    cleanLog.push({
      id,
      recordedAt,
      trigger,
      ...(isValidDayNumber(snap.dayNumber) ? { dayNumber: snap.dayNumber } : {}),
      ...(stopId ? { stopId } : {}),
      ...(snap.provider === 'openweather' || snap.provider === 'openmeteo'
        ? { provider: snap.provider }
        : {}),
      readings: cleanReadings,
    });
  }
  return cleanLog;
}

export function applyTripConfigPatch(
  prev: StoredTripConfig,
  body: Partial<StoredTripConfig>,
): StoredTripConfig {
  const next: StoredTripConfig = { ...prev };

  if (body.vehicle !== undefined) {
    if (body.vehicle === null) {
      delete next.vehicle;
    } else {
      const sanitized = sanitizeVehicleProfile(body.vehicle);
      if (sanitized) next.vehicle = sanitized;
    }
  }

  if (body.dayOverrides && typeof body.dayOverrides === 'object') {
    const cleanDays: StoredTripConfig['dayOverrides'] = {};
    for (const [key, val] of Object.entries(body.dayOverrides)) {
      const dayNum = Number.parseInt(key, 10);
      if (!isValidDayNumber(dayNum) || !val || typeof val !== 'object') continue;
      const entry: StoredTripConfig['dayOverrides'][number] = {};
      if (typeof val.dateShort === 'string' && val.dateShort.trim()) {
        entry.dateShort = sanitizeText(val.dateShort, 40);
      }
      if (typeof val.title === 'string' && val.title.trim()) {
        entry.title = sanitizeText(val.title, 120);
      }
      if (typeof val.stayBase === 'string' && val.stayBase.trim()) {
        entry.stayBase = sanitizeText(val.stayBase, 120);
      }
      if (typeof val.stayStatus === 'string' && SAFE_STAY_STATUSES.has(val.stayStatus)) {
        entry.stayStatus = val.stayStatus;
      }
      if (typeof val.totalKm === 'number' && Number.isFinite(val.totalKm)) {
        entry.totalKm = clampRounded(val.totalKm, 0, 2000, 0);
      }
      if (Object.keys(entry).length > 0) cleanDays[dayNum] = entry;
    }
    next.dayOverrides = cleanDays;
  }

  if (body.stopOverrides && typeof body.stopOverrides === 'object') {
    const cleanStops: StoredTripConfig['stopOverrides'] = {};
    for (const [stopId, val] of Object.entries(body.stopOverrides)) {
      const cleanId = sanitizeText(stopId, 80);
      if (!isSafeId(cleanId) || !val || typeof val !== 'object') continue;
      const entry: StoredTripConfig['stopOverrides'][string] = {};
      if (typeof val.time === 'string' && val.time.trim()) {
        entry.time = sanitizeText(val.time, 36);
      }
      if (typeof val.title === 'string' && val.title.trim()) {
        entry.title = sanitizeText(val.title, 120);
      }
      if (typeof val.subtitle === 'string') {
        entry.subtitle = sanitizeText(val.subtitle, 200);
      }
      if (typeof val.durationLabel === 'string' && val.durationLabel.trim()) {
        entry.durationLabel = sanitizeText(val.durationLabel, 48);
      }
      if (typeof val.kind === 'string' && SAFE_STOP_KINDS.has(val.kind)) {
        entry.kind = val.kind as StopKind;
      }
      if (Object.keys(entry).length > 0) cleanStops[cleanId] = entry;
    }
    next.stopOverrides = cleanStops;
  }

  if (Array.isArray(body.hiddenStopIds)) {
    next.hiddenStopIds = body.hiddenStopIds
      .map((id) => sanitizeText(id, 80))
      .filter((id) => isSafeId(id))
      .slice(0, 100);
  }

  if (body.stopOrderByDay && typeof body.stopOrderByDay === 'object') {
    const cleanOrders: Record<number, string[]> = {};
    for (const [key, list] of Object.entries(body.stopOrderByDay)) {
      const dayNum = Number.parseInt(key, 10);
      if (!isValidDayNumber(dayNum) || !Array.isArray(list)) continue;
      cleanOrders[dayNum] = list
        .map((id) => sanitizeText(id, 80))
        .filter((id) => isSafeId(id))
        .slice(0, 40);
    }
    next.stopOrderByDay = cleanOrders;
  }

  if (body.journeyStatus && typeof body.journeyStatus === 'object') {
    const js = body.journeyStatus;
    const isFinished = Boolean(js.isFinished);
    const isStarted =
      js.isStarted !== undefined
        ? Boolean(js.isStarted)
        : Boolean(prev.journeyStatus.isStarted) || isFinished;
    next.journeyStatus = {
      isStarted,
      startedAt: isStarted
        ? sanitizeText(js.startedAt, 40) || prev.journeyStatus.startedAt || new Date().toISOString()
        : undefined,
      isFinished,
      finishedAt: isFinished
        ? sanitizeText(js.finishedAt, 40) || prev.journeyStatus.finishedAt || new Date().toISOString()
        : undefined,
      overallRating:
        typeof js.overallRating === 'number' && Number.isFinite(js.overallRating)
          ? clampRounded(js.overallRating, 1, 5, 5)
          : prev.journeyStatus.overallRating,
      actualKm:
        typeof js.actualKm === 'number' && Number.isFinite(js.actualKm) && js.actualKm >= 0
          ? Math.min(20000, Math.round(js.actualKm))
          : undefined,
      actualFuelSpend:
        typeof js.actualFuelSpend === 'number' &&
        Number.isFinite(js.actualFuelSpend) &&
        js.actualFuelSpend >= 0
          ? Math.min(500000, Math.round(js.actualFuelSpend))
          : undefined,
      favoriteHighlight: sanitizeText(js.favoriteHighlight, 160) || undefined,
      closingNote: sanitizeText(js.closingNote, 600) || undefined,
    };
  }

  if (Array.isArray(body.weatherLog)) {
    next.weatherLog = sanitizeWeatherLog(body.weatherLog);
  }

  if (body.toddlerRoutine && typeof body.toddlerRoutine === 'object') {
    next.toddlerRoutine = sanitizeToddlerRoutine(body.toddlerRoutine, prev.toddlerRoutine);
  }

  if (Array.isArray(body.customBreaks)) {
    const cleanBreaks: NonNullable<StoredTripConfig['customBreaks']> = [];
    for (const raw of body.customBreaks.slice(0, 30)) {
      if (!raw || typeof raw !== 'object') continue;
      const id = sanitizeText(raw.id, 60);
      const label = sanitizeText(raw.label, 60);
      const minutes = clampRounded(raw.minutes, 1, 240, 20);
      const category = raw.category === 'halt' ? 'halt' : 'break';
      if (id && label) cleanBreaks.push({ id, label, minutes, category });
    }
    next.customBreaks = cleanBreaks;
  }

  if (Array.isArray(body.customActivities)) {
    const cleanActivities: NonNullable<StoredTripConfig['customActivities']> = [];
    for (const raw of body.customActivities.slice(0, 50)) {
      if (!raw || typeof raw !== 'object') continue;
      const id = sanitizeText(raw.id, 60);
      const title = sanitizeText(raw.title, 100);
      const mode =
        typeof raw.mode === 'string' && SAFE_ACTIVITY_MODES.has(raw.mode)
          ? (raw.mode as 'tea_break' | 'halt' | 'in_car')
          : 'halt';
      const durationMinutes = clampRounded(raw.durationMinutes, 1, 360, 30);
      const description = sanitizeText(raw.description, 320);
      const bestForDay = sanitizeText(raw.bestForDay, 48) || 'Any Day';
      const createdAt = sanitizeText(raw.createdAt, 40) || new Date().toISOString();
      if (id && title) {
        cleanActivities.push({ id, mode, title, durationMinutes, description, bestForDay, createdAt });
      }
    }
    next.customActivities = cleanActivities;
  }

  if (body.driverShift && typeof body.driverShift === 'object') {
    const ds = body.driverShift;
    const activeDriver = ds.activeDriver === 'fil' ? 'fil' : 'me';
    const cleanLogs: NonNullable<StoredTripConfig['driverShift']>['logs'] = [];
    if (Array.isArray(ds.logs)) {
      for (const rawEntry of ds.logs.slice(-40)) {
        if (!rawEntry || typeof rawEntry !== 'object') continue;
        const id = sanitizeText(rawEntry.id, 80);
        const startedAt = sanitizeText(rawEntry.startedAt, 40);
        const endedAt = sanitizeText(rawEntry.endedAt, 40);
        if (!id || !startedAt || !endedAt) continue;
        cleanLogs.push({
          id,
          driver: rawEntry.driver === 'fil' ? 'fil' : 'me',
          startedAt,
          endedAt,
          durationMinutes: clampRounded(rawEntry.durationMinutes, 0, 1440, 0),
          ...(rawEntry.stopLabel ? { stopLabel: sanitizeText(rawEntry.stopLabel, 120) } : {}),
          ...(rawEntry.note ? { note: sanitizeText(rawEntry.note, 160) } : {}),
        });
      }
    }
    next.driverShift = {
      activeDriver,
      ...(ds.shiftStartedAt ? { shiftStartedAt: sanitizeText(ds.shiftStartedAt, 40) } : {}),
      ...(ds.lastBreakAt ? { lastBreakAt: sanitizeText(ds.lastBreakAt, 40) } : {}),
      logs: cleanLogs,
    };
  }

  if (body.cngRefill && typeof body.cngRefill === 'object') {
    const cr = body.cngRefill;
    next.cngRefill = {
      ...(cr.lastRefilledAt ? { lastRefilledAt: sanitizeText(cr.lastRefilledAt, 40) } : {}),
      ...(cr.lastStationName ? { lastStationName: sanitizeText(cr.lastStationName, 120) } : {}),
      ...(cr.crossedCountAtFill !== undefined
        ? { crossedCountAtFill: clampRounded(cr.crossedCountAtFill, 0, 500, 0) }
        : {}),
      ...(cr.manualRemainingKm !== undefined
        ? { manualRemainingKm: clampRounded(cr.manualRemainingKm, 0, 1000, 0) }
        : {}),
    };
  }

  if (body.liveStatus && typeof body.liveStatus === 'object') {
    const ls = body.liveStatus;
    const mode =
      ls.mode === 'break' || ls.mode === 'darshan' || ls.mode === 'settled'
        ? ls.mode
        : 'cruising';
    const updatedAt = sanitizeText(ls.updatedAt, 40) || new Date().toISOString();
    const stopIdRaw = sanitizeText(ls.stopId, 80);
    next.liveStatus = {
      mode,
      updatedAt,
      ...(isValidDayNumber(ls.dayNumber) ? { dayNumber: ls.dayNumber } : {}),
      ...(isSafeId(stopIdRaw) ? { stopId: stopIdRaw } : {}),
      ...(ls.stopTitle ? { stopTitle: sanitizeText(ls.stopTitle, 120) } : {}),
      ...(ls.note ? { note: sanitizeText(ls.note, 200) } : {}),
      ...(ls.updatedBy ? { updatedBy: sanitizeText(ls.updatedBy, 60) } : {}),
    };
  }

  if (body.elderComfort && typeof body.elderComfort === 'object') {
    type SanitizedNudge = NonNullable<
      NonNullable<StoredTripConfig['elderComfort']>['currentNudge']
    >;
    const sanitizeNudge = (raw: unknown): SanitizedNudge | null => {
      if (!raw || typeof raw !== 'object') return null;
      const n = raw as Record<string, unknown>;
      const id = sanitizeText(n.id, 80);
      if (!id) return null;
      const kind: SanitizedNudge['kind'] =
        n.kind === 'washroom' ||
        n.kind === 'water_stretch' ||
        n.kind === 'slow_down' ||
        n.kind === 'all_good'
          ? n.kind
          : 'tea_rest';
      const senderRole: SanitizedNudge['senderRole'] =
        n.senderRole === 'nana_nani' ||
        n.senderRole === 'dada_dadi' ||
        n.senderRole === 'fil' ||
        n.senderRole === 'mil'
          ? n.senderRole
          : 'elders';
      const status: SanitizedNudge['status'] =
        n.status === 'acknowledged' || n.status === 'resolved' ? n.status : 'active';
      const createdAt = sanitizeText(n.createdAt, 40) || new Date().toISOString();
      const stopIdRaw = sanitizeText(n.stopId, 80);
      return {
        id,
        kind,
        senderRole,
        status,
        createdAt,
        ...(n.senderLabel ? { senderLabel: sanitizeText(n.senderLabel, 60) } : {}),
        ...(n.note ? { note: sanitizeText(n.note, 200) } : {}),
        ...(isValidDayNumber(n.dayNumber) ? { dayNumber: n.dayNumber } : {}),
        ...(isSafeId(stopIdRaw) ? { stopId: stopIdRaw } : {}),
        ...(n.stopTitle ? { stopTitle: sanitizeText(n.stopTitle, 120) } : {}),
        ...(n.acknowledgedAt ? { acknowledgedAt: sanitizeText(n.acknowledgedAt, 40) } : {}),
        ...(n.acknowledgedBy ? { acknowledgedBy: sanitizeText(n.acknowledgedBy, 60) } : {}),
        ...(n.driverReply ? { driverReply: sanitizeText(n.driverReply, 200) } : {}),
        ...(typeof n.etaMinutes === 'number' && Number.isFinite(n.etaMinutes)
          ? { etaMinutes: clampRounded(n.etaMinutes, 0, 180, 10) }
          : {}),
        ...(n.resolvedAt ? { resolvedAt: sanitizeText(n.resolvedAt, 40) } : {}),
      };
    };

    const ec = body.elderComfort;
    const cleanCurrent = ec.currentNudge ? sanitizeNudge(ec.currentNudge) : null;
    const cleanRecent = Array.isArray(ec.recentNudges)
      ? ec.recentNudges
          .slice(0, 12)
          .map((item) => sanitizeNudge(item))
          .filter((item): item is NonNullable<typeof item> => item !== null)
      : [];

    next.elderComfort = {
      ...(cleanCurrent ? { currentNudge: cleanCurrent } : {}),
      recentNudges: cleanRecent,
    };
  }

  if (body.paceSettings && typeof body.paceSettings === 'object') {
    const ps = body.paceSettings;
    const cleanShifts: Record<number, number> = {};
    if (ps.departureShiftByDay && typeof ps.departureShiftByDay === 'object') {
      for (const [k, v] of Object.entries(ps.departureShiftByDay)) {
        const dayNum = Number.parseInt(k, 10);
        if (isValidDayNumber(dayNum) && typeof v === 'number' && Number.isFinite(v)) {
          cleanShifts[dayNum] = Math.max(-90, Math.min(180, Math.round(v)));
        }
      }
    }
    next.paceSettings = {
      departureShiftByDay: cleanShifts,
      sunsetAlertThresholdMin: clampRounded(ps.sunsetAlertThresholdMin, 10, 90, 35),
    };
  }

  if (body.cachedDayBriefs && typeof body.cachedDayBriefs === 'object') {
    type CleanBrief = NonNullable<StoredTripConfig['cachedDayBriefs']>[number];
    const cleanBriefs: Record<number, CleanBrief> = {};
    for (const [k, raw] of Object.entries(body.cachedDayBriefs)) {
      const dayNum = Number.parseInt(k, 10);
      if (!isValidDayNumber(dayNum) || !raw || typeof raw !== 'object') continue;
      const b = raw as Partial<CleanBrief>;
      const cachedAt = sanitizeText(b.cachedAt, 40) || new Date().toISOString();
      const signalRisk: CleanBrief['signalRisk'] =
        b.signalRisk === 'dead_zone' || b.signalRisk === 'patchy' ? b.signalRisk : 'good';
      const stopsDigest = Array.isArray(b.stopsDigest)
        ? b.stopsDigest
            .slice(0, 25)
            .map((s) => ({
              id: sanitizeText(s?.id, 80) || 'stop',
              time: sanitizeText(s?.time, 40),
              title: sanitizeText(s?.title, 120),
              mapsQuery: sanitizeText(s?.mapsQuery, 160),
              ...(s?.hasCng ? { hasCng: true } : {}),
            }))
            .filter((s) => s.title.length > 0)
        : [];
      cleanBriefs[dayNum] = {
        dayNumber: dayNum,
        cachedAt,
        totalStops: clampRounded(b.totalStops, 0, 40, stopsDigest.length),
        totalKm: clampRounded(b.totalKm, 0, 2000, 0),
        stayBase: sanitizeText(b.stayBase, 120),
        sunsetTargetTime: sanitizeText(b.sunsetTargetTime, 40),
        sunsetLocation: sanitizeText(b.sunsetLocation, 120),
        cngAdvisory: sanitizeText(b.cngAdvisory, 240),
        signalRisk,
        ...(b.offlineNote ? { offlineNote: sanitizeText(b.offlineNote, 240) } : {}),
        stopsDigest,
      };
    }
    next.cachedDayBriefs = cleanBriefs;
  }

  if (Array.isArray(body.tastedDishIds)) {
    next.tastedDishIds = Array.from(
      new Set(
        body.tastedDishIds
          .map((id) => sanitizeText(id, 60))
          .filter((id) => isSafeId(id)),
      ),
    ).slice(0, 40);
  }

  if (body.dailyHighlights && typeof body.dailyHighlights === 'object') {
    const cleanHighlights: Record<number, string> = {};
    for (const [k, v] of Object.entries(body.dailyHighlights)) {
      const dayNum = Number.parseInt(k, 10);
      if (isValidDayNumber(dayNum) && typeof v === 'string') {
        const sanitized = sanitizeText(v, 480);
        if (sanitized) cleanHighlights[dayNum] = sanitized;
      }
    }
    next.dailyHighlights = cleanHighlights;
  }

  if (body.preflightChecks && typeof body.preflightChecks === 'object') {
    const cleanChecks: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(body.preflightChecks)) {
      if (v === true && isSafeId(k) && Object.keys(cleanChecks).length < 40) {
        cleanChecks[k] = true;
      }
    }
    next.preflightChecks = cleanChecks;
  }

  return next;
}

export function sanitizeDriverMap(raw: Record<string, unknown>): Record<string, 'me' | 'fil'> {
  const clean: Record<string, 'me' | 'fil'> = {};
  for (const [k, v] of Object.entries(raw)) {
    if ((v === 'me' || v === 'fil') && isSafeId(k)) {
      clean[k] = v;
    }
  }
  return clean;
}

export function sanitizeCheckedMap(raw: Record<string, unknown>): Record<string, boolean> {
  const clean: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === true && isSafeId(k)) clean[k] = true;
  }
  return clean;
}

export function sanitizeCustomChecklist(rawList: unknown[]): StoredChecklistItem[] {
  const clean: StoredChecklistItem[] = [];
  for (const rawItem of rawList.slice(0, 80)) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Partial<StoredChecklistItem>;
    const id = sanitizeText(item.id, 80);
    const category =
      typeof item.category === 'string' && SAFE_CHECKLIST_CATEGORIES.has(item.category)
        ? (item.category as StoredChecklistItem['category'])
        : 'toddler';
    const enLabel = sanitizeText(item.label?.en, 120);
    if (!isSafeId(id) || !enLabel) continue;
    const guLabel = sanitizeText(item.label?.gu, 120) || enLabel;
    const hiLabel = sanitizeText(item.label?.hi, 120) || enLabel;
    clean.push({
      id,
      category,
      label: { en: enLabel, gu: guLabel, hi: hiLabel },
      note: item.note?.en
        ? {
            en: sanitizeText(item.note.en, 160),
            gu: sanitizeText(item.note.gu, 160) || sanitizeText(item.note.en, 160),
            hi: sanitizeText(item.note.hi, 160) || sanitizeText(item.note.en, 160),
          }
        : undefined,
      isCustom: true,
    });
  }
  return clean;
}

export function sanitizeDayNotes(raw: Record<string, unknown>): Record<number, string> {
  const clean: Record<number, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const dayNum = Number.parseInt(k, 10);
    if (isValidDayNumber(dayNum) && typeof v === 'string') {
      const sanitized = sanitizeText(v, 2000);
      if (sanitized) clean[dayNum] = sanitized;
    }
  }
  return clean;
}

export function sanitizeReviewInput(body: Record<string, unknown>): Omit<StoredReviewItem, 'id' | 'createdAt'> | null {
  const title = sanitizeText(body.title, 120);
  const content = sanitizeText(body.content, 1000);
  if (title.length < 2 || content.length < 4) return null;

  const category =
    typeof body.category === 'string' && SAFE_REVIEW_CATEGORIES.has(body.category)
      ? (body.category as StoredReviewItem['category'])
      : 'place';
  const verdict =
    typeof body.verdict === 'string' && SAFE_REVIEW_VERDICTS.has(body.verdict)
      ? (body.verdict as StoredReviewItem['verdict'])
      : 'must_do';
  const rating = clampRounded(body.rating, 1, 5, 5);
  const author = sanitizeText(body.author, 60) || 'Family Crew';
  const dayNumber = isValidDayNumber(body.dayNumber) ? body.dayNumber : undefined;
  const rawStopId = sanitizeText(body.stopId, 80);
  const stopId = isSafeId(rawStopId) ? rawStopId : undefined;

  return { category, title, content, rating, author, verdict, dayNumber, stopId };
}

export function sanitizeExpenseInput(
  body: Record<string, unknown>,
): Omit<StoredExpenseItem, 'id' | 'createdAt'> | null {
  const title = sanitizeText(body.title, 140);
  const rawAmount = Number(body.amount);
  if (title.length < 1 || !Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > 500000) {
    return null;
  }

  const amount = Math.round(rawAmount * 100) / 100;
  const category: ExpenseCategory =
    typeof body.category === 'string' && SAFE_EXPENSE_CATEGORIES.has(body.category)
      ? (body.category as ExpenseCategory)
      : 'other';
  const paidBy: ExpensePayer =
    typeof body.paidBy === 'string' && SAFE_EXPENSE_PAYERS.has(body.paidBy)
      ? (body.paidBy as ExpensePayer)
      : 'me';
  const dayNumber = isValidDayNumber(body.dayNumber) ? body.dayNumber : 1;
  const stopLabel = sanitizeText(body.stopLabel, 140);
  const rawCngKg = body.cngKg !== undefined && body.cngKg !== '' ? Number(body.cngKg) : undefined;
  const cngKg =
    rawCngKg !== undefined && Number.isFinite(rawCngKg) && rawCngKg >= 0 && rawCngKg <= 60
      ? Math.round(rawCngKg * 100) / 100
      : undefined;
  const rawOdo =
    body.odometerKm !== undefined && body.odometerKm !== '' ? Number(body.odometerKm) : undefined;
  const odometerKm =
    rawOdo !== undefined && Number.isFinite(rawOdo) && rawOdo >= 0 && rawOdo <= 999999
      ? Math.round(rawOdo)
      : undefined;

  return {
    category,
    amount,
    title,
    dayNumber,
    paidBy,
    ...(stopLabel ? { stopLabel } : {}),
    ...(cngKg !== undefined ? { cngKg } : {}),
    ...(odometerKm !== undefined ? { odometerKm } : {}),
  };
}
