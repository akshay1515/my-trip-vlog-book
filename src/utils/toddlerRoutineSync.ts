import type { Lang, LocalizedText, ToddlerRoutineConfig, TripDay, TripStop } from '../types/trip';
import { t, tr } from '../data/tripData';
import { formatMinutes12h, parse24hMinutes } from '../domain/shared/time';

export { parse24hMinutes, formatMinutes12h };

export const DEFAULT_TODDLER_ROUTINE: ToddlerRoutineConfig = {
  enabled: true,
  morningMilkTime: '07:00',
  lunchTime: '12:00',
  napStartTime: '13:45',
  napDurationMin: 90,
  eveningSnackTime: '17:00',
  dinnerTime: '19:45',
};

export type RoutineCueKind = 'milk' | 'lunch' | 'nap' | 'snack' | 'dinner' | 'nap_conflict';

export type RoadSurfaceKind = 'smooth' | 'winding' | 'bumpy';

export interface StopRoutineCue {
  kind: RoutineCueKind;
  label: LocalizedText;
}

export interface NapRoadConflict {
  stopId: string;
  stopTitle: LocalizedText;
  stopTime: string;
  kind: 'bumpy_road' | 'winding_hill' | 'wake_transfer';
  surfaceLabel: LocalizedText;
  advice: LocalizedText;
}

export interface DayRoutineSyncSummary {
  idealDepartureTitle: LocalizedText;
  idealDepartureDetail: LocalizedText;
  napWindowLabel: string;
  napAlignedStopTitle?: string;
  milkAlignedStopTitle?: string;
  lunchAlignedStopTitle?: string;
  status: 'great' | 'good' | 'adjust';
  cuesByStopId: Record<string, StopRoutineCue[]>;
  conflicts: NapRoadConflict[];
  roadSurfaceByStopId: Record<string, { surface: RoadSurfaceKind; label: LocalizedText }>;
}

const BUMPY_STOP_IDS = new Set(['d2-s6b', 'd5-s2', 'd4-s4']);
const WINDING_OR_CAUSEWAY_STOP_IDS = new Set(['d4-s2', 'd5-s1', 'd5-s1b', 'd2-s5']);

export function classifyStopRoadSurface(stop: TripStop): {
  surface: RoadSurfaceKind;
  label: LocalizedText;
} {
  const haystack = `${stop.title.en} ${stop.subtitle.en} ${stop.description.en} ${stop.mapsQuery}`.toLowerCase();

  if (
    BUMPY_STOP_IDS.has(stop.id) ||
    /\b(bumpy|rough|unpaved|rocky|canyon|gorge|kacha|dirt|offroad|pothole|vauva|shuttle|kadiya|dholavira)\b/.test(
      haystack,
    )
  ) {
    return {
      surface: 'bumpy',
      label: {
        en: 'Bumpy / Rocky Stretch',
        gu: 'ખરાબ / પથરાળ રસ્તો',
        hi: 'उबड़-खाबड़ / पथरीला रास्ता',
      },
    };
  }

  if (
    WINDING_OR_CAUSEWAY_STOP_IDS.has(stop.id) ||
    /\b(kalo dungar|hilltop|ghat|winding|uphill|causeway|road to heaven|salt)\b/.test(haystack)
  ) {
    return {
      surface: 'winding',
      label: {
        en: 'Winding / Causeway Stretch',
        gu: 'વળાંકવાળો / કોઝવે રસ્તો',
        hi: 'घुमावदार / कॉज़वे रास्ता',
      },
    };
  }

  return {
    surface: 'smooth',
    label: {
      en: 'Smooth Tarmac',
      gu: 'સરળ પાકો રોડ',
      hi: 'समतल पक्की सड़क',
    },
  };
}

// Time helpers live in src/domain/shared/time.ts and are re-exported above.

/**
 * Parse itinerary stop time strings such as:
 * - "05:30 AM"
 * - "06:45 – 07:15 AM"
 * - "11:40 AM – 12:30 PM"
 * - "02:35 – 04:30 PM"
 */
