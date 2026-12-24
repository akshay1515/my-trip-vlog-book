import type {
  LocalizedText,
  StopKind,
  TripDay,
  TripMeta,
  TripPresetKind,
  TripStop,
} from '../types/trip';

export const KUTCH_TRIP_ID = 'kutch-yatra-2026';

export const KUTCH_DEFAULT_META: TripMeta = {
  id: KUTCH_TRIP_ID,
  title: 'Kutch Yatra — 6-Day Family Road Trip',
  destination: 'Kutch, Gujarat',
  origin: 'Ahmedabad',
  startDate: '2026-12-19',
  endDate: '2026-12-24',
  status: 'completed',
  preset: 'kutch',
  crewSummary: '5-Member Family Crew',
  vehicleSummary: 'Maruti Fronx CNG',
  notesSummary: 'Flagship 6-day Rann, Mandvi & Dholavira winter loop.',
  updatedAt: '2026-12-24T18:00:00.000Z',
};

export interface TripTemplateOption {
  preset: TripPresetKind;
  label: string;
  tagline: string;
  defaultDays: number;
  suggestedDestination: string;
  suggestedOrigin: string;
}

export const TRIP_TEMPLATE_OPTIONS: TripTemplateOption[] = [
  {
    preset: 'blank',
    label: 'Custom Trip (Blank)',
    tagline: 'Build day-by-day stops from scratch for any destination.',
    defaultDays: 3,
    suggestedDestination: '',
    suggestedOrigin: '',
  },
  {
    preset: 'weekend',
    label: 'Weekend Getaway',
    tagline: '3-day short escape with departure, scenic sights & relaxed return.',
    defaultDays: 3,
    suggestedDestination: 'Udaipur, Rajasthan',
    suggestedOrigin: 'Ahmedabad',
  },
  {
    preset: 'hills',
    label: 'Mountain & Hills Loop',
    tagline: '5-day scenic mountain itinerary with sunrise viewpoints & stays.',
    defaultDays: 5,
    suggestedDestination: 'Manali & Solang Valley',
    suggestedOrigin: 'Chandigarh',
  },
  {
    preset: 'coastal',
    label: 'Coastal Highway',
    tagline: '4-day beach, lighthouse & local seafood coastal road trip.',
    defaultDays: 4,
    suggestedDestination: 'South Goa',
    suggestedOrigin: 'Pune',
  },
];

function makeText(text: string): LocalizedText {
  return { en: text, gu: text, hi: text };
}

