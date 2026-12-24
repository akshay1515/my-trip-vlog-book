import { t, tr } from '../data/tripData';
import type {
  CachedDayBrief,
  CrossedStopRecord,
  Lang,
  LocalizedText,
  PacePlannerSettings,
  SignalRiskLevel,
  TripDay,
  TripStop,
} from '../types/trip';
import {
  TRIP_DAY_CALENDAR,
  buildCelestialReport,
  type CelestialReport,
} from './celestialPlanner';
import { formatMinutes12h } from './toddlerRoutineSync';

export const DEFAULT_PACE_SETTINGS: PacePlannerSettings = {
  departureShiftByDay: {},
  sunsetAlertThresholdMin: 35,
};

export type PaceRiskLevel = 'comfortable' | 'tight' | 'at_risk';

export interface DaySignalProfile {
  risk: SignalRiskLevel;
  stretchLabel: LocalizedText;
  advice: LocalizedText;
}

export interface DayPaceSunsetAnalysis {
  dayNumber: number;
  sunsetStop: TripStop | null;
  sunsetReport: CelestialReport;
  sunsetTimeStr: string;
  goldenWindowStr: string;
  sunsetMinutes: number;
  scheduledArrivalMinutes: number;
  projectedArrivalMinutes: number;
  effectiveDelayMinutes: number; // >0 means behind schedule, <0 means ahead
  paceSource: 'live_crossed' | 'planned_shift';
  bufferBeforeSunsetMin: number;
  risk: PaceRiskLevel;
  signalProfile: DaySignalProfile;
  recommendation: LocalizedText;
}

const DAY_TARGET_CONFIG: Record<
  number,
  {
    targetStopId: string;
    viewpointId: string;
    signalProfile: DaySignalProfile;
  }
