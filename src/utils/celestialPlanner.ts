import { WEATHER_ROUTE_STOPS } from '../data/weatherStopsData';
import type { Lang, LocalizedText } from '../types/trip';

export interface CelestialViewpoint {
  id: string;
  dayNumber: number;
  plannedDateIso: string;
  lat: number;
  lon: number;
  name: LocalizedText;
  highlightNote: LocalizedText;
}

export const CELESTIAL_VIEWPOINTS: CelestialViewpoint[] = [
  {
    id: 'dhordo',
    dayNumber: 4,
    plannedDateIso: '2026-12-22',
    lat: 23.8167,
    lon: 69.5167,
    name: {
      en: 'White Rann · Dhordo',
      gu: 'સફેદ રણ · ધોરડો',
      hi: 'सफ़ेद रण · धोरडो',
    },
    highlightNote: {
      en: 'Open horizon across salt flats—reach 40 min before sunset and carry warm shawls as chill rises fast at dusk.',
      gu: 'સફેદ રણનો ખુલ્લો ક્ષિતિજ—સૂર્યાસ્તથી ૪૦ મિનિટ પહેલા પહોંચો અને સાંજની ઠંડક માટે ગરમ શાલ સાથે રાખો.',
      hi: 'सफ़ेद रण का खुला क्षितिज—सूर्यास्त से 40 मिनट पहले पहुँचें और शाम की ठंड के लिए गर्म शॉल साथ रखें।',
    },
  },
  {
    id: 'kala-dungar',
    dayNumber: 4,
    plannedDateIso: '2026-12-22',
    lat: 23.9277,
    lon: 69.8117,
    name: {
      en: 'Kalo Dungar (Black Hill)',
      gu: 'કાળો ડુંગર',
      hi: 'काला डूंगर (ब्लैक हिल)',
    },
    highlightNote: {
      en: 'Highest ridge in Kutch (462m)—breezy hilltop golden hour looking straight down onto the White Rann.',
      gu: 'કચ્છનું સૌથી ઊંચું શિખર—પવનવાળા ડુંગર પરથી સફેદ રણનો અદ્ભુત ગોલ્ડન અવર નજારો.',
      hi: 'कच्छ की सबसे ऊँची चोटी—तेज़ हवा के बीच पहाड़ी से सफ़ेद रण का सुनहरा नज़ारा।',
    },
  },
  {
    id: 'mandvi',
    dayNumber: 3,
    plannedDateIso: '2026-12-21',
    lat: 22.8328,
    lon: 69.3526,
    name: {
      en: 'Mandvi Windmill Beach',
      gu: 'માંડવી વિન્ડમિલ બીચ',
      hi: 'मांडवी विंडमिल बीच',
    },
    highlightNote: {
      en: 'Soft coastal haze creates warm orange reflections on wet sand; pleasant for Little Star & grandparents.',
      gu: 'ભીની રેતી પર સુનેરી પ્રતિબિંબ—નાના સિતારા અને વડીલો માટે સાંજે ચાલવા ઉત્તમ દરિયાકિનારો.',
      hi: 'गीली रेत पर सुनहरी परछाईं—नन्हे सितारे और बड़ों के साथ शाम की सैर के लिए सुहावना तट।',
    },
  },
  {
    id: 'koteshwar',
    dayNumber: 2,
    plannedDateIso: '2026-12-20',
    lat: 23.6869,
    lon: 68.5269,
    name: {
      en: 'Koteshwar Coast',
      gu: 'કોટેશ્વર દરિયાકિનારો',
      hi: 'कोटेश्वर समुद्री तट',
    },
    highlightNote: {
      en: 'Westernmost tip of India—sunset drops directly into the Arabian Sea beside the ancient Shiva temple.',
      gu: 'ભારતનો સૌથી પશ્ચિમી છેડો—પ્રાચીન શિવ મંદિર પાસે અરબી સમુદ્રમાં સૂર્યાસ્ત થાય છે.',
      hi: 'भारत का सबसे पश्चिमी छोर—प्राचीन शिव मंदिर के पास अरब सागर में सूर्यास्त दिखता है।',
    },
  },
  {
    id: 'dholavira',
    dayNumber: 5,
    plannedDateIso: '2026-12-23',
    lat: 23.8866,
    lon: 70.2125,
    name: {
      en: 'Dholavira & Road to Heaven',
      gu: 'ધોળાવીરા અને રોડ ટુ હેવન',
      hi: 'धोलावीरा व रोड टू हेवन',
    },
    highlightNote: {
      en: 'Water-flanked causeway mirrors both sunrise and sunset colors across the flooded Rann basin.',
      gu: 'બંને તરફ પાણી વચ્ચેનો રસ્તો સૂર્યોદય અને સૂર્યાસ્તના રંગોને અરીસાની જેમ ઝીલે છે.',
      hi: 'दोनों ओर पानी के बीच बनी सड़क सूर्योदय और सूर्यास्त के रंगों को आईने की तरह दर्शाती है।',
    },
  },
  {
    id: 'bhuj',
    dayNumber: 1,
    plannedDateIso: '2026-12-19',
    lat: 23.242,
    lon: 69.6669,
    name: {
      en: 'Bhuj · Bhujiyo Hill',
      gu: 'ભુજ · ભુજિયો ડુંગર',
      hi: 'भुज · भुजियो हिल',
    },
    highlightNote: {
      en: 'Smritivan & Bhujiyo hilltop overlooks all of Bhuj city during late afternoon golden light.',
      gu: 'સ્મૃતિવન અને ભુજિયા ટેકરી પરથી સાંજના સુનેરા પ્રકાશમાં આખું ભુજ શહેર દેખાય છે.',
      hi: 'स्मृतिवन और भुजियो पहाड़ी से शाम की सुनहरी धूप में पूरा भुज शहर दिखाई देता है।',
    },
  },
  {
    id: 'modhera',
    dayNumber: 6,
    plannedDateIso: '2026-12-24',
    lat: 23.5835,
    lon: 72.133,
    name: {
      en: 'Modhera Sun Temple',
      gu: 'મોઢેરા સૂર્યમંદિર',
      hi: 'मोढेरा सूर्य मंदिर',
    },
    highlightNote: {
      en: 'Carved Suryakund steps glow gold in morning golden hour—ideal before midday highway drive home.',
      gu: 'સવારે સૂર્યકુંડના પગથિયાં સોનેરી ચમકે છે—બપોર પહેલા ઘર તરફ પ્રયાણ માટે શ્રેષ્ઠ સમય.',
      hi: 'सुबह की धूप में सूर्यकुंड की सीढ़ियाँ सुनहरी चमकती हैं—दोपहर की वापसी से पहले उत्तम समय।',
    },
  },
  {
    id: 'ahmedabad',
    dayNumber: 1,
    plannedDateIso: '2026-12-19',
    lat: 23.0225,
    lon: 72.5714,
    name: {
      en: 'Ahmedabad',
      gu: 'અમદાવાદ',
      hi: 'अहमदाबाद',
    },
    highlightNote: {
      en: 'Early pre-dawn rollout around 05:30 AM catches crisp morning light past Viramgam.',
      gu: 'વહેલી સવારે ૦૫:૩૦ વાગ્યે નીકળવાથી વિરમગામ તરફ સુખદ પ્રભાતનો પ્રકાશ મળે છે.',
      hi: 'सुबह 05:30 बजे निकलने पर विरमगाम के पास ताज़ी भोर की रोशनी मिलती है।',
    },
  },
];

