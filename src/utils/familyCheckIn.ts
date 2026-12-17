import { t, tr } from '../data/tripData';
import {
  WEATHER_ROUTE_STOPS,
  type RouteWeatherResponse,
} from '../data/weatherStopsData';
import type {
  CrossedStopRecord,
  DriverId,
  JourneyStatus,
  JourneyWeatherSnapshot,
  Lang,
  TripDay,
  TripStop,
} from '../types/trip';
import { buildCelestialReport, getTodayIsoInZone } from './celestialPlanner';
import { readWeatherCache } from './weatherCache';

export type CheckInTemplateId = 'safe-arrival' | 'sightseeing-stop' | 'cng-refuel';

export interface CheckInTemplateMeta {
  id: CheckInTemplateId;
  label: Record<Lang, string>;
}

export const CHECKIN_TEMPLATES: CheckInTemplateMeta[] = [
  {
    id: 'safe-arrival',
    label: {
      en: 'Safe Arrival',
      gu: 'સુરક્ષિત આગમન',
      hi: 'सुरक्षित आगमन',
    },
  },
  {
    id: 'sightseeing-stop',
    label: {
      en: 'Sightseeing Stop',
      gu: 'ફરવાનો પડાવ',
      hi: 'दर्शनीय पड़ाव',
    },
  },
  {
    id: 'cng-refuel',
    label: {
      en: 'CNG Refuel',
      gu: 'CNG રિફ્યુલ',
      hi: 'CNG रिफ़्यूल',
    },
  },
];

export type CustomTemplateStore = Partial<Record<`${CheckInTemplateId}:${Lang}`, string>>;

const CUSTOM_TEMPLATES_STORAGE_KEY = 'kutch_yatra_checkin_templates_v1';

export const TEMPLATE_TOKENS = [
  '{day}',
  '{stop}',
  '{temp}',
  '{next}',
  '{eta}',
] as const;

export interface CheckInStopRef {
  dayNumber: number;
  stop: TripStop;
  weatherStopId: string;
}

export interface FamilyCheckInContext {
  totalVisibleStops: number;
  crossedCount: number;
  currentRef: CheckInStopRef;
  nextRef: CheckInStopRef | null;
  liveTempCelsius: number | null;
  etaClockStr: string | null;
  etaDriveMinutes: number;
  etaDistanceKm: number;
  activeDriver: DriverId | null;
  sunsetStr: string;
  moonIlluminationPct: number;
  allStopsFlat: CheckInStopRef[];
}

export interface CheckInFormatOptions {
  templateId: CheckInTemplateId;
  msgLang: Lang;
  includeProgress: boolean;
  includeDriver: boolean;
  includeSunsetHint: boolean;
  customTemplates?: CustomTemplateStore;
  customNote?: string;
}

/**
 * Maps any itinerary stop or day to the nearest RouteWeatherWidget coordinate key.
 */
export function mapStopToWeatherKey(dayNumber: number, stop: TripStop): string {
  const hay = `${stop.id} ${stop.title.en} ${stop.mapsQuery}`.toLowerCase();
  if (hay.includes('dhordo') || hay.includes('white rann') || hay.includes('kala dungar') || hay.includes('hodka')) {
    return 'dhordo';
  }
  if (hay.includes('dholavira') || hay.includes('khadir') || hay.includes('road to heaven') || hay.includes('rapar')) {
    return 'dholavira';
  }
  if (hay.includes('mandvi') || hay.includes('vijay vilas') || hay.includes('72 jinalaya')) {
    return 'mandvi';
  }
  if (hay.includes('koteshwar') || hay.includes('narayan sarovar') || hay.includes('lakhpat')) {
    return 'koteshwar';
  }
  if (hay.includes('mata no madh') || hay.includes('ashapura')) {
    return 'mata-no-madh';
  }
  if (hay.includes('modhera') || hay.includes('patan') || hay.includes('mehrangarh') || hay.includes('radhanpur')) {
    return 'modhera';
  }
  if (hay.includes('ahmedabad') || hay.includes('viramgam') || hay.includes('halvad') || hay.includes('bhachau')) {
    return dayNumber === 1 || dayNumber === 6 ? 'ahmedabad' : 'bhuj';
  }

  const byDay = WEATHER_ROUTE_STOPS.find((s) => s.dayNumber === dayNumber && s.id !== 'ahmedabad');
  return byDay?.id ?? 'bhuj';
}

