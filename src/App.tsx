import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Map as MapIcon,
  Menu,
  Navigation,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import {
  IMAGES,
  OSM_OFFLINE_AREA_URL,
  UI_COPY,
  buildFullJourneyOsmUrl,
  t,
  tr,
} from './data/tripData';
import { useTripStorage } from './hooks/useTripStorage';
import { formatINR, useFuelCalculator } from './hooks/useFuelCalculator';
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
import { useTheme } from './hooks/useTheme';
import {
  downloadGrandparentsOfflineHtml,
  getShareableGrandparentsUrl,
  isDevPreviewHost,
} from './utils/shareUrl';
import {
  ParallaxBackdrop,
  ScrollProgressRibbon,
  SmoothScrollProvider,
  useHeroParallax,
} from './components/ParallaxLayer';
import type { InAppNavTarget } from './types/navigation';
import type { Lang, VehicleProfile } from './types/trip';

type ActivePage = 'home' | 'gallery' | 'grandparents';

function readInitialPage(): ActivePage {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  if (
    window.location.pathname === '/grandparents' ||
    params.get('view') === 'grandparents' ||
    window.location.hash === '#grandparents'
  ) {
    return 'grandparents';
  }
  if (window.location.pathname === '/gallery' || window.location.hash === '#gallery') {
    return 'gallery';
  }
  return 'home';
}

interface HeroParallaxSectionProps {
  lang: Lang;
  heroImgFailed: boolean;
  onHeroImgError: () => void;
  onOpenFuelWidget: () => void;
  totalKm: number;
  activeVehicle: VehicleProfile;
  estimatedFuelCost: number;
}

function HeroParallaxSection({
  lang,
  heroImgFailed,
  onHeroImgError,
  onOpenFuelWidget,
  totalKm,
  activeVehicle,
  estimatedFuelCost,
}: HeroParallaxSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const {
    prefersReducedMotion,
    bgPhotoY,
    bgPhotoScale,
    bgPhotoOpacity,
    bgSunX,
    bgSunY,
    headlineY,
    headlineOpacity,
    captionY,
    statsY,
  } = useHeroParallax(heroRef);

  return (
    <section ref={heroRef} className="relative overflow-x-clip">
      {/* Full-Bleed Cinematic Curtain Parallax Stage */}
      <div className="relative min-h-[74vh] lg:min-h-[80vh] w-full overflow-hidden bg-[#12100E] flex flex-col justify-between">
        {/* Oversized Background Road-to-Heaven Photograph */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[10%] -inset-y-[26%] overflow-hidden"
        >
          {!heroImgFailed ? (
            <motion.img
              src={IMAGES.heroRoadToHeaven}
              alt={t(UI_COPY.hero.photoCredit, lang)}
              referrerPolicy="no-referrer"
              onError={onHeroImgError}
              style={
                prefersReducedMotion
                  ? undefined
                  : { y: bgPhotoY, scale: bgPhotoScale, opacity: bgPhotoOpacity }
              }
              className="w-full h-full object-cover will-change-transform"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1D3557] via-[#1C232B] to-[#12100E]" />
          )}

          {/* Shifting warm Rann desert sun glow */}
          {!prefersReducedMotion && (
            <motion.div
              style={{ x: bgSunX, y: bgSunY }}
              className="absolute -top-24 right-[8%] w-[540px] h-[540px] rounded-full bg-[radial-gradient(circle,rgba(244,185,114,0.22)_0%,rgba(196,69,43,0.08)_42%,rgba(196,69,43,0)_72%)] mix-blend-screen will-change-transform"
            />
          )}
        </div>

        {/* Measured Contrast Scrims for Razor-Sharp WCAG AA Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12100E]/74 via-[#12100E]/42 to-[#12100E]/88"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#12100E]/78 via-[#12100E]/34 to-transparent"
        />

        {/* Top Route Line Metadata (clean unboxed text) */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-[13px] text-[#FAF8F4]/82">
          <span className="font-medium text-[#F4B972]">{t(UI_COPY.hero.kicker, lang)}</span>
          <span className="font-mono-num tabular-nums text-[#FAF8F4]/78">
            {tr(
              lang,
              `NH-27 · Road to Heaven · ~${totalKm.toLocaleString('en-IN')} km`,
              `NH-27 · રોડ ટુ હેવન · ~${totalKm.toLocaleString('en-IN')} કિ.મી.`,
              `NH-27 · रोड टू हेवन · ~${totalKm.toLocaleString('en-IN')} किमी`,
            )}
          </span>
        </div>

        {/* Center Foreground Editorial Typography & Actions (Lifts faster than background photo) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          style={
            prefersReducedMotion
              ? undefined
              : { y: headlineY, opacity: headlineOpacity }
          }
          className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 will-change-transform"
        >
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] font-semibold tracking-tight text-[#FAF8F4] leading-[1.06]">
              {t(UI_COPY.hero.headline, lang)}
            </h1>
            <p className="mt-5 text-[15px] sm:text-lg leading-relaxed text-[#FAF8F4]/86 max-w-2xl">
              {t(UI_COPY.hero.lead, lang)}
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#chapters"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C4452B] text-[#FAF8F4] text-sm font-semibold hover:bg-[#AA3720] transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {tr(lang, 'Scroll 6-Day Chapters', '૬-દિવસની ઝલક સ્ક્રોલ કરો', '6-दिनों की झलक स्क्रॉल करें')}
                </span>
                <ArrowDown className="w-4 h-4" />
              </a>
              <a
                href="#route"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/25 bg-black/35 backdrop-blur-xs text-[#FAF8F4] text-sm font-medium hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <MapIcon className="w-4 h-4 text-[#F4B972]" />
                <span>{t(UI_COPY.hero.ctaSecondary, lang)}</span>
              </a>
            </div>
          </div>
        </motion.div>

        {/* Bottom Foreground Photo Credit */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
          <motion.p
            style={prefersReducedMotion ? undefined : { y: captionY }}
            className="pt-4 border-t border-white/15 text-xs sm:text-sm text-[#FAF8F4]/78 font-medium max-w-md will-change-transform"
          >
            {t(UI_COPY.hero.photoCredit, lang)}
          </motion.p>
        </div>
      </div>

      {/* Full-Width 4-Column Operational Summary Strip Anchored Below Full-Bleed Stage */}
      <div className="bg-[#FAF8F4] dark:bg-[#161412] border-b border-[#E4DBCB] dark:border-[#302A24]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.dl
            style={prefersReducedMotion ? undefined : { y: statsY }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-5 py-5 will-change-transform"
          >
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.days.label, lang)}</dt>
              <dd className="mt-1 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(UI_COPY.stats.days.value, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.distance.label, lang)}</dt>
              <dd className="mt-1 font-mono-num tabular-nums text-xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                ~{totalKm.toLocaleString('en-IN')} km
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.vehicle.label, lang)}</dt>
              <dd className="mt-1 font-mono-num tabular-nums text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {formatINR(estimatedFuelCost)}
              </dd>
              <button
                type="button"
                onClick={onOpenFuelWidget}
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#2E634D] dark:text-[#6EC29E] hover:underline underline-offset-2 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(
                    lang,
                    'Open Fuel Estimator',
                    'ફ્યુઅલ ગણતરી ખોલો',
                    'ईंधन कैलकुलेटर खोलें',
                  )}
                </span>
              </button>
            </div>
            <div>
              <dt className="text-xs text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.stats.crew.label, lang)}</dt>
              <dd className="mt-1 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(UI_COPY.stats.crew.value, lang)}
              </dd>
            </div>
          </motion.dl>
        </div>
      </div>
    </section>
  );
}