> = {
  1: {
    targetStopId: 'd1-s5',
    viewpointId: 'bhuj',
    signalProfile: {
      risk: 'good',
      stretchLabel: {
        en: 'Ahmedabad – Halvad – Bhachau – Bhuj (NH-27)',
        gu: 'અમદાવાદ – હળવદ – ભચાઉ – ભુજ (NH-27)',
        hi: 'अहमदाबाद – हलवद – भचाऊ – भुज (NH-27)',
      },
      advice: {
        en: 'Mostly strong 4G along NH-27; brief patchy stretch near Little Rann / Maliya.',
        gu: 'NH-27 પર મોટે ભાગે સારું 4G; માળિયા પાસે થોડો ઓછો નેટવર્ક વિસ્તાર.',
        hi: 'NH-27 पर अधिकतर अच्छा 4G; मालिया के पास थोड़ी कम सिग्नल पट्टी।',
      },
    },
  },
  2: {
    targetStopId: 'd2-s6b',
    viewpointId: 'koteshwar',
    signalProfile: {
      risk: 'patchy',
      stretchLabel: {
        en: 'Mata no Madh → Dayapar → Koteshwar & Kadiya Dhro',
        gu: 'માતાનો મઢ → દયાપર → કોટેશ્વર અને કડિયા ધ્રો',
        hi: 'माता नो मढ़ → दयापर → कोटेश्वर व कडिया ध्रो',
      },
      advice: {
        en: 'Patchy mobile data past Dayapar and inside Kadiya Dhro canyon rim — cache Day 2 brief before leaving Bhuj.',
        gu: 'દયાપર પછી અને કડિયા ધ્રોમાં નેટવર્ક નબળું રહે છે — ભુજથી નીકળતા પહેલાં દિવસ ૨ ઓફલાઇન સેવ કરો.',
        hi: 'दयापर के बाद और कडिया ध्रो में नेटवर्क कमजोर रहता है — भुज से निकलने से पहले दिन 2 ऑफ़लाइन सेव करें।',
      },
    },
  },
  3: {
    targetStopId: 'd3-s5',
    viewpointId: 'mandvi',
    signalProfile: {
      risk: 'good',
      stretchLabel: {
        en: 'Bhuj → Koday → Vijay Vilas → Mandvi Beach',
        gu: 'ભુજ → કોડાય → વિજય વિલાસ → માંડવી બીચ',
        hi: 'भुज → कोड़ाय → विजय विलास → मांडवी बीच',
      },
      advice: {
        en: 'Reliable town & coastal coverage around Mandvi, with brief dips near palace orchards.',
        gu: 'માંડવી અને કોડાય માર્ગ પર સારું નેટવર્ક; પેલેસ બગીચા પાસે થોડો ઘટાડો.',
        hi: 'मांडवी व कोड़ाय मार्ग पर अच्छा नेटवर्क; पैलेस बाग़ के पास हल्की कमी।',
      },
    },
  },
  4: {
    targetStopId: 'd4-s4',
    viewpointId: 'dhordo',
    signalProfile: {
      risk: 'dead_zone',
      stretchLabel: {
        en: 'Bhirandiyara → Kalo Dungar → White Rann (Dhordo)',
        gu: 'ભીરંડિયારા → કાળો ડુંગર → સફેદ રણ (ધોરડો)',
        hi: 'भीरंडियारा → काला डूंगर → सफ़ेद रण (धोरडो)',
      },
      advice: {
        en: 'Zero-network dead zone past Bhirandiyara & atop Kalo Dungar — cache White Rann permit notes & sunset stops!',
        gu: 'ભીરંડિયારા પછી અને કાળા ડુંગર પર નેટવર્ક બિલકુલ નથી — સફેદ રણ પરમિટ અને સ્થળો ઓફલાઇન સેવ રાખો!',
        hi: 'भीरंडियारा के बाद और काला डूंगर पर नेटवर्क नहीं रहता — सफ़ेद रण परमिट व पड़ाव ऑफ़लाइन सेव रखें!',
      },
    },
  },
  5: {
    targetStopId: 'd5-s2',
    viewpointId: 'dholavira',
    signalProfile: {
      risk: 'dead_zone',
      stretchLabel: {
        en: 'Road to Heaven Causeway → Khadir Bet / Dholavira',
        gu: 'રોડ ટુ હેવન કોઝવે → ખડીર બેટ / ધોળાવીરા',
        hi: 'रोड टू हेवन कॉज़वे → खड़ीर बेट / धोलावीरा',
      },
      advice: {
        en: 'Zero mobile data across the 30 km causeway & Khadir island — cache Dholavira + Radhanpur CNG waypoints offline!',
        gu: '૩૦ કિમી કોઝવે અને ધોળાવીરા પર મોબાઇલ ડેટા બંધ રહે છે — ધોળાવીરા અને રાધનપુર CNG નોંધ ઓફલાઇન સેવ કરો!',
        hi: '30 किमी कॉज़वे और धोलावीरा में मोबाइल डेटा नहीं चलता — धोलावीरा व राधनपुर CNG विवरण ऑफ़लाइन सेव करें!',
      },
    },
  },
  6: {
    targetStopId: 'd6-s2',
    viewpointId: 'modhera',
    signalProfile: {
      risk: 'good',
      stretchLabel: {
        en: 'Radhanpur → Sami → Modhera → Ahmedabad',
        gu: 'રાધનપુર → સમી → મોઢેરા → અમદાવાદ',
        hi: 'राधनपुर → समी → मोढेरा → अहमदाबाद',
      },
      advice: {
        en: 'Consistent highway 4G/5G all the way back to Ahmedabad.',
        gu: 'અમદાવાદ પરત ફરતા સુધી સમગ્ર હાઇવે પર સારું 4G/5G નેટવર્ક.',
        hi: 'अहमदाबाद वापसी तक पूरे हाईवे पर लगातार अच्छा 4G/5G नेटवर्क।',
      },
    },
  },
};

/**
 * Parses the starting clock time of strings like "05:00 – 06:45 PM" or "11:15 AM – 12:40 PM".
 */
