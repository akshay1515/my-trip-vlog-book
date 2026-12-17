import type { SyncRevisionResult } from '../infrastructure/api/tripSyncGateway';
import type {
  ReviewCategory,
  ReviewVerdict,
  StopKind,
  ToddlerRoutineConfig,
  TripConfig,
} from '../types/trip';
import { DEFAULT_TODDLER_ROUTINE } from '../utils/toddlerRoutineSync';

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
} as const;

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
};

export interface AddCustomStopInput {
  dayNumber: number;
  title: string;
  time?: string;
  kind?: StopKind;
  note?: string;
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

export type SyncStatus = 'synced' | 'syncing' | 'offline';

export interface SyncController {
  runSync: <T extends SyncRevisionResult | void>(task: () => Promise<T>) => Promise<T | null>;
  bumpRevision: (updatedAt?: string) => void;
  setSyncStatus: (status: SyncStatus) => void;
}
