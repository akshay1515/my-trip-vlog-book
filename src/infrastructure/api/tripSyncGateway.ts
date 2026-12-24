import type {
  ChecklistItem,
  CrossedStopRecord,
  CustomTripStop,
  DriverId,
  ExpenseCategory,
  ExpensePayer,
  GalleryMediaItem,
  ReviewCategory,
  ReviewVerdict,
  StopKind,
  TripConfig,
  TripExpenseItem,
  TripReviewItem,
} from '../../types/trip';
import { requestJson } from './httpClient';

export interface SyncRevisionResult {
  syncRevision?: number;
  updatedAt?: string;
}

export interface ServerMemoriesPayload extends SyncRevisionResult {
  gallery?: GalleryMediaItem[];
  customStops?: CustomTripStop[];
  crossedStops?: Record<string, CrossedStopRecord>;
  tripConfig?: Partial<TripConfig>;
  reviews?: TripReviewItem[];
  expenses?: TripExpenseItem[];
  driverByStop?: Record<string, DriverId>;
  checkedIds?: Record<string, boolean>;
  customItems?: ChecklistItem[];
  dayNotes?: Record<number, string>;
}

export interface CreateCustomStopRequest {
  dayNumber: number;
  title: string;
  time: string;
  kind: StopKind;
  note: string;
  mapsQuery: string;
  mapCoord: { x: number; y: number };
  markCrossed: boolean;
}

export interface CreateReviewRequest {
  category: ReviewCategory;
  title: string;
  content: string;
  rating: number;
  author: string;
  verdict: ReviewVerdict;
  dayNumber?: number;
  stopId?: string;
}

export interface CreateExpenseRequest {
  category: ExpenseCategory;
  amount: number;
  title: string;
  dayNumber: number;
  paidBy: ExpensePayer;
  stopLabel?: string;
  cngKg?: number;
  odometerKm?: number;
}

function putJsonSync(url: string, body: unknown): Promise<SyncRevisionResult> {
  return requestJson<SyncRevisionResult>(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** Consolidated API gateway for trip state sync, gallery media, custom stops, and reviews. */
export const tripSyncGateway = {
  fetchMemories: () => requestJson<ServerMemoriesPayload>('/api/memories', { cache: 'no-store' }),

  fetchSyncVersion: () =>
    requestJson<SyncRevisionResult>('/api/sync-version', { cache: 'no-store' }),

  saveTripConfig: (config: TripConfig) => putJsonSync('/api/trip-config', config),

  saveDrivers: (driverByStop: Record<string, DriverId>) =>
    putJsonSync('/api/trip-sync/drivers', { driverByStop }),

  saveChecklist: (checkedIds: Record<string, boolean>, customItems: ChecklistItem[]) =>
    putJsonSync('/api/trip-sync/checklist', { checkedIds, customItems }),

  saveDayNotes: (dayNotes: Record<number, string>) =>
    putJsonSync('/api/trip-sync/notes', { dayNotes }),

  toggleStopCrossed: (stopId: string, crossed: boolean) =>
    putJsonSync(`/api/trip-progress/crossed/${encodeURIComponent(stopId)}`, { crossed }),

  createCustomStop: (payload: CreateCustomStopRequest) =>
    requestJson<{ stop: CustomTripStop; crossedRecord: CrossedStopRecord | null }>(
      '/api/trip-progress/custom-stops',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      'Could not add custom place to timeline.',
    ),

  deleteCustomStop: (stopId: string) =>
    requestJson<{ ok: boolean; id: string }>(
      `/api/trip-progress/custom-stops/${encodeURIComponent(stopId)}`,
      { method: 'DELETE' },
    ),

  createReview: (payload: CreateReviewRequest) =>
    requestJson<TripReviewItem>(
      '/api/trip-reviews',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      'Could not save review or tip.',
    ),

  deleteReview: (id: string) =>
    requestJson<{ ok: boolean; id: string }>(`/api/trip-reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createExpense: (payload: CreateExpenseRequest) =>
    requestJson<TripExpenseItem>(
      '/api/trip-expenses',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      'Could not log expense.',
    ),

  deleteExpense: (id: string) =>
    requestJson<{ ok: boolean; id: string }>(`/api/trip-expenses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  uploadGalleryMedia: (
    file: File,
    mimeType: string,
    meta: { dayNumber: number; stopId: string; caption: string },
  ) =>
    requestJson<GalleryMediaItem>(
      '/api/gallery/upload',
      {
        method: 'POST',
        headers: {
          'Content-Type': mimeType,
          'X-Gallery-Meta': encodeURIComponent(JSON.stringify(meta)),
        },
        body: file,
      },
      `Failed to upload ${file.name}`,
    ),

  updateGalleryMedia: (
    id: string,
    updates: { caption?: string; dayNumber?: number; stopId?: string },
  ) =>
    requestJson<GalleryMediaItem>(
      `/api/gallery/items/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      },
      'Could not update photo/video details.',
    ),

  deleteGalleryMedia: (id: string) =>
    requestJson<{ ok: boolean; id: string }>(
      `/api/gallery/items/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'Could not delete media item.',
    ),
};
