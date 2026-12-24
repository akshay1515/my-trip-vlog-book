import { AlertCircle, Cloud, CloudOff, LogIn, Plus, RefreshCw, X } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { LanguageDropdown } from '../components/LanguageDropdown';
import { ThemeToggle } from '../components/ThemeToggle';
import { TripBookChaptersShelf, type ChapterTabId } from '../components/TripBookChaptersShelf';
import { UpcomingTripsSection } from '../components/UpcomingTripsSection';
import { UI_COPY, t, tr } from '../data/tripData';
import type { CreateTripInput, CreateUpcomingPostInput } from '../context/FirebaseContext';
import type { SyncStatus } from '../hooks/useTripStorage';
import type {
  Lang,
  TripMeta,
  UpcomingPostRsvp,
  UpcomingRsvpStatus,
  UpcomingTripPost,
} from '../types/trip';
import { getDaysCountdownLabel, partitionTripsForBook } from '../utils/tripChapters';

interface BookshelfViewProps {
  lang: Lang;
  onSelectLang: (lang: Lang) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isSignedIn: boolean;
  signingIn: boolean;
  currentUid: string;
  authError: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  onClearSyncError: () => void;
  onSignIn: () => void;
  onOpenCloudSync: () => void;
  onRefreshSync: () => void;
  cloudBannerDismissed: boolean;
  onDismissCloudBanner: () => void;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  upcomingPosts: UpcomingTripPost[];
  myUpcomingRsvps: Record<string, UpcomingPostRsvp>;
  draftUpcomingFromActive: boolean;
  onClearInitialDraftFlag: () => void;
  activeChapterMetrics: {
    tripId: string;
    readinessPct: number;
    itineraryDone: number;
    itineraryTotal: number;
    packingDone: number;
    packingTotal: number;
    totalSpend: number;
    photoCount: number;
    reviewCount: number;
  };
  onOpenChapter: (tripId: string, tab: ChapterTabId, sectionId?: string) => void;
  onMarkTripCompleted: (tripId: string) => Promise<void> | void;
  onOpenCreateTrip: () => void;
  onCreateUpcomingPost: (input: CreateUpcomingPostInput) => Promise<UpcomingTripPost>;
  onDeleteUpcomingPost: (postId: string) => Promise<void>;
  onRsvpUpcomingPost: (postId: string, status: UpcomingRsvpStatus, note?: string) => Promise<void>;
  onImportUpcomingToWorkspace: (input: CreateTripInput) => Promise<void>;
}