export const TRIP_DAY_CALENDAR: Array<{
  dayNumber: number;
  dateIso: string;
  shortLabel: LocalizedText;
  defaultViewpointId: string;
}> = [
  {
    dayNumber: 1,
    dateIso: '2026-12-19',
    shortLabel: { en: 'Dec 19 · Day 1', gu: '૧૯ ડિસે · દિવસ ૧', hi: '19 दिसं · दिन 1' },
    defaultViewpointId: 'bhuj',
  },
  {
    dayNumber: 2,
    dateIso: '2026-12-20',
    shortLabel: { en: 'Dec 20 · Day 2', gu: '૨૦ ડિસે · દિવસ ૨', hi: '20 दिसं · दिन 2' },
    defaultViewpointId: 'koteshwar',
  },
  {
    dayNumber: 3,
    dateIso: '2026-12-21',
    shortLabel: { en: 'Dec 21 · Day 3', gu: '૨૧ ડિસે · દિવસ ૩', hi: '21 दिसं · दिन 3' },
    defaultViewpointId: 'mandvi',
  },
  {
    dayNumber: 4,
    dateIso: '2026-12-22',
    shortLabel: { en: 'Dec 22 · Day 4', gu: '૨૨ ડિસે · દિવસ ૪', hi: '22 दिसं · दिन 4' },
    defaultViewpointId: 'dhordo',
  },
  {
    dayNumber: 5,
    dateIso: '2026-12-23',
    shortLabel: { en: 'Dec 23 · Day 5', gu: '૨૩ ડિસે · દિવસ ૫', hi: '23 दिसं · दिन 5' },
    defaultViewpointId: 'dholavira',
  },
  {
    dayNumber: 6,
    dateIso: '2026-12-24',
    shortLabel: { en: 'Dec 24 · Day 6', gu: '૨૪ ડિસે · દિવસ ૬', hi: '24 दिसं · दिन 6' },
    defaultViewpointId: 'modhera',
  },
];

