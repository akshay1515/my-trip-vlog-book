export type StopKind =
  | 'departure'
  | 'break'
  | 'sightseeing'
  | 'temple'
  | 'cng'
  | 'stay'
  | 'arrival';

export interface StoredGalleryItem {
  id: string;
  filename: string;
  url: string;
  mediaType: 'photo' | 'video';
  mimeType: string;
  sizeBytes: number;
  dayNumber: number;
  stopId: string;
  caption: string;
  createdAt: string;
}

export interface StoredCustomStop {
  id: string;
  dayNumber: number;
  time: string;
  durationLabel: { en: string; gu: string };
  title: { en: string; gu: string };
  subtitle: { en: string; gu: string };
  description: { en: string; gu: string };
  kind: StopKind;
  distanceFromPrevKm: number;
  toddlerTip: { en: string; gu: string };
  mapsQuery: string;
  mapCoord: { x: number; y: number };
  isCustom: true;
  addedAt: string;
}

export interface StoredVehicleProfile {
  id: string;
  name: string;
  fuelType: 'cng_petrol' | 'petrol' | 'diesel' | 'ev';
  seats: number;
  bootLiters: number;
  cngMileage: number;
  liquidMileage: number;
  usableCngKg: number;
  tankCapacity: number;
  defaultCngSharePct: number;
  luggageNote: string;
  isCustom?: boolean;
}

export interface StoredToddlerRoutine {
  enabled: boolean;
  morningMilkTime: string;
  lunchTime: string;
  napStartTime: string;
  napDurationMin: number;
  eveningSnackTime: string;
  dinnerTime: string;
}

export interface StoredChecklistItem {
  id: string;
  category: 'toddler' | 'car_cng' | 'elders' | 'clothes_temple';
  label: { en: string; gu: string; hi?: string };
  note?: { en: string; gu: string; hi?: string };
  isCustom?: boolean;
}

export interface StoredWeatherLogSnapshot {
  id: string;
  recordedAt: string;
  trigger: 'journey_start' | 'stop_crossed' | 'auto_interval' | 'manual' | 'journey_end';
  dayNumber?: number;
  stopId?: string;
  provider?: 'openweather' | 'openmeteo';
  readings: Record<
    string,
    {
      stopId: string;
      stopName: string;
      tempCelsius: number;
      apparentCelsius: number;
      weatherCode: number;
      humidity?: number;
      windSpeed?: number;
    }
  >;
}

