import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookHeart,
  CalendarDays,
  Check,
  ChevronsDownUp,
  ChevronsUpDown,
  Cloud,
  CloudOff,
  CloudSun,
  Compass,
  Copy,
  Download,
  HeartHandshake,
  HeartPulse,
  ListChecks,
  LogIn,
  MapPin,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { UI_COPY, t, tr } from './data/tripData';
import { buildWhatsAppMasterSummary } from './domain/communication/whatsappTripSummary';
import { useTripStorage } from './hooks/useTripStorage';
import { useFuelCalculator } from './hooks/useFuelCalculator';
import { useLiveGps } from './hooks/useLiveGps';
import { useFirebaseAuth } from './context/FirebaseContext';
import { CreateTripModal } from './components/CreateTripModal';
import { TripBookChaptersShelf } from './components/TripBookChaptersShelf';
import { TripWorkspaceBar } from './components/TripWorkspaceBar';
import { UpcomingTripsSection } from './components/UpcomingTripsSection';
import { partitionTripsForBook } from './utils/tripChapters';
import { DriveCollapsiblePanel } from './components/DriveCollapsiblePanel';
import { ElderComfortPanel } from './components/ElderComfortPanel';
import { LiveTripCockpit } from './components/LiveTripCockpit';
import { KutchCompanionPanel } from './components/KutchCompanionPanel';
import { EndTripEarlyModal } from './components/EndTripEarlyModal';
import { QuickExpenseModal } from './components/QuickExpenseModal';
import { FamilyMemoryBookSection } from './components/FamilyMemoryBookSection';
import { CloudSyncModal } from './components/CloudSyncModal';
import { ToddlerStoryVideoSection } from './components/ToddlerStoryVideoSection';
import { InteractiveRouteMap } from './components/InteractiveRouteMap';
import { RouteWeatherWidget } from './components/RouteWeatherWidget';
import { DayItinerarySection } from './components/DayItinerarySection';
import { TripGallerySection } from './components/TripGallerySection';
import { CrewAndCarSection } from './components/CrewAndCarSection';
import { KutchiCuisineSection } from './components/KutchiCuisineSection';
import { RoadTripHelpersSection, type HelperTab } from './components/RoadTripHelpersSection';
import { PackingChecklistSection } from './components/PackingChecklistSection';
import { FuelCalculatorWidget } from './components/FuelCalculatorWidget';
import { FamilyCheckInWidget } from './components/FamilyCheckInWidget';
import { JourneyReviewsSection } from './components/JourneyReviewsSection';
import type { RouteWeatherResponse } from './data/weatherStopsData';
import { ParallaxJourneyChapters } from './components/ParallaxJourneyChapters';
import { GrandparentsView } from './components/GrandparentsView';
import { LanguageDropdown } from './components/LanguageDropdown';
import { ThemeToggle } from './components/ThemeToggle';
import { AppLogo } from './components/AppLogo';
import { InAppNavigationModal } from './components/InAppNavigationModal';
import { HeroParallaxSection } from './components/HeroParallaxSection';
import { MedicalEmergencySection } from './components/MedicalEmergencySection';
import { PaceAndOfflineBriefCard } from './components/PaceAndOfflineBriefCard';
import { OfflineMapModal, ShareGrandparentsModal } from './components/ShareModals';
import { useTheme } from './hooks/useTheme';
import {
  downloadGrandparentsOfflineHtml,
  getShareableGrandparentsUrl,
} from './utils/shareUrl';
import {
  ParallaxBackdrop,
  ScrollProgressRibbon,
  SmoothScrollProvider,
} from './components/ParallaxLayer';
import type { InAppNavTarget } from './types/navigation';
import type { ExpenseCategory } from './types/trip';
import { getElderNudgeTitle } from './utils/elderComfortHelpers';
import { analyzeDayToddlerSync } from './utils/toddlerRoutineSync';

type WorkspaceTab = 'drive' | 'plan' | 'upcoming' | 'memories';
type ViewMode = WorkspaceTab | 'grandparents';
type DrivePanelKey =
  | 'elder_comfort'
  | 'medical'
  | 'companion'
  | 'itinerary'
  | 'route'
  | 'weather'
  | 'helpers';

const DRIVE_PANELS_STORAGE_KEY = 'kutch_yatra_drive_panels_v1';
const DEFAULT_DRIVE_PANELS: Record<DrivePanelKey, boolean> = {
  elder_comfort: false,
  medical: false,
  companion: false,
  itinerary: false,
  route: false,
  weather: false,
  helpers: false,
};

function loadInitialDrivePanels(): Record<DrivePanelKey, boolean> {
  if (typeof window === 'undefined') return DEFAULT_DRIVE_PANELS;
  try {
    const raw = window.localStorage.getItem(DRIVE_PANELS_STORAGE_KEY);
    if (!raw) return DEFAULT_DRIVE_PANELS;
    const parsed = JSON.parse(raw) as Partial<Record<DrivePanelKey, boolean>>;
    return {
      elder_comfort: Boolean(parsed.elder_comfort),
      medical: Boolean(parsed.medical),
      companion: Boolean(parsed.companion),
      itinerary: Boolean(parsed.itinerary),
      route: Boolean(parsed.route),
      weather: Boolean(parsed.weather),
      helpers: Boolean(parsed.helpers),
    };
  } catch {
    return DEFAULT_DRIVE_PANELS;
  }
}

function sectionIdToDrivePanel(sectionId?: string): DrivePanelKey | null {
  if (!sectionId) return null;
  if (sectionId === 'elder-comfort') return 'elder_comfort';
  if (sectionId === 'medical' || sectionId === 'medical-emergency') return 'medical';
  if (sectionId === 'companion') return 'companion';
  if (sectionId === 'itinerary') return 'itinerary';
  if (sectionId === 'route') return 'route';
  if (sectionId === 'weather') return 'weather';
  if (sectionId === 'helpers' || sectionId === 'fuel-calculator') return 'helpers';
  return null;
}

function readInitialView(): ViewMode {
  if (typeof window === 'undefined') return 'drive';
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  if (
    window.location.pathname === '/grandparents' ||
    params.get('view') === 'grandparents' ||
    hash === '#grandparents'
  ) {
    return 'grandparents';
  }
  if (
    window.location.pathname === '/gallery' ||
    hash === '#gallery' ||
    hash === '#memory-book' ||
    hash === '#reviews' ||
    hash === '#story'
  ) {
    return 'memories';
  }
  if (
    window.location.pathname === '/upcoming' ||
    hash === '#upcoming' ||
    hash === '#upcoming-board'
  ) {
    return 'upcoming';
  }
  if (
    hash === '#chapters' ||
    hash === '#pace-sunset' ||
    hash === '#checklist' ||
    hash === '#crew' ||
    hash === '#cuisine'
  ) {
    return 'plan';
  }
  return 'drive';
}