export interface CelestialReport {
  dateIso: string;
  viewpoint: CelestialViewpoint;
  sunriseMs: number | null;
  morningGoldenEndMs: number | null;
  eveningGoldenStartMs: number | null;
  sunsetMs: number | null;
  civilDuskMs: number | null;
  moonriseMs: number | null;
  moonsetMs: number | null;
  sunriseStr: string;
  morningGoldenWindowStr: string;
  eveningGoldenWindowStr: string;
  sunsetStr: string;
  civilDuskStr: string;
  daylightDurationStr: string;
  moonriseStr: string;
  moonsetStr: string;
  illuminationPct: number;
  lunarAgeDays: number;
  isWaxing: boolean;
  phaseKey:
    | 'new'
    | 'waxing_crescent'
    | 'first_quarter'
    | 'waxing_gibbous'
    | 'full'
    | 'waning_gibbous'
    | 'last_quarter'
    | 'waning_crescent';
  moonPhaseLabel: LocalizedText;
  warmLayerPrepStr: string;
  moonlightVerdict: LocalizedText;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const SYNODIC_MONTH = 29.530588853;

function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function toJulianDay(utcMs: number): number {
  return utcMs / 86400000 + 2440587.5;
}

function getSunPosition(jd: number): {
  raDeg: number;
  decDeg: number;
  eclipticLonDeg: number;
} {
  const d = jd - 2451545.0;
  const g = normalizeDeg(357.5291092 + 0.98560028 * d);
  const q = normalizeDeg(280.4664567 + 0.98564736 * d);
  const gRad = g * DEG_TO_RAD;
  const eclipticLonDeg = normalizeDeg(
    q + 1.914666471 * Math.sin(gRad) + 0.019994643 * Math.sin(2 * gRad),
  );
  const epsDeg = 23.439291 - 0.000000356 * d;
  const lonRad = eclipticLonDeg * DEG_TO_RAD;
  const epsRad = epsDeg * DEG_TO_RAD;

  const raRad = Math.atan2(Math.cos(epsRad) * Math.sin(lonRad), Math.cos(lonRad));
  const decRad = Math.asin(Math.sin(epsRad) * Math.sin(lonRad));
  return {
    raDeg: normalizeDeg(raRad * RAD_TO_DEG),
    decDeg: decRad * RAD_TO_DEG,
    eclipticLonDeg,
  };
}

function getMoonPosition(jd: number): {
  raDeg: number;
  decDeg: number;
  eclipticLonDeg: number;
} {
  const d = jd - 2451545.0;
  const lPrime = normalizeDeg(218.3164477 + 13.17639648 * d);
  const D = normalizeDeg(297.8501921 + 12.19074912 * d);
  const M = normalizeDeg(357.5291092 + 0.98560028 * d);
  const mPrime = normalizeDeg(134.9633964 + 13.06499295 * d);
  const F = normalizeDeg(93.272095 + 13.22935024 * d);

  const dR = D * DEG_TO_RAD;
  const mR = M * DEG_TO_RAD;
  const mpR = mPrime * DEG_TO_RAD;
  const fR = F * DEG_TO_RAD;

  const eclipticLonDeg = normalizeDeg(
    lPrime +
      6.289 * Math.sin(mpR) +
      1.274 * Math.sin(2 * dR - mpR) +
      0.658 * Math.sin(2 * dR) +
      0.214 * Math.sin(2 * mpR) -
      0.186 * Math.sin(mR) -
      0.114 * Math.sin(2 * fR),
  );
  const eclipticLatDeg =
    5.128 * Math.sin(fR) +
    0.281 * Math.sin(mpR + fR) -
    0.278 * Math.sin(fR - mpR) -
    0.173 * Math.sin(2 * dR - fR);

  const epsDeg = 23.439291 - 0.000000356 * d;
  const lonRad = eclipticLonDeg * DEG_TO_RAD;
  const latRad = eclipticLatDeg * DEG_TO_RAD;
  const epsRad = epsDeg * DEG_TO_RAD;

  const sinDec =
    Math.sin(latRad) * Math.cos(epsRad) +
    Math.cos(latRad) * Math.sin(epsRad) * Math.sin(lonRad);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const y = Math.sin(lonRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad);
  const x = Math.cos(lonRad);
  const raRad = Math.atan2(y, x);

  return {
    raDeg: normalizeDeg(raRad * RAD_TO_DEG),
    decDeg: decRad * RAD_TO_DEG,
    eclipticLonDeg,
  };
}

function getGmstDeg(jd: number): number {
  const d = jd - 2451545.0;
  return normalizeDeg(280.46061837 + 360.98564736629 * d);
}

function altitudeDegFromEquatorial(
  utcMs: number,
  latDeg: number,
  lonDeg: number,
  raDeg: number,
  decDeg: number,
): number {
  const jd = toJulianDay(utcMs);
  const lstDeg = normalizeDeg(getGmstDeg(jd) + lonDeg);
  const haRad = normalizeDeg(lstDeg - raDeg) * DEG_TO_RAD;
  const latRad = latDeg * DEG_TO_RAD;
  const decRad = decDeg * DEG_TO_RAD;
  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(haRad);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD_TO_DEG;
}

function sunAltitudeDeg(utcMs: number, latDeg: number, lonDeg: number): number {
  const pos = getSunPosition(toJulianDay(utcMs));
  return altitudeDegFromEquatorial(utcMs, latDeg, lonDeg, pos.raDeg, pos.decDeg);
}

function moonAltitudeDeg(utcMs: number, latDeg: number, lonDeg: number): number {
  const pos = getMoonPosition(toJulianDay(utcMs));
  return altitudeDegFromEquatorial(utcMs, latDeg, lonDeg, pos.raDeg, pos.decDeg);
}

/**
 * Finds UTC millisecond boundaries [startUtcMs, endUtcMs] for a given YYYY-MM-DD in `timeZone`.
 */
function getLocalDayWindowUtcMs(
  dateIso: string,
  timeZone: string,
): { startUtcMs: number; endUtcMs: number } {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  const year = Number(parts?.[1] ?? '2026');
  const month = Number(parts?.[2] ?? '12');
  const day = Number(parts?.[3] ?? '22');

  // Noon UTC on the target calendar day as initial probe
  const noonUtc = Date.UTC(year, month - 1, day, 12, 0, 0);
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date(noonUtc));

