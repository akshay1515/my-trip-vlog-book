import { useCallback, useMemo, useRef } from 'react';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
} from '../../infrastructure/api/tripSyncGateway';
import {
  compressImageToDataUrl,
  tripFirestoreRepo,
} from '../../infrastructure/firebase/tripFirestoreRepository';
import { usePersistedState } from '../../infrastructure/storage/usePersistedState';
import type { GalleryMediaItem, TripReviewItem } from '../../types/trip';
import {
  getTripStorageKeys,
  type AddTripReviewInput,
  type SyncController,
  type UploadGalleryFilesInput,
} from '../tripStorageTypes';

/**
 * Manages trip reviews/tips and gallery photo/video uploads, edits, and deletions
 * across Firestore (when signed in) and durable localStorage/server fallback.
 */
export function useGalleryAndReviews(sync: SyncController) {
  const keys = useMemo(() => getTripStorageKeys(sync.storageScopeKey), [sync.storageScopeKey]);
  const [reviews, setReviews] = usePersistedState<TripReviewItem[]>(
    keys.reviews,
    [],
  );
  const [galleryItems, setGalleryItems] = usePersistedState<GalleryMediaItem[]>(
    keys.gallery,
    [],
  );
  const galleryItemsRef = useRef<GalleryMediaItem[]>([]);
  galleryItemsRef.current = galleryItems;

  const { activeTripId, bumpRevision, setSyncStatus } = sync;

  const addTripReview = useCallback(
    async (input: AddTripReviewInput): Promise<TripReviewItem> => {
      const localDraft: TripReviewItem = {
        id: crypto.randomUUID(),
        category: input.category,
        title: input.title.trim(),
        content: input.content.trim(),
        rating: Math.max(1, Math.min(5, Math.round(input.rating || 5))),
        author: input.author.trim() || 'Family Crew',
        verdict: input.verdict,
        ...(input.dayNumber ? { dayNumber: input.dayNumber } : {}),
        ...(input.stopId ? { stopId: input.stopId } : {}),
        createdAt: new Date().toISOString(),
      };

      if (activeTripId) {
        await tripFirestoreRepo.createReview(activeTripId, localDraft);
        setReviews((prev) => [localDraft, ...prev.filter((r) => r.id !== localDraft.id)]);
        bumpRevision();
        return localDraft;
      }

      setReviews((prev) => [localDraft, ...prev.filter((r) => r.id !== localDraft.id)]);
      try {
        const created = await tripSyncGateway.createReview(input);
        setReviews((prev) => [
          created,
          ...prev.filter((r) => r.id !== localDraft.id && r.id !== created.id),
        ]);
        bumpRevision();
        return created;
      } catch {
        setSyncStatus('offline');
        return localDraft;
      }
    },
    [activeTripId, bumpRevision, setReviews, setSyncStatus],
  );

  const deleteTripReview = useCallback(
    async (id: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      if (activeTripId) {
        await tripFirestoreRepo.deleteReview(activeTripId, id).catch(() => {});
        return;
      }
      await tripSyncGateway.deleteReview(id).catch(() => {
        // Optimistically removed
      });
    },
    [activeTripId, setReviews],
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
        let item: GalleryMediaItem;

        if (activeTripId) {
          item = await tripFirestoreRepo.uploadGalleryMedia(activeTripId, file, mimeType, {
            dayNumber,
            stopId,
            caption,
          });
        } else {
          try {
            item = await tripSyncGateway.uploadGalleryMedia(file, mimeType, {
              dayNumber,
              stopId,
              caption,
            });
          } catch (uploadErr) {
            const isVideo = mimeType.startsWith('video/');
            if (isVideo) {
              throw uploadErr;
            }
            const dataUrl = await compressImageToDataUrl(file, 960);
            item = {
              id: crypto.randomUUID(),
              filename: file.name || `photo-${Date.now()}.jpg`,
              url: dataUrl,
              mediaType: 'photo',
              mimeType: 'image/jpeg',
              sizeBytes: file.size,
              dayNumber,
              stopId,
              caption: caption.trim().slice(0, 280),
              createdAt: new Date().toISOString(),
            };
            setSyncStatus('offline');
          }
        }

        uploaded.push(item);
        completed += 1;
        setGalleryItems((prev) => [item, ...prev.filter((existing) => existing.id !== item.id)]);
        onProgress?.(completed, files.length);
      }

      if (activeTripId) {
        bumpRevision();
      }
      return uploaded;
    },
    [activeTripId, bumpRevision, setGalleryItems, setSyncStatus],
  );

  const updateGalleryItem = useCallback(
    async (
      id: string,
      updates: { caption?: string; dayNumber?: number; stopId?: string },
    ): Promise<GalleryMediaItem> => {
      if (activeTripId) {
        await tripFirestoreRepo.updateGalleryMedia(activeTripId, id, updates);
        let updatedItem: GalleryMediaItem | null = null;
        setGalleryItems((prev) =>
          prev.map((item) => {
            if (item.id === id) {
              updatedItem = { ...item, ...updates };
              return updatedItem;
            }
            return item;
          }),
        );
        return (
          updatedItem ??
          (galleryItemsRef.current.find((i) => i.id === id) as GalleryMediaItem)
        );
      }

      let optimisticItem: GalleryMediaItem | null = null;
      setGalleryItems((prev) =>
        prev.map((item) => {
          if (item.id === id) {
            optimisticItem = { ...item, ...updates };
            return optimisticItem;
          }
          return item;
        }),
      );
      try {
        const updated = await tripSyncGateway.updateGalleryMedia(id, updates);
        setGalleryItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      } catch {
        setSyncStatus('offline');
        return (
          optimisticItem ??
          (galleryItemsRef.current.find((i) => i.id === id) as GalleryMediaItem)
        );
      }
    },
    [activeTripId, setGalleryItems, setSyncStatus],
  );

  const deleteGalleryItem = useCallback(
    async (id: string) => {
      const target = galleryItemsRef.current.find((item) => item.id === id);
      setGalleryItems((prev) => prev.filter((item) => item.id !== id));
      if (activeTripId && target) {
        await tripFirestoreRepo.deleteGalleryMedia(activeTripId, target);
        return;
      }
      await tripSyncGateway.deleteGalleryMedia(id).catch(() => {});
    },
    [activeTripId, setGalleryItems],
  );

  const hydrateGalleryAndReviews = useCallback(
    (data: ServerMemoriesPayload, isAuthoritativeCloud = false) => {
      if (Array.isArray(data.gallery)) {
        setGalleryItems((prev) => {
          if (isAuthoritativeCloud || data.gallery!.length > 0 || prev.length === 0) {
            return data.gallery!;
          }
          return prev;
        });
      }
      if (Array.isArray(data.reviews)) {
        setReviews((prev) => {
          if (isAuthoritativeCloud || data.reviews!.length > 0 || prev.length === 0) {
            return data.reviews!;
          }
          return prev;
        });
      }
    },
    [setGalleryItems, setReviews],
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