function estimateSegmentDriveMinutes(stop: TripStop): number {
  if (typeof stop.driveMinutes === 'number' && stop.driveMinutes > 0) {
    return stop.driveMinutes;
  }
  if (stop.distanceFromPrevKm > 0) {
    return Math.max(10, Math.round((stop.distanceFromPrevKm / 48) * 60));
  }
  return 20;
}

function formatIstClockFromNow(addMinutes: number): string {
  const target = new Date(Date.now() + Math.max(0, addMinutes) * 60000);
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(target);
  } catch {
    return `${addMinutes}m`;
  }
}

function resolveLiveStopTemp(
  weatherStopId: string,
  liveWeather?: RouteWeatherResponse | null,
  weatherLog?: JourneyWeatherSnapshot[],
): number | null {
  const fromLive = liveWeather?.stops?.[weatherStopId]?.current?.temperature;
  if (typeof fromLive === 'number' && Number.isFinite(fromLive)) {
    return Math.round(fromLive);
  }

  const cached = readWeatherCache()?.payload;
  const fromCache = cached?.stops?.[weatherStopId]?.current?.temperature;
  if (typeof fromCache === 'number' && Number.isFinite(fromCache)) {
    return Math.round(fromCache);
  }

  if (weatherLog && weatherLog.length > 0) {
    const latest = weatherLog[weatherLog.length - 1];
    const logged = latest.readings?.[weatherStopId]?.tempCelsius;
    if (typeof logged === 'number' && Number.isFinite(logged)) {
      return Math.round(logged);
    }
  }

  return null;
}