    const tzY = Number(fmt.find((p) => p.type === 'year')?.value ?? year);
    const tzM = Number(fmt.find((p) => p.type === 'month')?.value ?? month);
    const tzD = Number(fmt.find((p) => p.type === 'day')?.value ?? day);
    const tzH = Number(fmt.find((p) => p.type === 'hour')?.value ?? '12') % 24;
    const tzMin = Number(fmt.find((p) => p.type === 'minute')?.value ?? '0');
    const tzSec = Number(fmt.find((p) => p.type === 'second')?.value ?? '0');

    const tzAsUtcMs = Date.UTC(tzY, tzM - 1, tzD, tzH, tzMin, tzSec);
    const offsetMs = tzAsUtcMs - noonUtc;
    const startUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMs;
    return { startUtcMs, endUtcMs: startUtcMs + 86400000 };
  } catch {
    // Fallback to IST (+05:30)
    const offsetMs = 5.5 * 3600000;
    const startUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMs;
    return { startUtcMs, endUtcMs: startUtcMs + 86400000 };
  }
}

function findCrossingInWindow(
  startUtcMs: number,
  endUtcMs: number,
  altFn: (utcMs: number) => number,
  targetAltDeg: number,
  direction: 'rising' | 'setting',
): number | null {
  const stepMs = 8 * 60 * 1000;
  let prevT = startUtcMs;
  let prevV = altFn(prevT) - targetAltDeg;

  for (let t = startUtcMs + stepMs; t <= endUtcMs; t += stepMs) {
    const v = altFn(t) - targetAltDeg;
    const crossed =
      direction === 'rising' ? prevV < 0 && v >= 0 : prevV >= 0 && v < 0;
    if (crossed) {
      let lo = prevT;
      let hi = t;
      let loV = prevV;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        const midV = altFn(mid) - targetAltDeg;
        if ((loV < 0 && midV < 0) || (loV >= 0 && midV >= 0)) {
          lo = mid;
          loV = midV;
        } else {
          hi = mid;
        }
      }
      return Math.round((lo + hi) / 2);
    }
    prevT = t;
    prevV = v;
  }
  return null;
}

