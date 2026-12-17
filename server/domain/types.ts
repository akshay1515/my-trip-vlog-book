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

export interface TripMemoriesStore {
  gallery: StoredGalleryItem[];
  customStops: StoredCustomStop[];
  crossedStops: Record<string, { crossedAt: string }>;
  tripConfig: StoredTripConfig;
  reviews: StoredReviewItem[];
  driverByStop: Record<string, 'me' | 'fil'>;
  checkedIds: Record<string, boolean>;
  customItems: StoredChecklistItem[];
  dayNotes: Record<number, string>;
  syncRevision: number;
  updatedAt: string;
}