export function BookshelfView({
  lang,
  onSelectLang,
  theme,
  onToggleTheme,
  isSignedIn,
  signingIn,
  currentUid,
  authError,
  syncStatus,
  syncError,
  onClearSyncError,
  onSignIn,
  onOpenCloudSync,
  onRefreshSync,
  cloudBannerDismissed,
  onDismissCloudBanner,
  availableTrips,
  activeTripMeta,
  upcomingPosts,
  myUpcomingRsvps,
  draftUpcomingFromActive,
  onClearInitialDraftFlag,
  activeChapterMetrics,
  onOpenChapter,
  onMarkTripCompleted,
  onOpenCreateTrip,
  onCreateUpcomingPost,
  onDeleteUpcomingPost,
  onRsvpUpcomingPost,
  onImportUpcomingToWorkspace,
}: BookshelfViewProps) {
  const { loadingTrips } = partitionTripsForBook(availableTrips);
  const nextStartDate =
    loadingTrips.find((t) => t.startDate)?.startDate ??
    upcomingPosts.find((p) => p.startDate)?.startDate;
  const countdown = getDaysCountdownLabel(nextStartDate);

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#111315] text-[#18181B] dark:text-[#F4F4F5] flex flex-col">
      {/* Clean 3-Zone Library Header */}
      <header className="sticky top-0 z-40 h-16 bg-[#FAF8F5]/95 dark:bg-[#111315]/95 backdrop-blur-sm border-b border-[#E5DFD3] dark:border-[#2A2F37] print:hidden">
        <div className="max-w-6xl h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="min-h-[44px] inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AppLogo size="md" />
            <span>{t(UI_COPY.brand, lang)}</span>
          </button>

          {/* Zone 2: Quiet Library Stats */}
          <div className="hidden md:flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA] font-mono-num whitespace-nowrap">
            <span>
              {availableTrips.length}{' '}
              {tr(lang, availableTrips.length === 1 ? 'Chapter' : 'Chapters', 'ચેપ્ટર્સ', 'अध्याय')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {countdown
                ? `${tr(lang, 'Next Trip', 'આગામી પ્રવાસ', 'अगली यात्रा')} ${countdown}`
                : `${loadingTrips.length} ${tr(lang, 'Upcoming', 'આગામી', 'आगामी')}`}
            </span>
          </div>

          {/* Zone 3: Language, Theme, Cloud Sync & + New Trip Chapter */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCloudSync}
              aria-label={tr(lang, 'Cloud sync', 'ક્લાઉડ સિંક', 'क्लाउड सिंक')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#181B1F] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] cursor-pointer whitespace-nowrap"
            >
              {syncError || authError ? (
                <AlertCircle className="w-4 h-4 text-[#C2410C] dark:text-[#F97316]" />
              ) : syncStatus === 'offline' || !isSignedIn ? (
                <CloudOff className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" />
              ) : (
                <Cloud className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
              )}
              <span className="hidden lg:inline">
                {isSignedIn
                  ? tr(lang, 'Synced', 'સિંક ચાલુ', 'सिंक चालू')
                  : tr(lang, 'Sync', 'સિંક', 'सिंक')}
              </span>
            </button>

            <ThemeToggle theme={theme} onToggle={onToggleTheme} lang={lang} />
            <LanguageDropdown lang={lang} onSelectLang={onSelectLang} size="sm" />

            <button
              type="button"
              onClick={onOpenCreateTrip}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">
                {tr(lang, 'New Trip Chapter', 'નવું ટ્રિપ ચેપ્ટર', 'नया यात्रा अध्याय')}
              </span>
              <span className="sm:hidden">{tr(lang, 'New', 'નવું', 'नया')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-12">
        {/* Sync / Auth Alert Banners */}
        {(authError || syncError) && (
          <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#5C2626] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed break-words">{authError || syncError}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenCloudSync}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[#991B1B] text-white font-semibold cursor-pointer"
              >
                {tr(lang, 'Open Sync', 'સિંક ખોલો', 'सिंक खोलें')}
              </button>
              {syncError && (
                <button
                  type="button"
                  onClick={onClearSyncError}
                  aria-label={tr(lang, 'Dismiss', 'બંધ કરો', 'बंद करें')}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {!authError && !syncError && !isSignedIn && !cloudBannerDismissed && (
          <div className="rounded-xl bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <CloudOff className="w-4 h-4 shrink-0 text-[#D97706] dark:text-[#F59E0B]" />
              <span>
                {tr(
                  lang,
                  'Saved on this device. Sign in with Google to sync your trip book chapters across phones.',
                  'આ ઉપકરણ પર સેવ છે. બધા ફોનમાં સિંક કરવા માટે Google થી સાઇન ઇન કરો.',
                  'इस फ़ोन में सहेजा गया। सभी फ़ोन में सिंक के लिए Google से साइन इन करें।',
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={signingIn}
                onClick={onSignIn}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] text-[#FAF8F5] dark:text-[#111315] font-semibold disabled:opacity-60 cursor-pointer"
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
                onClick={onDismissCloudBanner}
                aria-label={tr(lang, 'Dismiss', 'બંધ કરો', 'बंद करें')}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Editorial Library Intro */}
        <section className="max-w-3xl space-y-2.5">
          <p className="text-xs font-medium tracking-wide text-[#C2410C] dark:text-[#F97316]">
            {tr(lang, 'Personal Travel Organizer & Library', 'વ્યક્તિગત પ્રવાસ આયોજક અને પુસ્તક', 'व्यक्तिगत यात्रा आयोजक और पुस्तक')}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] leading-[1.08]">
            {tr(
              lang,
              'Your Trips, Organized as Chapters in One Book',
              'તમારા દરેક પ્રવાસ, એક સુંદર પુસ્તકના ચેપ્ટર રૂપે',
              'आपकी हर यात्रा, एक किताब के अध्यायों के रूप में व्यवस्थित',
            )}
          </h1>
          <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            {tr(
              lang,
              'Open a chapter to edit day-by-day itineraries, check routes and budgets, prepare checklists, or archive finished travelogues.',
              'દિવસ મુજબનો પ્લાન, રૂટ મેપ, બજેટ અને ચેકલિસ્ટ ગોઠવવા માટે કોઈપણ ચેપ્ટર ખોલો અથવા પૂર્ણ યાત્રાની યાદો સાચવો.',
              'दिन-प्रतिदिन की समय-सारणी, रूट मैप, बजट, पैकिंग सूची देखने या पूरी यात्रा का संग्रह खोलने के लिए किसी भी अध्याय पर क्लिक करें।',
            )}
          </p>
        </section>

        {/* Two Clean Bookshelf Shelves */}
        <TripBookChaptersShelf
          lang={lang}
          availableTrips={availableTrips}
          activeTripMeta={activeTripMeta}
          upcomingPosts={upcomingPosts}
          activeMetrics={activeChapterMetrics}
          onSelectTripAndOpen={onOpenChapter}
          onMarkTripCompleted={onMarkTripCompleted}
          onOpenCreateTrip={onOpenCreateTrip}
          onImportUpcomingPost={onImportUpcomingToWorkspace}
        />

        {/* Shared Upcoming Trips Board */}
        <UpcomingTripsSection
          lang={lang}
          currentUid={currentUid}
          availableTrips={availableTrips}
          activeTripMeta={activeTripMeta}
          upcomingPosts={upcomingPosts}
          myUpcomingRsvps={myUpcomingRsvps}
          initialDraftFromActiveTrip={draftUpcomingFromActive}
          onClearInitialDraftFlag={onClearInitialDraftFlag}
          onCreatePost={onCreateUpcomingPost}
          onDeletePost={onDeleteUpcomingPost}
          onRsvpPost={onRsvpUpcomingPost}
          onImportToWorkspace={onImportUpcomingToWorkspace}
          isSignedIn={isSignedIn}
        />
      </main>

      <footer className="border-t border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#15181C] py-8 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#71717A] dark:text-[#A1A1AA]">
          <p>
            {t(UI_COPY.brand, lang)} ·{' '}
            {tr(
              lang,
              'Every completed journey as a chapter, every upcoming plan loading.',
              'દરેક પૂર્ણ પ્રવાસ એક ચેપ્ટર, દરેક આગામી પ્લાન તૈયારીમાં.',
              'हर पूरी यात्रा एक अध्याय, हर आगामी योजना लोड हो रही है।',
            )}
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onRefreshSync}
              className="inline-flex items-center gap-1.5 text-[#18181B] dark:text-[#F4F4F5] hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tr(lang, 'Sync now', 'સિંક કરો', 'सिंक करें')}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCloudSync}
              className="hover:underline cursor-pointer"
            >
              {tr(lang, 'Backup & Cloud', 'બેકઅપ અને ક્લાઉડ', 'बैकअप व क्लाउड')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