export function formatUtcTimeInZone(utcMs: number | null, timeZone: string): string {
  if (utcMs === null || !Number.isFinite(utcMs)) return '--:--';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(new Date(utcMs));
  } catch {
    return '--:--';
  }
}

export function getTodayIsoInZone(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone,
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '12';
    const d = parts.find((p) => p.type === 'day')?.value ?? '17';
    return `${y}-${m}-${d}`;
  } catch {
    return '2026-12-17';
  }
}

function classifyLunarPhase(elongationDeg: number): {
  phaseKey: CelestialReport['phaseKey'];
  label: LocalizedText;
  isWaxing: boolean;
} {
  const e = normalizeDeg(elongationDeg);
  const isWaxing = e < 180;

  if (e < 12 || e >= 348) {
    return {
      phaseKey: 'new',
      isWaxing: true,
      label: { en: 'New Moon', gu: 'અમાસ', hi: 'अमावस्या' },
    };
  }
  if (e < 78) {
    return {
      phaseKey: 'waxing_crescent',
      isWaxing: true,
      label: { en: 'Waxing Crescent', gu: 'શુક્લ બીજ–પાંચમ ચંદ્ર', hi: 'बढ़ता अर्धचंद्र' },
    };
  }
  if (e < 102) {
    return {
      phaseKey: 'first_quarter',
      isWaxing: true,
      label: { en: 'First Quarter', gu: 'શુક્લ અષ્ટમી ચંદ્ર', hi: 'शुक्ल अष्टमी चाँद' },
    };
  }
  if (e < 168) {
    return {
      phaseKey: 'waxing_gibbous',
      isWaxing: true,
      label: { en: 'Waxing Gibbous', gu: 'પૂનમ નજીક શુક્લ ચંદ્ર', hi: 'शुक्ल पक्ष चाँद (पूर्ण करीब)' },
    };
  }
  if (e < 192) {
    return {
      phaseKey: 'full',
      isWaxing: false,
      label: { en: 'Full Moon', gu: 'પૂનમ', hi: 'पूर्णिमा' },
    };
  }
  if (e < 258) {
    return {
      phaseKey: 'waning_gibbous',
      isWaxing: false,
      label: { en: 'Waning Gibbous', gu: 'વદ પક્ષ મોટો ચંદ્ર', hi: 'कृष्ण पक्ष चाँद' },
    };
  }
  if (e < 282) {
    return {
      phaseKey: 'last_quarter',
      isWaxing: false,
      label: { en: 'Last Quarter', gu: 'વદ અષ્ટમી ચંદ્ર', hi: 'कृष्ण अष्टमी चाँद' },
    };
  }
  return {
    phaseKey: 'waning_crescent',
    isWaxing: false,
    label: { en: 'Waning Crescent', gu: 'અમાસ નજીક ચંદ્ર', hi: 'घटता अर्धचंद्र' },
  };
}

