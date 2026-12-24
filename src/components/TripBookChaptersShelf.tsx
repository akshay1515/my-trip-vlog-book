import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { IMAGES, tr } from '../data/tripData';
import { KUTCH_TRIP_ID } from '../data/tripPresets';
import type { CreateTripInput } from '../context/FirebaseContext';
import type { Lang, TripMeta, UpcomingTripPost } from '../types/trip';
import {
  filterStandaloneUpcomingPosts,
  formatChapterIndex,
  getDaysCountdownLabel,
  partitionTripsForBook,
} from '../utils/tripChapters';

export type ChapterTabId =
  | 'overview'
  | 'itinerary'
  | 'map'
  | 'budget'
  | 'care'
  | 'memories';

interface ActiveTripSummaryMetrics {
  tripId: string;
  readinessPct: number;
  itineraryDone: number;
  itineraryTotal: number;
  packingDone: number;
  packingTotal: number;
  totalSpend: number;
  photoCount: number;
  reviewCount: number;
}

interface TripBookChaptersShelfProps {
  lang: Lang;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  upcomingPosts: UpcomingTripPost[];
  activeMetrics?: ActiveTripSummaryMetrics;
  onSelectTripAndOpen: (tripId: string, tab: ChapterTabId, sectionId?: string) => void;
  onMarkTripCompleted: (tripId: string) => Promise<void> | void;
  onOpenCreateTrip: () => void;
  onImportUpcomingPost?: (input: CreateTripInput) => Promise<void>;
}