export function loadCustomCheckInTemplates(): CustomTemplateStore {
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: CustomTemplateStore = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) {
        clean[k as keyof CustomTemplateStore] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveCustomCheckInTemplates(store: CustomTemplateStore): void {
  try {
    window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getDefaultTemplatePattern(
  templateId: CheckInTemplateId,
  lang: Lang,
): string {
  switch (templateId) {
    case 'safe-arrival':
      return tr(
        lang,
        'Kutch Yatra · Safe Arrival (Day {day})\nReached safely: {stop} ({temp})\nNext halt: {next}\nEst. ETA: {eta}\nAll safe and comfortable with Nani, Nanaji & Little Star.',
        'કચ્છ યાત્રા · સુરક્ષિત આગમન (દિવસ {day})\nસુરક્ષિત પહોંચ્યા: {stop} ({temp})\nઆગળનો પડાવ: {next}\nઅંદાજિત સમય: {eta}\nનાની, નાનાજી અને નાના સિતારા સાથે બધું આરામદાયક અને સુરક્ષિત છે.',
        'कच्छ यात्रा · सुरक्षित आगमन (दिन {day})\nसुरक्षित पहुँच गए: {stop} ({temp})\nअगला पड़ाव: {next}\nअनुमानित पहुँच: {eta}\nनाना, नानी और नन्हे सितारे के साथ सब आरामदायक व सुरक्षित है।',
      );
    case 'sightseeing-stop':
      return tr(
        lang,
        'Kutch Yatra · Sightseeing Stop (Day {day})\nHalted to explore: {stop} ({temp})\nNext halt: {next}\nEst. ETA after visit: {eta}\nTaking photos & enjoying calmly — will update once we depart.',
        'કચ્છ યાત્રા · ફરવાનો પડાવ (દિવસ {day})\nહાલ દર્શન/ફરવાનું સ્થળ: {stop} ({temp})\nઆગળનો પડાવ: {next}\nઅંદાજિત સમય: {eta}\nઆરામથી ફરી રહ્યા છીએ — અહીંથી નીકળીને અપડેટ મોકલીશું.',
        'कच्छ यात्रा · दर्शनीय पड़ाव (दिन {day})\nघूमने के लिए रुके: {stop} ({temp})\nअगला पड़ाव: {next}\nअनुमानित पहुँच: {eta}\nआराम से घूम रहे हैं — यहाँ से निकलकर अपडेट भेजेंगे।',
      );
    case 'cng-refuel':
      return tr(
        lang,
        'Kutch Yatra · CNG Refuel Stop (Day {day})\nRefueling CNG near: {stop} ({temp})\nResuming towards: {next}\nEst. ETA: {eta}\nQuick 15 min CNG + tea pitstop, back on the highway shortly.',
        'કચ્છ યાત્રા · CNG રિફ્યુલ (દિવસ {day})\nCNG ભરાવવા રોકાયા: {stop} ({temp})\nઆગળની દિશા: {next}\nઅંદાજિત સમય: {eta}\nટૂંકો ૧૫ મિનિટનો CNG અને ચા વિરામ — થોડી વારમાં આગળ નીકળીશું.',
        'कच्छ यात्रा · CNG रिफ़्यूल (दिन {day})\nCNG भरवाने रुके: {stop} ({temp})\nआगे का पड़ाव: {next}\nअनुमानित पहुँच: {eta}\n15 मिनट का छोटा CNG व चाय ब्रेक — जल्द ही आगे निकलेंगे।',
      );
  }
}

export function buildFamilyCheckInContext(params: {
  tripDays: TripDay[];
  hiddenStopsByDay: Record<number, TripStop[]>;
  crossedStops: Record<string, CrossedStopRecord>;
  selectedDay: number;
  driverByStop: Record<string, DriverId>;
  liveWeather?: RouteWeatherResponse | null;
  weatherLog?: JourneyWeatherSnapshot[];
  overrideCurrentStopId?: string | null;
}): FamilyCheckInContext {
  const {
    tripDays,
    hiddenStopsByDay,
    crossedStops,
    selectedDay,
    driverByStop,
    liveWeather,
    weatherLog,
    overrideCurrentStopId,
  } = params;

  const allStopsFlat: CheckInStopRef[] = [];
  for (const day of tripDays) {
    const hiddenIds = new Set((hiddenStopsByDay[day.dayNumber] ?? []).map((s) => s.id));
    for (const stop of day.stops) {
      if (hiddenIds.has(stop.id)) continue;
      allStopsFlat.push({
        dayNumber: day.dayNumber,
        stop,
        weatherStopId: mapStopToWeatherKey(day.dayNumber, stop),
      });
    }
  }

  // Fallback safeguard in case every stop was hidden
  if (allStopsFlat.length === 0 && tripDays[0]?.stops[0]) {
    allStopsFlat.push({
      dayNumber: tripDays[0].dayNumber,
      stop: tripDays[0].stops[0],
      weatherStopId: 'ahmedabad',
    });
  }

  let crossedCount = 0;
  let latestCrossedIdx = -1;
  let latestCrossedMs = -1;

  allStopsFlat.forEach((item, idx) => {
    const rec = crossedStops[item.stop.id];
    if (rec) {
      crossedCount += 1;
      const ms = Date.parse(rec.crossedAt);
      const validMs = Number.isFinite(ms) ? ms : idx;
      if (validMs >= latestCrossedMs) {
        latestCrossedMs = validMs;
        latestCrossedIdx = idx;
      }
    }
  });

  let currentIdx = latestCrossedIdx;
  if (overrideCurrentStopId) {
    const overrideIdx = allStopsFlat.findIndex((item) => item.stop.id === overrideCurrentStopId);
    if (overrideIdx >= 0) {
      currentIdx = overrideIdx;
    }
  }

  if (currentIdx < 0) {
    const firstDayIdx = allStopsFlat.findIndex((item) => item.dayNumber === selectedDay);
    currentIdx = firstDayIdx >= 0 ? firstDayIdx : 0;
  }

  const currentRef = allStopsFlat[currentIdx];

  // Look ahead for the next uncrossed stop (or simply the next stop if none crossed)
  let nextIdx = -1;
  for (let i = currentIdx + 1; i < allStopsFlat.length; i++) {
    if (!crossedStops[allStopsFlat[i].stop.id]) {
      nextIdx = i;
      break;
    }
  }
  if (nextIdx < 0 && currentIdx + 1 < allStopsFlat.length) {
    nextIdx = currentIdx + 1;
  }

  const nextRef = nextIdx >= 0 ? allStopsFlat[nextIdx] : null;

  let etaDriveMinutes = 0;
  let etaDistanceKm = 0;
  if (nextRef && nextIdx > currentIdx) {
    for (let i = currentIdx + 1; i <= nextIdx; i++) {
      const s = allStopsFlat[i].stop;
      etaDriveMinutes += estimateSegmentDriveMinutes(s);
      etaDistanceKm += Math.max(0, Math.round(s.distanceFromPrevKm || 0));
    }
  }

  const etaClockStr = nextRef ? formatIstClockFromNow(etaDriveMinutes) : null;
  const liveTempCelsius = resolveLiveStopTemp(
    currentRef.weatherStopId,
    liveWeather,
    weatherLog,
  );
  const activeDriver =
    driverByStop[currentRef.stop.id] ?? currentRef.stop.defaultDriver ?? null;

  const todayIso = getTodayIsoInZone('Asia/Kolkata');
  const celestial = buildCelestialReport(currentRef.weatherStopId, todayIso, 'Asia/Kolkata');

  return {
    totalVisibleStops: allStopsFlat.length,
    crossedCount,
    currentRef,
    nextRef,
    liveTempCelsius,
    etaClockStr,
    etaDriveMinutes,
    etaDistanceKm,
    activeDriver,
    sunsetStr: celestial.sunsetStr,
    moonIlluminationPct: celestial.illuminationPct,
    allStopsFlat,
  };
}

export function formatFamilyCheckInMessage(
  ctx: FamilyCheckInContext,
  journeyStatus: JourneyStatus,
  options: CheckInFormatOptions,
): string {
  const {
    templateId,
    msgLang,
    includeProgress,
    includeDriver,
    includeSunsetHint,
    customTemplates,
    customNote,
  } = options;

  const stopTitle = t(ctx.currentRef.stop.title, msgLang);
  const tempVal =
    ctx.liveTempCelsius !== null ? `${ctx.liveTempCelsius}°C` : '—';
  const nextTitle = ctx.nextRef
    ? t(ctx.nextRef.stop.title, msgLang)
    : tr(msgLang, 'Trip complete', 'પ્રવાસ પૂર્ણ', 'यात्रा पूर्ण');

  const distPart =
    ctx.etaDistanceKm > 0 ? ` · ${ctx.etaDistanceKm} km` : '';
  const etaVal = ctx.etaClockStr
    ? `~${ctx.etaClockStr} IST (${ctx.etaDriveMinutes} min${distPart})`
    : tr(msgLang, 'Arrived safely', 'સુરક્ષિત પહોંચ્યા', 'सुरक्षित पहुँच गए');

  const customKey = `${templateId}:${msgLang}` as const;
  const rawPattern =
    customTemplates?.[customKey]?.trim() ||
    getDefaultTemplatePattern(templateId, msgLang);

  const dayStr = journeyStatus.isFinished
    ? tr(
        msgLang,
        `${ctx.currentRef.dayNumber} · Completed`,
        `${ctx.currentRef.dayNumber} · પૂર્ણ`,
        `${ctx.currentRef.dayNumber} · पूर्ण`,
      )
    : String(ctx.currentRef.dayNumber);

  const renderedCore = rawPattern
    .replaceAll('{day}', dayStr)
    .replaceAll('{stop}', stopTitle)
    .replaceAll('{temp}', tempVal)
    .replaceAll('{next}', nextTitle)
    .replaceAll('{eta}', etaVal);

  const extraLines: string[] = [];

  if (includeProgress) {
    extraLines.push(
      tr(
        msgLang,
        `Progress: ${ctx.crossedCount}/${ctx.totalVisibleStops} stops crossed`,
        `પ્રગતિ: ${ctx.crossedCount}/${ctx.totalVisibleStops} સ્થળો પૂર્ણ`,
        `प्रगति: ${ctx.crossedCount}/${ctx.totalVisibleStops} पड़ाव पूरे`,
      ),
    );
  }

  if (includeDriver && ctx.activeDriver) {
    const driverName =
      ctx.activeDriver === 'me'
        ? tr(msgLang, 'Me (Driver 1)', 'હું (ડ્રાઇવર ૧)', 'मैं (ड्राइवर 1)')
        : tr(msgLang, 'Nanaji (FIL)', 'નાનાજી', 'नानाजी');
    extraLines.push(
      `${tr(msgLang, 'At the wheel', 'ડ્રાઇવિંગ', 'ड्राइविंग')}: ${driverName}`,
    );
  }

  if (includeSunsetHint) {
    extraLines.push(
      tr(
        msgLang,
        `Sunset today: ${ctx.sunsetStr} IST · ${ctx.moonIlluminationPct}% moon`,
        `આજનો સૂર્યાસ્ત: ${ctx.sunsetStr} IST · ${ctx.moonIlluminationPct}% ચંદ્ર`,
        `आज सूर्यास्त: ${ctx.sunsetStr} IST · ${ctx.moonIlluminationPct}% चाँद`,
      ),
    );
  }

  if (customNote && customNote.trim()) {
    extraLines.push(customNote.trim());
  }

  if (extraLines.length === 0) {
    return renderedCore;
  }

  // Insert optional lines cleanly before the closing line if core has 5+ lines
  const lines = renderedCore.split('\n');
  if (lines.length >= 4 && !customTemplates?.[customKey]) {
    const closing = lines.pop()!;
    return [...lines, ...extraLines, closing].join('\n');
  }
  return [...lines, ...extraLines].join('\n');
}