export function resolveViewpointByStopId(stopId: string): CelestialViewpoint {
  const direct = CELESTIAL_VIEWPOINTS.find((v) => v.id === stopId);
  if (direct) return direct;

  const weatherStop = WEATHER_ROUTE_STOPS.find((s) => s.id === stopId);
  if (weatherStop) {
    return {
      id: weatherStop.id,
      dayNumber: weatherStop.dayNumber,
      plannedDateIso: weatherStop.plannedDateIso,
      lat: weatherStop.lat,
      lon: weatherStop.lon,
      name: weatherStop.name,
      highlightNote: weatherStop.microclimateNote,
    };
  }
  return CELESTIAL_VIEWPOINTS[0];
}

export function buildCelestialReport(
  stopOrViewpointId: string,
  dateIso: string,
  timeZone: string,
): CelestialReport {
  const viewpoint = resolveViewpointByStopId(stopOrViewpointId);
  const { startUtcMs, endUtcMs } = getLocalDayWindowUtcMs(dateIso, timeZone);

  const sunAlt = (utcMs: number) => sunAltitudeDeg(utcMs, viewpoint.lat, viewpoint.lon);
  const moonAlt = (utcMs: number) => moonAltitudeDeg(utcMs, viewpoint.lat, viewpoint.lon);

  const sunriseMs = findCrossingInWindow(startUtcMs, endUtcMs, sunAlt, -0.833, 'rising');
  const morningGoldenEndMs = findCrossingInWindow(startUtcMs, endUtcMs, sunAlt, 6.0, 'rising');
  const eveningGoldenStartMs = findCrossingInWindow(startUtcMs, endUtcMs, sunAlt, 6.0, 'setting');
  const sunsetMs = findCrossingInWindow(startUtcMs, endUtcMs, sunAlt, -0.833, 'setting');
  const civilDuskMs = findCrossingInWindow(startUtcMs, endUtcMs, sunAlt, -6.0, 'setting');

  // Effective lunar horizon threshold (+0.125 deg accounting for parallax & semidiameter)
  const moonriseMs = findCrossingInWindow(startUtcMs, endUtcMs, moonAlt, 0.125, 'rising');
  const moonsetMs = findCrossingInWindow(startUtcMs, endUtcMs, moonAlt, 0.125, 'setting');

  // Sample lunar illumination around local evening (19:30 local time) when families view the moon
  const eveningSampleMs = startUtcMs + 19.5 * 3600000;
  const eveningJd = toJulianDay(eveningSampleMs);
  const sunPos = getSunPosition(eveningJd);
  const moonPos = getMoonPosition(eveningJd);
  const elongationDeg = normalizeDeg(moonPos.eclipticLonDeg - sunPos.eclipticLonDeg);
  const illuminationPct = Math.round(((1 - Math.cos(elongationDeg * DEG_TO_RAD)) / 2) * 100);
  const lunarAgeDays = Number(((elongationDeg / 360) * SYNODIC_MONTH).toFixed(1));
  const phaseInfo = classifyLunarPhase(elongationDeg);

  let daylightDurationStr = '--';
  if (sunriseMs !== null && sunsetMs !== null && sunsetMs > sunriseMs) {
    const mins = Math.round((sunsetMs - sunriseMs) / 60000);
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    daylightDurationStr = `${hrs}h ${String(rem).padStart(2, '0')}m`;
  }

  const sunriseStr = formatUtcTimeInZone(sunriseMs, timeZone);
  const morningGoldenEndStr = formatUtcTimeInZone(morningGoldenEndMs, timeZone);
  const eveningGoldenStartStr = formatUtcTimeInZone(eveningGoldenStartMs, timeZone);
  const sunsetStr = formatUtcTimeInZone(sunsetMs, timeZone);
  const civilDuskStr = formatUtcTimeInZone(civilDuskMs, timeZone);
  const moonriseStr = formatUtcTimeInZone(moonriseMs, timeZone);
  const moonsetStr = formatUtcTimeInZone(moonsetMs, timeZone);

  const warmLayerPrepMs = sunsetMs !== null ? sunsetMs - 30 * 60000 : null;
  const warmLayerPrepStr = formatUtcTimeInZone(warmLayerPrepMs, timeZone);

  let moonlightVerdict: LocalizedText;
  if (illuminationPct >= 80 && moonriseMs !== null && sunsetMs !== null && moonriseMs <= sunsetMs + 45 * 60000) {
    moonlightVerdict = {
      en: `Bright ${illuminationPct}% moon glows over the white salt desert right from sunset—ideal for a calm evening walk with grandparents.`,
      gu: `સૂર્યાસ્તથી જ ${illuminationPct}% ચમકતો ચંદ્ર સફેદ રણ પર પ્રકાશ ફેલાવશે—વડીલો સાથે સાંજની સફર માટે અદ્ભુત!`,
      hi: `सूर्यास्त के साथ ही ${illuminationPct}% चमकीला चाँद सफ़ेद रण पर रोशनी बिखेरेगा—बड़ों के साथ शाम की सैर के लिए शानदार!`,
    };
  } else if (illuminationPct >= 50) {
    moonlightVerdict = {
      en: `${illuminationPct}% lunar glow (${moonriseStr} rise)—clear silver light across open plains; keep toddler jacket ready after dusk.`,
      gu: `${illuminationPct}% ચંદ્રપ્રકાશ (ઉદય ${moonriseStr})—ખુલ્લા મેદાનમાં સરસ ચાંદની; સાંજ પછી બાળક માટે ગરમ જેકેટ રાખો.`,
      hi: `${illuminationPct}% चाँदनी (उदय ${moonriseStr})—खुले मैदान में सुंदर चाँदनी; शाम के बाद बच्चे के लिए गर्म जैकेट तैयार रखें।`,
    };
  } else {
    moonlightVerdict = {
      en: `${illuminationPct}% crescent night—dark skies make stars brilliant over the Rann; keep a pocket torch for walking paths.`,
      gu: `${illuminationPct}% પાતળો ચંદ્ર—અંધારું આકાશ તારા જોવા માટે શ્રેષ્ઠ છે; ચાલવાના રસ્તા માટે નાની ટોર્ચ સાથે રાખો.`,
      hi: `${illuminationPct}% हल्का चाँद—गहरा आसमान तारों को देखने के लिए बेहतरीन है; पैदल रास्ते के लिए छोटी टॉर्च साथ रखें।`,
    };
  }

  return {
    dateIso,
    viewpoint,
    sunriseMs,
    morningGoldenEndMs,
    eveningGoldenStartMs,
    sunsetMs,
    civilDuskMs,
    moonriseMs,
    moonsetMs,
    sunriseStr,
    morningGoldenWindowStr: `${sunriseStr}–${morningGoldenEndStr}`,
    eveningGoldenWindowStr: `${eveningGoldenStartStr}–${sunsetStr}`,
    sunsetStr,
    civilDuskStr,
    daylightDurationStr,
    moonriseStr,
    moonsetStr,
    illuminationPct,
    lunarAgeDays,
    isWaxing: phaseInfo.isWaxing,
    phaseKey: phaseInfo.phaseKey,
    moonPhaseLabel: phaseInfo.label,
    warmLayerPrepStr,
    moonlightVerdict,
  };
}

