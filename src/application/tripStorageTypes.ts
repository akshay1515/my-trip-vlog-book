import type { SyncRevisionResult } from '../infrastructure/api/tripSyncGateway';
import type {
  ExpenseCategory,
  ExpensePayer,
  ReviewCategory,
  ReviewVerdict,
  StopKind,
  ToddlerRoutineConfig,
  TripConfig,
} from '../types/trip';
import { DEFAULT_TODDLER_ROUTINE } from '../utils/toddlerRoutineSync';

export const TRAVEL_TRIPS_REGISTRY_KEY = 'travel_trips_registry_v1';
export const TRAVEL_ACTIVE_TRIP_ID_KEY = 'travel_active_trip_id_v1';
export const UPCOMING_POSTS_LOCAL_KEY = 'travel_upcoming_posts_local_v1';
export const UPCOMING_RSVPS_LOCAL_KEY = 'travel_upcoming_rsvps_local_v1';

export const TRIP_STORAGE_KEYS = {
  lang: 'kutch_yatra_lang_v1',
  drivers: 'kutch_yatra_drivers_v4',
  checked: 'kutch_yatra_checked_v1',
  customItems: 'kutch_yatra_custom_items_v1',
  notes: 'kutch_yatra_notes_v1',
  crossedStops: 'kutch_yatra_crossed_stops_v1',
  customStops: 'kutch_yatra_custom_stops_v1',
  tripConfig: 'kutch_yatra_trip_config_v1',
  reviews: 'kutch_yatra_reviews_v1',
  expenses: 'kutch_yatra_expenses_v1',
  gallery: 'kutch_yatra_gallery_v1',
} as const;

export function getTripStorageKeys(tripId: string | null | undefined) {
  if (!tripId || tripId === 'kutch-yatra-2026') {
    return TRIP_STORAGE_KEYS;
  }
  const safe = tripId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    lang: TRIP_STORAGE_KEYS.lang,
    drivers: `travel_${safe}_drivers_v1`,
    checked: `travel_${safe}_checked_v1`,
    customItems: `travel_${safe}_custom_items_v1`,
    notes: `travel_${safe}_notes_v1`,
    crossedStops: `travel_${safe}_crossed_stops_v1`,
    customStops: `travel_${safe}_custom_stops_v1`,
    tripConfig: `travel_${safe}_trip_config_v1`,
    reviews: `travel_${safe}_reviews_v1`,
    expenses: `travel_${safe}_expenses_v1`,
    gallery: `travel_${safe}_gallery_v1`,
  } as const;
}

export const EMPTY_TRIP_CONFIG: TripConfig = {
  dayOverrides: {},
  stopOverrides: {},
  hiddenStopIds: [],
  stopOrderByDay: {},
  journeyStatus: { isStarted: false, isFinished: false },
  weatherLog: [],
  toddlerRoutine: DEFAULT_TODDLER_ROUTINE as ToddlerRoutineConfig,
  customBreaks: [],
  customActivities: [],
  tastedDishIds: [],
  dailyHighlights: {},
  preflightChecks: {},
};

export interface AddCustomStopInput {
  dayNumber: number;
  title: string;
  time?: string;
  kind?: StopKind;
  note?: string;
  mapsQuery?: string;
  markCrossed?: boolean;
}

export interface UploadGalleryFilesInput {
  files: File[];
  dayNumber: number;
  stopId: string;
  caption?: string;
  onProgress?: (completed: number, total: number) => void;
}

export interface AddTripReviewInput {
  category: ReviewCategory;
  title: string;
  content: string;
  rating: number;
  author: string;
  verdict: ReviewVerdict;
  dayNumber?: number;
  stopId?: string;
}

export interface AddTripExpenseInput {
  category: ExpenseCategory;
  amount: number;
  title: string;
  dayNumber: number;
  paidBy: ExpensePayer;
  stopLabel?: string;
  cngKg?: number;
  odometerKm?: number;
}

export type SyncStatus = 'synced' | 'syncing' | 'offline';

export interface SyncController {
  activeTripId: string | null;
  storageScopeKey: string;
  runSync: (task: () => Promise<unknown>) => Promise<void>;
  bumpRevision: (updatedAt?: string) => void;
  setSyncStatus: (status: SyncStatus) => void;
  reportSyncError?: (err: unknown) => void;
  clearSyncError?: () => void;
}