export interface StoredTripConfig {
  vehicle?: StoredVehicleProfile;
  dayOverrides: Record<
    number,
    {
      dateShort?: string;
      title?: string;
      stayBase?: string;
      stayStatus?: 'confirmed' | 'book' | 'home';
      totalKm?: number;
    }
  >;
  stopOverrides: Record<
    string,
    {
      time?: string;
      title?: string;
      subtitle?: string;
      durationLabel?: string;
      kind?: StopKind;
    }
  >;
  hiddenStopIds: string[];
  stopOrderByDay: Record<number, string[]>;
  journeyStatus: {
    isStarted?: boolean;
    startedAt?: string;
    isFinished: boolean;
    finishedAt?: string;
    overallRating?: number;
    actualKm?: number;
    actualFuelSpend?: number;
    favoriteHighlight?: string;
    closingNote?: string;
  };
  weatherLog?: StoredWeatherLogSnapshot[];
  toddlerRoutine?: StoredToddlerRoutine;
  customBreaks?: Array<{
    id: string;
    label: string;
    minutes: number;
    category: 'break' | 'halt';
  }>;
  customActivities?: Array<{
    id: string;
    mode: 'tea_break' | 'halt' | 'in_car';
    title: string;
    durationMinutes: number;
    description: string;
    bestForDay: string;
    createdAt: string;
  }>;
  driverShift?: {
    activeDriver: 'me' | 'fil';
    shiftStartedAt?: string;
    lastBreakAt?: string;
    logs: Array<{
      id: string;
      driver: 'me' | 'fil';
      startedAt: string;
      endedAt: string;
      durationMinutes: number;
      stopLabel?: string;
      note?: string;
    }>;
  };
  cngRefill?: {
    lastRefilledAt?: string;
    lastStationName?: string;
    crossedCountAtFill?: number;
    manualRemainingKm?: number;
  };
  liveStatus?: {
    mode: 'cruising' | 'break' | 'darshan' | 'settled';
    dayNumber?: number;
    stopId?: string;
    stopTitle?: string;
    note?: string;
    updatedAt: string;
    updatedBy?: string;
  };
  elderComfort?: {
    currentNudge?: {
      id: string;
      kind: 'tea_rest' | 'washroom' | 'water_stretch' | 'slow_down' | 'all_good';
      senderRole: 'nana_nani' | 'dada_dadi' | 'fil' | 'mil' | 'elders';
      senderLabel?: string;
      note?: string;
      dayNumber?: number;
      stopId?: string;
      stopTitle?: string;
      status: 'active' | 'acknowledged' | 'resolved';
      createdAt: string;
      acknowledgedAt?: string;
      acknowledgedBy?: string;
      driverReply?: string;
      etaMinutes?: number;
      resolvedAt?: string;
    };
    recentNudges: Array<{
      id: string;
      kind: 'tea_rest' | 'washroom' | 'water_stretch' | 'slow_down' | 'all_good';
      senderRole: 'nana_nani' | 'dada_dadi' | 'fil' | 'mil' | 'elders';
      senderLabel?: string;
      note?: string;
      dayNumber?: number;
      stopId?: string;
      stopTitle?: string;
      status: 'active' | 'acknowledged' | 'resolved';
      createdAt: string;
      acknowledgedAt?: string;
      acknowledgedBy?: string;
      driverReply?: string;
      etaMinutes?: number;
      resolvedAt?: string;
    }>;
  };
  paceSettings?: {
    departureShiftByDay: Record<number, number>;
    sunsetAlertThresholdMin: number;
  };
  cachedDayBriefs?: Record<
    number,
    {
      dayNumber: number;
      cachedAt: string;
      totalStops: number;
      totalKm: number;
      stayBase: string;
      sunsetTargetTime: string;
      sunsetLocation: string;
      cngAdvisory: string;
      signalRisk: 'good' | 'patchy' | 'dead_zone';
      offlineNote?: string;
      stopsDigest: Array<{
        id: string;
        time: string;
        title: string;
        mapsQuery: string;
        hasCng?: boolean;
      }>;
    }
  >;
  tastedDishIds?: string[];
  dailyHighlights?: Record<number, string>;
  preflightChecks?: Record<string, boolean>;
}

export interface StoredReviewItem {
  id: string;
  category: 'place' | 'road' | 'food' | 'stay' | 'family';
  title: string;
  content: string;
  rating: number;
  author: string;
  verdict: 'must_do' | 'worth_it' | 'skip';
  dayNumber?: number;
  stopId?: string;
  createdAt: string;
}

export type ExpenseCategory = 'cng' | 'petrol' | 'toll' | 'food' | 'stay' | 'tickets' | 'other';
export type ExpensePayer = 'me' | 'wife' | 'fil' | 'mil' | 'shared';

export interface StoredExpenseItem {
  id: string;
  category: ExpenseCategory;
  amount: number;
  title: string;
  dayNumber: number;
  paidBy: ExpensePayer;
  stopLabel?: string;
  cngKg?: number;
  odometerKm?: number;
  createdAt: string;
}

export interface TripMemoriesStore {
  gallery: StoredGalleryItem[];
  customStops: StoredCustomStop[];
  crossedStops: Record<string, { crossedAt: string }>;
  tripConfig: StoredTripConfig;
  reviews: StoredReviewItem[];
  expenses: StoredExpenseItem[];
  driverByStop: Record<string, 'me' | 'fil'>;
  checkedIds: Record<string, boolean>;
  customItems: StoredChecklistItem[];
  dayNotes: Record<number, string>;
  syncRevision: number;
  updatedAt: string;
}