export function formatTripCalendarDate(dateIso: string, lang: Lang): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!parts) return dateIso;
  const dt = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), 12, 0, 0));
  const locale = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return dateIso;
  }
}

export interface LunarQuickSnapshot {
  dateIso: string;
  illuminationPct: number;
  lunarAgeDays: number;
  isWaxing: boolean;
  phaseKey: CelestialReport['phaseKey'];
  moonPhaseLabel: LocalizedText;
}

export function getLunarPhaseQuick(dateIso: string, timeZone = 'Asia/Kolkata'): LunarQuickSnapshot {
  const { startUtcMs } = getLocalDayWindowUtcMs(dateIso, timeZone);
  const eveningSampleMs = startUtcMs + 19.5 * 3600000;
  const eveningJd = toJulianDay(eveningSampleMs);
  const sunPos = getSunPosition(eveningJd);
  const moonPos = getMoonPosition(eveningJd);
  const elongationDeg = normalizeDeg(moonPos.eclipticLonDeg - sunPos.eclipticLonDeg);
  const illuminationPct = Math.round(((1 - Math.cos(elongationDeg * DEG_TO_RAD)) / 2) * 100);
  const lunarAgeDays = Number(((elongationDeg / 360) * SYNODIC_MONTH).toFixed(1));
  const phaseInfo = classifyLunarPhase(elongationDeg);

  return {
    dateIso,
    illuminationPct,
    lunarAgeDays,
    isWaxing: phaseInfo.isWaxing,
    phaseKey: phaseInfo.phaseKey,
    moonPhaseLabel: phaseInfo.label,
  };
}

export interface TripNightLunarInfo extends LunarQuickSnapshot {
  dayNumber: number;
  shortLabel: LocalizedText;
  nightPlace: LocalizedText;
  defaultViewpointId: string;
  sunsetStr: string;
  moonriseStr: string;
}

export function buildAllTripNightsLunar(timeZone = 'Asia/Kolkata'): TripNightLunarInfo[] {
  return TRIP_DAY_CALENDAR.map((day) => {
    const vp = resolveViewpointByStopId(day.defaultViewpointId);
    const report = buildCelestialReport(day.defaultViewpointId, day.dateIso, timeZone);
    return {
      dayNumber: day.dayNumber,
      dateIso: day.dateIso,
      shortLabel: day.shortLabel,
      nightPlace: vp.name,
      defaultViewpointId: day.defaultViewpointId,
      illuminationPct: report.illuminationPct,
      lunarAgeDays: report.lunarAgeDays,
      isWaxing: report.isWaxing,
      phaseKey: report.phaseKey,
      moonPhaseLabel: report.moonPhaseLabel,
      sunsetStr: report.sunsetStr,
      moonriseStr: report.moonriseStr,
    };
  });
}