export function parseStopTimeRange(raw: string): { startMin: number; endMin: number } | null {
  const text = raw.trim();
  if (!text) return null;

  const rangeMatch =
    /^(\d{1,2}:\d{2})\s*(AM|PM)?\s*[–—-]\s*(\d{1,2}:\d{2})\s*(AM|PM)?$/i.exec(text);

  if (rangeMatch) {
    const [, startStr, startMerRaw, endStr, endMerRaw] = rangeMatch;
    const endMer = (endMerRaw || startMerRaw || '').toUpperCase();
    const startMer = (startMerRaw || endMer).toUpperCase();

    const toMin = (hhmm: string, mer: string): number => {
      const [hRaw, mRaw] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
      if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return 0;
      let h = hRaw;
      if (mer === 'PM' && h < 12) h += 12;
      if (mer === 'AM' && h === 12) h = 0;
      return h * 60 + mRaw;
    };

    let startMin = toMin(startStr, startMer);
    const endMin = toMin(endStr, endMer);
    // Handle case like "11:40 – 12:30 PM" where start lacked AM
    if (!startMerRaw && startMin > endMin && startMin >= 720) {
      startMin -= 720;
    }
    return { startMin, endMin: Math.max(startMin + 15, endMin) };
  }

  const singleMatch = /^(\d{1,2}:\d{2})\s*(AM|PM)$/i.exec(text);
  if (singleMatch) {
    const [, hhmm, merRaw] = singleMatch;
    const mer = merRaw.toUpperCase();
    const [hRaw, mRaw] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
    let h = hRaw;
    if (mer === 'PM' && h < 12) h += 12;
    if (mer === 'AM' && h === 12) h = 0;
    const startMin = h * 60 + mRaw;
    return { startMin, endMin: startMin + 45 };
  }

  return null;
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return Math.max(aStart, bStart) <= Math.min(aEnd, bEnd);
}

function isNearPoint(start: number, end: number, target: number, toleranceMin = 30): boolean {
  return target >= start - toleranceMin && target <= end + toleranceMin;
}