function ChapterCoverArt({
  trip,
  isKutch,
  chapterLabel,
}: {
  trip: TripMeta;
  isKutch: boolean;
  chapterLabel: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-[#181B1F]">
      {isKutch && !imgFailed ? (
        <img
          src={IMAGES.heroRoadToHeaven}
          alt={trip.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="w-full h-full bg-gradient-to-br from-[#1D3557] via-[#27221E] to-[#C2410C]/70"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
      />
      <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2 text-[#FAF8F5]">
        <div className="min-w-0">
          <p className="font-mono-num text-[11px] font-medium tracking-wide text-[#FBBF24]">
            {chapterLabel}
          </p>
          <p className="text-xs text-[#FAF8F5]/85 truncate mt-0.5">
            {trip.origin ? `${trip.origin} → ${trip.destination}` : trip.destination}
          </p>
        </div>
        {isKutch && (
          <span className="text-[11px] font-medium text-[#FAF8F5]/80 shrink-0">
            Featured Chapter
          </span>
        )}
      </div>
    </div>
  );
}

export function TripBookChaptersShelf({
  lang,
  availableTrips,
  activeTripMeta,
  upcomingPosts,
  activeMetrics,
  onSelectTripAndOpen,
  onMarkTripCompleted,
  onOpenCreateTrip,
  onImportUpcomingPost,
}: TripBookChaptersShelfProps) {
  const { completedTrips, loadingTrips, chapterNumberByTripId } =
    partitionTripsForBook(availableTrips);
  const standalonePosts = filterStandaloneUpcomingPosts(upcomingPosts, availableTrips);

  return (
    <div className="space-y-12">
      {/* Shelf 1: Active & Upcoming Journeys (Chapters Loading) */}
      <section aria-labelledby="shelf-upcoming-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E5DFD3] dark:border-[#2A2F37] pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#F97316] mb-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
              <span>
                {tr(
                  lang,
                  'Shelf 01 · Chapters Loading',
                  'શેલ્ફ ૦૧ · ચેપ્ટર લોડિંગ',
                  'शेल्फ़ 01 · चैप्टर लोडिंग',
                )}
              </span>
            </p>
            <h2
              id="shelf-upcoming-heading"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5]"
            >
              {tr(
                lang,
                'Active & Upcoming Journeys',
                'ચાલુ અને આગામી પ્રવાસો',
                'सक्रिय और आगामी यात्राएँ',
              )}
            </h2>
          </div>

          <p className="text-xs font-mono-num text-[#71717A] dark:text-[#A1A1AA]">
            {loadingTrips.length + standalonePosts.length}{' '}
            {tr(
              lang,
              loadingTrips.length + standalonePosts.length === 1
                ? 'chapter loading'
                : 'chapters loading',
              'ચેપ્ટર લોડિંગ',
              'अध्याय लोड हो रहे हैं',
            )}
          </p>
        </div>

        {loadingTrips.length === 0 && standalonePosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC2] dark:border-[#2E343D] bg-white/75 dark:bg-[#181B1F]/75 p-8 sm:p-10 text-center space-y-3">
            <Compass className="w-7 h-7 mx-auto text-[#C2410C] dark:text-[#F97316]" />
            <h3 className="font-display text-xl font-semibold text-[#18181B] dark:text-[#F4F4F5]">
              {tr(
                lang,
                'Ready for your next chapter',
                'તમારા આગામી પ્રવાસ માટે તૈયાર',
                'आपकी अगली यात्रा के लिए तैयार',
              )}
            </h3>
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] max-w-md mx-auto">
              {tr(
                lang,
                'Create a new trip chapter to organize your itinerary, packing list, route map, and trip budget in one clean book.',
                'પ્રવાસ પ્લાન, પેકિંગ લિસ્ટ, રૂટ મેપ અને ખર્ચ ગોઠવવા માટે નવું ટ્રિપ ચેપ્ટર બનાવો.',
                'यात्रा कार्यक्रम, पैकिंग सूची, रूट मैप और बजट व्यवस्थित करने के लिए नया अध्याय बनाएँ।',
              )}
            </p>
            <button
              type="button"
              onClick={onOpenCreateTrip}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tr(lang, 'New Trip Chapter', 'નવું ટ્રિપ ચેપ્ટર', 'नया यात्रा अध्याय')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingTrips.map((trip) => {
              const chNum = chapterNumberByTripId[trip.id] ?? completedTrips.length + 1;
              const isKutch = trip.id === KUTCH_TRIP_ID;
              const isLive = trip.status === 'active';
              const countdown = getDaysCountdownLabel(trip.startDate);
              const metrics = activeMetrics && activeMetrics.tripId === trip.id ? activeMetrics : null;
              const readinessPct = metrics ? metrics.readinessPct : isLive ? 68 : 34;

              return (
                <article
                  key={trip.id}
                  className={`group rounded-2xl overflow-hidden bg-white dark:bg-[#181B1F] border flex flex-col justify-between transition-colors ${
                    trip.id === activeTripMeta.id
                      ? 'border-[#C2410C] dark:border-[#F97316]'
                      : 'border-[#E5DFD3] dark:border-[#2A2F37] hover:border-[#C2B8A6] dark:hover:border-[#3D444E]'
                  }`}
                >
                  <div>
                    <ChapterCoverArt
                      trip={trip}
                      isKutch={isKutch}
                      chapterLabel={`${tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} ${formatChapterIndex(chNum)} · ${tr(
                        lang,
                        'Loading…',
                        'લોડિંગ…',
                        'लोडिंग…',
                      )}`}
                    />

                    <div className="p-5 space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-xl font-semibold text-[#18181B] dark:text-[#F4F4F5] leading-snug">
                          {trip.title}
                        </h3>
                      </div>

                      <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>
                          {isLive
                            ? tr(lang, 'On the Road', 'મુસાફરી ચાલુ', 'यात्रा जारी')
                            : countdown || tr(lang, 'In Planning', 'આયોજન', 'योजना')}
                        </span>
                        {trip.startDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              {trip.startDate}
                              {trip.endDate && trip.endDate !== trip.startDate
                                ? ` – ${trip.endDate}`
                                : ''}
                            </span>
                          </>
                        )}
                        {trip.crewSummary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{trip.crewSummary}</span>
                          </>
                        )}
                      </p>

                      {/* Readiness Progress (Itinerary + Packing) */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#52525B] dark:text-[#A1A1AA]">
                            {tr(lang, 'Readiness', 'તૈયારી', 'तैयारी')}
                            {metrics
                              ? ` · ${metrics.itineraryDone}/${metrics.itineraryTotal} stops · ${metrics.packingDone}/${metrics.packingTotal} packed`
                              : ''}
                          </span>
                          <span className="font-mono-num font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            {readinessPct}%
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-1.5 w-full rounded-full bg-[#EFEBE3] dark:bg-[#262B32] overflow-hidden relative"
                        >
                          <div
                            style={{ width: `${Math.max(12, readinessPct)}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              isLive
                                ? 'bg-[#C2410C] dark:bg-[#F97316]'
                                : 'bg-[#D97706] dark:bg-[#F59E0B]'
                            }`}
                          />
                          <div className="chapter-loading-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 dark:via-white/20 to-transparent" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#F0ECE3] dark:border-[#242930] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTripAndOpen(trip.id, 'overview')}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-[#FAF8F5] dark:text-[#111315] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                    >
                      <span>{tr(lang, 'Open Chapter', 'ચેપ્ટર ખોલો', 'अध्याय खोलें')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void onMarkTripCompleted(trip.id)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D6CFC2] dark:border-[#323842] text-xs font-medium text-[#15803D] dark:text-[#4ADE80] hover:bg-[#F0FDF4] dark:hover:bg-[#14261B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Complete', 'પૂર્ણ', 'पूर्ण')}</span>
                    </button>
                  </div>
                </article>
              );
            })}

            {standalonePosts.map((post, idx) => {
              const chNum = completedTrips.length + loadingTrips.length + idx + 1;
              const countdown = getDaysCountdownLabel(post.startDate);
              return (
                <article
                  key={post.id}
                  className="rounded-2xl overflow-hidden bg-white dark:bg-[#181B1F] border border-[#E5DFD3] dark:border-[#2A2F37] flex flex-col justify-between"
                >
                  <div>
                    <div className="h-28 bg-gradient-to-br from-[#27272A] via-[#3F2E21] to-[#D97706]/50 p-4 flex flex-col justify-end text-[#FAF8F5]">
                      <p className="font-mono-num text-[11px] font-medium text-[#FBBF24]">
                        {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {formatChapterIndex(chNum)} ·{' '}
                        {tr(lang, 'Shared Idea Loading…', 'શેર કરેલ પ્લાન…', 'साझा योजना…')}
                      </p>
                      <p className="text-xs text-[#FAF8F5]/85 truncate mt-0.5">
                        {post.origin ? `${post.origin} → ${post.destination}` : post.destination}
                      </p>
                    </div>
                    <div className="p-5 space-y-2.5">
                      <h3 className="font-display text-xl font-semibold text-[#18181B] dark:text-[#F4F4F5] leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        {countdown || `${post.durationDays} days`} ·{' '}
                        {post.rsvpGoingCount ?? 0} {tr(lang, 'going', 'જોડાયા', 'जा रहे हैं')}
                      </p>
                      <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
                        {post.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#F0ECE3] dark:border-[#242930]">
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
                        className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{tr(lang, 'Open in Bookshelf & Plan', 'બુકમાં ઉમેરો અને પ્લાન કરો', 'बुक में खोलें व प्लान करें')}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Shelf 2: Completed Chapters (Travelogue Archive) */}
      <section aria-labelledby="shelf-completed-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E5DFD3] dark:border-[#2A2F37] pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] mb-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'Shelf 02 · Travelogue Archive',
                  'શેલ્ફ ૦૨ · પૂર્ણ યાત્રા સંગ્રહ',
                  'शेल्फ़ 02 · यात्रा संग्रह',
                )}
              </span>
            </p>
            <h2
              id="shelf-completed-heading"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5]"
            >
              {tr(lang, 'Completed Chapters', 'પૂર્ણ થયેલા ચેપ્ટર્સ', 'पूर्ण अध्याय')}
            </h2>
          </div>

          <p className="text-xs font-mono-num text-[#71717A] dark:text-[#A1A1AA]">
            {completedTrips.length}{' '}
            {tr(
              lang,
              completedTrips.length === 1 ? 'chapter archived' : 'chapters archived',
              'ચેપ્ટર સચવાયેલ',
              'अध्याय संग्रहीत',
            )}
          </p>
        </div>

        {completedTrips.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC2] dark:border-[#2E343D] bg-white/75 dark:bg-[#181B1F]/75 p-8 text-center space-y-2">
            <BookOpen className="w-6 h-6 mx-auto text-[#71717A]" />
            <p className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
              {tr(lang, 'No completed chapters yet', 'હજુ કોઈ પૂર્ણ ચેપ્ટર નથી', 'अभी कोई पूर्ण अध्याय नहीं है')}
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {tr(
                lang,
                'Complete an active trip chapter to archive photos, total spend, and printable memory books here.',
                'ફોટા, કુલ ખર્ચ અને મેમરી બુક અહીં સાચવવા માટે કોઈ પ્રવાસ પૂર્ણ કરો.',
                'फ़ोटो, कुल खर्च और मेमोरी बुक यहाँ सहेजने के लिए किसी अध्याय को पूर्ण चिह्नित करें।',
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {completedTrips.map((trip) => {
              const chNum = chapterNumberByTripId[trip.id] ?? 1;
              const isKutch = trip.id === KUTCH_TRIP_ID;
              const metrics = activeMetrics && activeMetrics.tripId === trip.id ? activeMetrics : null;

              return (
                <article
                  key={trip.id}
                  className={`group rounded-2xl overflow-hidden bg-white dark:bg-[#181B1F] border flex flex-col justify-between transition-colors ${
                    trip.id === activeTripMeta.id
                      ? 'border-[#15803D] dark:border-[#4ADE80]'
                      : 'border-[#E5DFD3] dark:border-[#2A2F37] hover:border-[#C2B8A6] dark:hover:border-[#3D444E]'
                  }`}
                >
                  <div>
                    <ChapterCoverArt
                      trip={trip}
                      isKutch={isKutch}
                      chapterLabel={`${tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} ${formatChapterIndex(chNum)} · ${tr(
                        lang,
                        'Completed',
                        'પૂર્ણ',
                        'पूर्ण',
                      )}`}
                    />

                    <div className="p-5 space-y-3">
                      <h3 className="font-display text-xl font-semibold text-[#18181B] dark:text-[#F4F4F5] leading-snug">
                        {trip.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        {trip.startDate && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                            {trip.startDate}
                            {trip.endDate && trip.endDate !== trip.startDate ? ` – ${trip.endDate}` : ''}
                          </span>
                        )}
                        {trip.crewSummary && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 shrink-0" />
                            {trip.crewSummary}
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#F0ECE3] dark:border-[#242930] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono-num text-[#52525B] dark:text-[#A1A1AA]">
                        {metrics ? (
                          <>
                            <span className="inline-flex items-center gap-1 text-[#18181B] dark:text-[#F4F4F5] font-medium">
                              <Wallet className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#F97316]" />
                              ₹{metrics.totalSpend.toLocaleString('en-IN')}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Camera className="w-3.5 h-3.5 text-[#71717A]" />
                              {metrics.photoCount} {tr(lang, 'photos', 'ફોટા', 'फ़ोटो')}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                              {metrics.reviewCount} {tr(lang, 'reviews', 'રિવ્યુ', 'रिव्यू')}
                            </span>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#F97316]" />
                            {trip.destination}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#F0ECE3] dark:border-[#242930] flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTripAndOpen(trip.id, 'memories')}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-[#FAF8F5] dark:text-[#111315] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Memory Book', 'મેમરી બુક', 'मेमोरी बुक')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectTripAndOpen(trip.id, 'memories', 'reviews')}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D6CFC2] dark:border-[#323842] text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] transition-colors cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>{tr(lang, 'Reviews', 'રિવ્યુ', 'रिव्यू')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectTripAndOpen(trip.id, 'overview')}
                      className="ml-auto min-h-[38px] inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#C2410C] dark:text-[#F97316] hover:underline cursor-pointer"
                    >
                      <span>{tr(lang, 'Open', 'ખોલો', 'खोलें')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
