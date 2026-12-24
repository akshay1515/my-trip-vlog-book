import { useState } from 'react';
import {
  BookHeart,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Compass,
  HeartHandshake,
  HeartPulse,
  LayoutDashboard,
  Map as MapIcon,
  Navigation,
  Pencil,
  Play,
  Share2,
  Sparkles,
  Utensils,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import type { TripExpenseSummary } from '../application/hooks/useExpenses';
import { CrewAndCarSection } from '../components/CrewAndCarSection';
import { DayItinerarySection } from '../components/DayItinerarySection';
import { ElderComfortPanel } from '../components/ElderComfortPanel';
import { FamilyMemoryBookSection } from '../components/FamilyMemoryBookSection';
import { FuelCalculatorCard } from '../components/FuelCalculatorCard';
import { HeroParallaxSection } from '../components/HeroParallaxSection';
import { InteractiveRouteMap } from '../components/InteractiveRouteMap';
import { JourneyReviewsSection } from '../components/JourneyReviewsSection';
import { KutchCompanionPanel } from '../components/KutchCompanionPanel';
import { KutchiCuisineSection } from '../components/KutchiCuisineSection';
import { LiveTripCockpit } from '../components/LiveTripCockpit';
import { MedicalEmergencySection } from '../components/MedicalEmergencySection';
import { PaceAndOfflineBriefCard } from '../components/PaceAndOfflineBriefCard';
import { PackingChecklistSection } from '../components/PackingChecklistSection';
import { ParallaxJourneyChapters } from '../components/ParallaxJourneyChapters';
import { RannUtsavScheduleWidget } from '../components/RannUtsavScheduleWidget';
import { RoadTripHelpersSection, type HelperTab } from '../components/RoadTripHelpersSection';
import { RouteWeatherWidget } from '../components/RouteWeatherWidget';
import { ToddlerStoryVideoSection } from '../components/ToddlerStoryVideoSection';
import { TripGallerySection } from '../components/TripGallerySection';
import { TripWorkspaceBar } from '../components/TripWorkspaceBar';
import { ExpenseLedgerTab } from '../components/helpers/ExpenseLedgerTab';
import type { ChapterTabId } from '../components/TripBookChaptersShelf';
import { t, tr } from '../data/tripData';
import type { CityPricePreset, FuelCalcResults, FuelCalcState } from '../hooks/useFuelCalculator';
import type { LiveGpsState } from '../hooks/useLiveGps';
import type {
  AddCustomStopInput,
  AddTripReviewInput,
  SyncStatus,
  UploadGalleryFilesInput,
} from '../hooks/useTripStorage';
import type { RouteWeatherResponse } from '../data/weatherStopsData';
import type { InAppNavTarget } from '../types/navigation';
import type {
  CachedDayBrief,
  ChecklistItem,
  CngRefillState,
  CrossedStopRecord,
  CustomBreakCategory,
  CustomBreakPreset,
  CustomRoadTripActivity,
  CustomTripStop,
  DayScheduleOverride,
  DriverId,
  DriverShiftState,
  ElderComfortNudge,
  ElderComfortState,
  ElderNudgeKind,
  ExpenseCategory,
  GalleryMediaItem,
  JourneyStatus,
  JourneyWeatherSnapshot,
  Lang,
  LivePulseMode,
  LiveTripPulseState,
  PacePlannerSettings,
  RoadTripActivityMode,
  StopScheduleOverride,
  ToddlerRoutineConfig,
  TripDay,
  TripExpenseItem,
  TripMeta,
  TripReviewItem,
  TripStatus,
  TripStop,
  VehicleProfile,
} from '../types/trip';
import { formatChapterIndex, partitionTripsForBook } from '../utils/tripChapters';

interface ChapterWorkspaceViewProps {
  lang: Lang;
  onSelectLang: (lang: Lang) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeTab: ChapterTabId;
  onChangeTab: (tab: ChapterTabId, sectionId?: string) => void;
  onBackToBookshelf: () => void;
  isSignedIn: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  authError: string | null;
  onOpenCloudSync: () => void;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  isKutchTrip: boolean;
  onSelectTrip: (tripId: string) => void;
  onOpenEditTrip: () => void;
  onQuickStatusChange: (status: TripStatus) => void;
  onPublishToUpcoming: () => void;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
  hiddenStopsByDay: Record<number, TripStop[]>;
  crossedStops: Record<string, CrossedStopRecord>;
  onToggleStopCrossed: (stopId: string) => void;
  driverByStop: Record<string, DriverId>;
  onToggleDriver: (stopId: string) => void;
  onResetDrivers: () => void;
  driverShift: DriverShiftState;
  onStartDriverShift: (driver?: DriverId) => void;
  onSwapAndLogDriverShift: (options?: { stopLabel?: string; note?: string }) => void;
  onLogDriverBreakReset: (note?: string) => void;
  onClearDriverShiftLogs: () => void;
  activeVehicle: VehicleProfile;
  onSelectVehicle: (vehicle: VehicleProfile) => void;
  onResetVehicle: () => void;
  cngRefill?: CngRefillState;
  onMarkCngRefilled: (stationName?: string) => void;
  toddlerRoutine: ToddlerRoutineConfig;
  onUpdateToddlerRoutine: (patch: Partial<ToddlerRoutineConfig>) => void;
  onResetToddlerRoutine: () => void;
  customBreaks: CustomBreakPreset[];
  onAddCustomBreak: (input: {
    label: string;
    minutes: number;
    category: CustomBreakCategory;
  }) => CustomBreakPreset;
  onRemoveCustomBreak: (id: string) => void;
  customActivities: CustomRoadTripActivity[];
  onAddCustomActivity: (input: {
    mode: RoadTripActivityMode;
    title: string;
    durationMinutes: number;
    description: string;
    bestForDay: string;
  }) => CustomRoadTripActivity;
  onRemoveCustomActivity: (id: string) => void;
  updateDayOverride: (dayNumber: number, override: DayScheduleOverride) => void;
  updateStopOverride: (stopId: string, override: StopScheduleOverride) => void;
  toggleHideStop: (stopId: string) => void;
  restoreHiddenStops: (stopIds?: string[]) => void;
  moveStopOrder: (dayNumber: number, stopId: string, direction: 'up' | 'down') => void;
  resetDaySchedule: (dayNumber: number) => void;
  addCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop>;
  removeCustomStop: (stopId: string) => Promise<void>;
  addTripDay: () => void;
  removeTripDay: (dayNumber: number) => void;
  journeyStatus: JourneyStatus;
  onStartJourney: () => void;
  onSetJourneyFinished: (finished: boolean) => void;
  onUpdateJourneySummary: (updates: Partial<JourneyStatus>) => void;
  onOpenEndTripEarly: () => void;
  liveGps: LiveGpsState;
  onToggleLiveGps: () => void;
  liveStatus?: LiveTripPulseState;
  onUpdateLivePulse: (
    mode: LivePulseMode,
    options?: { dayNumber?: number; stopId?: string; stopTitle?: string },
  ) => void;
  elderComfort: ElderComfortState;
  onSendElderNudge: (
    kind: ElderNudgeKind,
    options?: {
      senderRole?: ElderComfortNudge['senderRole'];
      senderLabel?: string;
      note?: string;
      dayNumber?: number;
      stopId?: string;
      stopTitle?: string;
    },
  ) => void;
  onRespondElderNudge: (
    action: 'acknowledge' | 'resolve',
    options?: {
      driverReply?: string;
      etaMinutes?: number;
      responderLabel?: string;
    },
  ) => void;
  onClearElderNudge: () => void;
  paceSettings: PacePlannerSettings;
  cachedDayBriefs: Record<number, CachedDayBrief>;
  onSetDayDepartureShift: (dayNumber: number, shiftMinutes: number) => void;
  onSetSunsetAlertThreshold: (minutes: number) => void;
  onCacheDayBrief: (dayNumber: number, lang: Lang, offlineNote?: string) => void;
  onCacheAllDayBriefs: (lang: Lang) => void;
  onUpdateCachedBriefNote: (dayNumber: number, note: string, lang: Lang) => void;
  weatherLog: JourneyWeatherSnapshot[];
  onCaptureWeatherNow: (payload?: RouteWeatherResponse | null) => void;
  onWeatherDataUpdate: (payload: RouteWeatherResponse) => void;
  checkedIds: Record<string, boolean>;
  customItems: ChecklistItem[];
  onToggleChecked: (id: string) => void;
  onAddCustomItem: (item: ChecklistItem) => void;
  onRemoveCustomItem: (id: string) => void;
  onClearAllChecked: () => void;
  preflightChecks: Record<string, boolean>;
  onTogglePreflightCheck: (id: string) => void;
  onResetPreflightChecks: () => void;
  dayNotes: Record<number, string>;
  onUpdateDayNote: (dayNumber: number, text: string) => void;
  dailyHighlights: Record<number, string>;
  onUpdateDailyHighlight: (dayNumber: number, text: string) => void;
  galleryItems: GalleryMediaItem[];
  onUploadGalleryFiles: (input: UploadGalleryFilesInput) => Promise<GalleryMediaItem[]>;
  onUpdateGalleryMedia: (
    id: string,
    updates: { caption?: string; dayNumber?: number; stopId?: string },
  ) => Promise<GalleryMediaItem>;
  onDeleteGalleryMedia: (id: string) => Promise<void>;
  galleryUploadTarget: { dayNumber: number; stopId: string; nonce: number } | null;
  activeLightboxItemId: string | null;
  onChangeLightboxItemId: (id: string | null) => void;
  onQuickAddMedia: (dayNumber: number, stopId: string) => void;
  onOpenGalleryMedia: (itemId: string) => void;
  reviews: TripReviewItem[];
  onAddReview: (input: AddTripReviewInput) => Promise<TripReviewItem>;
  onDeleteReview: (id: string) => Promise<void>;
  tastedDishIds: string[];
  onToggleDishTasted: (dishId: string) => void;
  onResetTastedDishes: () => void;
  onSeedTastedDishesIfEmpty: (legacyIds: string[]) => void;
  expenses: TripExpenseItem[];
  expenseSummary: TripExpenseSummary;
  onOpenQuickExpense: (defaultCategory?: ExpenseCategory) => void;
  onDeleteExpense: (id: string) => void;
  fuelState: FuelCalcState;
  fuelCalc: FuelCalcResults;
  onUpdateFuelField: <K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => void;
  onApplyFuelCityPreset: (preset: CityPricePreset) => void;
  onResetFuelDefaults: () => void;
  onBuildFuelSummaryText: (lang: Lang) => string;
  requestedHelperTab: { tab: HelperTab; nonce: number } | null;
  onOpenHelperTab: (tab: HelperTab) => void;
  onOpenFuelWidget: () => void;
  onOpenCheckInWidget: () => void;
  onOpenOfflineMapGuide: () => void;
  onOpenShareGrandparents: () => void;
  onOpenGrandparentsView: () => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
  onJumpToStop: (dayNumber: number, stopId: string) => void;
  readinessPct: number;
}

export function ChapterWorkspaceView({
  lang,
  onSelectLang,
  theme,
  onToggleTheme,
  activeTab,
  onChangeTab,
  onBackToBookshelf,
  isSignedIn,
  syncStatus,
  syncError,
  authError,
  onOpenCloudSync,
  availableTrips,
  activeTripMeta,
  isKutchTrip,
  onSelectTrip,
  onOpenEditTrip,
  onQuickStatusChange,
  onPublishToUpcoming,
  tripDays,
  selectedDay,
  onSelectDay,
  hiddenStopsByDay,
  crossedStops,
  onToggleStopCrossed,
  driverByStop,
  onToggleDriver,
  onResetDrivers,
  driverShift,
  onStartDriverShift,
  onSwapAndLogDriverShift,
  onLogDriverBreakReset,
  onClearDriverShiftLogs,
  activeVehicle,
  onSelectVehicle,
  onResetVehicle,
  cngRefill,
  onMarkCngRefilled,
  toddlerRoutine,
  onUpdateToddlerRoutine,
  onResetToddlerRoutine,
  customBreaks,
  onAddCustomBreak,
  onRemoveCustomBreak,
  customActivities,
  onAddCustomActivity,
  onRemoveCustomActivity,
  updateDayOverride,
  updateStopOverride,
  toggleHideStop,
  restoreHiddenStops,
  moveStopOrder,
  resetDaySchedule,
  addCustomStop,
  removeCustomStop,
  addTripDay,
  removeTripDay,
  journeyStatus,
  onStartJourney,
  onSetJourneyFinished,
  onUpdateJourneySummary,
  onOpenEndTripEarly,
  liveGps,
  onToggleLiveGps,
  liveStatus,
  onUpdateLivePulse,
  elderComfort,
  onSendElderNudge,
  onRespondElderNudge,
  onClearElderNudge,
  paceSettings,
  cachedDayBriefs,
  onSetDayDepartureShift,
  onSetSunsetAlertThreshold,
  onCacheDayBrief,
  onCacheAllDayBriefs,
  onUpdateCachedBriefNote,
  weatherLog,
  onCaptureWeatherNow,
  onWeatherDataUpdate,
  checkedIds,
  customItems,
  onToggleChecked,
  onAddCustomItem,
  onRemoveCustomItem,
  onClearAllChecked,
  preflightChecks,
  onTogglePreflightCheck,
  onResetPreflightChecks,
  dayNotes,
  onUpdateDayNote,
  dailyHighlights,
  onUpdateDailyHighlight,
  galleryItems,
  onUploadGalleryFiles,
  onUpdateGalleryMedia,
  onDeleteGalleryMedia,
  galleryUploadTarget,
  activeLightboxItemId,
  onChangeLightboxItemId,
  onQuickAddMedia,
  onOpenGalleryMedia,
  reviews,
  onAddReview,
  onDeleteReview,
  tastedDishIds,
  onToggleDishTasted,
  onResetTastedDishes,
  onSeedTastedDishesIfEmpty,
  expenses,
  expenseSummary,
  onOpenQuickExpense,
  onDeleteExpense,
  fuelState,
  fuelCalc,
  onUpdateFuelField,
  onApplyFuelCityPreset,
  onResetFuelDefaults,
  onBuildFuelSummaryText,
  requestedHelperTab,
  onOpenHelperTab,
  onOpenFuelWidget,
  onOpenCheckInWidget,
  onOpenOfflineMapGuide,
  onOpenShareGrandparents,
  onOpenGrandparentsView,
  onNavigateInApp,
  onJumpToStop,
  readinessPct,
}: ChapterWorkspaceViewProps) {
  const [liveCockpitOpen, setLiveCockpitOpen] = useState(false);
  const [helpersDrawerOpen, setHelpersDrawerOpen] = useState(false);
  const [budgetViewMode, setBudgetViewMode] = useState<'all' | 'expenses' | 'packing'>('all');
  const [localGuideTab, setLocalGuideTab] = useState<'cuisine' | 'festivals'>('cuisine');
  const [visualStoryExpanded, setVisualStoryExpanded] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { chapterNumberByTripId } = partitionTripsForBook(availableTrips);
  const chapterNumber = chapterNumberByTripId[activeTripMeta.id] ?? 1;

  const activeDayObj = tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0];
  const nextStopObj =
    activeDayObj.stops.find((s) => !crossedStops[s.id]) ?? activeDayObj.stops[0] ?? null;
  const currentDriver = driverShift.shiftStartedAt
    ? driverShift.activeDriver
    : nextStopObj
      ? driverByStop[nextStopObj.id] ?? nextStopObj.defaultDriver ?? 'me'
      : 'me';

  const navTabs: {
    id: ChapterTabId;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
  }[] = [
    {
      id: 'overview',
      label: tr(lang, 'Overview', 'સારાંશ', 'सारांश'),
      mobileLabel: tr(lang, 'Home', 'મુખ્ય', 'मुख्य'),
      icon: LayoutDashboard,
    },
    {
      id: 'itinerary',
      label: tr(lang, 'Itinerary', 'પ્રવાસ પ્લાન', 'समय-सारणी'),
      mobileLabel: tr(lang, 'Plan', 'પ્લાન', 'प्लान'),
      icon: CalendarDays,
    },
    {
      id: 'map',
      label: tr(lang, 'Map & Drive', 'મેપ અને ડ્રાઇવ', 'मैप व ड्राइव'),
      mobileLabel: tr(lang, 'Map', 'મેપ', 'मैप'),
      icon: MapIcon,
    },
    {
      id: 'budget',
      label: tr(lang, 'Budget & Packing', 'બજેટ અને પેકિંગ', 'बजट व पैकिंग'),
      mobileLabel: tr(lang, 'Budget', 'બજેટ', 'बजट'),
      icon: Wallet,
    },
    {
      id: 'care',
      label: tr(lang, 'Care & Guide', 'સુરક્ષા અને ગાઇડ', 'सुरक्षा व गाइड'),
      mobileLabel: tr(lang, 'Care', 'સુરક્ષા', 'सुरक्षा'),
      icon: HeartPulse,
    },
    {
      id: 'memories',
      label: tr(lang, 'Memories & Book', 'યાદો અને બુક', 'यादें व पुस्तक'),
      mobileLabel: tr(lang, 'Book', 'બુક', 'पुस्तक'),
      icon: BookHeart,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#111315] text-[#18181B] dark:text-[#F4F4F5] flex flex-col">
      {/* Sticky Chapter Header */}
      <TripWorkspaceBar
        lang={lang}
        availableTrips={availableTrips}
        activeTripMeta={activeTripMeta}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onSelectLang={onSelectLang}
        isSignedIn={isSignedIn}
        syncStatus={syncStatus}
        syncError={syncError}
        authError={authError}
        onBackToBookshelf={onBackToBookshelf}
        onSelectTrip={onSelectTrip}
        onOpenEditTrip={onOpenEditTrip}
        onQuickStatusChange={onQuickStatusChange}
        onShareOrExport={() => onChangeTab('memories')}
        onPublishToUpcoming={onPublishToUpcoming}
        onOpenCloudSync={onOpenCloudSync}
      />

      {/* Desktop Sidebar + Focused Content Area */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-12 flex gap-8 items-start">
        {/* Clean Desktop Left Sidebar */}
        <aside
          aria-label={tr(lang, 'Chapter sections', 'ચેપ્ટર વિભાગો', 'अध्याय अनुभाग')}
          className="hidden lg:flex w-56 shrink-0 flex-col gap-1.5 sticky top-20 print:hidden"
        >
          <div className="px-3 pb-3 mb-1 border-b border-[#E5DFD3] dark:border-[#2A2F37]">
            <p className="font-mono-num text-[11px] font-semibold text-[#C2410C] dark:text-[#F97316]">
              {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {formatChapterIndex(chapterNumber)}
            </p>
            <p className="font-display text-base font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate mt-0.5">
              {activeTripMeta.title}
            </p>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">
              {activeTripMeta.destination}
            </p>
          </div>

          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[42px] w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] text-[#C2410C] dark:text-[#F97316] font-semibold'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F3EFE8] dark:hover:bg-[#181B1F] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <div className="mt-4 pt-4 border-t border-[#E5DFD3] dark:border-[#2A2F37] space-y-2 px-1">
            <button
              type="button"
              onClick={() => setLiveCockpitOpen(true)}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{tr(lang, 'Launch Live Cockpit', 'લાઇવ કોકપિટ ખોલો', 'लाइव कॉकपिट खोलें')}</span>
            </button>
          </div>
        </aside>

        {/* Active Tab Workspace Canvas */}
        <main className="flex-1 min-w-0 space-y-8">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Calm Editorial Chapter Intro */}
              <section className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] p-6 sm:p-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <p className="font-mono-num text-xs font-medium text-[#C2410C] dark:text-[#F97316]">
                      {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {formatChapterIndex(chapterNumber)} ·{' '}
                      {activeTripMeta.origin
                        ? `${activeTripMeta.origin} → ${activeTripMeta.destination}`
                        : activeTripMeta.destination}
                      {activeTripMeta.startDate ? ` · ${activeTripMeta.startDate}` : ''}
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
                      {activeTripMeta.title}
                    </h1>
                    <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      {tripDays.length} {tr(lang, 'days', 'દિવસ', 'दिन')} · ~
                      {fuelState.totalKm.toLocaleString('en-IN')} km ·{' '}
                      {tr(lang, 'Readiness', 'તૈયારી', 'तैयारी')} {readinessPct}% ·{' '}
                      {tr(lang, 'Logged Spend', 'કુલ ખર્ચ', 'कुल खर्च')} ₹
                      {expenseSummary.totalSpend.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeTab('itinerary')}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-[#FAF8F5] dark:text-[#111315] text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      <CalendarDays className="w-4 h-4" />
                      <span>{tr(lang, 'Open Itinerary', 'પ્રવાસ પ્લાન ખોલો', 'यात्रा योजना खोलें')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onChangeTab('map');
                        setLiveCockpitOpen(true);
                      }}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Compass className="w-4 h-4" />
                      <span>{tr(lang, 'Launch Live Cockpit', 'લાઇવ કોકપિટ ખોલો', 'लाइव कॉकपिट खोलें')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenEditTrip}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Edit Info', 'વિગત બદલો', 'विवरण बदलें')}</span>
                    </button>
                  </div>
                </div>
              </section>

              <PaceAndOfflineBriefCard
                lang={lang}
                tripDays={tripDays}
                selectedDay={selectedDay}
                onSelectDay={onSelectDay}
                crossedStops={crossedStops}
                paceSettings={paceSettings}
                cachedDayBriefs={cachedDayBriefs}
                onSetDayDepartureShift={onSetDayDepartureShift}
                onSetSunsetAlertThreshold={onSetSunsetAlertThreshold}
                onCacheDayBrief={onCacheDayBrief}
                onCacheAllDayBriefs={onCacheAllDayBriefs}
                onUpdateCachedBriefNote={onUpdateCachedBriefNote}
                onOpenDayPlan={(dayNum) => {
                  onSelectDay(dayNum);
                  onChangeTab('itinerary');
                }}
                onOpenOfflineMapGuide={onOpenOfflineMapGuide}
                tripMeta={activeTripMeta}
                isKutchTrip={isKutchTrip}
              />

              <RouteWeatherWidget
                lang={lang}
                tripDays={tripDays}
                tripMeta={activeTripMeta}
                isKutchTrip={isKutchTrip}
                selectedDay={selectedDay}
                onJumpToDay={(dayNum) => {
                  onSelectDay(dayNum);
                  onChangeTab('itinerary');
                }}
                journeyStatus={journeyStatus}
                weatherLog={weatherLog}
                onCaptureWeatherNow={onCaptureWeatherNow}
                onJumpToWeatherArchive={() => onChangeTab('memories', 'reviews')}
                onWeatherDataUpdate={onWeatherDataUpdate}
              />

              <CrewAndCarSection
                lang={lang}
                activeVehicle={activeVehicle}
                onSelectVehicle={onSelectVehicle}
                onResetVehicle={onResetVehicle}
                tripMeta={activeTripMeta}
                dayCount={tripDays.length}
                isKutchTrip={isKutchTrip}
              />
            </div>
          )}

          {/* TAB 2: ITINERARY */}
          {activeTab === 'itinerary' && (
            <div className="space-y-5">
              {/* Clean Day Switcher Pills */}
              <div className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {tripDays.map((day) => {
                    const active = day.dayNumber === selectedDay;
                    return (
                      <button
                        key={day.dayNumber}
                        type="button"
                        onClick={() => onSelectDay(day.dayNumber)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#C2410C] text-white'
                            : 'bg-[#FAF8F5] dark:bg-[#20242A] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                        }`}
                      >
                        Day {day.dayNumber}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={addTripDay}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] cursor-pointer whitespace-nowrap"
                >
                  + {tr(lang, 'Add Day', 'દિવસ ઉમેરો', 'दिन जोड़ें')}
                </button>
              </div>

              <DayItinerarySection
                lang={lang}
                tripDays={tripDays}
                hiddenStopsByDay={hiddenStopsByDay}
                selectedDay={selectedDay}
                onSelectDay={onSelectDay}
                driverByStop={driverByStop}
                onToggleDriver={onToggleDriver}
                dayNotes={dayNotes}
                onUpdateDayNote={onUpdateDayNote}
                crossedStops={crossedStops}
                onToggleStopCrossed={onToggleStopCrossed}
                onAddCustomStop={addCustomStop}
                onRemoveCustomStop={(stopId) => void removeCustomStop(stopId)}
                onUpdateDayOverride={updateDayOverride}
                onUpdateStopOverride={updateStopOverride}
                onToggleHideStop={toggleHideStop}
                onMoveStopOrder={moveStopOrder}
                onResetDaySchedule={resetDaySchedule}
                journeyStatus={journeyStatus}
                weatherLogCount={weatherLog.length}
                onStartJourney={onStartJourney}
                onMarkJourneyFinishedAndReview={() => {
                  if (!journeyStatus.isFinished) onSetJourneyFinished(true);
                  onChangeTab('memories', 'reviews');
                }}
                galleryItems={galleryItems}
                onQuickAddMedia={onQuickAddMedia}
                onOpenGalleryMedia={onOpenGalleryMedia}
                toddlerRoutine={toddlerRoutine}
                onUpdateToddlerRoutine={onUpdateToddlerRoutine}
                onResetToddlerRoutine={onResetToddlerRoutine}
                onNavigateInApp={onNavigateInApp}
                onOpenEndTripEarly={onOpenEndTripEarly}
                onRestoreHiddenStops={restoreHiddenStops}
                isKutchTrip={isKutchTrip}
                onAddTripDay={addTripDay}
                onRemoveTripDay={removeTripDay}
              />
            </div>
          )}

          {/* TAB 3: MAP & DRIVE MODE */}
          {activeTab === 'map' && (
            <div className="space-y-6">
              {/* Dedicated Launch Live Cockpit Action Banner */}
              <div className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#C2410C] dark:text-[#F97316]">
                    {tr(lang, 'Road Telemetry & Navigation', 'રોડ નેવિગેશન અને કોકપિટ', 'रोड नेविगेशन व कॉकपिट')}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#18181B] dark:text-[#F4F4F5] mt-0.5">
                    {tr(lang, 'Route Map, Elevation & Drive Mode', 'રૂટ મેપ, ઊંચાઈ અને ડ્રાઇવ મોડ', 'रूट मैप, ऊँचाई और ड्राइव मोड')}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateInApp({
                        mode: 'day',
                        dayNumber: selectedDay,
                        nonce: Date.now(),
                      })
                    }
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>{tr(lang, 'Turn-by-Turn Navigator', 'ફ્રી નેવિગેટર', 'टर्न-बाय-टर्न नेविगेटर')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLiveCockpitOpen(true)}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>{tr(lang, 'Launch Live Cockpit', 'લાઇવ કોકપિટ શરૂ કરો', 'लाइव कॉकपिट खोलें')}</span>
                  </button>
                </div>
              </div>

              <InteractiveRouteMap
                lang={lang}
                tripDays={tripDays}
                selectedDay={selectedDay}
                onSelectDay={onSelectDay}
                onJumpToItinerary={(dayNum) => {
                  onSelectDay(dayNum);
                  onChangeTab('itinerary');
                }}
                onJumpToStopCard={onJumpToStop}
                crossedStops={crossedStops}
                onToggleStopCrossed={onToggleStopCrossed}
                onNavigateInApp={onNavigateInApp}
                isGpsTracking={liveGps.isTracking}
                liveGps={liveGps}
                onToggleLiveGps={onToggleLiveGps}
                tripMeta={activeTripMeta}
                isKutchTrip={isKutchTrip}
              />

              {/* Collapsible Road Trip Helpers (Fuel, CNG, Driver Rotation, Break Timer) */}
              <div className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setHelpersDrawerOpen((prev) => !prev)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] dark:hover:bg-[#20242A] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Wrench className="w-4 h-4 text-[#C2410C] dark:text-[#F97316] shrink-0" />
                    <div>
                      <p className="font-display text-base font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                        {tr(
                          lang,
                          'Road Trip Helpers — Fuel, CNG Stops, Driver Rotation & Break Timer',
                          'રોડ ટ્રિપ હેલ્પર્સ — ફ્યુઅલ, CNG, ડ્રાઇવર ફેરબદલ અને બ્રેક ટાઇમર',
                          'रोड ट्रिप हेल्पर्स — ईंधन, CNG, ड्राइवर रोटेशन व ब्रेक टाइमर',
                        )}
                      </p>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {activeVehicle.name} · {expenses.length} logged expenses
                      </p>
                    </div>
                  </div>
                  {helpersDrawerOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#71717A] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#71717A] shrink-0" />
                  )}
                </button>

                {helpersDrawerOpen && (
                  <div className="border-t border-[#E5DFD3] dark:border-[#2A2F37]">
                    <RoadTripHelpersSection
                      lang={lang}
                      activeVehicle={activeVehicle}
                      driverByStop={driverByStop}
                      onToggleDriver={onToggleDriver}
                      onResetDrivers={onResetDrivers}
                      fuelState={fuelState}
                      fuelCalc={fuelCalc}
                      onUpdateFuelField={onUpdateFuelField}
                      onApplyCityPreset={onApplyFuelCityPreset}
                      onResetFuelDefaults={onResetFuelDefaults}
                      onBuildFuelSummaryText={onBuildFuelSummaryText}
                      requestedTab={requestedHelperTab}
                      driverShift={driverShift}
                      onStartDriverShift={onStartDriverShift}
                      onSwapAndLogDriverShift={onSwapAndLogDriverShift}
                      onLogDriverBreakReset={onLogDriverBreakReset}
                      onClearDriverShiftLogs={onClearDriverShiftLogs}
                      onNavigateInApp={onNavigateInApp}
                      customBreaks={customBreaks}
                      onAddCustomBreak={onAddCustomBreak}
                      onRemoveCustomBreak={onRemoveCustomBreak}
                      customActivities={customActivities}
                      onAddCustomActivity={onAddCustomActivity}
                      onRemoveCustomActivity={onRemoveCustomActivity}
                      expenses={expenses}
                      expenseSummary={expenseSummary}
                      onOpenQuickExpense={onOpenQuickExpense}
                      onDeleteExpense={onDeleteExpense}
                      activeDay={activeDayObj}
                      activeStop={nextStopObj}
                      liveGps={liveGps}
                      onToggleLiveGps={onToggleLiveGps}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: BUDGET & PACKING */}
          {activeTab === 'budget' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    {tr(lang, 'Trip Budget, Fuel & Packing', 'પ્રવાસ બજેટ, ફ્યુઅલ અને પેકિંગ', 'यात्रा बजट, ईंधन व पैकिंग')}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                    {tr(
                      lang,
                      'Track live expenses, fuel cost estimates, and bag checklists side by side.',
                      'ખર્ચનો હિસાબ, ફ્યુઅલ અંદાજ અને પેકિંગ ચેકલિસ્ટ એકસાથે મેનેજ કરો.',
                      'खर्च बही, ईंधन अनुमान और पैकिंग सूची एक साथ प्रबंधित करें।',
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#20242A] border border-[#E5DFD3] dark:border-[#2A2F37]">
                  {(
                    [
                      ['all', tr(lang, 'Side-by-Side', 'બંને સાથે', 'दोनों साथ')],
                      ['expenses', tr(lang, 'Budget & Fuel', 'બજેટ અને ફ્યુઅલ', 'बजट व ईंधन')],
                      ['packing', tr(lang, 'Packing', 'પેકિંગ', 'पैकिंग')],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setBudgetViewMode(key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        budgetViewMode === key
                          ? 'bg-white dark:bg-[#181B1F] text-[#18181B] dark:text-[#F4F4F5] shadow-xs'
                          : 'text-[#52525B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={
                  budgetViewMode === 'all'
                    ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start'
                    : 'space-y-6'
                }
              >
                {(budgetViewMode === 'all' || budgetViewMode === 'expenses') && (
                  <div className={budgetViewMode === 'all' ? 'xl:col-span-6 space-y-6' : 'space-y-6'}>
                    <div className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] p-5">
                      <ExpenseLedgerTab
                        lang={lang}
                        expenses={expenses}
                        summary={expenseSummary}
                        estimatedFuelCost={fuelCalc.totalCost}
                        onOpenQuickExpense={onOpenQuickExpense}
                        onDeleteExpense={onDeleteExpense}
                      />
                    </div>

                    <FuelCalculatorCard
                      lang={lang}
                      vehicle={activeVehicle}
                      state={fuelState}
                      calc={fuelCalc}
                      onUpdateField={onUpdateFuelField}
                      onApplyCityPreset={onApplyFuelCityPreset}
                      onResetDefaults={onResetFuelDefaults}
                      onBuildSummaryText={onBuildFuelSummaryText}
                    />
                  </div>
                )}

                {(budgetViewMode === 'all' || budgetViewMode === 'packing') && (
                  <div className={budgetViewMode === 'all' ? 'xl:col-span-6' : ''}>
                    <PackingChecklistSection
                      lang={lang}
                      checkedIds={checkedIds}
                      customItems={customItems}
                      onToggleChecked={onToggleChecked}
                      onAddCustomItem={onAddCustomItem}
                      onRemoveCustomItem={onRemoveCustomItem}
                      onClearAllChecked={onClearAllChecked}
                      preflightChecks={preflightChecks}
                      onTogglePreflightCheck={onTogglePreflightCheck}
                      onResetPreflightChecks={onResetPreflightChecks}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: CARE & LOCAL GUIDE */}
          {activeTab === 'care' && (
            <div className="space-y-8">
              {/* Quick Family Care & Elders Bar */}
              <section className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                      {tr(lang, 'Family Comfort, Elders Mode & Check-In', 'પરિવાર સુવિધા, વડીલો વ્યૂ અને ચેક-ઇન', 'परिवार सुविधा, बड़े व्यू और चेक-इन')}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                      {tr(
                        lang,
                        'Sync break nudges with parents’ phones, send quick WhatsApp check-ins, or switch to simplified Elders View.',
                        'વડીલોના ફોન સાથે બ્રેક મેસેજ સિંક કરો અથવા સરળ વડીલો વ્યૂ ખોલો.',
                        'बड़ों के फ़ोन से आराम संदेश सिंक करें या सरल बड़े व्यू खोलें।',
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenCheckInWidget}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>{tr(lang, 'Quick Check-In', 'ક્વિક ચેક-ઇન', 'त्वरित चेक-इन')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenShareGrandparents}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] cursor-pointer"
                    >
                      <HeartHandshake className="w-3.5 h-3.5 text-[#C2410C]" />
                      <span>{tr(lang, 'Share Elders Link', 'લિંક શેર કરો', 'लिंक शेयर करें')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenGrandparentsView}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
                    >
                      <HeartHandshake className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Open Elders View', 'વડીલો વ્યૂ ખોલો', 'बड़े व्यू खोलें')}</span>
                    </button>
                  </div>
                </div>

                <ElderComfortPanel
                  lang={lang}
                  elderComfort={elderComfort}
                  activeDriver={currentDriver}
                  activeDayNumber={activeDayObj.dayNumber}
                  nextStop={nextStopObj}
                  onSendNudge={onSendElderNudge}
                  onRespondNudge={onRespondElderNudge}
                  onClearNudge={onClearElderNudge}
                  onLogTeaBreakReset={onLogDriverBreakReset}
                  onNavigateInApp={onNavigateInApp}
                />
              </section>

              {/* Medical Emergency Stops & Triage */}
              <MedicalEmergencySection
                lang={lang}
                activeDay={activeDayObj}
                activeStop={nextStopObj}
                liveGps={liveGps}
                onToggleLiveGps={onToggleLiveGps}
                onNavigateInApp={onNavigateInApp}
                tripMeta={activeTripMeta}
                isKutchTrip={isKutchTrip}
              />

              {/* Modular Destination Guide & AI Companion Plugin */}
              <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] dark:border-[#2A2F37] pb-3">
                  <div>
                    <p className="text-xs font-semibold text-[#C2410C] dark:text-[#F97316]">
                      {tr(lang, 'Modular Destination Plugin', 'સ્થાનિક ગાઇડ પ્લગઇન', 'स्थानीय गाइड प्लगइन')}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                      {isKutchTrip
                        ? tr(
                            lang,
                            'Kutch Local Guide & AI Travel Companion',
                            'કચ્છ સ્થાનિક ગાઇડ અને AI પ્રવાસ સાથી',
                            'कच्छ स्थानीय गाइड और AI यात्रा साथी',
                          )
                        : tr(
                            lang,
                            `${activeTripMeta.destination} Destination Guide & AI Companion`,
                            `${activeTripMeta.destination} પ્રવાસ ગાઇડ અને AI સાથી`,
                            `${activeTripMeta.destination} गंतव्य गाइड और AI साथी`,
                          )}
                    </h2>
                  </div>
                </div>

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
                    onUpdateDayNote(dayNum, existing ? `${existing}\n\n${appendedNote}` : appendedNote);
                  }}
                />

                {isKutchTrip ? (
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#20242A] border border-[#E5DFD3] dark:border-[#2A2F37]">
                      <button
                        type="button"
                        onClick={() => setLocalGuideTab('cuisine')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          localGuideTab === 'cuisine'
                            ? 'bg-white dark:bg-[#181B1F] text-[#18181B] dark:text-[#F4F4F5]'
                            : 'text-[#52525B] dark:text-[#A1A1AA]'
                        }`}
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        <span>{tr(lang, 'Kutchi Cuisine Trail', 'કચ્છી વાનગીઓ', 'कच्छी व्यंजन')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLocalGuideTab('festivals')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          localGuideTab === 'festivals'
                            ? 'bg-white dark:bg-[#181B1F] text-[#18181B] dark:text-[#F4F4F5]'
                            : 'text-[#52525B] dark:text-[#A1A1AA]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{tr(lang, 'Rann Utsav Cultural Schedule', 'રણ ઉત્સવ કાર્યક્રમ', 'रण उत्सव कार्यक्रम')}</span>
                      </button>
                    </div>

                    {localGuideTab === 'cuisine' ? (
                      <KutchiCuisineSection
                        lang={lang}
                        tastedDishIds={tastedDishIds}
                        onToggleDishTasted={onToggleDishTasted}
                        onResetTastedDishes={onResetTastedDishes}
                        onSeedTastedDishes={onSeedTastedDishesIfEmpty}
                        onJumpToDay={(dayNum) => {
                          onSelectDay(dayNum);
                          onChangeTab('itinerary');
                        }}
                        onNavigateInApp={onNavigateInApp}
                      />
                    ) : (
                      <RannUtsavScheduleWidget
                        lang={lang}
                        selectedDay={selectedDay}
                        onSelectDay={onSelectDay}
                        onNavigateInApp={onNavigateInApp}
                      />
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] p-6 space-y-2">
                    <p className="text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA]">
                      {tr(lang, 'Regional Handbook', 'પ્રાદેશિક માર્ગદર્શિકા', 'क्षेत्रीय पुस्तिका')}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                      {activeTripMeta.destination} —{' '}
                      {tr(lang, 'Custom Local Guide Ready via AI Companion', 'AI સાથી દ્વારા સ્થાનિક માહિતી ઉપલબ્ધ છે', 'AI साथी से स्थानीय गाइड उपलब्ध')}
                    </h3>
                    <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      {tr(
                        lang,
                        `Use the AI Companion above to ask about must-try food in ${activeTripMeta.destination}, local transit tips, seasonal timings, or safe family stops and append answers straight to Day ${selectedDay} notes.`,
                        `${activeTripMeta.destination} ના પ્રખ્યાત ભોજન, સ્થાનિક નિયમો અને આરામદાયક સ્થળો માટે ઉપરના AI સાથીને પૂછો.`,
                        `${activeTripMeta.destination} के प्रसिद्ध भोजन, स्थानीय नियम और सुरक्षित पड़ावों के बारे में ऊपर दिए AI साथी से पूछें।`,
                      )}
                    </p>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 6: MEMORIES & BOOK EXPORT */}
          {activeTab === 'memories' && (
            <div className="space-y-8">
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
                chapterNumber={chapterNumber}
              />

              <TripGallerySection
                lang={lang}
                tripDays={tripDays}
                galleryItems={galleryItems}
                crossedStops={crossedStops}
                dayNotes={dayNotes}
                reviews={reviews}
                dailyHighlights={dailyHighlights}
                onUpdateDailyHighlight={onUpdateDailyHighlight}
                onToggleStopCrossed={onToggleStopCrossed}
                onAddCustomStop={addCustomStop}
                onUploadFiles={onUploadGalleryFiles}
                onUpdateMedia={onUpdateGalleryMedia}
                onDeleteMedia={onDeleteGalleryMedia}
                onJumpToStop={onJumpToStop}
                onBackToItinerary={() => onChangeTab('itinerary')}
                uploadTarget={galleryUploadTarget}
                activeLightboxItemId={activeLightboxItemId}
                onChangeLightboxItemId={onChangeLightboxItemId}
              />

              <JourneyReviewsSection
                lang={lang}
                tripDays={tripDays}
                crossedStops={crossedStops}
                activeVehicle={activeVehicle}
                estimatedFuelTotal={fuelCalc.totalCost}
                estimatedTripKm={fuelState.totalKm}
                journeyStatus={journeyStatus}
                weatherLog={weatherLog}
                onCaptureWeatherNow={() => void onCaptureWeatherNow()}
                onSetJourneyFinished={onSetJourneyFinished}
                onUpdateJourneySummary={onUpdateJourneySummary}
                reviews={reviews}
                onAddReview={onAddReview}
                onDeleteReview={onDeleteReview}
                hiddenCount={Object.values(hiddenStopsByDay).reduce((sum, list) => sum + list.length, 0)}
                onOpenEndTripEarly={onOpenEndTripEarly}
                onRestoreAllHidden={() => restoreHiddenStops()}
              />

              {/* Optional Story & Memories Visual Showcase (Hero Parallax, Visual Day Chapters & Story Vlog) */}
              <section className="rounded-2xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] overflow-hidden print:hidden">
                <button
                  type="button"
                  onClick={() => setVisualStoryExpanded((prev) => !prev)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAF8F5] dark:hover:bg-[#20242A] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <BookOpen className="w-4 h-4 text-[#C2410C] dark:text-[#F97316] shrink-0" />
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                        {tr(
                          lang,
                          'Story & Memories Visual Showcase',
                          'વાર્તા અને યાદગાર વિઝ્યુઅલ ઝલક',
                          'कहानी और स्मृति दृश्य झलक',
                        )}
                      </h3>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {tr(
                          lang,
                          'Expand editorial cover stage, day-by-day visual cards, and family story video.',
                          'કવર સ્ટેજ, દિવસ મુજબના ફોટો કાર્ડ્સ અને પરિવાર વાર્તા વિડિયો જુઓ.',
                          'कवर स्टेज, दिन-वार विज़ुअल कार्ड और कहानी वीडियो देखें।',
                        )}
                      </p>
                    </div>
                  </div>
                  {visualStoryExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#71717A] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#71717A] shrink-0" />
                  )}
                </button>

                {visualStoryExpanded && (
                  <div className="border-t border-[#E5DFD3] dark:border-[#2A2F37]">
                    <HeroParallaxSection
                      lang={lang}
                      heroImgFailed={heroImgFailed}
                      onHeroImgError={() => setHeroImgFailed(true)}
                      onOpenFuelWidget={onOpenFuelWidget}
                      onOpenChapters={() => onChangeTab('itinerary')}
                      onOpenRouteMap={() => onChangeTab('map')}
                      totalKm={fuelState.totalKm}
                      activeVehicle={activeVehicle}
                      estimatedFuelCost={fuelCalc.totalCost}
                      tripMeta={activeTripMeta}
                      dayCount={tripDays.length}
                      isKutchTrip={isKutchTrip}
                    />
                    <ParallaxJourneyChapters
                      lang={lang}
                      tripDays={tripDays}
                      selectedDay={selectedDay}
                      crossedStops={crossedStops}
                      onOpenDayPlan={(dayNum) => {
                        onSelectDay(dayNum);
                        onChangeTab('itinerary');
                      }}
                      tripMeta={activeTripMeta}
                      isKutchTrip={isKutchTrip}
                    />
                    {isKutchTrip && <ToddlerStoryVideoSection lang={lang} />}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom 6-Tab Workspace Bar (< lg) */}
      <nav
        aria-label={tr(lang, 'Chapter workspace tabs', 'ચેપ્ટર ટેબ્સ', 'अध्याय टैब्स')}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#FAF8F5]/95 dark:bg-[#111315]/95 backdrop-blur-sm border-t border-[#E5DFD3] dark:border-[#2A2F37] grid grid-cols-6 print:hidden"
      >
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                active
                  ? 'text-[#C2410C] dark:text-[#F97316] font-semibold'
                  : 'text-[#52525B] dark:text-[#A1A1AA]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Full-Screen Live Cockpit Modal Overlay */}
      {liveCockpitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr(lang, 'Live Road Trip Cockpit', 'લાઇવ રોડ ટ્રિપ કોકપિટ', 'लाइव रोड ट्रिप कॉकपिट')}
          className="fixed inset-0 z-50 bg-[#FAF8F5] dark:bg-[#111315] overflow-y-auto"
        >
          <div className="sticky top-0 z-20 bg-[#FAF8F5]/95 dark:bg-[#111315]/95 backdrop-blur-sm border-b border-[#E5DFD3] dark:border-[#2A2F37] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono-num text-[11px] font-semibold text-[#C2410C] dark:text-[#F97316]">
                {tr(lang, 'Live Cockpit Mode', 'લાઇવ કોકપિટ મોડ', 'लाइव कॉकपिट मोड')}
              </p>
              <p className="font-display text-base font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                {activeTripMeta.title} · Day {selectedDay}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLiveCockpitOpen(false)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#181B1F] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{tr(lang, 'Exit Cockpit', 'બહાર નીકળો', 'कॉकपिट बंद करें')}</span>
            </button>
          </div>

          <div className="py-4 pb-12">
            <LiveTripCockpit
              lang={lang}
              tripDays={tripDays}
              selectedDay={selectedDay}
              onSelectDay={onSelectDay}
              crossedStops={crossedStops}
              driverByStop={driverByStop}
              driverShift={driverShift}
              activeVehicle={activeVehicle}
              cngRefill={cngRefill}
              toddlerRoutine={toddlerRoutine}
              journeyStatus={journeyStatus}
              liveGps={liveGps}
              onToggleLiveGps={onToggleLiveGps}
              onToggleStopCrossed={onToggleStopCrossed}
              onToggleDriver={onToggleDriver}
              onStartDriverShift={onStartDriverShift}
              onSwapAndLogDriverShift={onSwapAndLogDriverShift}
              onLogDriverBreakReset={onLogDriverBreakReset}
              onMarkCngRefilled={onMarkCngRefilled}
              onStartJourney={onStartJourney}
              onNavigateInApp={onNavigateInApp}
              onQuickAddMedia={(dayNum, stopId) => {
                setLiveCockpitOpen(false);
                onQuickAddMedia(dayNum, stopId);
              }}
              onOpenHelperTab={(tab) => {
                setLiveCockpitOpen(false);
                onOpenHelperTab(tab);
                setHelpersDrawerOpen(true);
                onChangeTab('map');
              }}
              onOpenCompanion={() => {
                setLiveCockpitOpen(false);
                onChangeTab('care');
              }}
              onOpenCheckIn={onOpenCheckInWidget}
              onJumpToStop={(dayNum, stopId) => {
                setLiveCockpitOpen(false);
                onJumpToStop(dayNum, stopId);
              }}
              totalExpenseSpend={expenseSummary.totalSpend}
              todayExpenseSpend={Math.round(expenseSummary.byDay[selectedDay] ?? 0)}
              onOpenQuickExpense={onOpenQuickExpense}
              onOpenExpenseLedger={() => {
                setLiveCockpitOpen(false);
                onChangeTab('budget');
              }}
              liveStatus={liveStatus}
              onUpdateLivePulse={onUpdateLivePulse}
              elderComfort={elderComfort}
              onOpenElderComfortPanel={() => {
                setLiveCockpitOpen(false);
                onChangeTab('care');
              }}
              paceSettings={paceSettings}
              cachedDayBriefs={cachedDayBriefs}
              onOpenPacePlanner={(dayNum) => {
                setLiveCockpitOpen(false);
                onSelectDay(dayNum);
                onChangeTab('overview');
              }}
              onOpenMedicalEmergency={() => {
                setLiveCockpitOpen(false);
                onChangeTab('care');
              }}
              onSkipStop={toggleHideStop}
              onOpenEndTripEarly={() => {
                setLiveCockpitOpen(false);
                onOpenEndTripEarly();
              }}
              tripMeta={activeTripMeta}
              isKutchTrip={isKutchTrip}
            />
          </div>
        </div>
      )}
    </div>
  );
}