export function parseStopStartMinutes(timeStr: string): number | null {
  const fullAmPm = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (fullAmPm) {
    let h = Number.parseInt(fullAmPm[1], 10);
    const m = Number.parseInt(fullAmPm[2], 10);
    const period = fullAmPm[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  // Handle ranges like "05:00 – 06:45 PM" where AM/PM is only at the end
  const rangeEndAmPm = timeStr.match(/^(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (rangeEndAmPm) {
    let h1 = Number.parseInt(rangeEndAmPm[1], 10);
    const m1 = Number.parseInt(rangeEndAmPm[2], 10);
    const h2 = Number.parseInt(rangeEndAmPm[3], 10);
    const period = rangeEndAmPm[5].toUpperCase();
    // If start hour <= end hour (e.g. 05:00 - 06:45 PM or 12:15 - 01:15 PM), infer period carefully
    if (period === 'PM') {
      if (h1 <= h2 && h1 < 12) {
        h1 += 12;
      } else if (h1 === 12) {
        h1 = 12;
      }
    } else if (period === 'AM' && h1 === 12) {
      h1 = 0;
    }
    return h1 * 60 + m1;
  }
  return null;
}

function getIstMinutesOfDay(iso: string): number | null {
  try {
    const dt = new Date(iso);
    if (!Number.isFinite(dt.getTime())) return null;
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    }).formatToParts(dt);
    const h = Number.parseInt(parts.find((p) => p.type === 'hour')?.value ?? '', 10);
    const m = Number.parseInt(parts.find((p) => p.type === 'minute')?.value ?? '', 10);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return (h % 24) * 60 + m;
  } catch {
    return null;
  }
}

function resolveDynamicDateIso(dayNumber: number, tripStartDate?: string): string {
  if (tripStartDate && /^\d{4}-\d{2}-\d{2}$/.test(tripStartDate)) {
    const dt = new Date(`${tripStartDate}T12:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      dt.setUTCDate(dt.getUTCDate() + Math.max(0, dayNumber - 1));
      return dt.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

export function analyzeDayPaceAndSunset(
  day: TripDay,
  crossedStops: Record<string, CrossedStopRecord>,
  paceSettings: PacePlannerSettings,
  options?: { isKutchTrip?: boolean; tripStartDate?: string },
): DayPaceSunsetAnalysis {
  const isKutch = options?.isKutchTrip ?? true;
  const kutchCfg = isKutch ? DAY_TARGET_CONFIG[day.dayNumber] : undefined;
  const kutchCal = isKutch ? TRIP_DAY_CALENDAR.find((c) => c.dayNumber === day.dayNumber) : undefined;
  const dateIso = kutchCal?.dateIso ?? resolveDynamicDateIso(day.dayNumber, options?.tripStartDate);
  const viewpointId = kutchCfg?.viewpointId ?? 'bhuj';
  const sunsetReport = buildCelestialReport(viewpointId, dateIso, 'Asia/Kolkata');

  const signalProfile: DaySignalProfile = kutchCfg?.signalProfile ?? {
    risk: day.cngStatus === 'desert_no_cng' ? 'dead_zone' : day.cngStatus === 'caution' ? 'patchy' : 'good',
    stretchLabel: day.routeSummary,
    advice: {
      en: 'Cache this day brief offline before leaving Wi-Fi or entering rural stretches.',
      gu: 'આજના દિવસનો બ્રીફ ઓફલાઇન સેવ રાખો જેથી નેટવર્ક ન હોય ત્યારે પણ મદદ મળે.',
      hi: 'कम नेटवर्क वाले मार्ग पर निकलने से पहले आज का ब्रीफ़ ऑफ़लाइन सेव रखें।',
    },
  };

  const sunsetStop =
    (kutchCfg ? day.stops.find((s) => s.id === kutchCfg.targetStopId) : undefined) ??
    day.stops[Math.max(0, day.stops.length - 2)] ??
    day.stops[0] ??
    null;

  const sunsetMinutes =
    sunsetReport.sunsetMs !== null
      ? getIstMinutesOfDay(new Date(sunsetReport.sunsetMs).toISOString()) ?? 18 * 60
      : 18 * 60;

  const isKutchDay6 = isKutch && day.dayNumber === 6;

  const scheduledArrivalMinutes =
    (sunsetStop ? parseStopStartMinutes(sunsetStop.time) : null) ??
    (isKutchDay6 ? 11 * 60 + 15 : 17 * 60);

  // Check if any stop on this day was crossed on its scheduled date to infer live pace
  let liveDeltaMin: number | null = null;
  for (let i = day.stops.length - 1; i >= 0; i -= 1) {
    const st = day.stops[i];
    const rec = crossedStops[st.id];
    if (!rec?.crossedAt) continue;
    const crossedDateIso = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(rec.crossedAt));
    if (crossedDateIso === dateIso) {
      const actualMin = getIstMinutesOfDay(rec.crossedAt);
      const schedMin = parseStopStartMinutes(st.time);
      if (actualMin !== null && schedMin !== null) {
        liveDeltaMin = Math.max(-90, Math.min(180, actualMin - schedMin));
        break;
      }
    }
  }

  const plannedShift = paceSettings.departureShiftByDay[day.dayNumber] ?? 0;
  const effectiveDelayMinutes = liveDeltaMin !== null ? liveDeltaMin + plannedShift : plannedShift;
  const paceSource: 'live_crossed' | 'planned_shift' =
    liveDeltaMin !== null ? 'live_crossed' : 'planned_shift';

  const projectedArrivalMinutes = Math.max(
    0,
    Math.min(23 * 60 + 55, scheduledArrivalMinutes + effectiveDelayMinutes),
  );

  const bufferBeforeSunsetMin = sunsetMinutes - projectedArrivalMinutes;

  const threshold = Math.max(15, paceSettings.sunsetAlertThresholdMin || 35);
  let risk: PaceRiskLevel = 'comfortable';
  if (isKutchDay6) {
    const estHomeArrivalMin = (16 * 60) + effectiveDelayMinutes;
    const homeBuffer = sunsetMinutes - estHomeArrivalMin;
    if (homeBuffer < 0) risk = 'at_risk';
    else if (homeBuffer < threshold) risk = 'tight';
    else risk = 'comfortable';
  } else {
    if (bufferBeforeSunsetMin < 10) risk = 'at_risk';
    else if (bufferBeforeSunsetMin < threshold) risk = 'tight';
    else risk = 'comfortable';
  }

  let recommendation: LocalizedText;
  if (isKutchDay6) {
    const estHomeMin = 16 * 60 + effectiveDelayMinutes;
    const homeStr = formatMinutes12h(estHomeMin);
    if (risk === 'at_risk') {
      recommendation = {
        en: `Home arrival shifts to ~${homeStr} (after ${sunsetReport.sunsetStr} sunset). Skip Modhera lawns or leave Radhanpur 45m earlier.`,
        gu: `ઘરે આગમન ~${homeStr} (સૂર્યાસ્ત ${sunsetReport.sunsetStr} પછી) થઈ શકે છે. મોઢેરા ટૂંકાવો અથવા રાધનપુરથી ૪૫ મિ. વહેલા નીકળો.`,
        hi: `घर वापसी ~${homeStr} (सूर्यास्त ${sunsetReport.sunsetStr} के बाद) हो सकती है। मोढेरा छोटा करें या राधनपुर से 45 मि. पहले निकलें।`,
      };
    } else if (risk === 'tight') {
      recommendation = {
        en: `Projected Ahmedabad return ~${homeStr} right around dusk (${sunsetReport.sunsetStr}). Keep Mehsana lunch under 45 min.`,
        gu: `અમદાવાદ આગમન ~${homeStr} સાંજની નજીક રહેશે. મહેસાણા ભોજન ૪૫ મિનિટમાં પૂર્ણ કરો.`,
        hi: `अहमदाबाद वापसी ~${homeStr} गोधूलि के पास होगी। मेहसाणा लंच 45 मिनट में पूरा करें।`,
      };
    } else {
      recommendation = {
        en: `Smooth daylight pace — reaching Modhera by ${formatMinutes12h(projectedArrivalMinutes)} and home well before ${sunsetReport.sunsetStr} sunset.`,
        gu: `આરામદાયક દિવસ — ${formatMinutes12h(projectedArrivalMinutes)} વાગ્યે મોઢેરા અને સૂર્યાસ્ત (${sunsetReport.sunsetStr}) પહેલાં ઘરે.`,
        hi: `सुगम गति — ${formatMinutes12h(projectedArrivalMinutes)} बजे मोढेरा और सूर्यास्त (${sunsetReport.sunsetStr}) से काफी पहले घर।`,
      };
    }
  } else if (risk === 'at_risk') {
    const needTrim = Math.max(15, threshold - bufferBeforeSunsetMin);
    recommendation = {
      en: `Sunset alert: projected ${formatMinutes12h(projectedArrivalMinutes)} leaves <10m before ${sunsetReport.sunsetStr} sunset. Leave ${needTrim}m earlier or trim 1 snack stop.`,
      gu: `સૂર્યાસ્ત ચેતવણી: ${formatMinutes12h(projectedArrivalMinutes)} વાગ્યે પહોંચવાથી ${sunsetReport.sunsetStr} સૂર્યાસ્ત ચૂકી જવાશે. ${needTrim} મિ. વહેલા નીકળો.`,
      hi: `सूर्यास्त अलर्ट: ${formatMinutes12h(projectedArrivalMinutes)} पर पहुँचने से ${sunsetReport.sunsetStr} सूर्यास्त छूट सकता है। ${needTrim} मि. पहले निकलें।`,
    };
  } else if (risk === 'tight') {
    recommendation = {
      en: `Tight golden-hour buffer (${bufferBeforeSunsetMin}m before ${sunsetReport.sunsetStr}). Keep afternoon tea stop under 20 min.`,
      gu: `ઓછો સમય (${sunsetReport.sunsetStr} સૂર્યાસ્ત પહેલાં ${bufferBeforeSunsetMin} મિ.). બપોરની ચા ૨૦ મિનિટમાં પૂરી કરો.`,
      hi: `कम अंतर (${sunsetReport.sunsetStr} सूर्यास्त से ${bufferBeforeSunsetMin} मि. पहले)। दोपहर की चाय 20 मिनट में निपटाएँ।`,
    };
  } else {
    recommendation = {
      en: `Golden hour locked: arriving ~${formatMinutes12h(projectedArrivalMinutes)} gives ${bufferBeforeSunsetMin}m before ${sunsetReport.sunsetStr} sunset.`,
      gu: `ગોલ્ડન અવર પાકો: ~${formatMinutes12h(projectedArrivalMinutes)} વાગ્યે પહોંચવાથી સૂર્યાસ્ત (${sunsetReport.sunsetStr}) પહેલાં ${bufferBeforeSunsetMin} મિનિટ મળશે.`,
      hi: `गोल्डन आवर पक्का: ~${formatMinutes12h(projectedArrivalMinutes)} पर पहुँचकर सूर्यास्त (${sunsetReport.sunsetStr}) से ${bufferBeforeSunsetMin} मि. पहले का समय मिलेगा।`,
    };
  }

  return {
    dayNumber: day.dayNumber,
    sunsetStop,
    sunsetReport,
    sunsetTimeStr: sunsetReport.sunsetStr,
    goldenWindowStr: sunsetReport.eveningGoldenWindowStr,
    sunsetMinutes,
    scheduledArrivalMinutes,
    projectedArrivalMinutes,
    effectiveDelayMinutes,
    paceSource,
    bufferBeforeSunsetMin,
    risk,
    signalProfile,
    recommendation,
  };
}

export function buildCachedDayBrief(
  day: TripDay,
  lang: Lang,
  paceAnalysis: DayPaceSunsetAnalysis,
  existingNote?: string,
): CachedDayBrief {
  return {
    dayNumber: day.dayNumber,
    cachedAt: new Date().toISOString(),
    totalStops: day.stops.length,
    totalKm: day.totalKm,
    stayBase: t(day.stayBase, lang),
    sunsetTargetTime: paceAnalysis.sunsetTimeStr,
    sunsetLocation: paceAnalysis.sunsetStop
      ? t(paceAnalysis.sunsetStop.title, lang)
      : t(paceAnalysis.sunsetReport.viewpoint.name, lang),
    cngAdvisory: t(day.cngBannerText, lang),
    signalRisk: paceAnalysis.signalProfile.risk,
    ...(existingNote?.trim() ? { offlineNote: existingNote.trim().slice(0, 240) } : {}),
    stopsDigest: day.stops.slice(0, 25).map((s) => ({
      id: s.id,
      time: s.time,
      title: t(s.title, lang),
      mapsQuery: s.mapsQuery,
      ...(s.hasCng ? { hasCng: true } : {}),
    })),
  };
}

export function getSignalBadgeLabel(risk: SignalRiskLevel, lang: Lang): string {
  switch (risk) {
    case 'dead_zone':
      return tr(lang, 'Zero-Network Dead Zone', 'ઝીરો-નેટવર્ક ઝોન', 'जीरो-नेटवर्क क्षेत्र');
    case 'patchy':
      return tr(lang, 'Patchy Signal', 'ઓછું નેટવર્ક', 'कमज़ोर सिग्नल');
    case 'good':
      return tr(lang, 'Good 4G/5G', 'સારું 4G/5G', 'अच्छा 4G/5G');
  }
}
