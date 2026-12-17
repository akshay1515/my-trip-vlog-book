import { useRef } from 'react';
import { useGalleryAndReviews } from '../application/hooks/useGalleryAndReviews';
import { useItinerarySchedule } from '../application/hooks/useItinerarySchedule';
import { useJourneyLifecycle } from '../application/hooks/useJourneyLifecycle';
import { usePackingAndNotes } from '../application/hooks/usePackingAndNotes';
import { useTripSyncController } from '../application/hooks/useTripSyncController';
import type { ServerMemoriesPayload } from '../infrastructure/api/tripSyncGateway';

export type {
  AddCustomStopInput,
  UploadGalleryFilesInput,
  AddTripReviewInput,
  SyncStatus,
} from '../application/tripStorageTypes';

/**
 * Application facade composing modular domain/application hooks for itinerary,
 * packing/notes, journey weather lifecycle, gallery/reviews, and live sync.
 */
export function useTripStorage() {
  const snapshotHandlerRef = useRef<(payload: ServerMemoriesPayload) => void>(() => {});

  const { memoriesLoaded, syncStatus, lastSyncedAt, refreshFromServer, syncController } =
    useTripSyncController((payload) => {
      snapshotHandlerRef.current(payload);
    });

  const packing = usePackingAndNotes(syncController);
  const itinerary = useItinerarySchedule(syncController);
  const galleryReviews = useGalleryAndReviews(syncController);
  const journey = useJourneyLifecycle({
    tripConfig: itinerary.tripConfig,
    tripConfigRef: itinerary.tripConfigRef,
    updateTripConfig: itinerary.updateTripConfig,
    tripDays: itinerary.tripDays,
    setCrossedStops: itinerary.setCrossedStops,
    memoriesLoaded,
    sync: syncController,
  });

  snapshotHandlerRef.current = (payload) => {
    itinerary.hydrateItinerarySchedule(payload);
    packing.hydratePackingAndNotes(payload);
    galleryReviews.hydrateGalleryAndReviews(payload);
  };

  return {
    lang: packing.lang,
    setLang: packing.setLang,
    toggleLang: packing.toggleLang,
    tripDays: itinerary.tripDays,
    hiddenStopsByDay: itinerary.hiddenStopsByDay,
    tripConfig: itinerary.tripConfig,
    activeVehicle: itinerary.activeVehicle,
    toddlerRoutine: itinerary.toddlerRoutine,
    updateToddlerRoutine: itinerary.updateToddlerRoutine,
    resetToddlerRoutine: itinerary.resetToddlerRoutine,
    customBreaks: itinerary.customBreaks,
    addCustomBreak: itinerary.addCustomBreak,
    removeCustomBreak: itinerary.removeCustomBreak,
    customActivities: itinerary.customActivities,
    addCustomActivity: itinerary.addCustomActivity,
    removeCustomActivity: itinerary.removeCustomActivity,
    setVehicleProfile: itinerary.setVehicleProfile,
    resetVehicleProfile: itinerary.resetVehicleProfile,
    updateDayOverride: itinerary.updateDayOverride,
    updateStopOverride: itinerary.updateStopOverride,
    toggleHideStop: itinerary.toggleHideStop,
    moveStopOrder: itinerary.moveStopOrder,
    resetDaySchedule: itinerary.resetDaySchedule,
    journeyStatus: itinerary.tripConfig.journeyStatus,
    weatherLog: journey.weatherLog,
    startJourney: journey.startJourney,
    captureWeatherSnapshot: journey.captureWeatherSnapshot,
    setJourneyFinished: journey.setJourneyFinished,
    updateJourneySummary: journey.updateJourneySummary,
    reviews: galleryReviews.reviews,
    addTripReview: galleryReviews.addTripReview,
    deleteTripReview: galleryReviews.deleteTripReview,
    driverByStop: packing.driverByStop,
    toggleDriverForStop: packing.toggleDriverForStop,
    resetDrivers: packing.resetDrivers,
    checkedIds: packing.checkedIds,
    toggleChecked: packing.toggleChecked,
    clearAllChecked: packing.clearAllChecked,
    customItems: packing.customItems,
    addCustomItem: packing.addCustomItem,
    removeCustomItem: packing.removeCustomItem,
    dayNotes: packing.dayNotes,
    updateDayNote: packing.updateDayNote,
    crossedStops: itinerary.crossedStops,
    toggleStopCrossed: journey.toggleStopCrossed,
    customStops: itinerary.customStops,
    addCustomStop: itinerary.addCustomStop,
    removeCustomStop: itinerary.removeCustomStop,
    galleryItems: galleryReviews.galleryItems,
    memoriesLoaded,
    syncStatus,
    lastSyncedAt,
    refreshFromServer,
    uploadGalleryFiles: galleryReviews.uploadGalleryFiles,
    updateGalleryItem: galleryReviews.updateGalleryItem,
    deleteGalleryItem: galleryReviews.deleteGalleryItem,
  };
}