export default function App() {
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
    moveStopOrder,
    resetDaySchedule,
    journeyStatus,
    weatherLog,
    startJourney,
    captureWeatherSnapshot,
    setJourneyFinished,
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
    galleryItems,
    syncStatus,
    lastSyncedAt,
    refreshFromServer,
    uploadGalleryFiles,
    updateGalleryItem,
    deleteGalleryItem,
  } = useTripStorage();

  const {
    state: fuelState,
    calc: fuelCalc,
    updateField: updateFuelField,
    applyCityPreset: applyFuelCityPreset,
    resetDefaults: resetFuelDefaults,
    buildSummaryText: buildFuelSummaryText,
  } = useFuelCalculator(activeVehicle);

  const { theme, toggleTheme } = useTheme();
  const [activePage, setActivePage] = useState<ActivePage>(readInitialPage);
  const [selectedDay, setSelectedDay] = useState(1);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedGrandparentsLink, setCopiedGrandparentsLink] = useState(false);
  const [shareGrandparentsModalOpen, setShareGrandparentsModalOpen] = useState(false);
  const [offlineMapModalOpen, setOfflineMapModalOpen] = useState(false);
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
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Sync browser Back/Forward navigation between Home & dedicated Gallery page
  useEffect(() => {
    const onPopState = () => {
      setActivePage(readInitialPage());
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreMenuOpen(false);
        setMobileNavOpen(false);
        setShareGrandparentsModalOpen(false);
        setOfflineMapModalOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setMoreMenuOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(target)) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const handleBrandClick = () => {
    navigateToHomeSection();
  };

  const navigateToGallery = useCallback(() => {
    setMoreMenuOpen(false);
    setMobileNavOpen(false);
    setActivePage('gallery');
    if (window.location.pathname !== '/gallery') {
      window.history.pushState({ page: 'gallery' }, '', '/gallery');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToGrandparents = useCallback(() => {
    setMoreMenuOpen(false);
    setMobileNavOpen(false);
    setActivePage('grandparents');
    window.history.pushState({ page: 'grandparents' }, '', '/?view=grandparents');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToHomeSection = useCallback((sectionId?: string) => {
    setMoreMenuOpen(false);
    setMobileNavOpen(false);
    const wasSubPage =
      window.location.pathname !== '/' ||
      window.location.search.includes('view=grandparents') ||
      activePage !== 'home';
    setActivePage('home');
    const nextUrl = sectionId ? `/#${sectionId}` : '/';
    if (wasSubPage) {
      window.history.pushState({ page: 'home' }, '', nextUrl);
    }

    if (!sectionId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    window.setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, wasSubPage ? 90 : 0);
  }, [activePage]);

  const handleJumpToItinerary = (dayNumber: number) => {
    setSelectedDay(dayNumber);
    navigateToHomeSection('itinerary');
  };

  const handleJumpToStop = (dayNumber: number, stopId: string) => {
    const wasGallery = activePage === 'gallery';
    setSelectedDay(dayNumber);
    setActivePage('home');
    if (wasGallery || window.location.pathname !== '/') {
      window.history.pushState({ page: 'home' }, '', `/#itinerary`);
    }
    window.setTimeout(() => {
      const stopEl = document.getElementById(`stop-${stopId}`) ?? document.getElementById('itinerary');
      if (stopEl) {
        stopEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, wasGallery ? 140 : 80);
  };

  const handleQuickAddMedia = (dayNumber: number, stopId: string) => {
    setGalleryUploadTarget({ dayNumber, stopId, nonce: Date.now() });
    navigateToGallery();
  };

  const handleOpenGalleryMedia = (itemId: string) => {
    setActiveLightboxItemId(itemId);
    navigateToGallery();
  };

  const handleOpenFullFuelCalculator = useCallback(() => {
    const wasGallery = activePage === 'gallery';
    setRequestedHelperTab({ tab: 'calculator', nonce: Date.now() });
    setActivePage('home');
    if (wasGallery || window.location.pathname !== '/') {
      window.history.pushState({ page: 'home' }, '', '/#fuel-calculator');
    }
    window.setTimeout(() => {
      const target =
        document.getElementById('fuel-calculator') ?? document.getElementById('helpers');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, wasGallery ? 120 : 60);
  }, [activePage]);

  const handleMarkJourneyFinishedAndReview = useCallback(() => {
    if (!journeyStatus.isFinished) {
      setJourneyFinished(true);
    }
    navigateToHomeSection('reviews');
  }, [journeyStatus.isFinished, setJourneyFinished, navigateToHomeSection]);

  const handleNavigateInApp = useCallback((target: InAppNavTarget) => {
    setInAppNavTarget({ ...target, nonce: target.nonce ?? Date.now() });
  }, []);

  const handleCopySummary = async () => {
    const header = tr(
      lang,
      'KUTCH YATRA — Master 6-Day Family Road Trip (19–24 Dec 2026)',
      'કચ્છ યાત્રા — માસ્ટર ૬-દિવસનો પરિવાર રોડ પ્રવાસ (૧૯–૨૪ ડિસે. ૨૦૨૬)',
      'कच्छ यात्रा — मास्टर 6-दिवसीय पारिवारिक रोड ट्रिप (19–24 दिसंबर 2026)',
    );

    const lines = tripDays.map((d) => {
      const crossedCount = d.stops.filter((s) => Boolean(crossedStops[s.id])).length;
      const crossedWord = tr(lang, 'crossed', 'પૂર્ણ', 'पूर्ण');
      const routeLbl = tr(lang, 'Route', 'રૂટ', 'रूट');
      const stayLbl = tr(lang, 'Stay', 'રોકાણ', 'रात्रि विश्राम');
      return `${t(d.dateShort, lang)} — ${t(d.title, lang)} (~${d.totalKm} km · ~${d.pureDriveHours} hrs · ${crossedCount}/${d.stops.length} ${crossedWord})\n  ${routeLbl}: ${t(d.routeSummary, lang)}\n  ${stayLbl}: ${t(d.stayBase, lang)}`;
    });

    const summary = `${header}\n\n${lines.join('\n\n')}\n\n${t(UI_COPY.footer.blessing, lang)}`;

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
    });
  };

  if (activePage === 'grandparents') {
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
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onRefreshSync={() => void refreshFromServer()}
        onExitSimpleView={() => navigateToHomeSection()}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FAF8F4] dark:bg-[#12100E] text-[#1D1A17] dark:text-[#F4EFE6] flex flex-col overflow-x-clip">
      {/* Global Lenis Inertial Smooth Scrolling (bdsn.club-style silky momentum) */}
      <SmoothScrollProvider />

      {/* Subtle Multi-Depth Ambient Kutch Parallax Backdrop */}
      <ParallaxBackdrop />

      {/* Strict 3-Zone Top Bar Contract */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 bg-[#FAF8F4]/95 dark:bg-[#12100E]/95 backdrop-blur-sm border-b border-[#E4DBCB] dark:border-[#302A24]"
      >
        <ScrollProgressRibbon />
        <div className="max-w-6xl h-16 mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={handleBrandClick}
            className="group inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] rounded-lg"
          >
            <AppLogo size="md" />
            <span>{t(UI_COPY.brand, lang)}</span>
          </button>

          {/* Zone 2: Clean Primary Navigation (4 top links + More dropdown) */}
          <nav
            aria-label={tr(lang, 'Primary navigation', 'મુખ્ય નેવિગેશન', 'मुख्य नेविगेशन')}
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5E564C] dark:text-[#B5AA9B]"
          >
            <button
              type="button"
              onClick={() => navigateToHomeSection('route')}
              className="hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(UI_COPY.nav.route, lang)}
            </button>
            <button
              type="button"
              onClick={() => navigateToHomeSection('itinerary')}
              className="hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(UI_COPY.nav.itinerary, lang)}
            </button>
            <button
              type="button"
              onClick={() => navigateToHomeSection('weather')}
              className="hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tr(lang, 'Weather', 'હવામાન', 'मौसम')}
            </button>
            <button
              type="button"
              onClick={navigateToGallery}
              className={`hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'gallery'
                  ? 'text-[#1D3557] dark:text-[#88B4EB] font-semibold underline underline-offset-4'
                  : ''
              }`}
            >
              {tr(lang, 'Gallery', 'ગેલેરી', 'गैलरी')}
            </button>

            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                aria-expanded={moreMenuOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  moreMenuOpen ? 'text-[#1D3557] dark:text-[#88B4EB]' : ''
                }`}
              >
                <span>{tr(lang, 'More', 'વધુ', 'और')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    moreMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {moreMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-3 w-52 rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] shadow-[0_12px_32px_rgba(29,26,23,0.10)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] py-1.5 z-50"
                >
                  {[
                    {
                      id: 'story',
                      label: tr(lang, 'Story Video', 'સ્ટોરી વિડિયો', 'स्टोरी वीडियो'),
                    },
                    {
                      id: 'cuisine',
                      label: tr(lang, 'Kutchi Food', 'કચ્છી સ્વાદ', 'कच्छी स्वाद'),
                    },
                    {
                      id: 'crew',
                      label: t(UI_COPY.nav.crew, lang),
                    },
                    {
                      id: 'helpers',
                      label: t(UI_COPY.nav.cng, lang),
                    },
                    {
                      id: 'checklist',
                      label: t(UI_COPY.nav.checklist, lang),
                    },
                    {
                      id: 'reviews',
                      label: tr(lang, 'Tips & Reviews', 'ટિપ્સ અને રિવ્યુ', 'टिप्स और समीक्षाएं'),
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToHomeSection(item.id)}
                      className="w-full text-left px-4 py-2 text-sm text-[#3F3A34] dark:text-[#D5CCC0] hover:bg-[#FAF8F4] dark:hover:bg-[#26211C] hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                  <div className="my-1 border-t border-[#EFE8DA] dark:border-[#302A24]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={navigateToGrandparents}
                    className="w-full text-left px-4 py-2 text-sm font-medium text-[#2E634D] dark:text-[#6EC29E] hover:bg-[#EEF5F1] dark:hover:bg-[#162921] transition-colors cursor-pointer"
                  >
                    {tr(lang, 'Grandparents View', 'વડીલો માટે સરળ વ્યૂ', 'बड़ों के लिए सरल व्यू')}
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Theme Switcher + Language Dropdown + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle theme={theme} onToggle={toggleTheme} lang={lang} />
            <LanguageDropdown lang={lang} onSelectLang={setLang} size="sm" />

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={tr(lang, 'Toggle navigation menu', 'મેનુ ખોલો', 'मेनू खोलें')}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2D8C7] dark:border-[#3A332B] bg-white dark:bg-[#1F1B17] text-[#1D3557] dark:text-[#F4EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#2B2520] transition-colors shrink-0 cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileNavOpen && (
          <nav
            aria-label={tr(lang, 'Mobile navigation', 'મોબાઇલ નેવિગેશન', 'मोबाइल नेविगेशन')}
            className="md:hidden border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#161412] px-4 py-4 shadow-[0_12px_28px_rgba(29,26,23,0.08)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
          >
            <div className="grid grid-cols-2 gap-1.5 text-sm font-medium text-[#1D3557] dark:text-[#88B4EB]">
              <button
                type="button"
                onClick={() => navigateToHomeSection('route')}
                className="text-left px-3 py-2.5 rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#25201B] transition-colors cursor-pointer"
              >
                {t(UI_COPY.nav.route, lang)}
              </button>
              <button
                type="button"
                onClick={() => navigateToHomeSection('itinerary')}
                className="text-left px-3 py-2.5 rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#25201B] transition-colors cursor-pointer"
              >
                {t(UI_COPY.nav.itinerary, lang)}
              </button>
              <button
                type="button"
                onClick={() => navigateToHomeSection('weather')}
                className="text-left px-3 py-2.5 rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#25201B] transition-colors cursor-pointer"
              >
                {tr(lang, 'Weather', 'હવામાન', 'मौसम')}
              </button>
              <button
                type="button"
                onClick={navigateToGallery}
                className={`text-left px-3 py-2.5 rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#25201B] transition-colors cursor-pointer ${
                  activePage === 'gallery' ? 'bg-[#EFEAE0] dark:bg-[#25201B] font-semibold' : ''
                }`}
              >
                {tr(lang, 'Gallery', 'ગેલેરી', 'गैलरी')}
              </button>
            </div>

            <div className="my-3 border-t border-[#E4DBCB] dark:border-[#302A24]" />

            <div className="grid grid-cols-2 gap-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {[
                {
                  id: 'story',
                  label: tr(lang, 'Story Video', 'સ્ટોરી વિડિયો', 'स्टोरी वीडियो'),
                },
                {
                  id: 'cuisine',
                  label: tr(lang, 'Kutchi Food', 'કચ્છી સ્વાદ', 'कच्छी स्वाद'),
                },
                {
                  id: 'crew',
                  label: t(UI_COPY.nav.crew, lang),
                },
                {
                  id: 'helpers',
                  label: t(UI_COPY.nav.cng, lang),
                },
                {
                  id: 'checklist',
                  label: t(UI_COPY.nav.checklist, lang),
                },
                {
                  id: 'reviews',
                  label: tr(lang, 'Tips & Reviews', 'ટિપ્સ અને રિવ્યુ', 'टिप्स और समीक्षाएं'),
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToHomeSection(item.id)}
                  className="text-left px-3 py-2 rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#25201B] hover:text-[#1D3557] dark:hover:text-[#F4EFE6] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={navigateToGrandparents}
                className="col-span-2 text-left px-3 py-2 rounded-lg bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] font-medium hover:bg-[#E0EDE6] dark:hover:bg-[#1E362C] transition-colors cursor-pointer"
              >
                {tr(lang, 'Open Simple Grandparents View', 'વડીલો માટે સરળ વ્યૂ ખોલો', 'बड़ों के लिए सरल व्यू खोलें')}
              </button>
            </div>
          </nav>
        )}
      </header>

      {activePage === 'gallery' ? (
        <main id="top" className="relative z-10 flex-1">
          <TripGallerySection
            lang={lang}
            tripDays={tripDays}
            galleryItems={galleryItems}
            crossedStops={crossedStops}
            onToggleStopCrossed={toggleStopCrossed}
            onAddCustomStop={addCustomStop}
            onUploadFiles={uploadGalleryFiles}
            onUpdateMedia={updateGalleryItem}
            onDeleteMedia={deleteGalleryItem}
            onJumpToStop={handleJumpToStop}
            onBackToItinerary={() => navigateToHomeSection('itinerary')}
            uploadTarget={galleryUploadTarget}
            activeLightboxItemId={activeLightboxItemId}
            onChangeLightboxItemId={setActiveLightboxItemId}
          />
        </main>
      ) : (
        <main id="top" className="relative z-10 flex-1">
          {/* Editorial Magazine Split Hero with Coordinated 6-Plane Depth Parallax */}
          <HeroParallaxSection
            lang={lang}
            heroImgFailed={heroImgFailed}
            onHeroImgError={() => setHeroImgFailed(true)}
            onOpenFuelWidget={() => setFuelWidgetOpen(true)}
            totalKm={fuelState.totalKm}
            activeVehicle={activeVehicle}
            estimatedFuelCost={fuelCalc.totalCost}
          />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="ajrakh-divider opacity-50" aria-hidden="true" />
          </div>

          {/* Featured: 10-Scene Toddler POV Hindi Storytelling Video */}
          <ToddlerStoryVideoSection lang={lang} />

          {/* 1. Interactive Illustrated Route Map + Live Free OpenStreetMap Navigator */}
          <InteractiveRouteMap
            lang={lang}
            tripDays={tripDays}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onJumpToItinerary={handleJumpToItinerary}
            onJumpToStopCard={handleJumpToStop}
            crossedStops={crossedStops}
            onToggleStopCrossed={toggleStopCrossed}
            onNavigateInApp={handleNavigateInApp}
          />

          {/* 1a. Live 7-Day Open-Source Weather Forecast Across All Route Stops */}
          <RouteWeatherWidget
            lang={lang}
            selectedDay={selectedDay}
            onJumpToDay={handleJumpToItinerary}
            journeyStatus={journeyStatus}
            weatherLog={weatherLog}
            onCaptureWeatherNow={(payload) =>
              void captureWeatherSnapshot('manual', { preferredPayload: payload })
            }
            onJumpToWeatherArchive={() => navigateToHomeSection('reviews')}
            onWeatherDataUpdate={setLiveWeatherPayload}
          />

          {/* 1b. Full-Bleed 6-Day Cinematic Parallax Chapters (bdsn.club-style stacked depth showcase) */}
          <ParallaxJourneyChapters
            lang={lang}
            tripDays={tripDays}
            selectedDay={selectedDay}
            crossedStops={crossedStops}
            onOpenDayPlan={handleJumpToItinerary}
          />

          {/* 2. Day-by-Day Editorial Itinerary Explorer + Schedule Customizer + Crossed Places Tracker */}
          <DayItinerarySection
            lang={lang}
            tripDays={tripDays}
            hiddenStopsByDay={hiddenStopsByDay}
            selectedDay={selectedDay}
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
          />

          {/* 3. Must-Try Kutchi Delicacies & Authentic Route Eateries */}
          <KutchiCuisineSection
            lang={lang}
            onJumpToDay={handleJumpToItinerary}
            onNavigateInApp={handleNavigateInApp}
          />

          {/* 4. Family Crew Caricatures & Travel Profile */}
          <CrewAndCarSection
            lang={lang}
            activeVehicle={activeVehicle}
            onSelectVehicle={setVehicleProfile}
            onResetVehicle={resetVehicleProfile}
          />

          {/* 4. Fuel Cost Calculator, CNG Guide, Driver Rotation & Toddler Break Timer */}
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
            onNavigateInApp={handleNavigateInApp}
            customBreaks={customBreaks}
            onAddCustomBreak={addCustomBreak}
            onRemoveCustomBreak={removeCustomBreak}
            customActivities={customActivities}
            onAddCustomActivity={addCustomActivity}
            onRemoveCustomActivity={removeCustomActivity}
          />

          {/* 5. Interactive Packing & Toddler Essentials Checklist */}
          <PackingChecklistSection
            lang={lang}
            checkedIds={checkedIds}
            customItems={customItems}
            onToggleChecked={toggleChecked}
            onAddCustomItem={addCustomItem}
            onRemoveCustomItem={removeCustomItem}
            onClearAllChecked={clearAllChecked}
          />

          {/* 6. Post-Trip Journey Wrap-Up, Tips & Reviews */}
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
          />
        </main>
      )}

      {/* Quiet Editorial Footer with WhatsApp Share Copy Action */}
      <footer className="relative z-10 border-t border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#171411] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.footer.title, lang)}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
              {t(UI_COPY.footer.subtitle, lang)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#665E54] dark:text-[#A89E90]">
              <span className="font-medium text-[#2E634D] dark:text-[#6EC29E]">
                {syncStatus === 'synced'
                  ? tr(lang, 'Cross-device family sync active', 'બધા ફોનમાં લાઇવ સિંક ચાલુ', 'सभी फ़ोन में लाइव सिंक चालू')
                  : syncStatus === 'syncing'
                    ? tr(lang, 'Syncing changes...', 'સિંક થઈ રહ્યું છે...', 'सिंक हो रहा है...')
                    : tr(lang, 'Saved locally (offline)', 'લોકલ સેવ (ઓફલાઇન)', 'लोकल सेव (ऑफ़लाइन)')}
              </span>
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D8CDB9] dark:border-[#3D352E] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] text-sm font-medium hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
              <span>
                {tr(lang, 'Share Grandparents View', 'વડીલો માટે શેર કરો', 'बड़ों के लिए शेयर करें')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOfflineMapModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E634D] text-[#FAF8F4] text-sm font-medium hover:bg-[#24503E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedSummary ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {t(copiedSummary ? UI_COPY.footer.copied : UI_COPY.footer.copyBtn, lang)}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* Free OpenStreetMap Offline Area & Full-Journey Route Modal */}
      {offlineMapModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tr(
            lang,
            'Free Offline Map Guide (OpenStreetMap)',
            'મફત ઓફલાઇન મેપ ગાઇડ (OpenStreetMap)',
            'मुफ़्त ऑफ़लाइन मैप गाइड (OpenStreetMap)',
          )}
          onClick={() => setOfflineMapModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#FAF8F4] dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-[#231F1B] px-6 py-4 border-b border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EAF2EE] dark:bg-[#162921] text-[#2E634D] dark:text-[#6EC29E] flex items-center justify-center shrink-0">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                    {tr(
                      lang,
                      '100% Free Offline Maps for Kutch',
                      'કચ્છ માટે ૧૦૦% મફત ઓફલાઇન મેપ',
                      'कच्छ के लिए 100% मुफ़्त ऑफ़लाइन मैप',
                    )}
                  </h3>
                  <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
                    {tr(
                      lang,
                      'Ahmedabad ↔ Bhuj ↔ Koteshwar ↔ Mandvi ↔ White Rann ↔ Dholavira',
                      'અમદાવાદ ↔ ભુજ ↔ કોટેશ્વર ↔ માંડવી ↔ સફેદ રણ ↔ ધોળાવીરા',
                      'अहमदाबाद ↔ भुज ↔ कोटेश्वर ↔ मांडवी ↔ सफ़ेद रण ↔ धोलावीरा',
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOfflineMapModalOpen(false)}
                aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
                className="p-1.5 rounded-lg text-[#665E54] dark:text-[#A89E90] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Step-by-step instructions for free OpenStreetMap offline apps */}
              <div className="rounded-xl bg-white dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 space-y-3 text-xs sm:text-sm text-[#3E3832] dark:text-[#D5CCC0]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#847A6D] dark:text-[#9A9083]">
                  {tr(
                    lang,
                    'How to Keep Kutch Maps Offline (Zero Cost)',
                    'કચ્છના મેપ્સ ઓફલાઇન કેવી રીતે રાખવા (સંપૂર્ણ મફત)',
                    'कच्छ मैप्स ऑफ़लाइन कैसे रखें (बिल्कुल मुफ़्त)',
                  )}
                </p>
                <ol className="space-y-2.5 list-decimal list-inside">
                  <li>
                    {lang === 'gu' ? (
                      <>
                        આ એપમાં પહેલેથી જ <strong>તમામ ૫૮ કચ્છ અને CNG સ્થળોના GPS કોઓર્ડિનેટ્સ</strong> ઓફલાઇન સેવ છે—ઇન્ટરનેટ વગર પણ સીધો અંદાજિત રૂટ બતાવે છે.
                      </>
                    ) : lang === 'hi' ? (
                      <>
                        इस ऐप में <strong>सभी 58 कच्छ व CNG स्थानों के GPS निर्देशांक</strong> पहले से ऑफ़लाइन सेव हैं—बिना इंटरनेट के भी मार्ग दिखता है।
                      </>
                    ) : (
                      <>
                        All <strong>58 Kutch stops, temples &amp; CNG hubs</strong> have built-in coordinates right inside this app—including offline route fallback near White Rann &amp; Dholavira.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === 'gu' ? (
                      <>
                        ફોનમાં સંપૂર્ણ ઓફલાઇન ટર્ન-બાય-ટર્ન માટે મફત <strong>Organic Maps</strong> અથવા <strong>OsmAnd</strong> એપ ઇન્સ્ટોલ કરીને <strong>Gujarat, India</strong> મેપ ડાઉનલોડ કરો.
                      </>
                    ) : lang === 'hi' ? (
                      <>
                        फ़ोन में पूर्ण ऑफ़लाइन नेविगेशन के लिए मुफ़्त <strong>Organic Maps</strong> या <strong>OsmAnd</strong> ऐप इंस्टॉल करें और <strong>Gujarat, India</strong> मैप डाउनलोड करें।
                      </>
                    ) : (
                      <>
                        For full phone-wide offline turn-by-turn maps, install free open-source <strong>Organic Maps</strong> or <strong>OsmAnd</strong> and download <strong>Gujarat, India</strong> (~180 MB on Wi-Fi).
                      </>
                    )}
                  </li>
                  <li>
                    {lang === 'gu' ? (
                      <>
                        નીચે આપેલ <strong>OpenStreetMap</strong> લિંકથી કચ્છ–અમદાવાદ કોરિડોર અને દરેક સ્ટોપના પિન તરત ખોલી શકો છો.
                      </>
                    ) : lang === 'hi' ? (
                      <>
                        नीचे दिए <strong>OpenStreetMap</strong> लिंक से कच्छ–अहमदाबाद कॉरिडोर और सभी पड़ाव सीधे खोल सकते हैं।
                      </>
                    ) : (
                      <>
                        You can also open the full <strong>OpenStreetMap</strong> Kutch corridor or jump straight into our live in-app navigator anytime.
                      </>
                    )}
                  </li>
                </ol>
              </div>

              {/* Direct Free OpenStreetMap Launch CTAs */}
              <div className="flex flex-col gap-2.5">
                <a
                  href={OSM_OFFLINE_AREA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#24503E] transition-colors"
                >
                  <MapIcon className="w-4 h-4" />
                  <span>
                    {tr(
                      lang,
                      'Open Kutch & Gujarat Area in OpenStreetMap',
                      'OpenStreetMap માં કચ્છ–ગુજરાત વિસ્તાર ખોલો',
                      'OpenStreetMap में कच्छ–गुजरात क्षेत्र खोलें',
                    )}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <a
                  href={buildFullJourneyOsmUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  <span>
                    {tr(
                      lang,
                      'Open Ahmedabad ↔ Bhuj Route in OpenStreetMap',
                      'OpenStreetMap માં અમદાવાદ ↔ ભુજ રૂટ ખોલો',
                      'OpenStreetMap में अहमदाबाद ↔ भुज रूट खोलें',
                    )}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Share Grandparents View Modal (solves 403 on private preview links + provides Offline HTML) */}
      {shareGrandparentsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tr(lang, 'Share Grandparents View', 'વડીલો માટે સરળ વ્યૂ શેર કરો', 'बड़ों के लिए सरल व्यू शेयर करें')}
          onClick={() => setShareGrandparentsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#FAF8F4] dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-[#231F1B] px-6 py-4 border-b border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FDF4E2] dark:bg-[#2B2112] text-[#C4452B] dark:text-[#F07C62] flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(lang, 'Share Grandparents View', 'વડીલો માટે સરળ વ્યૂ શેર કરો', 'बड़ों के लिए सरल व्यू शेयर करें')}
                  </h3>
                  <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
                    {tr(
                      lang,
                      'Large-font, distraction-free schedule for Nani & Nanaji',
                      'નાની-નાના માટે મોટા અક્ષરે સરળ અને સ્પષ્ટ કાર્યક્રમ',
                      'नाना-नानी के लिए बड़े अक्षरों वाला आसान कार्यक्रम',
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShareGrandparentsModalOpen(false)}
                aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
                className="p-1.5 rounded-lg text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {isDevPreviewHost() && (
                <div className="rounded-xl border border-[#ECD5AC] dark:border-[#4D3B1D] bg-[#FDF5E7] dark:bg-[#2B2112] px-4 py-3 text-xs text-[#7D470C] dark:text-[#F4C983] leading-relaxed">
                  <strong>{tr(lang, 'Best way for family phones:', 'પરિવારના ફોન માટે શ્રેષ્ઠ રીત:', 'परिवार के फ़ोन के लिए आसान तरीका:')}</strong>{' '}
                  {tr(
                    lang,
                    'This private draft link is tied to your current sign-in. For Nani & Nanaji’s phone, tap “Download Offline HTML Guide” below and send that file on WhatsApp—it opens in one tap with large text and works without internet across Kutch!',
                    'આ ખાનગી ડ્રાફ્ટ લિંક ફક્ત તમારા હાલના લૉગિન પૂરતી છે. નાની-નાનાજીના ફોન માટે નીચે “ઓફલાઇન HTML ગાઇડ ડાઉનલોડ કરો” પર ટૅપ કરી વ્હોટ્સએપ પર ફાઇલ મોકલો—તે કોઈપણ ફોનમાં ઇન્ટરનેટ વગર સીધી ખૂલશે!',
                    'यह निजी ड्राफ़्ट लिंक केवल आपके वर्तमान लॉगिन के लिए है। नाना-नानी के फ़ोन के लिए नीचे “ऑफ़लाइन HTML गाइड डाउनलोड करें” दबाकर व्हाट्सऐप पर फ़ाइल भेजें—यह बिना इंटरनेट किसी भी फ़ोन में तुरंत खुल जाएगी!',
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShareGrandparentsModalOpen(false);
                    navigateToGrandparents();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>
                    {tr(lang, 'Open Grandparents View Now', 'અહીં જ સરળ વ્યૂ ખોલો', 'यहीं सरल व्यू खोलें')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadGrandparentsHtml}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#24503E] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {tr(
                      lang,
                      'Download Offline HTML Guide (Send on WhatsApp)',
                      'ઓફલાઇન HTML ગાઇડ ડાઉનલોડ કરો (WhatsApp માટે)',
                      'ऑफ़लाइन HTML गाइड डाउनलोड करें (WhatsApp के लिए)',
                    )}
                  </span>
                </button>

                <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#231F1B] p-3 space-y-2">
                  <div className="text-[11px] font-mono-num text-[#665E54] dark:text-[#A89E90] break-all">
                    {getShareableGrandparentsUrl()}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyGrandparentsLink}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3D352E] bg-[#FAF8F4] dark:bg-[#1B1815] text-[#1D3557] dark:text-[#88B4EB] text-xs font-semibold hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
                  >
                    {copiedGrandparentsLink ? <Check className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copiedGrandparentsLink
                        ? tr(lang, 'Shared Link Copied!', 'શેર લિંક કોપી થઈ!', 'शेयर लिंक कॉपी हुआ!')
                        : tr(
                            lang,
                            'Copy Family Web Link',
                            'ફેમિલી વેબ લિંક કોપી કરો',
                            'फ़ैमिली वेब लिंक कॉपी करें',
                          )}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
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

      {/* Floating Quick-Share Family WhatsApp Check-In Drawer */}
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
  );
}
