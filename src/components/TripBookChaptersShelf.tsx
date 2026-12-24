import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  Loader2,
  Map as MapIcon,
  MapPin,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import { tr } from '../data/tripData';
import type { CreateTripInput } from '../context/FirebaseContext';
import type { Lang, TripMeta, UpcomingTripPost } from '../types/trip';
import {
  filterStandaloneUpcomingPosts,
  formatChapterIndex,
  getDaysCountdownLabel,
  partitionTripsForBook,
} from '../utils/tripChapters';

interface TripBookChaptersShelfProps {
  lang: Lang;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  upcomingPosts: UpcomingTripPost[];
  variant?: 'full' | 'compact';
  onSelectTripAndOpen: (tripId: string, targetView: 'drive' | 'plan' | 'memories') => void;
  onMarkTripCompleted: (tripId: string) => Promise<void> | void;
  onOpenCreateTrip: () => void;
  onOpenUpcomingBoard: () => void;
  onImportUpcomingPost?: (input: CreateTripInput) => Promise<void>;
}

export function TripBookChaptersShelf({
  lang,
  availableTrips,
  activeTripMeta,
  upcomingPosts,
  variant = 'full',
  onSelectTripAndOpen,
  onMarkTripCompleted,
  onOpenCreateTrip,
  onOpenUpcomingBoard,
  onImportUpcomingPost,
}: TripBookChaptersShelfProps) {
  const { completedTrips, loadingTrips, chapterNumberByTripId } =
    partitionTripsForBook(availableTrips);
  const standalonePosts = filterStandaloneUpcomingPosts(upcomingPosts, availableTrips);
  const totalLoadingCount = loadingTrips.length + standalonePosts.length;

  const isCompact = variant === 'compact';

  return (
    <section
      aria-label={tr(lang, 'My Trip Book Chapters', 'મારી ટ્રિપ બુકના ચેપ્ટર્સ', 'मेरी ट्रिप बुक अध्याय')}
      className={
        isCompact
          ? 'bg-[#F5EFE5]/65 dark:bg-[#161310] border-b border-[#E4DBCB] dark:border-[#302A24] py-6'
          : 'bg-[#FAF8F4] dark:bg-[#12100E] border-b border-[#E4DBCB] dark:border-[#302A24] py-10 lg:py-12'
      }
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Book Table of Contents Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{tr(lang, 'My Trip Book · Table of Contents', 'મારી ટ્રિપ બુક · અનુક્રમણિકા', 'मेरी ट्रिप बुक · अनुक्रमणिका')}</span>
            </p>
            <h2
              className={`font-display font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6] ${
                isCompact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              {tr(
                lang,
                'Completed Chapters & Upcoming Trips Loading',
                'પૂર્ણ ચેપ્ટર્સ અને લોડ થઈ રહેલા આગામી પ્રવાસો',
                'पूर्ण अध्याय और लोड होती आगामी यात्राएँ',
              )}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              <span className="font-mono-num font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                {completedTrips.length}{' '}
                {tr(
                  lang,
                  completedTrips.length === 1 ? 'Completed Chapter' : 'Completed Chapters',
                  'પૂર્ણ ચેપ્ટર',
                  'पूर्ण अध्याय',
                )}
              </span>
              <span className="mx-2 text-[#C7B9A2] dark:text-[#423A32]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {totalLoadingCount}{' '}
                {tr(
                  lang,
                  totalLoadingCount === 1 ? 'Chapter Loading' : 'Chapters Loading',
                  'ચેપ્ટર લોડ થઈ રહ્યું છે',
                  'चैप्टर लोड हो रहे हैं',
                )}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenUpcomingBoard}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-semibold text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#EFEAE0] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{tr(lang, 'Upcoming Board', 'આગામી બોર્ડ', 'आगामी बोर्ड')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCreateTrip}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C4452B] hover:bg-[#AA3720] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr(lang, 'Plan New Trip', 'નવો પ્રવાસ પ્લાન કરો', 'नई यात्रा प्लान करें')}</span>
            </button>
          </div>
        </div>

        {/* Completed Chapters & Loading Chapters Columns / Grids */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Completed Chapters */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4DBCB] dark:border-[#302A24]">
              <h3 className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
                <span>{tr(lang, 'Completed Chapters', 'પૂર્ણ થયેલા ચેપ્ટર્સ', 'पूर्ण अध्याय')}</span>
              </h3>
              <span className="font-mono-num text-xs text-[#6E655A] dark:text-[#9A9083]">
                {completedTrips.length} {tr(lang, 'saved', 'સચવાયેલ', 'सहेजे गए')}
              </span>
            </div>

            {completedTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] bg-white/70 dark:bg-[#1B1815]/70 p-6 text-center space-y-2">
                <BookOpen className="w-6 h-6 mx-auto text-[#847A6D]" />
                <p className="text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(lang, 'No completed chapters yet', 'હજુ કોઈ પૂર્ણ ચેપ્ટર નથી', 'अभी कोई पूर्ण अध्याय नहीं है')}
                </p>
                <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Finish an upcoming trip or mark an itinerary completed to archive it here as a book chapter.',
                    'કોઈ પ્રવાસ પૂર્ણ થાય ત્યારે તેને ચેપ્ટર તરીકે અહીં સાચવો.',
                    'किसी यात्रा को पूर्ण चिह्नित करें ताकि वह यहाँ एक अध्याय के रूप में सहेजी जा सके।',
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {completedTrips.map((trip) => {
                  const chNum = chapterNumberByTripId[trip.id] ?? 1;
                  const isActive = trip.id === activeTripMeta.id;
                  return (
                    <article
                      key={trip.id}
                      className={`rounded-2xl bg-white dark:bg-[#1B1815] border p-4 sm:p-5 transition-colors ${
                        isActive
                          ? 'border-[#2E634D] dark:border-[#6EC29E] shadow-xs'
                          : 'border-[#E4DBCB] dark:border-[#302A24]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold tracking-wide text-[#2E634D] dark:text-[#6EC29E] inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {formatChapterIndex(chNum)} ·{' '}
                            {tr(lang, 'Completed', 'પૂર્ણ', 'पूर्ण')}
                          </span>
                        </span>

                        {isActive && (
                          <span className="text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                            {tr(lang, 'Reading Now', 'હાલમાં ખુલ્લું', 'अभी खुला है')}
                          </span>
                        )}
                      </div>

                      <h4 className="mt-1.5 font-display text-lg sm:text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                        {trip.title}
                      </h4>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C4452B] shrink-0" />
                          {trip.origin ? `${trip.origin} → ${trip.destination}` : trip.destination}
                        </span>
                        {trip.startDate && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                            {trip.startDate}
                            {trip.endDate && trip.endDate !== trip.startDate ? ` → ${trip.endDate}` : ''}
                          </span>
                        )}
                        {trip.crewSummary && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 shrink-0" />
                            {trip.crewSummary}
                          </span>
                        )}
                      </div>

                      <div className="mt-3.5 pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTripAndOpen(trip.id, 'memories')}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E634D] hover:bg-[#24503E] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{tr(lang, 'Open Chapter', 'ચેપ્ટર ખોલો', 'अध्याय खोलें')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTripAndOpen(trip.id, 'plan')}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB]" />
                          <span>{tr(lang, 'Itinerary', 'પ્રવાસ પ્લાન', 'यात्रा योजना')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTripAndOpen(trip.id, 'drive')}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
                        >
                          <MapIcon className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
                          <span>{tr(lang, 'Route Map', 'રૂટ મેપ', 'रूट मैप')}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Chapters Loading (Planned, Active & Posted Upcoming Trips) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4DBCB] dark:border-[#302A24]">
              <h3 className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62] animate-spin motion-reduce:animate-none" />
                <span>{tr(lang, 'Chapters Loading · Upcoming Trips', 'ચેપ્ટર લોડિંગ · આગામી પ્રવાસો', 'चैप्टर लोडिंग · आगामी यात्राएँ')}</span>
              </h3>
              <span className="font-mono-num text-xs text-[#6E655A] dark:text-[#9A9083]">
                {totalLoadingCount} {tr(lang, 'queued', 'તૈયારીમાં', 'तैयारी में')}
              </span>
            </div>

            {totalLoadingCount === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] bg-white/70 dark:bg-[#1B1815]/70 p-6 text-center space-y-2.5">
                <Compass className="w-6 h-6 mx-auto text-[#C4452B] dark:text-[#F07C62]" />
                <p className="text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(lang, 'Next chapter slot is open', 'આગળના ચેપ્ટરની જગ્યા ખાલી છે', 'अगले अध्याय की जगह खाली है')}
                </p>
                <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Plan a future getaway or post an upcoming trip idea to start loading your next chapter.',
                    'નવો ભવિષ્યનો પ્રવાસ પ્લાન કરો જેથી તે અહીં ચેપ્ટર લોડિંગ રૂપે દેખાય.',
                    'कोई नई भविष्य की यात्रा प्लान करें ताकि वह यहाँ चैप्टर लोडिंग के रूप में दिखे।',
                  )}
                </p>
                <button
                  type="button"
                  onClick={onOpenCreateTrip}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Start Next Chapter', 'નવું ચેપ્ટર શરૂ કરો', 'अगला अध्याय शुरू करें')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {loadingTrips.map((trip) => {
                  const chNum = chapterNumberByTripId[trip.id] ?? completedTrips.length + 1;
                  const isActive = trip.id === activeTripMeta.id;
                  const isLive = trip.status === 'active';
                  const countdown = getDaysCountdownLabel(trip.startDate);
                  const fillPercent = isLive ? 'w-[72%]' : 'w-[38%]';

                  return (
                    <article
                      key={trip.id}
                      className={`rounded-2xl bg-white dark:bg-[#1B1815] border p-4 sm:p-5 transition-colors ${
                        isActive
                          ? 'border-[#1D3557] dark:border-[#88B4EB] shadow-xs'
                          : 'border-[#E4DBCB] dark:border-[#302A24]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold tracking-wide text-[#C4452B] dark:text-[#F07C62] inline-flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                          <span>
                            {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {formatChapterIndex(chNum)}{' '}
                            {tr(lang, 'Loading…', 'લોડ થઈ રહ્યું છે…', 'लोड हो रहा है…')}
                          </span>
                        </span>

                        <span className="text-[11px] font-mono-num font-medium text-[#5E564C] dark:text-[#B5AA9B]">
                          {isLive
                            ? tr(lang, 'On the Road Now', 'હાલમાં મુસાફરી ચાલુ', 'यात्रा जारी')
                            : countdown || tr(lang, 'In Planning', 'આયોજન ચાલુ', 'योजना में')}
                        </span>
                      </div>

                      {/* Chapter Loading Progress Track */}
                      <div
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-full rounded-full bg-[#EFE8DA] dark:bg-[#2A241E] overflow-hidden relative"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${fillPercent} ${
                            isLive
                              ? 'bg-[#C4452B] dark:bg-[#F07C62]'
                              : 'bg-[#1D3557] dark:bg-[#88B4EB]'
                          }`}
                        />
                        <div className="chapter-loading-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 dark:via-white/20 to-transparent" />
                      </div>

                      <div className="mt-2.5 flex items-baseline justify-between gap-2">
                        <h4 className="font-display text-lg sm:text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                          {trip.title}
                        </h4>
                        {isActive && (
                          <span className="text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB] shrink-0">
                            {tr(lang, 'Selected', 'પસંદ કરેલ', 'चयनित')}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C4452B] shrink-0" />
                          {trip.origin ? `${trip.origin} → ${trip.destination}` : trip.destination}
                        </span>
                        {trip.startDate && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                            {trip.startDate}
                          </span>
                        )}
                        {trip.crewSummary && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 shrink-0" />
                            {trip.crewSummary}
                          </span>
                        )}
                      </div>

                      <div className="mt-3.5 pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTripAndOpen(trip.id, 'plan')}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] hover:bg-[#162944] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>{tr(lang, 'Plan Stops', 'સ્ટોપ્સ પ્લાન કરો', 'स्टॉप प्लान करें')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTripAndOpen(trip.id, 'drive')}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
                          <span>{tr(lang, 'Track Live', 'લાઇવ ટ્રેક', 'लाइव ट्रैक')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void onMarkTripCompleted(trip.id)}
                          className="ml-auto min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BBD8C8] dark:border-[#2A4D3E] bg-[#EEF5F1] dark:bg-[#152820] text-xs font-semibold text-[#2E634D] dark:text-[#8CD4B5] hover:bg-[#DFEDE5] dark:hover:bg-[#1C352B] transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{tr(lang, 'Complete Chapter', 'ચેપ્ટર પૂર્ણ કરો', 'अध्याय पूर्ण करें')}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}

                {standalonePosts.map((post, postIdx) => {
                  const chNum = completedTrips.length + loadingTrips.length + postIdx + 1;
                  const countdown = getDaysCountdownLabel(post.startDate);
                  return (
                    <article
                      key={post.id}
                      className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold tracking-wide text-[#C97D20] dark:text-[#F4B972] inline-flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                          <span>
                            {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {formatChapterIndex(chNum)}{' '}
                            {tr(lang, 'Loading… (Upcoming Post)', 'લોડ થઈ રહ્યું છે… (આગામી)', 'लोड हो रहा है… (आगामी)')}
                          </span>
                        </span>

                        <span className="text-[11px] font-mono-num text-[#5E564C] dark:text-[#B5AA9B]">
                          {countdown || `${post.durationDays}d plan`}
                        </span>
                      </div>

                      <div
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-full rounded-full bg-[#EFE8DA] dark:bg-[#2A241E] overflow-hidden relative"
                      >
                        <div className="h-full w-[22%] rounded-full bg-[#C97D20] dark:bg-[#F4B972]" />
                        <div className="chapter-loading-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 dark:via-white/20 to-transparent" />
                      </div>

                      <h4 className="mt-2.5 font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                        {post.title}
                      </h4>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5E564C] dark:text-[#B5AA9B]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C4452B] shrink-0" />
                          {post.origin ? `${post.origin} → ${post.destination}` : post.destination}
                        </span>
                        {post.startDate && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                            {post.startDate}
                          </span>
                        )}
                        <span className="font-mono-num">
                          {post.rsvpGoingCount ?? 0} {tr(lang, 'going', 'જોડાયા', 'जा रहे हैं')}
                        </span>
                      </div>

                      <div className="mt-3 pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex flex-wrap items-center gap-2">
                        {onImportUpcomingPost && (
                          <button
                            type="button"
                            onClick={() =>
                              void onImportUpcomingPost({
                                title: post.title,
                                destination: post.destination,
                                origin: post.origin || 'Home Base',
                                startDate: post.startDate || '',
                                endDate: post.endDate || '',
                                dayCount: post.durationDays,
                                status: 'planning',
                                preset: 'blank',
                                crewSummary: 'Planned Group Trip',
                              })
                            }
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] transition-colors cursor-pointer"
                          >
                            <Compass className="w-3.5 h-3.5" />
                            <span>{tr(lang, 'Open in Planner', 'પ્લાનરમાં ખોલો', 'प्लानर में खोलें')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onOpenUpcomingBoard}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
                        >
                          <span>{tr(lang, 'View Post & RSVPs', 'પોસ્ટ અને RSVP જુઓ', 'पोस्ट और RSVP देखें')}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