export function formatDayDatesFromStart(
  startDateIso: string | undefined,
  dayNumber: number,
): { dateShort: LocalizedText; dateFull: LocalizedText } {
  if (startDateIso && /^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) {
    const parsed = new Date(`${startDateIso}T09:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      const target = new Date(parsed);
      target.setDate(parsed.getDate() + (dayNumber - 1));
      const shortStr = target.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      });
      const fullStr = target.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      return {
        dateShort: makeText(`Day ${dayNumber} · ${shortStr}`),
        dateFull: makeText(`Day ${dayNumber} · ${fullStr}`),
      };
    }
  }
  return {
    dateShort: makeText(`Day ${dayNumber}`),
    dateFull: makeText(`Day ${dayNumber}`),
  };
}

function buildGenericStop(params: {
  dayNumber: number;
  suffix: string;
  time: string;
  durationLabel: string;
  title: string;
  subtitle: string;
  description: string;
  kind: StopKind;
  distanceFromPrevKm: number;
  mapsQuery: string;
  mapCoord: { x: number; y: number };
  tip: string;
}): TripStop {
  return {
    id: `d${params.dayNumber}-${params.suffix}`,
    time: params.time,
    durationLabel: makeText(params.durationLabel),
    title: makeText(params.title),
    subtitle: makeText(params.subtitle),
    description: makeText(params.description),
    kind: params.kind,
    distanceFromPrevKm: params.distanceFromPrevKm,
    defaultDriver: 'me',
    toddlerTip: makeText(params.tip),
    elderTip: makeText(params.tip),
    mapsQuery: params.mapsQuery,
    mapCoord: params.mapCoord,
  };
}

export function createBlankTripDay(
  dayNumber: number,
  startDateIso: string,
  destination: string,
  origin?: string,
  totalDays?: number,
): TripDay {
  const cleanDest = destination.trim() || 'Destination';
  const cleanOrigin = origin?.trim() || 'Home Base';
  const { dateShort, dateFull } = formatDayDatesFromStart(startDateIso, dayNumber);
  const isFirst = dayNumber === 1;
  const isLast = totalDays !== undefined && dayNumber === totalDays && totalDays > 1;

  const baseX = Math.min(720, 120 + (dayNumber - 1) * 90);
  const baseY = 180 + ((dayNumber % 2 === 0 ? -1 : 1) * 45);

  const stops: TripStop[] = [];

  if (isFirst) {
    stops.push(
      buildGenericStop({
        dayNumber,
        suffix: 'depart',
        time: '07:30 AM',
        durationLabel: 'Departure',
        title: `Depart ${cleanOrigin}`,
        subtitle: `Start road journey toward ${cleanDest}`,
        description: `Morning start from ${cleanOrigin}. Check luggage, hydration, and offline maps before hitting the highway.`,
        kind: 'departure',
        distanceFromPrevKm: 0,
        mapsQuery: cleanOrigin,
        mapCoord: { x: 110, y: 210 },
        tip: 'Pack water bottles, snacks, and first-aid pouch within easy reach.',
      }),
      buildGenericStop({
        dayNumber,
        suffix: 'break',
        time: '10:30 AM',
        durationLabel: '35 min break',
        title: 'En-route Tea & Breakfast Halt',
        subtitle: `Clean highway stop along ${cleanOrigin} – ${cleanDest}`,
        description: 'Stretch break, hot tea/coffee, and washroom check.',
        kind: 'break',
        distanceFromPrevKm: 110,
        mapsQuery: `${cleanOrigin} to ${cleanDest} highway`,
        mapCoord: { x: 230, y: 170 },
        tip: 'Take a 15-minute stretch break so everyone stays fresh.',
      }),
      buildGenericStop({
        dayNumber,
        suffix: 'checkin',
        time: '02:30 PM',
        durationLabel: 'Stay & Explore',
        title: `Arrive & Check-in at ${cleanDest}`,
        subtitle: 'Freshen up and explore the local highlight',
        description: `Reach ${cleanDest}, settle into the stay, and take a relaxed evening walk.`,
        kind: 'stay',
        distanceFromPrevKm: 140,
        mapsQuery: cleanDest,
        mapCoord: { x: 350, y: 215 },
        tip: 'Confirm check-in details and parking spot at arrival.',
      }),
    );
  } else if (isLast) {
    stops.push(
      buildGenericStop({
        dayNumber,
        suffix: 'morning',
        time: '08:30 AM',
        durationLabel: '1 hr',
        title: `${cleanDest} Morning Walk & Checkout`,
        subtitle: 'Final local coffee, souvenirs, and luggage pack-up',
        description: `Leisurely breakfast at ${cleanDest} before beginning the return leg to ${cleanOrigin}.`,
        kind: 'sightseeing',
        distanceFromPrevKm: 0,
        mapsQuery: cleanDest,
        mapCoord: { x: Math.min(720, baseX - 40), y: baseY - 25 },
        tip: 'Double-check room chargers, documents, and medicines before checkout.',
      }),
      buildGenericStop({
        dayNumber,
        suffix: 'home',
        time: '05:30 PM',
        durationLabel: 'Arrival',
        title: `Return Home to ${cleanOrigin}`,
        subtitle: 'Trip complete & unload memories',
        description: `Safe arrival back at ${cleanOrigin}. Log final expenses and trip highlights.`,
        kind: 'arrival',
        distanceFromPrevKm: 240,
        mapsQuery: cleanOrigin,
        mapCoord: { x: Math.min(750, baseX + 50), y: baseY + 20 },
        tip: 'Record final odometer reading and fuel receipts.',
      }),
    );
  } else {
    stops.push(
      buildGenericStop({
        dayNumber,
        suffix: 'sight1',
        time: '09:00 AM',
        durationLabel: '2 hrs',
        title: `Day ${dayNumber} Morning Highlight — ${cleanDest}`,
        subtitle: 'Main sightseeing or scenic experience',
        description: `Explore top attraction around ${cleanDest}. Add specific places using "+ Add Stop".`,
        kind: 'sightseeing',
        distanceFromPrevKm: 25,
        mapsQuery: cleanDest,
        mapCoord: { x: baseX, y: baseY },
        tip: 'Arrive early before midday crowds and peak sun.',
      }),
      buildGenericStop({
        dayNumber,
        suffix: 'sunset',
        time: '05:15 PM',
        durationLabel: '1.5 hrs',
        title: `Evening Viewpoint & Dinner — ${cleanDest}`,
        subtitle: 'Sunset vista & relaxed local dinner',
        description: `Catch golden hour around ${cleanDest} and unwind with dinner.`,
        kind: 'stay',
        distanceFromPrevKm: 30,
        mapsQuery: `${cleanDest} viewpoint`,
        mapCoord: { x: Math.min(750, baseX + 65), y: baseY + 35 },
        tip: 'Reach viewpoint 30 mins before sunset for parking and calm seating.',
      }),
    );
  }

  const totalKm = stops.reduce((acc, s) => acc + (s.distanceFromPrevKm || 0), 0);

  return {
    dayNumber,
    dateShort,
    dateFull,
    title: makeText(
      isFirst
        ? `${cleanOrigin} → ${cleanDest}`
        : isLast
          ? `${cleanDest} → ${cleanOrigin}`
          : `Explore ${cleanDest} (Day ${dayNumber})`,
    ),
    tagline: makeText(
      isFirst
        ? 'Highway cruise, tea stops & arrival settle-in'
        : isLast
          ? 'Morning wrap-up & comfortable drive home'
          : 'Customizable local sights, breaks & golden hour',
    ),
    routeSummary: makeText(
      isFirst
        ? `${cleanOrigin} → ${cleanDest}`
        : isLast
          ? `${cleanDest} → ${cleanOrigin}`
          : `${cleanDest} Local Loop`,
    ),
    totalKm: totalKm || 60,
    pureDriveHours: Number(Math.max(1, (totalKm || 60) / 52).toFixed(1)),
    totalBreakMinutes: 60,
    focusLabel: makeText(isFirst ? 'Arrival Day' : isLast ? 'Return Leg' : 'Sightseeing & Pace'),
    stayBase: makeText(isLast ? cleanOrigin : cleanDest),
    stayStatus: isLast ? 'home' : 'book',
    cngStatus: 'reliable',
    cngBannerText: makeText(`Check fuel/EV stations along ${cleanDest} before heading to remote viewpoints.`),
    heroImage: '',
    heroCaption: makeText(`${cleanDest} · Day ${dayNumber}`),
    highlightNote: makeText(`Edit day times, add your favorite stops, and save offline briefs before leaving.`),
    stops,
  };
}

export function createStarterTripDays(options: {
  origin: string;
  destination: string;
  startDate: string;
  dayCount: number;
  preset: TripPresetKind;
}): TripDay[] {
  const count = Math.max(1, Math.min(14, Math.round(options.dayCount || 3)));
  const days: TripDay[] = [];
  for (let d = 1; d <= count; d += 1) {
    days.push(
      createBlankTripDay(d, options.startDate, options.destination, options.origin, count),
    );
  }
  return days;
}

export function computeEndDateFromStart(startDateIso: string, dayCount: number): string {
  if (!startDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) return '';
  const parsed = new Date(`${startDateIso}T09:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  const end = new Date(parsed);
  end.setDate(parsed.getDate() + Math.max(0, dayCount - 1));
  return end.toISOString().slice(0, 10);
}