export function analyzeDayToddlerSync(
  day: TripDay,
  routine: ToddlerRoutineConfig,
  lang: Lang,
): DayRoutineSyncSummary {
  const milkMin = parse24hMinutes(routine.morningMilkTime);
  const lunchMin = parse24hMinutes(routine.lunchTime);
  const napStart = parse24hMinutes(routine.napStartTime);
  const napEnd = napStart + Math.max(30, routine.napDurationMin);
  const snackMin = parse24hMinutes(routine.eveningSnackTime);
  const dinnerMin = parse24hMinutes(routine.dinnerTime);

  const napWindowLabel = `${formatMinutes12h(napStart)} – ${formatMinutes12h(napEnd)}`;
  const cuesByStopId: Record<string, StopRoutineCue[]> = {};
  const conflicts: NapRoadConflict[] = [];
  const roadSurfaceByStopId: Record<string, { surface: RoadSurfaceKind; label: LocalizedText }> = {};

  let milkStop: TripStop | undefined;
  let lunchStop: TripStop | undefined;
  let napStop: TripStop | undefined;
  let napDriveLegStop: TripStop | undefined;

  for (const stop of day.stops) {
    const parsed = parseStopTimeRange(stop.time);
    const cues: StopRoutineCue[] = [];
    const roadInfo = classifyStopRoadSurface(stop);
    roadSurfaceByStopId[stop.id] = roadInfo;

    if (parsed) {
      const { startMin, endMin } = parsed;

      if (isNearPoint(startMin, endMin, milkMin, 30)) {
        if (!milkStop) milkStop = stop;
        cues.push({
          kind: 'milk',
          label: {
            en: `Milk · ${formatMinutes12h(milkMin)}`,
            gu: `દૂધ · ${formatMinutes12h(milkMin)}`,
            hi: `दूध · ${formatMinutes12h(milkMin)}`,
          },
        });
      }

      if (isNearPoint(startMin, endMin, lunchMin, 35)) {
        if (!lunchStop) lunchStop = stop;
        cues.push({
          kind: 'lunch',
          label: {
            en: `Lunch Sync · ${formatMinutes12h(lunchMin)}`,
            gu: `ભોજન સમય · ${formatMinutes12h(lunchMin)}`,
            hi: `लंच समय · ${formatMinutes12h(lunchMin)}`,
          },
        });
      }

      const overlapsNap = rangesOverlap(startMin, endMin, napStart, napEnd);
      const nearNapBuffer = rangesOverlap(startMin, endMin, napStart - 20, napEnd + 15);

      if (overlapsNap) {
        const isDriveLeg = (stop.driveMinutes ?? 0) >= 35 && stop.kind !== 'stay';
        if (isDriveLeg && roadInfo.surface === 'smooth' && !napDriveLegStop) {
          napDriveLegStop = stop;
        } else if (!napStop) {
          napStop = stop;
        }
        cues.push({
          kind: 'nap',
          label: {
            en:
              stop.kind === 'stay'
                ? `Room Nap · ${napWindowLabel}`
                : isDriveLeg
                  ? `Car-Nap Window · ${napWindowLabel}`
                  : `Nap Window · ${napWindowLabel}`,
            gu:
              stop.kind === 'stay'
                ? `રૂમમાં ઊંઘ · ${napWindowLabel}`
                : isDriveLeg
                  ? `કારમાં ઊંઘનો સમય · ${napWindowLabel}`
                  : `ઊંઘનો સમય · ${napWindowLabel}`,
            hi:
              stop.kind === 'stay'
                ? `रूम में झपकी · ${napWindowLabel}`
                : isDriveLeg
                  ? `कार में झपकी का समय · ${napWindowLabel}`
                  : `झपकी का समय · ${napWindowLabel}`,
          },
        });
      }

      if (nearNapBuffer && stop.kind !== 'stay' && stop.kind !== 'arrival') {
        if (roadInfo.surface === 'bumpy' || roadInfo.surface === 'winding') {
          const isBumpy = roadInfo.surface === 'bumpy';
          cues.push({
            kind: 'nap_conflict',
            label: isBumpy
              ? {
                  en: 'Nap + Bumpy Road Alert',
                  gu: 'ઊંઘ + ખરાબ રસ્તો ચેતવણી',
                  hi: 'झपकी + उबड़-खाबड़ रास्ता अलर्ट',
                }
              : {
                  en: 'Nap + Winding Road Alert',
                  gu: 'ઊંઘ + વળાંકવાળો રસ્તો ચેતવણી',
                  hi: 'झपकी + घुमावदार रास्ता अलर्ट',
                },
          });
          conflicts.push({
            stopId: stop.id,
            stopTitle: stop.title,
            stopTime: stop.time,
            kind: isBumpy ? 'bumpy_road' : 'winding_hill',
            surfaceLabel: roadInfo.label,
            advice: isBumpy
              ? {
                  en: `Rocky/uneven stretch near ${t(stop.title, 'en')} sits close to the ${napWindowLabel} nap. Slow down gently, support neck cushion, or finish nap on smooth tarmac first.`,
                  gu: `${t(stop.title, 'gu')} પાસેનો રસ્તો ખરાબ/પથરાળ છે અને ${napWindowLabel} ઊંઘના સમયમાં આવે છે—ધીમે ચલાવો અથવા સરળ રસ્તા પર ઊંઘ પૂરી કરાવો.`,
                  hi: `${t(stop.title, 'hi')} के पास रास्ता पथरीला/उबड़-खाबड़ है और ${napWindowLabel} झपकी के करीब है—धीमी गति से चलें या समतल सड़क पर झपकी पूरी कराएँ।`,
                }
              : {
                  en: `Winding hill/causeway leg at ${t(stop.title, 'en')} overlaps ${napWindowLabel}. Keep speed steady and recline car seat before curves.`,
                  gu: `${t(stop.title, 'gu')} નો વળાંકવાળો રસ્તો ${napWindowLabel} ઊંઘના સમયમાં આવે છે—કાર ધીમી રાખો અને સીટ રિક્લાઇન રાખો.`,
                  hi: `${t(stop.title, 'hi')} का घुमावदार/कॉज़वे मार्ग ${napWindowLabel} झपकी से टकराता है—गति धीमी रखें और सीट झुकाकर रखें।`,
                },
          });
        } else if (overlapsNap && (stop.kind === 'sightseeing' || stop.kind === 'temple') && (stop.driveMinutes ?? 0) < 35) {
          cues.push({
            kind: 'nap_conflict',
            label: {
              en: 'Nap Interruption Risk',
              gu: 'ઊંઘ ખલેલ શક્યતા',
              hi: 'झपकी में रुकावट संभव',
            },
          });
          conflicts.push({
            stopId: stop.id,
            stopTitle: stop.title,
            stopTime: stop.time,
            kind: 'wake_transfer',
            surfaceLabel: {
              en: 'Out-of-Car Stop During Nap',
              gu: 'ઊંઘ સમયે બહારનું સ્થળ',
              hi: 'झपकी के समय बाहर रुकना',
            },
            advice: {
              en: `${t(stop.title, 'en')} (${stop.time}) overlaps the ${napWindowLabel} nap—depart 20–30 min earlier or let Little Star finish sleeping in the parked AC car/stroller.`,
              gu: `${t(stop.title, 'gu')} (${stop.time}) બપોરની ઊંઘ ${napWindowLabel} સાથે આવે છે—૨૦–૩૦ મિનિટ વહેલા નીકળો અથવા સ્ટ્રોલર/AC કારમાં ઊંઘ પૂરી થવા દો.`,
              hi: `${t(stop.title, 'hi')} (${stop.time}) का समय ${napWindowLabel} झपकी से टकराता है—20–30 मिनट पहले निकलें या एसी कार/स्ट्रोलर में झपकी पूरी होने दें।`,
            },
          });
        }
      }

      if (isNearPoint(startMin, endMin, snackMin, 30)) {
        cues.push({
          kind: 'snack',
          label: {
            en: `Snack · ${formatMinutes12h(snackMin)}`,
            gu: `નાસ્તો · ${formatMinutes12h(snackMin)}`,
            hi: `स्नैक · ${formatMinutes12h(snackMin)}`,
          },
        });
      }

      if (isNearPoint(startMin, endMin, dinnerMin, 35)) {
        cues.push({
          kind: 'dinner',
          label: {
            en: `Dinner · ${formatMinutes12h(dinnerMin)}`,
            gu: `રાત્રિભોજન · ${formatMinutes12h(dinnerMin)}`,
            hi: `डिनर · ${formatMinutes12h(dinnerMin)}`,
          },
        });
      }
    }

    if (cues.length > 0) {
      cuesByStopId[stop.id] = cues;
    }
  }

  // Build day-specific departure & nap-sync advice
  const firstStop = day.stops[0];
  const firstRange = firstStop ? parseStopTimeRange(firstStop.time) : null;
  const firstDepartText = firstRange ? formatMinutes12h(firstRange.startMin) : firstStop?.time ?? '08:00 AM';

  // Longest afternoon drive leg (for car-nap syncing)
  const afternoonDriveStops = day.stops.filter((s) => {
    const r = parseStopTimeRange(s.time);
    return r && r.startMin >= 12 * 60 && (s.driveMinutes ?? 0) >= 35;
  });
  const primaryDrive = afternoonDriveStops[0] ?? day.stops.find((s) => (s.driveMinutes ?? 0) >= 45);
  const driveDur = primaryDrive?.driveMinutes ?? 60;
  const idealNapDepartMin = Math.max(6 * 60, napStart - 15);
  const idealNapDepartStr = formatMinutes12h(idealNapDepartMin);

  let status: 'great' | 'good' | 'adjust' = 'good';
  let idealDepartureTitle: LocalizedText;
  let idealDepartureDetail: LocalizedText;

  const severeRoadConflict = conflicts.find(
    (c) => c.kind === 'bumpy_road' || c.kind === 'winding_hill',
  );

  if (severeRoadConflict) {
    status = 'adjust';
    const stopName = t(severeRoadConflict.stopTitle, lang);
    idealDepartureTitle = {
      en: `Bumpy/Winding Road Near Nap (${stopName})`,
      gu: `ઊંઘ સમયે ખરાબ/વળાંકવાળો રસ્તો (${stopName})`,
      hi: `झपकी के पास उबड़-खाबड़/घुमावदार रास्ता (${stopName})`,
    };
    idealDepartureDetail = severeRoadConflict.advice;
  } else if (napStop && napStop.kind === 'stay') {
    status = 'great';
    const stayName = t(napStop.title, lang);
    idealDepartureTitle = {
      en: `Depart ${firstDepartText} — Room Nap Synced`,
      gu: `${firstDepartText} વાગ્યે નીકળો — રૂમમાં ઊંઘ સેટ`,
      hi: `${firstDepartText} बजे निकलें — रूम में झपकी तय`,
    };
    idealDepartureDetail = {
      en: `Morning legs finish in time for ${stayName}, overlapping the ${napWindowLabel} nap window comfortably in bed.`,
      gu: `સવારનો પ્રવાસ સમયસર પૂરો થશે અને ${napWindowLabel} ની બપોરની ઊંઘ ${stayName} માં આરામથી થશે.`,
      hi: `सुबह की ड्राइव समय पर पूरी होगी और ${napWindowLabel} की झपकी ${stayName} में आराम से पूरी होगी।`,
    };
  } else if (napDriveLegStop) {
    status = 'great';
    const legName = t(napDriveLegStop.title, lang);
    idealDepartureTitle = {
      en: `Leave by ${idealNapDepartStr} to Sync Car Nap`,
      gu: `${idealNapDepartStr} ની આસપાસ નીકળો — કારમાં ઊંઘ`,
      hi: `${idealNapDepartStr} तक निकलें — कार में झपकी सेट`,
    };
    idealDepartureDetail = {
      en: `Starting this ~${driveDur}-min smooth-tarmac leg around ${idealNapDepartStr} lets Little Star nap peacefully through ${napWindowLabel} on the road to ${legName}.`,
      gu: `${idealNapDepartStr} આસપાસ સરળ રસ્તા પર ~${driveDur} મિનિટની ડ્રાઇવ શરૂ કરવાથી નાનો સિતારો ${napWindowLabel} દરમિયાન કારમાં શાંતિથી સૂઈ જશે (${legName}).`,
      hi: `${idealNapDepartStr} के आसपास समतल सड़क पर ~${driveDur} मिनट की ड्राइव शुरू करने से नन्ही सितारा ${napWindowLabel} के दौरान कार में आराम से सो जाएगी (${legName})।`,
    };
  } else if (napStop) {
    status = 'adjust';
    const spotName = t(napStop.title, lang);
    idealDepartureTitle = {
      en: `Start ${firstDepartText} · Buffer Before ${spotName}`,
      gu: `${firstDepartText} વાગ્યે નીકળો · ${spotName} પહેલાં આરામ`,
      hi: `${firstDepartText} बजे चलें · ${spotName} से पहले आराम`,
    };
    idealDepartureDetail = {
      en: `${spotName} overlaps the ${napWindowLabel} nap window—leave ~15 min early (by ${idealNapDepartStr}) or keep the stroller/car seat reclined for a peaceful nap.`,
      gu: `${spotName} નો સમય ${napWindowLabel} ઊંઘના સમય સાથે આવે છે—લગભગ ૧૫ મિનિટ વહેલા (${idealNapDepartStr}) નીકળો અથવા સ્ટ્રોલર/કાર સીટમાં ઊંઘ કરાવો.`,
      hi: `${spotName} का समय ${napWindowLabel} की झपकी से टकरा रहा है—लगभग 15 मिनट पहले (${idealNapDepartStr}) निकलें या कार सीट में झपकी दिलाएँ।`,
    };
  } else {
    idealDepartureTitle = {
      en: `Ideal Departure: ${firstDepartText} · Nap by ${idealNapDepartStr}`,
      gu: `આદર્શ પ્રસ્થાન: ${firstDepartText} · ઊંઘ ${idealNapDepartStr} આસપાસ`,
      hi: `आदर्श प्रस्थान: ${firstDepartText} · झपकी ${idealNapDepartStr} तक`,
    };
    idealDepartureDetail = {
      en: `Milk around ${formatMinutes12h(milkMin)} and lunch near ${formatMinutes12h(lunchMin)} fit neatly; aim to settle for the ${napWindowLabel} nap right after lunch.`,
      gu: `${formatMinutes12h(milkMin)} આસપાસ દૂધ અને ${formatMinutes12h(lunchMin)} આસપાસ ભોજન સરસ ગોઠવાયેલ છે; ભોજન પછી ${napWindowLabel} ની ઊંઘ કરાવો.`,
      hi: `${formatMinutes12h(milkMin)} के आसपास दूध और ${formatMinutes12h(lunchMin)} पर लंच अच्छे से सेट है; लंच के बाद ${napWindowLabel} की झपकी दिलाएँ।`,
    };
  }

  return {
    idealDepartureTitle,
    idealDepartureDetail,
    napWindowLabel,
    napAlignedStopTitle: napStop
      ? t(napStop.title, lang)
      : napDriveLegStop
        ? t(napDriveLegStop.title, lang)
        : undefined,
    milkAlignedStopTitle: milkStop ? t(milkStop.title, lang) : undefined,
    lunchAlignedStopTitle: lunchStop ? t(lunchStop.title, lang) : undefined,
    status,
    cuesByStopId,
    conflicts,
    roadSurfaceByStopId,
  };
}

export function describeRoutineTime(hhmm: string, lang: Lang): string {
  const m = parse24hMinutes(hhmm);
  const formatted = formatMinutes12h(m);
  return tr(lang, formatted, formatted, formatted);
}
