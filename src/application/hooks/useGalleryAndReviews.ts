import { useCallback, useState } from 'react';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
} from '../../infrastructure/api/tripSyncGateway';
import { usePersistedState } from '../../infrastructure/storage/usePersistedState';
import type { GalleryMediaItem, TripReviewItem } from '../../types/trip';
import {
  TRIP_STORAGE_KEYS,
  type AddTripReviewInput,
  type SyncController,
  type UploadGalleryFilesInput,
} from '../tripStorageTypes';

/**
 * Manages trip reviews/tips and gallery photo/video uploads, edits, and deletions.
 */
export function useGalleryAndReviews(sync: SyncController) {
  const [reviews, setReviews] = usePersistedState<TripReviewItem[]>(
    TRIP_STORAGE_KEYS.reviews,
    [],
  );
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([]);
  const { bumpRevision } = sync;

  const addTripReview = useCallback(
    async (input: AddTripReviewInput): Promise<TripReviewItem> => {
      const created = await tripSyncGateway.createReview(input);
      setReviews((prev) => [created, ...prev]);
      bumpRevision();
      return created;
    },
    [bumpRevision, setReviews],
  );

  const deleteTripReview = useCallback(
    async (id: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      await tripSyncGateway.deleteReview(id).catch(() => {
        // Optimistically removed
      });
    },
    [setReviews],
  );

  const uploadGalleryFiles = useCallback(
    async ({
      files,
      dayNumber,
      stopId,
      caption = '',
      onProgress,
    }: UploadGalleryFilesInput) => {
      const uploaded: GalleryMediaItem[] = [];
      let completed = 0;

      for (const file of files) {
        const mimeType =
          file.type || (file.name.toLowerCase().endsWith('.mov') ? 'video/quicktime' : '');
        const item = await tripSyncGateway.uploadGalleryMedia(file, mimeType, {
          dayNumber,
          stopId,
          caption,
        });
        uploaded.push(item);
        completed += 1;
        setGalleryItems((prev) => [item, ...prev]);
        onProgress?.(completed, files.length);
      }

      bumpRevision();
      return uploaded;
    },
    [bumpRevision],
  );

  const updateGalleryItem = useCallback(
    async (
      id: string,
      updates: { caption?: string; dayNumber?: number; stopId?: string },
    ): Promise<GalleryMediaItem> => {
      const updated = await tripSyncGateway.updateGalleryMedia(id, updates);
      setGalleryItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return updated;
    },
    [],
  );

  const deleteGalleryItem = useCallback(async (id: string) => {
    await tripSyncGateway.deleteGalleryMedia(id);
    setGalleryItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const hydrateGalleryAndReviews = useCallback(
    (data: ServerMemoriesPayload) => {
      if (Array.isArray(data.gallery)) {
        setGalleryItems(data.gallery);
      }
      if (Array.isArray(data.reviews)) {
        setReviews(data.reviews);
      }
    },
    [setReviews],
  );

  return {
    reviews,
    addTripReview,
    deleteTripReview,
    galleryItems,
    uploadGalleryFiles,
    updateGalleryItem,
    deleteGalleryItem,
    hydrateGalleryAndReviews,
  };
}