export default function App() {
  const {
    user,
    availableTrips,
    activeTripMeta,
    isKutchTrip,
    switchTrip,
    createTripWorkspace,
    updateTripMeta,
    deleteTripWorkspace,
    upcomingPosts,
    myUpcomingRsvps,
    createUpcomingPost,
    deleteUpcomingPost,
    rsvpToUpcomingPost,
    authError,
    signingIn,
    handleSignIn,
  } = useFirebaseAuth();
  const {
    lang,
    setLang,
    tripDays,
    hiddenStopsByDay,
    activeVehicle,
    toddlerRoutine,
    updateToddlerRoutine,
    resetToddlerRoutine,
    customBreaks,
    addCustomBreak,
    removeCustomBreak,
    customActivities,
    addCustomActivity,
    removeCustomActivity,
    setVehicleProfile,
    resetVehicleProfile,
    updateDayOverride,
    updateStopOverride,
    toggleHideStop,
    restoreHiddenStops,
    moveStopOrder,
    resetDaySchedule,
    journeyStatus,
    driverShift,
    startDriverShift,
    swapAndLogDriverShift,
    logDriverBreakReset,
    clearDriverShiftLogs,
    cngRefill,
    markCngRefilled,
    liveStatus,
    updateLivePulse,
    elderComfort,
    sendElderComfortNudge,
    respondToElderNudge,
    clearElderNudge,
    paceSettings,
    cachedDayBriefs,
    setDayDepartureShift,
    setSunsetAlertThreshold,
    cacheDayBrief,
    cacheAllDayBriefs,
    updateCachedBriefNote,
    tastedDishIds,
    toggleDishTasted,
    resetTastedDishes,
    seedTastedDishesIfEmpty,
    dailyHighlights,
    updateDailyHighlight,
    preflightChecks,
    togglePreflightCheck,
    resetPreflightChecks,
    weatherLog,
    startJourney,
    captureWeatherSnapshot,
    setJourneyFinished,
    endTripEarly,
    updateJourneySummary,
    reviews,
    addTripReview,
    deleteTripReview,
    driverByStop,
    toggleDriverForStop,
    resetDrivers,
    checkedIds,
    toggleChecked,
    clearAllChecked,
    customItems,
    addCustomItem,
    removeCustomItem,
    dayNotes,
    updateDayNote,
    crossedStops,
    toggleStopCrossed,
    addCustomStop,
    removeCustomStop,
    addTripDay,
    removeTripDay,
    galleryItems,
    syncStatus,
    lastSyncedAt,
    syncError,
    clearSyncError,
    refreshFromServer,
    buildTripBackupJson,
    restoreTripBackupJson,
    uploadGalleryFiles,
    updateGalleryItem,
    deleteGalleryItem,
    expenses,
    expenseSummary,
    addExpense,
    deleteExpense,
  } = useTripStorage();

  const {
    state: fuelState,
    calc: fuelCalc,
    updateField: updateFuelField,
    applyCityPreset: applyFuelCityPreset,
    resetDefaults: resetFuelDefaults,
    buildSummaryText: buildFuelSummaryText,
  } = useFuelCalculator(activeVehicle);

  const { gps: liveGps, toggleTracking: toggleLiveGps } = useLiveGps();
  const { theme, toggleTheme } = useTheme();
  const [viewMode, setViewMode] = useState<ViewMode>(readInitialView);
  const [selectedDay, setSelectedDay] = useState(1);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedGrandparentsLink, setCopiedGrandparentsLink] = useState(false);
  const [shareGrandparentsModalOpen, setShareGrandparentsModalOpen] = useState(false);
  const [offlineMapModalOpen, setOfflineMapModalOpen] = useState(false);
  const [cloudSyncModalOpen, setCloudSyncModalOpen] = useState(false);
  const [endTripModalOpen, setEndTripModalOpen] = useState(false);
  const [tripModalState, setTripModalState] = useState<{ open: boolean; mode: 'create' | 'edit' }>({
    open: false,
    mode: 'create',
  });
  const [draftUpcomingFromActive, setDraftUpcomingFromActive] = useState(false);
  const [cloudBannerDismissed, setCloudBannerDismissed] = useState(false);
  const [fuelWidgetOpen, setFuelWidgetOpen] = useState(false);
  const [checkInWidgetOpen, setCheckInWidgetOpen] = useState(false);
  const [liveWeatherPayload, setLiveWeatherPayload] = useState<RouteWeatherResponse | null>(null);
  const [requestedHelperTab, setRequestedHelperTab] = useState<{
    tab: HelperTab;
    nonce: number;
  } | null>(null);
  const [galleryUploadTarget, setGalleryUploadTarget] = useState<{
    dayNumber: number;
    stopId: string;
    nonce: number;
  } | null>(null);
  const [activeLightboxItemId, setActiveLightboxItemId] = useState<string | null>(null);
  const [inAppNavTarget, setInAppNavTarget] = useState<InAppNavTarget | null>(null);
  const [quickExpenseState, setQuickExpenseState] = useState<{
    isOpen: boolean;
    category: ExpenseCategory;
  }>({ isOpen: false, category: 'cng' });
  const [drivePanels, setDrivePanels] = useState<Record<DrivePanelKey, boolean>>(
    loadInitialDrivePanels,
  );

  const safeSelectedDay = tripDays.some((d) => d.dayNumber === selectedDay)
    ? selectedDay
    : tripDays[0]?.dayNumber ?? 1;

  useEffect(() => {
    if (!tripDays.some((d) => d.dayNumber === selectedDay)) {
      setSelectedDay(tripDays[0]?.dayNumber ?? 1);
    }
  }, [tripDays, selectedDay]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRIVE_PANELS_STORAGE_KEY, JSON.stringify(drivePanels));
    } catch {
      // Ignore storage failures in private windows
    }
  }, [drivePanels]);

  const toggleDrivePanel = useCallback((panel: DrivePanelKey) => {
    setDrivePanels((prev) => ({ ...prev, [panel]: !prev[panel] }));
  }, []);

  const expandDrivePanelAndScroll = useCallback((panel: DrivePanelKey, scrollTargetId?: string) => {
    setDrivePanels((prev) => (prev[panel] ? prev : { ...prev, [panel]: true }));
    window.setTimeout(() => {
      const el =
        (scrollTargetId ? document.getElementById(scrollTargetId) : null) ??
        document.getElementById(`drive-panel-${panel}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 110);
  }, []);

  const areAnyDrivePanelsOpen = Object.values(drivePanels).some(Boolean);
  const toggleAllDrivePanels = useCallback(() => {
    const nextOpen = !Object.values(drivePanels).some(Boolean);
    setDrivePanels({
      elder_comfort: nextOpen,
      medical: nextOpen,
      companion: nextOpen,
      itinerary: nextOpen,
      route: nextOpen,
      weather: nextOpen,
      helpers: nextOpen,
    });
  }, [drivePanels]);

  const openQuickExpense = useCallback((defaultCategory: ExpenseCategory = 'cng') => {
    setQuickExpenseState({ isOpen: true, category: defaultCategory });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setViewMode(readInitialView());
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShareGrandparentsModalOpen(false);
        setOfflineMapModalOpen(false);
        setCloudSyncModalOpen(false);
        setEndTripModalOpen(false);
        setQuickExpenseState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navigateToWorkspace = useCallback(
    (tab: WorkspaceTab, sectionId?: string) => {
      const tabChanged = viewMode !== tab || window.location.pathname !== '/';
      setViewMode(tab);

      let nextUrl = '/';
      if (sectionId) {
        nextUrl = `/#${sectionId}`;
      } else if (tab === 'memories') {
        nextUrl = '/gallery';
      } else if (tab === 'upcoming') {
        nextUrl = '/#upcoming';
      } else if (tab === 'plan') {
        nextUrl = '/#chapters';
      }

      if (tabChanged || window.location.href !== `${window.location.origin}${nextUrl}`) {
        window.history.pushState({ viewMode: tab }, '', nextUrl);
      }

      if (!sectionId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const panelKey = tab === 'drive' ? sectionIdToDrivePanel(sectionId) : null;
      if (panelKey) {
        setDrivePanels((prev) => (prev[panelKey] ? prev : { ...prev, [panelKey]: true }));
      }

      window.setTimeout(() => {
        const el =
          document.getElementById(sectionId) ??
          (panelKey ? document.getElementById(`drive-panel-${panelKey}`) : null);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, tabChanged || panelKey ? 130 : 0);
    },
    [viewMode],
  );

  const navigateToGrandparents = useCallback(() => {
    setViewMode('grandparents');
    window.history.pushState({ viewMode: 'grandparents' }, '', '/?view=grandparents');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToItinerary = useCallback(
    (dayNumber: number) => {
      setSelectedDay(dayNumber);
      navigateToWorkspace('drive', 'itinerary');
    },
    [navigateToWorkspace],
  );

  const handleJumpToStop = useCallback(
    (dayNumber: number, stopId: string) => {
      const tabChanged = viewMode !== 'drive';
      setSelectedDay(dayNumber);
      setViewMode('drive');
      setDrivePanels((prev) => (prev.itinerary ? prev : { ...prev, itinerary: true }));
      if (tabChanged || window.location.pathname !== '/') {
        window.history.pushState({ viewMode: 'drive' }, '', '/#itinerary');
      }
      window.setTimeout(() => {
        const stopEl =
          document.getElementById(`stop-${stopId}`) ??
          document.getElementById('itinerary') ??
          document.getElementById('drive-panel-itinerary');
        if (stopEl) {
          stopEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 140);
    },
    [viewMode],
  );

  const handleQuickAddMedia = useCallback(
    (dayNumber: number, stopId: string) => {
      setGalleryUploadTarget({ dayNumber, stopId, nonce: Date.now() });
      navigateToWorkspace('memories', 'gallery');
    },
    [navigateToWorkspace],
  );

  const handleOpenGalleryMedia = useCallback(
    (itemId: string) => {
      setActiveLightboxItemId(itemId);
      navigateToWorkspace('memories', 'gallery');
    },
    [navigateToWorkspace],
  );

  const handleOpenHelperTab = useCallback(
    (tab: HelperTab) => {
      setRequestedHelperTab({ tab, nonce: Date.now() });
      navigateToWorkspace('drive', tab === 'calculator' ? 'fuel-calculator' : 'helpers');
    },
    [navigateToWorkspace],
  );

  const handleOpenFullFuelCalculator = useCallback(() => {
    handleOpenHelperTab('calculator');
  }, [handleOpenHelperTab]);

  const handleMarkJourneyFinishedAndReview = useCallback(() => {
    if (!journeyStatus.isFinished) {
      setJourneyFinished(true);
    }
    navigateToWorkspace('memories', 'reviews');
  }, [journeyStatus.isFinished, setJourneyFinished, navigateToWorkspace]);

  const handleNavigateInApp = useCallback((target: InAppNavTarget) => {
    setInAppNavTarget({ ...target, nonce: target.nonce ?? Date.now() });
  }, []);

  const handleCopySummary = async () => {
    const summary = buildWhatsAppMasterSummary(lang, tripDays, crossedStops, activeTripMeta);
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2600);
    } catch {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2600);
    }
  };

  const handleCopyGrandparentsLink = async () => {
    const url = getShareableGrandparentsUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedGrandparentsLink(true);
      window.setTimeout(() => setCopiedGrandparentsLink(false), 2600);
    } catch {
      setCopiedGrandparentsLink(true);
      window.setTimeout(() => setCopiedGrandparentsLink(false), 2600);
    }
  };

  const handleDownloadGrandparentsHtml = () => {
    downloadGrandparentsOfflineHtml({
      lang,
      tripDays,
      crossedStops,
      driverByStop,
      dayNotes,
      activeVehicle,
      toddlerRoutine,
      tripMeta: activeTripMeta,
    });
  };

  if (viewMode === 'grandparents') {
    return (
      <GrandparentsView
        lang={lang}
        onSelectLang={setLang}
        theme={theme}
        onToggleTheme={toggleTheme}
        tripDays={tripDays}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        crossedStops={crossedStops}
        driverByStop={driverByStop}
        dayNotes={dayNotes}
        activeVehicle={activeVehicle}
        toddlerRoutine={toddlerRoutine}
        journeyStatus={journeyStatus}
        driverShift={driverShift}
        liveStatus={liveStatus}
        elderComfort={elderComfort}
        onSendElderNudge={sendElderComfortNudge}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onRefreshSync={() => void refreshFromServer()}
        onExitSimpleView={() => navigateToWorkspace('drive')}
      />
    );
  }

  const { chapterNumberByTripId } = partitionTripsForBook(availableTrips);
  const activeChapterNumber = chapterNumberByTripId[activeTripMeta.id] ?? 1;

  const navItems: {
    id: ViewMode;
    label: string;
    onClick: () => void;
  }[] = [
    {
      id: 'drive',
      label: tr(lang, 'Drive', 'ડ્રાઇવ', 'ड्राइव'),
      onClick: () => navigateToWorkspace('drive'),
    },
    {
      id: 'plan',
      label: tr(lang, 'Plan', 'પ્લાન', 'प्लान'),
      onClick: () => navigateToWorkspace('plan'),
    },
    {
      id: 'upcoming',
      label: tr(lang, 'Upcoming', 'આગામી', 'आगामी'),
      onClick: () => navigateToWorkspace('upcoming'),
    },
    {
      id: 'memories',
      label: tr(lang, 'Chapters', 'ચેપ્ટર્સ', 'अध्याय'),
      onClick: () => navigateToWorkspace('memories'),
    },
    {
      id: 'grandparents',
      label: tr(lang, 'Elders', 'વડીલો', 'बड़े'),
      onClick: navigateToGrandparents,
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#FAF8F4] dark:bg-[#12100E] text-[#1D1A17] dark:text-[#F4EFE6] flex flex-col overflow-x-clip">
      <SmoothScrollProvider />
      <ParallaxBackdrop />

      {/* Clean 3-Zone Header (Compact 56px mobile / 64px desktop) */}
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 dark:bg-[#12100E]/95 backdrop-blur-sm border-b border-[#E4DBCB] dark:border-[#302A24] print:hidden">
        <ScrollProgressRibbon />
        <div className="max-w-6xl h-14 sm:h-16 mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Brand Mark */}
          <button
            type="button"
            onClick={() => navigateToWorkspace('memories')}
            className="min-h-[44px] inline-flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-xl font-semibold tracking-tight text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap shrink-0 cursor-pointer rounded-lg"
          >
            <AppLogo size="md" />
            <span className="truncate max-w-[175px] sm:max-w-[240px]">
              {t(UI_COPY.brand, lang)}
            </span>
          </button>

          {/* Zone 2: Desktop Workspace Tabs (Drive | Plan | Memories | Elders) */}
          <nav
            aria-label={tr(lang, 'Workspace navigation', 'મુખ્ય નેવિગેશન', 'मुख्य नेविगेशन')}
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5E564C] dark:text-[#B5AA9B]"
          >
            {navItems.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[44px] inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                    active
                      ? 'border-[#C4452B] dark:border-[#F07C62] text-[#1D3557] dark:text-[#88B4EB] font-semibold'
                      : 'border-transparent hover:text-[#1D3557] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Cloud Sync + Theme + Language */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCloudSyncModalOpen(true)}
              aria-label={tr(lang, 'Family cloud sync', 'ક્લાઉડ સિંક', 'क्लाउड सिंक')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                syncError || authError
                  ? 'border-[#EBC6BC] dark:border-[#6B3328] bg-[#FBECE8] dark:bg-[#2E1814] text-[#A23620] dark:text-[#F39B87]'
                  : !user
                    ? 'border-[#E8CFA6] dark:border-[#523D1E] bg-[#FDF4E7] dark:bg-[#2B2114] text-[#8F5310] dark:text-[#F4B972]'
                    : 'border-[#E2D8C7] dark:border-[#3A332B] bg-white dark:bg-[#1F1B17] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F2ECE1] dark:hover:bg-[#2B2520]'
              }`}
            >
              {syncError || authError ? (
                <AlertCircle className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
              ) : syncStatus === 'offline' || !user ? (
                <CloudOff className="w-4 h-4 text-[#C97D20] dark:text-[#F4B972]" />
              ) : (
                <Cloud className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
              )}
              <span className={user && !syncError && !authError ? 'hidden sm:inline whitespace-nowrap' : 'whitespace-nowrap'}>
                {syncError || authError
                  ? tr(lang, 'Sync Alert', 'સિંક ચેતવણી', 'सिंक अलर्ट')
                  : user
                    ? tr(lang, 'Cloud Sync', 'સિંક ચાલુ', 'सिंक चालू')
                    : tr(lang, 'Sign in', 'સાઇન ઇન', 'साइन इन')}
              </span>
            </button>

            <ThemeToggle theme={theme} onToggle={toggleTheme} lang={lang} />
            <LanguageDropdown lang={lang} onSelectLang={setLang} size="sm" />
          </div>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main id="top" className="relative z-10 flex-1 pb-16 md:pb-0">
        <TripWorkspaceBar
          lang={lang}
          availableTrips={availableTrips}
          activeTripMeta={activeTripMeta}
          onSelectTrip={(id) => {
            switchTrip(id);
            setSelectedDay(1);
          }}
          onOpenCreateTrip={() => setTripModalState({ open: true, mode: 'create' })}
          onOpenEditTrip={() => setTripModalState({ open: true, mode: 'edit' })}
          onQuickStatusChange={(status) => void updateTripMeta(activeTripMeta.id, { status })}
          onPublishToUpcoming={() => {
            setDraftUpcomingFromActive(true);
            navigateToWorkspace('upcoming');
          }}
        />
        {(authError || syncError) ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-3">
            <div className="rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A23620] dark:text-[#F39B87]">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed break-words">{authError || syncError}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setCloudSyncModalOpen(true)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#A23620] dark:bg-[#C4452B] text-white font-semibold cursor-pointer"
                >
                  {tr(lang, 'Open Sync', 'સિંક ખોલો', 'सिंक खोलें')}
                </button>
                {syncError && (
                  <button
                    type="button"
                    onClick={clearSyncError}
                    aria-label={tr(lang, 'Dismiss', 'બંધ કરો', 'बंद करें')}
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : !user && !cloudBannerDismissed ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-3">
            <div className="rounded-xl bg-[#FDF4E7] dark:bg-[#261E13] border border-[#E8CFA6] dark:border-[#4F3B1D] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-[#6E420D] dark:text-[#F4C88E]">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <CloudOff className="w-4 h-4 shrink-0 text-[#C97D20] dark:text-[#F4B972]" />
                <span className="leading-snug">
                  {tr(
                    lang,
                    'Saved on this phone only. Sign in with Google to back up & sync across family phones, or download a JSON backup.',
                    'માત્ર આ ફોનમાં જ સેવ થઈ રહ્યું છે. બધા ફોનમાં ક્લાઉડ સિંક માટે Google થી સાઇન ઇન કરો અથવા JSON બેકઅપ લો.',
                    'अभी केवल इसी फ़ोन में सहेजा जा रहा है। सभी फ़ोन में क्लाउड सिंक के लिए Google से साइन इन करें या JSON बैकअप लें।',
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleSignIn()}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>
                    {signingIn
                      ? tr(lang, 'Signing in…', 'સાઇન ઇન…', 'साइन इन…')
                      : tr(lang, 'Sign in with Google', 'Google સાઇન ઇન', 'Google साइन इन')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCloudSyncModalOpen(true)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D9BA8A] dark:border-[#5E4724] font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  {tr(lang, 'Backup', 'બેકઅપ', 'बैकअप')}
                </button>
                <button
                  type="button"
                  onClick={() => setCloudBannerDismissed(true)}
                  aria-label={tr(lang, 'Dismiss', 'બંધ કરો', 'बंद करें')}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {viewMode === 'drive' && (
          <div className="space-y-4 pb-10">
            {/* Mobile & Desktop Road-Trip Cockpit */}
            <LiveTripCockpit
              lang={lang}
              tripDays={tripDays}
              selectedDay={safeSelectedDay}
              onSelectDay={setSelectedDay}
              crossedStops={crossedStops}
              driverByStop={driverByStop}
              driverShift={driverShift}
              activeVehicle={activeVehicle}
              cngRefill={cngRefill}
              toddlerRoutine={toddlerRoutine}
              journeyStatus={journeyStatus}
              liveGps={liveGps}
              onToggleLiveGps={toggleLiveGps}
              onToggleStopCrossed={toggleStopCrossed}
              onToggleDriver={toggleDriverForStop}
              onStartDriverShift={startDriverShift}
              onSwapAndLogDriverShift={swapAndLogDriverShift}
              onLogDriverBreakReset={logDriverBreakReset}
              onMarkCngRefilled={markCngRefilled}
              onStartJourney={() => startJourney()}
              onNavigateInApp={handleNavigateInApp}
              onQuickAddMedia={handleQuickAddMedia}
              onOpenHelperTab={handleOpenHelperTab}
              onOpenCompanion={() => navigateToWorkspace('drive', 'companion')}
              onOpenCheckIn={() => {
                setFuelWidgetOpen(false);
                setCheckInWidgetOpen(true);
              }}
              onJumpToStop={handleJumpToStop}
              totalExpenseSpend={expenseSummary.totalSpend}
              todayExpenseSpend={Math.round(expenseSummary.byDay[safeSelectedDay] ?? 0)}
              onOpenQuickExpense={openQuickExpense}
              onOpenExpenseLedger={() => handleOpenHelperTab('expenses')}
              liveStatus={liveStatus}
              onUpdateLivePulse={updateLivePulse}
              elderComfort={elderComfort}
              onOpenElderComfortPanel={() => expandDrivePanelAndScroll('elder_comfort')}
              paceSettings={paceSettings}
              cachedDayBriefs={cachedDayBriefs}
              onOpenPacePlanner={(dayNum) => {
                setSelectedDay(dayNum);
                navigateToWorkspace('plan', 'pace-sunset');
              }}
              onOpenMedicalEmergency={() => expandDrivePanelAndScroll('medical')}
              onSkipStop={toggleHideStop}
              onOpenEndTripEarly={() => setEndTripModalOpen(true)}
              tripMeta={activeTripMeta}
              isKutchTrip={isKutchTrip}
            />

            {/* Compact Drive Screen Quick-Panel Switcher */}
            {(() => {
              const activeDayObj =
                tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0];
              const nextStopObj =
                activeDayObj.stops.find((s) => !crossedStops[s.id]) ??
                activeDayObj.stops[0] ??
                null;
              const currentDriver = driverShift.shiftStartedAt
                ? driverShift.activeDriver
                : nextStopObj
                  ? driverByStop[nextStopObj.id] ?? nextStopObj.defaultDriver ?? 'me'
                  : 'me';
              const dayDoneCount = activeDayObj.stops.filter((s) => Boolean(crossedStops[s.id])).length;
              const dayRoutineSummary = analyzeDayToddlerSync(activeDayObj, toddlerRoutine, lang);
              const dayConflictCount = toddlerRoutine.enabled ? dayRoutineSummary.conflicts.length : 0;
              const activeElderNudge = elderComfort.currentNudge;
              const hasPendingElderNudge = activeElderNudge?.status === 'active';

              return (
                <>
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#847A6D] dark:text-[#9A9083] mr-1">
                          {tr(lang, 'Road Panels:', 'મુખ્ય પેનલ્સ:', 'यात्रा पैनल:')}
                        </span>
                        {(
                          [
                            {
                              key: 'elder_comfort' as DrivePanelKey,
                              label: tr(lang, 'Elders Nudge', 'વડીલો સંદેશ', 'बड़ों की विनती'),
                              hasAlert: hasPendingElderNudge,
                            },
                            {
                              key: 'medical' as DrivePanelKey,
                              label: tr(lang, 'Medical SOS', 'મેડિકલ SOS', 'मेडिकल SOS'),
                              hasAlert: false,
                            },
                            {
                              key: 'itinerary' as DrivePanelKey,
                              label: tr(lang, 'Timetable', 'સમયસારણી', 'समय-सारणी'),
                              hasAlert: false,
                            },
                            {
                              key: 'companion' as DrivePanelKey,
                              label: tr(lang, 'AI Guide', 'AI ગાઇડ', 'AI गाइड'),
                              hasAlert: false,
                            },
                            {
                              key: 'route' as DrivePanelKey,
                              label: tr(lang, 'Route Map', 'રૂટ મેપ', 'रूट मैप'),
                              hasAlert: false,
                            },
                            {
                              key: 'weather' as DrivePanelKey,
                              label: tr(lang, 'Weather', 'હવામાન', 'मौसम'),
                              hasAlert: false,
                            },
                            {
                              key: 'helpers' as DrivePanelKey,
                              label: tr(lang, 'Fuel & Expenses', 'ફ્યુઅલ અને ખર્ચ', 'ईंधन व खर्च'),
                              hasAlert: false,
                            },
                          ] as const
                        ).map((pill) => {
                          const isOpen = drivePanels[pill.key];
                          return (
                            <button
                              key={pill.key}
                              type="button"
                              onClick={() =>
                                isOpen
                                  ? toggleDrivePanel(pill.key)
                                  : expandDrivePanelAndScroll(pill.key)
                              }
                              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                isOpen
                                  ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] text-white'
                                  : pill.hasAlert
                                    ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#C4452B] dark:border-[#F07C62] text-[#8F2F1B] dark:text-[#F39B87]'
                                    : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#DFD2BA] dark:border-[#3A332B] text-[#3F3A34] dark:text-[#D5CCC0] hover:border-[#1D3557]/40'
                              }`}
                            >
                              {pill.hasAlert && (
                                <span
                                  aria-hidden="true"
                                  className="w-2 h-2 rounded-full bg-[#C4452B] dark:bg-[#F07C62] animate-pulse"
                                />
                              )}
                              <span>{pill.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={toggleAllDrivePanels}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {areAnyDrivePanelsOpen ? (
                          <ChevronsDownUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronsUpDown className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {areAnyDrivePanelsOpen
                            ? tr(lang, 'Collapse All', 'બધું બંધ કરો', 'सब समेटें')
                            : tr(lang, 'Expand All', 'બધું ખોલો', 'सब खोलें')}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* 0. Two-Way Elders Comfort & Chai Nudge Panel */}
                  <DriveCollapsiblePanel
                    panelId="elder_comfort"
                    lang={lang}
                    title={tr(
                      lang,
                      'Elders Comfort & Chai Nudge',
                      'વડીલો આરામ અને ચા સંદેશ',
                      'बड़ों का आराम व चाय संदेश',
                    )}
                    summary={
                      activeElderNudge
                        ? `${getElderNudgeTitle(activeElderNudge.kind, lang)}${activeElderNudge.driverReply ? ` · ${activeElderNudge.driverReply}` : ''}`
                        : tr(
                            lang,
                            'Two-way tea, washroom & rest requests synced with Elders View',
                            'વડીલો વ્યૂ સાથે ચા, વોશરૂમ અને આરામની વિનંતી લાઇવ સિંક',
                            'बड़े व्यू के साथ चाय, वॉशरूम व आराम अनुरोध लाइव सिंक',
                          )
                    }
                    icon={<HeartHandshake className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />}
                    badgeText={
                      hasPendingElderNudge
                        ? tr(lang, 'Reply Needed', 'જવાબ આપો', 'जवाब दें')
                        : activeElderNudge?.status === 'acknowledged'
                          ? tr(lang, 'Confirmed', 'મંજૂર', 'पुष्ट')
                          : tr(lang, 'Two-Way Sync', 'લાઇવ સિંક', 'लाइव सिंक')
                    }
                    badgeTone={
                      hasPendingElderNudge
                        ? 'terracotta'
                        : activeElderNudge?.status === 'acknowledged'
                          ? 'sage'
                          : 'neutral'
                    }
                    isOpen={drivePanels.elder_comfort}
                    onToggle={() => toggleDrivePanel('elder_comfort')}
                  >
                    <ElderComfortPanel
                      lang={lang}
                      elderComfort={elderComfort}
                      activeDriver={currentDriver}
                      activeDayNumber={activeDayObj.dayNumber}
                      nextStop={nextStopObj}
                      onSendNudge={sendElderComfortNudge}
                      onRespondNudge={respondToElderNudge}
                      onClearNudge={clearElderNudge}
                      onLogTeaBreakReset={logDriverBreakReset}
                      onNavigateInApp={handleNavigateInApp}
                    />
                  </DriveCollapsiblePanel>

                  {/* 0B. Severity-Based Medical Emergency Triage & Nearest Hospital Stops */}
                  <DriveCollapsiblePanel
                    panelId="medical"
                    lang={lang}
                    title={tr(
                      lang,
                      'Medical Emergency Stops & Severity Triage',
                      'મેડિકલ ઇમરજન્સી સ્ટોપ્સ અને સારવાર માર્ગદર્શિકા',
                      'मेडिकल आपातकालीन पड़ाव व गंभीरता सहायता',
                    )}
                    summary={tr(
                      lang,
                      isKutchTrip
                        ? '108 / 112 Helplines · Red/Amber/Green action steps · Offline Kutch hospitals & CHCs'
                        : `108 / 112 Helplines · Severity triage · Live hospital search near ${activeTripMeta.destination}`,
                      '૧૦૮ / ૧૧૨ હેલ્પલાઇન · ગંભીરતા પ્રમાણે પગલાં · નજીકની હોસ્પિટલો',
                      '108 / 112 हेल्पलाइन · गंभीरता के अनुसार कदम · नजदीकी अस्पताल',
                    )}
                    icon={<HeartPulse className="w-4 h-4 text-[#A23620] dark:text-[#F39B87]" />}
                    badgeText={tr(lang, '108 · Triage', '૧૦૮ · મદદ', '108 · ट्रायज')}
                    badgeTone="terracotta"
                    isOpen={drivePanels.medical}
                    onToggle={() => toggleDrivePanel('medical')}
                  >
                    <MedicalEmergencySection
                      lang={lang}
                      activeDay={activeDayObj}
                      activeStop={nextStopObj}
                      liveGps={liveGps}
                      onToggleLiveGps={toggleLiveGps}
                      onNavigateInApp={handleNavigateInApp}
                      tripMeta={activeTripMeta}
                      isKutchTrip={isKutchTrip}
                    />
                  </DriveCollapsiblePanel>

                  {/* 1. AI Travel Companion & Route Guide */}
                  <DriveCollapsiblePanel
                    panelId="companion"
                    lang={lang}
                    title={tr(
                      lang,
                      isKutchTrip ? 'AI Travel Companion & Heritage Guide' : 'AI Travel Companion & Route Guide',
                      'AI પ્રવાસ સાથી અને હેરિટેજ ગાઇડ',
                      'AI यात्रा साथी और रूट गाइड',
                    )}
                    summary={
                      nextStopObj
                        ? tr(
                            lang,
                            `Context ready for ${t(nextStopObj.title, lang)} · Voice & Day-Note save`,
                            `${t(nextStopObj.title, lang)} માટે તૈયાર · અવાજ અને નોંધ સેવ`,
                            `${t(nextStopObj.title, lang)} के लिए तैयार · वॉइस और नोट सेव`,
                          )
                        : tr(lang, 'Ask about highlights, shortcuts, food & stops', 'સ્થળો, રસ્તા, જમવાનું અને આરામ માટે પૂછો', 'स्थान, रास्ते, भोजन व विश्राम पूछें')
                    }
                    icon={<Sparkles className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />}
                    badgeText={tr(lang, 'Multilingual AI', 'બહુભાષી AI', 'बहुभाषी AI')}
                    badgeTone="terracotta"
                    isOpen={drivePanels.companion}
                    onToggle={() => toggleDrivePanel('companion')}
                  >
                    <KutchCompanionPanel
                      lang={lang}
                      activeDay={activeDayObj}
                      activeStop={nextStopObj}
                      activeDriver={currentDriver}
                      activeVehicle={activeVehicle}
                      tripMeta={activeTripMeta}
                      isKutchTrip={isKutchTrip}
                      onSaveToDayNote={(dayNum, appendedNote) => {
                        const existing = dayNotes[dayNum]?.trim();
                        updateDayNote(dayNum, existing ? `${existing}\n\n${appendedNote}` : appendedNote);
                      }}
                    />
                  </DriveCollapsiblePanel>

                  {/* 2. Day-by-Day Editorial Itinerary Explorer + Customizer */}
                  <DriveCollapsiblePanel
                    panelId="itinerary"
                    lang={lang}
                    title={tr(
                      lang,
                      `Day ${activeDayObj.dayNumber} Timetable & Customizer`,
                      `દિવસ ${activeDayObj.dayNumber} સમયસારણી અને ફેરફાર`,
                      `दिन ${activeDayObj.dayNumber} समय-सारणी और संपादन`,
                    )}
                    summary={`${t(activeDayObj.title, lang)} · ${activeDayObj.totalKm} km`}
                    icon={<ListChecks className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />}
                    badgeText={
                      dayConflictCount > 0
                        ? tr(
                            lang,
                            `${dayDoneCount}/${activeDayObj.stops.length} · ${dayConflictCount} nap alert`,
                            `${dayDoneCount}/${activeDayObj.stops.length} · ${dayConflictCount} ઊંઘ ચેતવણી`,
                            `${dayDoneCount}/${activeDayObj.stops.length} · ${dayConflictCount} झपकी अलर्ट`,
                          )
                        : `${dayDoneCount}/${activeDayObj.stops.length}`
                    }
                    badgeTone={dayConflictCount > 0 ? 'amber' : 'sage'}
                    isOpen={drivePanels.itinerary}
                    onToggle={() => toggleDrivePanel('itinerary')}
                  >
                    <DayItinerarySection
                      lang={lang}
                      tripDays={tripDays}
                      hiddenStopsByDay={hiddenStopsByDay}
                      selectedDay={safeSelectedDay}
                      onSelectDay={setSelectedDay}
                      driverByStop={driverByStop}
                      onToggleDriver={toggleDriverForStop}
                      dayNotes={dayNotes}
                      onUpdateDayNote={updateDayNote}
                      crossedStops={crossedStops}
                      onToggleStopCrossed={toggleStopCrossed}
                      onAddCustomStop={addCustomStop}
                      onRemoveCustomStop={(stopId) => void removeCustomStop(stopId)}
                      onUpdateDayOverride={updateDayOverride}
                      onUpdateStopOverride={updateStopOverride}
                      onToggleHideStop={toggleHideStop}
                      onMoveStopOrder={moveStopOrder}
                      onResetDaySchedule={resetDaySchedule}
                      journeyStatus={journeyStatus}
                      weatherLogCount={weatherLog.length}
                      onStartJourney={() => startJourney()}
                      onMarkJourneyFinishedAndReview={handleMarkJourneyFinishedAndReview}
                      galleryItems={galleryItems}
                      onQuickAddMedia={handleQuickAddMedia}
                      onOpenGalleryMedia={handleOpenGalleryMedia}
                      toddlerRoutine={toddlerRoutine}
                      onUpdateToddlerRoutine={updateToddlerRoutine}
                      onResetToddlerRoutine={resetToddlerRoutine}
                      onNavigateInApp={handleNavigateInApp}
                      onOpenEndTripEarly={() => setEndTripModalOpen(true)}
                      onRestoreHiddenStops={restoreHiddenStops}
                      isKutchTrip={isKutchTrip}
                      onAddTripDay={() => addTripDay()}
                      onRemoveTripDay={removeTripDay}
                    />
                  </DriveCollapsiblePanel>

                  {/* 3. Live OpenStreetMap Route & Navigator */}
                  <DriveCollapsiblePanel
                    panelId="route"
                    lang={lang}
                    title={tr(
                      lang,
                      'Interactive Route Map & Turn-by-Turn',
                      'ઇન્ટરેક્ટિવ રૂટ મેપ અને નેવિગેશન',
                      'इंटरैक्टिव रूट मैप व नेविगेशन',
                    )}
                    summary={t(activeDayObj.routeSummary, lang)}
                    icon={<MapPin className="w-4 h-4 text-[#1D3557] dark:text-[#88B4EB]" />}
                    badgeText={`${activeDayObj.totalKm} km`}
                    badgeTone="neutral"
                    isOpen={drivePanels.route}
                    onToggle={() => toggleDrivePanel('route')}
                  >
                    <InteractiveRouteMap
                      lang={lang}
                      tripDays={tripDays}
                      selectedDay={safeSelectedDay}
                      onSelectDay={setSelectedDay}
                      onJumpToItinerary={handleJumpToItinerary}
                      onJumpToStopCard={handleJumpToStop}
                      crossedStops={crossedStops}
                      onToggleStopCrossed={toggleStopCrossed}
                      onNavigateInApp={handleNavigateInApp}
                      isGpsTracking={liveGps.isTracking}
                      liveGps={liveGps}
                      onToggleLiveGps={toggleLiveGps}
                      tripMeta={activeTripMeta}
                      isKutchTrip={isKutchTrip}
                    />
                  </DriveCollapsiblePanel>

                  {/* 4. 7-Day Route Weather Forecast */}
                  <DriveCollapsiblePanel
                    panelId="weather"
                    lang={lang}
                    title={tr(
                      lang,
                      'Route Weather Forecast & Temp Log',
                      'રૂટ હવામાન અને તાપમાન લોગ',
                      'रूट मौसम पूर्वानुमान व तापमान लॉग',
                    )}
                    summary={tr(
                      lang,
                      `7-day live forecast across ${isKutchTrip ? 'Kutch' : activeTripMeta.destination} · ${weatherLog.length} snapshots logged`,
                      `૭-દિવસનું હવામાન · ${weatherLog.length} નોંધ સેવ`,
                      `7-दिन का मौसम · ${weatherLog.length} लॉग दर्ज`,
                    )}
                    icon={<CloudSun className="w-4 h-4 text-[#C97D20] dark:text-[#F4B972]" />}
                    badgeText={weatherLog.length > 0 ? `${weatherLog.length} logs` : undefined}
                    badgeTone="neutral"
                    isOpen={drivePanels.weather}
                    onToggle={() => toggleDrivePanel('weather')}
                  >
                    <RouteWeatherWidget
                      lang={lang}
                      tripDays={tripDays}
                      tripMeta={activeTripMeta}
                      isKutchTrip={isKutchTrip}
                      selectedDay={safeSelectedDay}
                      onJumpToDay={handleJumpToItinerary}
                      journeyStatus={journeyStatus}
                      weatherLog={weatherLog}
                      onCaptureWeatherNow={(payload) =>
                        void captureWeatherSnapshot('manual', { preferredPayload: payload })
                      }
                      onJumpToWeatherArchive={() => navigateToWorkspace('memories', 'reviews')}
                      onWeatherDataUpdate={setLiveWeatherPayload}
                    />
                  </DriveCollapsiblePanel>

                  {/* 5. Fuel Calculator, CNG Stations, Driver Stats, Toddler Break Timer & Expense Ledger */}
                  <DriveCollapsiblePanel
                    panelId="helpers"
                    lang={lang}
                    title={tr(
                      lang,
                      'CNG Stations, Driver Splits, Breaks & Expense Ledger',
                      'CNG સ્ટેશન, ડ્રાઇવર શિફ્ટ, બ્રેક અને ખર્ચ હિસાબ',
                      'CNG स्टेशन, ड्राइवर शिफ़्ट, ब्रेक व खर्च बही',
                    )}
                    summary={tr(
                      lang,
                      `${activeVehicle.name} · ${expenses.length} expenses logged (₹${expenseSummary.totalSpend.toLocaleString('en-IN')})`,
                      `${activeVehicle.name} · ${expenses.length} ખર્ચ નોંધ (₹${expenseSummary.totalSpend.toLocaleString('en-IN')})`,
                      `${activeVehicle.name} · ${expenses.length} खर्च दर्ज (₹${expenseSummary.totalSpend.toLocaleString('en-IN')})`,
                    )}
                    icon={<Wrench className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />}
                    badgeText={`₹${expenseSummary.totalSpend.toLocaleString('en-IN')}`}
                    badgeTone="sage"
                    isOpen={drivePanels.helpers}
                    onToggle={() => toggleDrivePanel('helpers')}
                  >
                    <RoadTripHelpersSection
                      lang={lang}
                      activeVehicle={activeVehicle}
                      driverByStop={driverByStop}
                      onToggleDriver={toggleDriverForStop}
                      onResetDrivers={resetDrivers}
                      fuelState={fuelState}
                      fuelCalc={fuelCalc}
                      onUpdateFuelField={updateFuelField}
                      onApplyCityPreset={applyFuelCityPreset}
                      onResetFuelDefaults={resetFuelDefaults}
                      onBuildFuelSummaryText={buildFuelSummaryText}
                      requestedTab={requestedHelperTab}
                      driverShift={driverShift}
                      onStartDriverShift={startDriverShift}
                      onSwapAndLogDriverShift={swapAndLogDriverShift}
                      onLogDriverBreakReset={logDriverBreakReset}
                      onClearDriverShiftLogs={clearDriverShiftLogs}
                      onNavigateInApp={handleNavigateInApp}
                      customBreaks={customBreaks}
                      onAddCustomBreak={addCustomBreak}
                      onRemoveCustomBreak={removeCustomBreak}
                      customActivities={customActivities}
                      onAddCustomActivity={addCustomActivity}
                      onRemoveCustomActivity={removeCustomActivity}
                      expenses={expenses}
                      expenseSummary={expenseSummary}
                      onOpenQuickExpense={openQuickExpense}
                      onDeleteExpense={(id) => void deleteExpense(id)}
                      activeDay={activeDayObj}
                      activeStop={nextStopObj}
                      liveGps={liveGps}
                      onToggleLiveGps={toggleLiveGps}
                    />
                  </DriveCollapsiblePanel>
                </>
              );
            })()}
          </div>
        )}

        {viewMode === 'plan' && (
          <>
            <TripBookChaptersShelf
              lang={lang}
              availableTrips={availableTrips}
              activeTripMeta={activeTripMeta}
              upcomingPosts={upcomingPosts}
              variant="compact"
              onSelectTripAndOpen={(tripId, targetView) => {
                switchTrip(tripId);
                setSelectedDay(1);
                navigateToWorkspace(targetView);
              }}
              onMarkTripCompleted={(tripId) => updateTripMeta(tripId, { status: 'completed' })}
              onOpenCreateTrip={() => setTripModalState({ open: true, mode: 'create' })}
              onOpenUpcomingBoard={() => navigateToWorkspace('upcoming')}
              onImportUpcomingPost={async (input) => {
                await createTripWorkspace(input);
                setSelectedDay(1);
                navigateToWorkspace('plan');
              }}
            />

            {/* Editorial Magazine Split Hero */}
            <HeroParallaxSection
              lang={lang}
              heroImgFailed={heroImgFailed}
              onHeroImgError={() => setHeroImgFailed(true)}
              onOpenFuelWidget={() => setFuelWidgetOpen(true)}
              onOpenChapters={() => navigateToWorkspace('plan', 'chapters')}
              onOpenRouteMap={() => navigateToWorkspace('drive', 'route')}
              totalKm={fuelState.totalKm}
              activeVehicle={activeVehicle}
              estimatedFuelCost={fuelCalc.totalCost}
              tripMeta={activeTripMeta}
              dayCount={tripDays.length}
              isKutchTrip={isKutchTrip}
            />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="ajrakh-divider opacity-50" aria-hidden="true" />
            </div>

            {/* Day-by-Day Visual Chapters */}
            <ParallaxJourneyChapters
              lang={lang}
              tripDays={tripDays}
              selectedDay={safeSelectedDay}
              crossedStops={crossedStops}
              onOpenDayPlan={handleJumpToItinerary}
              tripMeta={activeTripMeta}
              isKutchTrip={isKutchTrip}
            />

            {/* Schedule Pace, Sunset Catcher & Zero-Network Cached Day Briefs */}
            <PaceAndOfflineBriefCard
              lang={lang}
              tripDays={tripDays}
              selectedDay={safeSelectedDay}
              onSelectDay={setSelectedDay}
              crossedStops={crossedStops}
              paceSettings={paceSettings}
              cachedDayBriefs={cachedDayBriefs}
              onSetDayDepartureShift={setDayDepartureShift}
              onSetSunsetAlertThreshold={setSunsetAlertThreshold}
              onCacheDayBrief={cacheDayBrief}
              onCacheAllDayBriefs={cacheAllDayBriefs}
              onUpdateCachedBriefNote={updateCachedBriefNote}
              onOpenDayPlan={handleJumpToItinerary}
              onOpenOfflineMapGuide={() => setOfflineMapModalOpen(true)}
              tripMeta={activeTripMeta}
              isKutchTrip={isKutchTrip}
            />

            {/* Packing & Toddler Essentials Checklist */}
            <PackingChecklistSection
              lang={lang}
              checkedIds={checkedIds}
              customItems={customItems}
              onToggleChecked={toggleChecked}
              onAddCustomItem={addCustomItem}
              onRemoveCustomItem={removeCustomItem}
              onClearAllChecked={clearAllChecked}
              preflightChecks={preflightChecks}
              onTogglePreflightCheck={togglePreflightCheck}
              onResetPreflightChecks={resetPreflightChecks}
            />

            {/* Crew & Vehicle Selector */}
            <CrewAndCarSection
              lang={lang}
              activeVehicle={activeVehicle}
              onSelectVehicle={setVehicleProfile}
              onResetVehicle={resetVehicleProfile}
              tripMeta={activeTripMeta}
              dayCount={tripDays.length}
              isKutchTrip={isKutchTrip}
            />

            {/* Kutchi Delicacies & Route Eateries (Flagship Kutch trip) */}
            {isKutchTrip && (
              <KutchiCuisineSection
                lang={lang}
                tastedDishIds={tastedDishIds}
                onToggleDishTasted={toggleDishTasted}
                onResetTastedDishes={resetTastedDishes}
                onSeedTastedDishes={seedTastedDishesIfEmpty}
                onJumpToDay={handleJumpToItinerary}
                onNavigateInApp={handleNavigateInApp}
              />
            )}
          </>
        )}

        {viewMode === 'upcoming' && (
          <UpcomingTripsSection
            lang={lang}
            currentUid={user?.uid || 'local-device'}
            availableTrips={availableTrips}
            activeTripMeta={activeTripMeta}
            upcomingPosts={upcomingPosts}
            myUpcomingRsvps={myUpcomingRsvps}
            initialDraftFromActiveTrip={draftUpcomingFromActive}
            onClearInitialDraftFlag={() => setDraftUpcomingFromActive(false)}
            onCreatePost={createUpcomingPost}
            onDeletePost={deleteUpcomingPost}
            onRsvpPost={rsvpToUpcomingPost}
            onImportToWorkspace={async (input) => {
              await createTripWorkspace(input);
              setSelectedDay(1);
              navigateToWorkspace('plan');
            }}
            isSignedIn={Boolean(user)}
          />
        )}

        {viewMode === 'memories' && (
          <>
            <div className="print:hidden">
              <TripBookChaptersShelf
                lang={lang}
                availableTrips={availableTrips}
                activeTripMeta={activeTripMeta}
                upcomingPosts={upcomingPosts}
                variant="full"
                onSelectTripAndOpen={(tripId, targetView) => {
                  switchTrip(tripId);
                  setSelectedDay(1);
                  navigateToWorkspace(targetView);
                }}
                onMarkTripCompleted={(tripId) => updateTripMeta(tripId, { status: 'completed' })}
                onOpenCreateTrip={() => setTripModalState({ open: true, mode: 'create' })}
                onOpenUpcomingBoard={() => navigateToWorkspace('upcoming')}
                onImportUpcomingPost={async (input) => {
                  await createTripWorkspace(input);
                  setSelectedDay(1);
                  navigateToWorkspace('plan');
                }}
              />
            </div>

            {/* Exportable Chapter Memory Book Studio & Printable Preview */}
            <FamilyMemoryBookSection
              lang={lang}
              tripDays={tripDays}
              crossedStops={crossedStops}
              dayNotes={dayNotes}
              dailyHighlights={dailyHighlights}
              galleryItems={galleryItems}
              reviews={reviews}
              journeyStatus={journeyStatus}
              weatherLog={weatherLog}
              activeVehicle={activeVehicle}
              estimatedKm={fuelState.totalKm}
              estimatedFuelSpend={fuelCalc.totalCost}
              expenseSummary={expenseSummary}
              expenseCount={expenses.length}
              tripMeta={activeTripMeta}
              isKutchTrip={isKutchTrip}
              chapterNumber={activeChapterNumber}
            />

            <div className="print:hidden">
              {/* Stop-Tagged Trip Gallery */}
              <TripGallerySection
                lang={lang}
                tripDays={tripDays}
                galleryItems={galleryItems}
                crossedStops={crossedStops}
                dayNotes={dayNotes}
                reviews={reviews}
                dailyHighlights={dailyHighlights}
                onUpdateDailyHighlight={updateDailyHighlight}
                onToggleStopCrossed={toggleStopCrossed}
                onAddCustomStop={addCustomStop}
                onUploadFiles={uploadGalleryFiles}
                onUpdateMedia={updateGalleryItem}
                onDeleteMedia={deleteGalleryItem}
                onJumpToStop={handleJumpToStop}
                onBackToItinerary={() => navigateToWorkspace('drive', 'itinerary')}
                uploadTarget={galleryUploadTarget}
                activeLightboxItemId={activeLightboxItemId}
                onChangeLightboxItemId={setActiveLightboxItemId}
              />

              {/* Toddler POV Hindi Story Video */}
              {isKutchTrip && <ToddlerStoryVideoSection lang={lang} />}

              {/* Journey Wrap-Up, Weather Archive & Family Reviews */}
              <JourneyReviewsSection
                lang={lang}
                tripDays={tripDays}
                crossedStops={crossedStops}
                activeVehicle={activeVehicle}
                estimatedFuelTotal={fuelCalc.totalCost}
                estimatedTripKm={fuelState.totalKm}
                journeyStatus={journeyStatus}
                weatherLog={weatherLog}
                onCaptureWeatherNow={() => void captureWeatherSnapshot('manual')}
                onSetJourneyFinished={setJourneyFinished}
                onUpdateJourneySummary={updateJourneySummary}
                reviews={reviews}
                onAddReview={addTripReview}
                onDeleteReview={deleteTripReview}
                hiddenCount={Object.values(hiddenStopsByDay).reduce((sum, list) => sum + list.length, 0)}
                onOpenEndTripEarly={() => setEndTripModalOpen(true)}
                onRestoreAllHidden={() => restoreHiddenStops()}
              />
            </div>
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#171411] py-10 pb-24 md:pb-12 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.footer.title, lang)}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
              {t(UI_COPY.footer.subtitle, lang)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#665E54] dark:text-[#A89E90]">
              <button
                type="button"
                onClick={() => setCloudSyncModalOpen(true)}
                className="font-medium text-[#2E634D] dark:text-[#6EC29E] hover:underline cursor-pointer"
              >
                {syncStatus === 'synced'
                  ? user
                    ? tr(lang, 'Firebase Cloud & Offline Sync Active', 'Firebase ક્લાઉડ સિંક ચાલુ', 'Firebase क्लाउड सिंक चालू')
                    : tr(lang, 'Family sync active', 'બધા ફોનમાં લાઇવ સિંક ચાલુ', 'सभी फ़ोन में लाइव सिंक चालू')
                  : syncStatus === 'syncing'
                    ? tr(lang, 'Syncing changes...', 'સિંક થઈ રહ્યું છે...', 'सिंक हो रहा है...')
                    : tr(lang, 'Saved locally (sign in for cloud backup)', 'લોકલ સેવ (ક્લાઉડ માટે સાઇન ઇન કરો)', 'लोकल सेव (क्लाउड के लिए साइन इन करें)')}
              </button>
              <span className="text-[#D8CDB9] dark:text-[#423A32]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => void refreshFromServer()}
                className="inline-flex items-center gap-1 text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{tr(lang, 'Sync now', 'તાજું કરો', 'सिंक करें')}</span>
              </button>
            </div>
            <p className="mt-3 text-xs font-medium text-[#847A6D] dark:text-[#9A9083]">
              {t(UI_COPY.footer.blessing, lang)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShareGrandparentsModalOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D8CDB9] dark:border-[#3D352E] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] text-sm font-medium hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
              <span>
                {tr(lang, 'Share Grandparents View', 'વડીલો માટે શેર કરો', 'बड़ों के लिए शेयर करें')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOfflineMapModalOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E634D] text-[#FAF8F4] text-sm font-medium hover:bg-[#24503E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {tr(
                  lang,
                  'Free Offline Map Guide (OSM)',
                  'મફત ઓફલાઇન મેપ ગાઇડ (OSM)',
                  'मुफ़्त ऑफ़लाइन मैप गाइड (OSM)',
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedSummary ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {t(copiedSummary ? UI_COPY.footer.copied : UI_COPY.footer.copyBtn, lang)}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (< md) */}
      <nav
        aria-label={tr(lang, 'Mobile workspace tabs', 'મોબાઇલ ટેબ્સ', 'मोबाइल टैब्स')}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#FAF8F4]/95 dark:bg-[#161412]/95 backdrop-blur-sm border-t border-[#E4DBCB] dark:border-[#302A24] grid grid-cols-5 print:hidden"
      >
        <button
          type="button"
          onClick={() => navigateToWorkspace('drive')}
          aria-current={viewMode === 'drive' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
            viewMode === 'drive'
              ? 'text-[#C4452B] dark:text-[#F07C62] font-semibold'
              : 'text-[#5E564C] dark:text-[#B5AA9B]'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>{tr(lang, 'Drive', 'ડ્રાઇવ', 'ड्राइव')}</span>
        </button>

        <button
          type="button"
          onClick={() => navigateToWorkspace('plan')}
          aria-current={viewMode === 'plan' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
            viewMode === 'plan'
              ? 'text-[#C4452B] dark:text-[#F07C62] font-semibold'
              : 'text-[#5E564C] dark:text-[#B5AA9B]'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>{tr(lang, 'Plan', 'પ્લાન', 'प्लान')}</span>
        </button>

        <button
          type="button"
          onClick={() => navigateToWorkspace('upcoming')}
          aria-current={viewMode === 'upcoming' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
            viewMode === 'upcoming'
              ? 'text-[#C4452B] dark:text-[#F07C62] font-semibold'
              : 'text-[#5E564C] dark:text-[#B5AA9B]'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>{tr(lang, 'Upcoming', 'આગામી', 'आगामी')}</span>
        </button>

        <button
          type="button"
          onClick={() => navigateToWorkspace('memories')}
          aria-current={viewMode === 'memories' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
            viewMode === 'memories'
              ? 'text-[#C4452B] dark:text-[#F07C62] font-semibold'
              : 'text-[#5E564C] dark:text-[#B5AA9B]'
          }`}
        >
          <BookHeart className="w-4 h-4" />
          <span>{tr(lang, 'Chapters', 'ચેપ્ટર્સ', 'अध्याय')}</span>
        </button>

        <button
          type="button"
          onClick={navigateToGrandparents}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#2E634D] dark:text-[#6EC29E] cursor-pointer whitespace-nowrap"
        >
          <HeartHandshake className="w-4 h-4" />
          <span>{tr(lang, 'Elders', 'વડીલો', 'बड़े')}</span>
        </button>
      </nav>

      {/* Create / Edit Future Trip Modal */}
      <CreateTripModal
        lang={lang}
        isOpen={tripModalState.open}
        mode={tripModalState.mode}
        initialMeta={tripModalState.mode === 'edit' ? activeTripMeta : undefined}
        onClose={() => setTripModalState((prev) => ({ ...prev, open: false }))}
        onCreateTrip={async (input, alsoPostToUpcoming) => {
          const created = await createTripWorkspace(input);
          if (alsoPostToUpcoming) {
            await createUpcomingPost({
              title: input.title,
              destination: input.destination,
              origin: input.origin,
              startDate: input.startDate || undefined,
              endDate: input.endDate || undefined,
              durationDays: input.dayCount,
              summary: `Planning a ${input.dayCount}-day trip from ${input.origin || 'home'} to ${input.destination} (${input.crewSummary}).`,
              highlights: [input.destination],
              openToJoin: true,
              visibility: 'community',
              linkedTripId: created,
            });
          }
          setSelectedDay(1);
          navigateToWorkspace('plan');
        }}
        onUpdateTrip={updateTripMeta}
        onDeleteTrip={deleteTripWorkspace}
      />

      {/* Cloud Sync & Family Invites Modal */}
      <CloudSyncModal
        lang={lang}
        isOpen={cloudSyncModalOpen}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        syncError={syncError}
        onClearSyncError={clearSyncError}
        onExportBackup={buildTripBackupJson}
        onImportBackup={restoreTripBackupJson}
        onClose={() => setCloudSyncModalOpen(false)}
        onRefreshSync={() => void refreshFromServer()}
      />

      {/* Offline Area & Full-Journey Route Modal */}
      {offlineMapModalOpen && (
        <OfflineMapModal lang={lang} onClose={() => setOfflineMapModalOpen(false)} />
      )}

      {/* Share Grandparents View Modal */}
      {shareGrandparentsModalOpen && (
        <ShareGrandparentsModal
          lang={lang}
          copiedGrandparentsLink={copiedGrandparentsLink}
          onClose={() => setShareGrandparentsModalOpen(false)}
          onOpenGrandparentsNow={() => {
            setShareGrandparentsModalOpen(false);
            navigateToGrandparents();
          }}
          onDownloadOfflineHtml={handleDownloadGrandparentsHtml}
          onCopyLink={handleCopyGrandparentsLink}
        />
      )}

      {/* In-App OpenStreetMap Turn-by-Turn Navigation Drawer/Modal */}
      <InAppNavigationModal
        lang={lang}
        target={inAppNavTarget}
        onClose={() => setInAppNavTarget(null)}
        tripDays={tripDays}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        crossedStops={crossedStops}
        onToggleStopCrossed={toggleStopCrossed}
        onJumpToStopCard={handleJumpToStop}
      />

      {/* Quick Road-Trip Expense & Toll Logger Modal */}
      {(() => {
        const activeDayObj = tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0];
        const nextStopObj =
          activeDayObj.stops.find((s) => !crossedStops[s.id]) ??
          activeDayObj.stops[0] ??
          null;
        return (
          <QuickExpenseModal
            lang={lang}
            isOpen={quickExpenseState.isOpen}
            initialCategory={quickExpenseState.category}
            tripDays={tripDays}
            activeDayNumber={selectedDay}
            activeStop={nextStopObj}
            onClose={() => setQuickExpenseState((prev) => ({ ...prev, isOpen: false }))}
            onAddExpense={addExpense}
            onMarkCngRefilled={markCngRefilled}
          />
        );
      })()}

      {/* End Trip Early & Trim Unvisited Places Modal */}
      <EndTripEarlyModal
        lang={lang}
        isOpen={endTripModalOpen}
        tripDays={tripDays}
        selectedDay={selectedDay}
        crossedStops={crossedStops}
        totalHiddenCount={Object.values(hiddenStopsByDay).reduce((sum, list) => sum + list.length, 0)}
        journeyStatus={journeyStatus}
        onClose={() => setEndTripModalOpen(false)}
        onConfirmEndEarly={(opts) => {
          endTripEarly(opts);
          setEndTripModalOpen(false);
          if (opts.markFinished) {
            navigateToWorkspace('memories', 'reviews');
          }
        }}
        onRestoreAllHidden={() => {
          restoreHiddenStops();
          setEndTripModalOpen(false);
        }}
      />

      {/* Floating Quick-Share Family WhatsApp Check-In Drawer */}
      <div className="print:hidden">
        <FamilyCheckInWidget
          lang={lang}
          isOpen={checkInWidgetOpen}
          onToggleOpen={(next) => {
            setCheckInWidgetOpen(next);
            if (next) setFuelWidgetOpen(false);
          }}
          tripDays={tripDays}
          hiddenStopsByDay={hiddenStopsByDay}
          crossedStops={crossedStops}
          selectedDay={selectedDay}
          driverByStop={driverByStop}
          journeyStatus={journeyStatus}
          liveWeather={liveWeatherPayload}
          weatherLog={weatherLog}
        />

        {/* Floating Quick-Access Trip Fuel Cost & Mileage Widget */}
        <FuelCalculatorWidget
          lang={lang}
          vehicle={activeVehicle}
          isOpen={fuelWidgetOpen}
          onToggleOpen={(next) => {
            setFuelWidgetOpen(next);
            if (next) setCheckInWidgetOpen(false);
          }}
          state={fuelState}
          calc={fuelCalc}
          onUpdateField={updateFuelField}
          onResetDefaults={resetFuelDefaults}
          onOpenFullBreakdown={handleOpenFullFuelCalculator}
        />
      </div>
    </div>
  );
}
