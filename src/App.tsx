import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Menu,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { UI_COPY, t, tr } from './data/tripData';
import { buildWhatsAppMasterSummary } from './domain/communication/whatsappTripSummary';
import { useTripStorage } from './hooks/useTripStorage';
import { useFuelCalculator } from './hooks/useFuelCalculator';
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
    const summary = buildWhatsAppMasterSummary(lang, tripDays, crossedStops);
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
        <OfflineMapModal lang={lang} onClose={() => setOfflineMapModalOpen(false)} />
      )}

      {/* Share Grandparents View Modal (solves 403 on private preview links + provides Offline HTML) */}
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
