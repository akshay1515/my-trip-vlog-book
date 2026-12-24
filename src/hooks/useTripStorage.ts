import { useRef } from 'react';
import { useExpenses } from '../application/hooks/useExpenses';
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
  AddTripExpenseInput,
  SyncStatus,
} from '../application/tripStorageTypes';

/**
 * Application facade composing modular domain/application hooks for itinerary,
 * packing/notes, journey weather lifecycle, gallery/reviews, and live sync.
 */
export function useTripStorage() {
  const snapshotHandlerRef = useRef<
    (payload: ServerMemoriesPayload, isAuthoritativeCloud: boolean) => void
  >(() => {});

  const {
    memoriesLoaded,
    syncStatus,
    syncError,
    clearSyncError,
    lastSyncedAt,
    refreshFromServer,
    syncController,
  } = useTripSyncController((payload, isAuthoritativeCloud) => {
    snapshotHandlerRef.current(payload, isAuthoritativeCloud);
  });

  const packing = usePackingAndNotes(syncController);
  const itinerary = useItinerarySchedule(syncController);
  const galleryReviews = useGalleryAndReviews(syncController);
  const expenseTracker = useExpenses(syncController);
  const journey = useJourneyLifecycle({
    tripConfig: itinerary.tripConfig,
    tripConfigRef: itinerary.tripConfigRef,
    updateTripConfig: itinerary.updateTripConfig,
    tripDays: itinerary.tripDays,
    crossedStopsRef: itinerary.crossedStopsRef,
    setCrossedStops: itinerary.setCrossedStops,
    memoriesLoaded,
    sync: syncController,
  });

  snapshotHandlerRef.current = (payload, isAuthoritativeCloud) => {
    itinerary.hydrateItinerarySchedule(payload, isAuthoritativeCloud);
    packing.hydratePackingAndNotes(payload, isAuthoritativeCloud);
    galleryReviews.hydrateGalleryAndReviews(payload, isAuthoritativeCloud);
    expenseTracker.hydrateExpenses(payload, isAuthoritativeCloud);
  };

  const buildTripBackupJson = () =>
    JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        driverByStop: packing.driverByStop,
        checkedIds: packing.checkedIds,
        customItems: packing.customItems,
        dayNotes: packing.dayNotes,
        crossedStops: itinerary.crossedStops,
        customStops: itinerary.customStops,
        tripConfig: itinerary.tripConfig,
        reviews: galleryReviews.reviews,
        expenses: expenseTracker.expenses,
        gallery: galleryReviews.galleryItems,
      },
      null,
      2,
    );

  const restoreTripBackupJson = (rawJson: string) => {
    const parsed = JSON.parse(rawJson) as ServerMemoriesPayload;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid backup file format.');
    }
    itinerary.hydrateItinerarySchedule(parsed, true);
    packing.hydratePackingAndNotes(parsed, true);
    galleryReviews.hydrateGalleryAndReviews(parsed, true);
    expenseTracker.hydrateExpenses(parsed, true);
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
    hideStops: itinerary.hideStops,
    restoreHiddenStops: itinerary.restoreHiddenStops,
    moveStopOrder: itinerary.moveStopOrder,
    resetDaySchedule: itinerary.resetDaySchedule,
    addTripDay: itinerary.addTripDay,
    removeTripDay: itinerary.removeTripDay,
    journeyStatus: itinerary.tripConfig.journeyStatus,
    driverShift: journey.driverShift,
    startDriverShift: journey.startDriverShift,
    swapAndLogDriverShift: journey.swapAndLogDriverShift,
    logDriverBreakReset: journey.logDriverBreakReset,
    clearDriverShiftLogs: journey.clearDriverShiftLogs,
    cngRefill: itinerary.tripConfig.cngRefill,
    markCngRefilled: journey.markCngRefilled,
    setManualCngRangeKm: journey.setManualCngRangeKm,
    liveStatus: journey.liveStatus,
    updateLivePulse: journey.updateLivePulse,
    elderComfort: journey.elderComfort,
    sendElderComfortNudge: journey.sendElderComfortNudge,
    respondToElderNudge: journey.respondToElderNudge,
    clearElderNudge: journey.clearElderNudge,
    paceSettings: journey.paceSettings,
    cachedDayBriefs: journey.cachedDayBriefs,
    setDayDepartureShift: journey.setDayDepartureShift,
    setSunsetAlertThreshold: journey.setSunsetAlertThreshold,
    cacheDayBrief: journey.cacheDayBrief,
    cacheAllDayBriefs: journey.cacheAllDayBriefs,
    updateCachedBriefNote: journey.updateCachedBriefNote,
    tastedDishIds: itinerary.tastedDishIds,
    toggleDishTasted: itinerary.toggleDishTasted,
    resetTastedDishes: itinerary.resetTastedDishes,
    seedTastedDishesIfEmpty: itinerary.seedTastedDishesIfEmpty,
    dailyHighlights: itinerary.dailyHighlights,
    updateDailyHighlight: itinerary.updateDailyHighlight,
    preflightChecks: itinerary.preflightChecks,
    togglePreflightCheck: itinerary.togglePreflightCheck,
    resetPreflightChecks: itinerary.resetPreflightChecks,
    weatherLog: journey.weatherLog,
    startJourney: journey.startJourney,
    captureWeatherSnapshot: journey.captureWeatherSnapshot,
    setJourneyFinished: journey.setJourneyFinished,
    endTripEarly: journey.endTripEarly,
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
    syncError,
    clearSyncError,
    lastSyncedAt,
    refreshFromServer,
    buildTripBackupJson,
    restoreTripBackupJson,
    uploadGalleryFiles: galleryReviews.uploadGalleryFiles,
    updateGalleryItem: galleryReviews.updateGalleryItem,
    deleteGalleryItem: galleryReviews.deleteGalleryItem,
    expenses: expenseTracker.expenses,
    expenseSummary: expenseTracker.expenseSummary,
    addExpense: expenseTracker.addExpense,
    deleteExpense: expenseTracker.deleteExpense,
  };
}
