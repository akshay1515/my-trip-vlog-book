import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpenText,
  Camera,
  CheckCircle2,
  Film,
  Filter,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Play,
  Sparkles,
  Upload,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { AddCustomStopInput, UploadGalleryFilesInput } from '../hooks/useTripStorage';
import { companionGateway } from '../infrastructure/api/companionGateway';
import type {
  CrossedStopRecord,
  CustomTripStop,
  GalleryMediaItem,
  Lang,
  TripDay,
  TripReviewItem,
  TripStop,
} from '../types/trip';
import { CaricatureAvatar } from './Caricatures';
import { GalleryUploadComposer } from './gallery/GalleryUploadComposer';
import { GalleryLightboxModal } from './gallery/GalleryLightboxModal';

interface TripGallerySectionProps {
  lang: Lang;
  tripDays: TripDay[];
  galleryItems: GalleryMediaItem[];
  crossedStops: Record<string, CrossedStopRecord>;
  dayNotes: Record<number, string>;
  reviews: TripReviewItem[];
  dailyHighlights: Record<number, string>;
  onUpdateDailyHighlight: (dayNumber: number, text: string) => void;
  onToggleStopCrossed: (stopId: string) => void;
  onAddCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop>;
  onUploadFiles: (input: UploadGalleryFilesInput) => Promise<GalleryMediaItem[]>;
  onUpdateMedia: (
    id: string,
    updates: { caption?: string; dayNumber?: number; stopId?: string },
  ) => Promise<GalleryMediaItem>;
  onDeleteMedia: (id: string) => Promise<void>;
  onJumpToStop: (dayNumber: number, stopId: string) => void;
  onBackToItinerary?: () => void;
  uploadTarget: { dayNumber: number; stopId: string; nonce: number } | null;
  activeLightboxItemId: string | null;
  onChangeLightboxItemId: (id: string | null) => void;
}

export function TripGallerySection({
  lang,
  tripDays,
  galleryItems,
  crossedStops,
  dayNotes,
  reviews,
  dailyHighlights,
  onUpdateDailyHighlight,
  onToggleStopCrossed,
  onAddCustomStop,
  onUploadFiles,
  onUpdateMedia,
  onDeleteMedia,
  onJumpToStop,
  onBackToItinerary,
  uploadTarget,
  activeLightboxItemId,
  onChangeLightboxItemId,
}: TripGallerySectionProps) {
  const [composerOpen, setComposerOpen] = useState(true);
  const [highlightDay, setHighlightDay] = useState<number>(1);
  const [highlightDraft, setHighlightDraft] = useState<string>('');
  const [generatingHighlight, setGeneratingHighlight] = useState(false);
  const [highlightError, setHighlightError] = useState<string | null>(null);

  // Gallery filter & sort state
  const [filterMediaType, setFilterMediaType] = useState<'all' | 'photo' | 'video'>('all');
  const [filterDay, setFilterDay] = useState<number | 'all'>('all');
  const [filterStopId, setFilterStopId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'trip_day' | 'stop_order' | 'stop_alpha' | 'oldest'>('trip_day');

  // Fast stop lookup map across all days (including custom timeline stops)
  const stopLookup = useMemo(() => {
    const map: Record<string, { stop: TripStop; day: TripDay }> = {};
    for (const day of tripDays) {
      for (const stop of day.stops) {
        map[stop.id] = { stop, day };
      }
    }
    return map;
  }, [tripDays]);

  // Open composer when triggered from an itinerary stop card
  useEffect(() => {
    if (!uploadTarget) return;
    setComposerOpen(true);
    setHighlightDay(uploadTarget.dayNumber);
  }, [uploadTarget]);

  useEffect(() => {
    setHighlightDraft(dailyHighlights[highlightDay] ?? '');
    setHighlightError(null);
  }, [dailyHighlights, highlightDay]);

  const activeHighlightDayObj = useMemo(
    () => tripDays.find((d) => d.dayNumber === highlightDay) ?? tripDays[0],
    [highlightDay, tripDays],
  );

  const handleGenerateDailyHighlight = async () => {
    if (generatingHighlight || !activeHighlightDayObj) return;
    setHighlightError(null);
    setGeneratingHighlight(true);
    try {
      const crossedStopTitles = activeHighlightDayObj.stops
        .filter((s) => Boolean(crossedStops[s.id]))
        .map((s) => t(s.title, lang));

      const dayCaptions = galleryItems
        .filter((item) => item.dayNumber === highlightDay && item.caption.trim())
        .map((item) => item.caption.trim());

      const dayReviewSnippets = reviews
        .filter((r) => !r.dayNumber || r.dayNumber === highlightDay)
        .slice(0, 6)
        .map((r) => `${r.title}: ${r.content}`);

      const res = await companionGateway.generateDailyHighlight({
        lang,
        dayNumber: highlightDay,
        dayTitle: t(activeHighlightDayObj.title, lang),
        crossedStopTitles,
        dayNote: dayNotes[highlightDay]?.trim() || undefined,
        photoCaptions: dayCaptions,
        reviewSnippets: dayReviewSnippets,
      });

      const formatted = res.headline ? `${res.headline} — ${res.highlight}` : res.highlight;
      setHighlightDraft(formatted);
      onUpdateDailyHighlight(highlightDay, formatted);
    } catch (err) {
      setHighlightError(
        err instanceof Error
          ? err.message
          : tr(lang, 'Could not generate daily highlight right now.', 'આજના દિવસનો સારાંશ બની શક્યો નહીં.', 'आज के दिन का सारांश नहीं बन सका।'),
      );
    } finally {
      setGeneratingHighlight(false);
    }
  };

  const counts = useMemo(() => {
    let photos = 0;
    let videos = 0;
    const uniqueStops = new Set<string>();
    for (const item of galleryItems) {
      if (item.mediaType === 'video') videos += 1;
      else photos += 1;
      uniqueStops.add(item.stopId);
    }
    return { photos, videos, places: uniqueStops.size };
  }, [galleryItems]);

  const stopOrderMap = useMemo(() => {
    const map: Record<string, { dayNumber: number; stopIndex: number; title: string }> = {};
    for (const day of tripDays) {
      day.stops.forEach((stop, idx) => {
        map[stop.id] = {
          dayNumber: day.dayNumber,
          stopIndex: idx,
          title: t(stop.title, lang),
        };
      });
    }
    return map;
  }, [tripDays, lang]);

  const countByDay = useMemo(() => {
    const map: Record<number, number> = {};
    for (const item of galleryItems) {
      map[item.dayNumber] = (map[item.dayNumber] ?? 0) + 1;
    }
    return map;
  }, [galleryItems]);

  const countByStop = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of galleryItems) {
      map[item.stopId] = (map[item.stopId] ?? 0) + 1;
    }
    return map;
  }, [galleryItems]);

  const filteredItems = useMemo(() => {
    const matching = galleryItems.filter((item) => {
      if (filterMediaType !== 'all' && item.mediaType !== filterMediaType) return false;
      if (filterDay !== 'all' && item.dayNumber !== filterDay) return false;
      if (filterStopId !== 'all' && item.stopId !== filterStopId) return false;
      return true;
    });

    return [...matching].sort((a, b) => {
      if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      if (sortBy === 'oldest') {
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (sortBy === 'stop_alpha') {
        const titleA = stopOrderMap[a.stopId]?.title ?? a.stopId;
        const titleB = stopOrderMap[b.stopId]?.title ?? b.stopId;
        return titleA.localeCompare(titleB) || b.createdAt.localeCompare(a.createdAt);
      }
      if (sortBy === 'stop_order') {
        const orderA = stopOrderMap[a.stopId];
        const orderB = stopOrderMap[b.stopId];
        const dayDiff = (orderA?.dayNumber ?? a.dayNumber) - (orderB?.dayNumber ?? b.dayNumber);
        if (dayDiff !== 0) return dayDiff;
        const idxDiff = (orderA?.stopIndex ?? 999) - (orderB?.stopIndex ?? 999);
        if (idxDiff !== 0) return idxDiff;
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      const idxA = stopOrderMap[a.stopId]?.stopIndex ?? 999;
      const idxB = stopOrderMap[b.stopId]?.stopIndex ?? 999;
      if (idxA !== idxB) return idxA - idxB;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [galleryItems, filterMediaType, filterDay, filterStopId, sortBy, stopOrderMap]);

  const hasActiveFilter =
    filterMediaType !== 'all' || filterDay !== 'all' || filterStopId !== 'all';

  const activeLightboxIdx = useMemo(
    () => (activeLightboxItemId ? filteredItems.findIndex((i) => i.id === activeLightboxItemId) : -1),
    [activeLightboxItemId, filteredItems],
  );
  const activeLightboxItem =
    activeLightboxIdx >= 0
      ? filteredItems[activeLightboxIdx]
      : activeLightboxItemId
        ? galleryItems.find((i) => i.id === activeLightboxItemId) ?? null
        : null;

  return (
    <section id="gallery" className="py-10 lg:py-14 min-h-[75vh] bg-[#FAF8F4] dark:bg-[#12100E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {onBackToItinerary && (
          <div className="mb-6">
            <button
              type="button"
              onClick={onBackToItinerary}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {tr(
                  lang,
                  'Back to 6-Day Kutch Itinerary',
                  '૬-દિવસના કચ્છ પ્રવાસ પ્લાન પર પાછા જાઓ',
                  '6-दिन की कच्छ यात्रा योजना पर वापस जाएँ',
                )}
              </span>
            </button>
          </div>
        )}

        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#C4452B] dark:text-[#F07C62] mb-2">
              {tr(
                lang,
                'Family Trip Memories · 19–24 Dec 2026',
                'પરિવાર પ્રવાસ યાદો · ૧૯–૨૪ ડિસે. ૨૦૨૬',
                'पारिवारिक यात्रा की यादें · 19–24 दिसंबर 2026',
              )}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(lang, 'Photo & Video Gallery', 'ફોટો અને વિડિયો ગેલેરી', 'फ़ोटो और वीडियो गैलरी')}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Upload your Kutch trip photos and videos and attach them to any itinerary stop. Visited a surprise spot? Add it right here and it joins your timeline automatically.',
                'તમારા કચ્છ પ્રવાસના ફોટા અને વિડિયો અપલોડ કરો અને કોઈપણ સ્થળ સાથે જોડો. કોઈ નવું સ્થળ જોયું હોય તો અહીંથી સીધું ટાઇમલાઇનમાં ઉમેરી શકો છો.',
                'अपनी कच्छ यात्रा के फ़ोटो और वीडियो अपलोड करें और उन्हें किसी भी स्टॉप से जोड़ें। कोई नया स्थान देखा? यहीं जोड़ें और वह अपने आप आपकी टाइमलाइन में जुड़ जाएगा।',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center -space-x-2">
              <CaricatureAvatar role="wife" size={48} animate={false} variant="sticker" tilt={-4} />
              <CaricatureAvatar role="toddler" size={54} animate variant="sticker" tilt={4} />
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen((open) => !open)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C4452B] hover:bg-[#AA3720] text-[#FAF8F4] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>
                {composerOpen
                  ? tr(lang, 'Hide Uploader', 'અપલોડર છુપાવો', 'अपलोडर छिपाएँ')
                  : tr(lang, 'Upload Photos / Videos', 'ફોટા / વિડિયો અપલોડ કરો', 'फ़ोटो / वीडियो अपलोड करें')}
              </span>
            </button>
          </div>
        </div>

        {/* Unboxed Stats Row */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] pb-6 mb-6 border-b border-[#E4DBCB] dark:border-[#302A24]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
            <ImageIcon className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
            <span className="font-mono-num font-semibold">{counts.photos}</span>{' '}
            {tr(lang, counts.photos === 1 ? 'Photo' : 'Photos', 'ફોટા', 'फ़ोटो')}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
            <Film className="w-4 h-4 text-[#1D3557] dark:text-[#88B4EB]" />
            <span className="font-mono-num font-semibold">{counts.videos}</span>{' '}
            {tr(lang, counts.videos === 1 ? 'Video' : 'Videos', 'વિડિયો', 'वीडियो')}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
            <MapPin className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
            <span className="font-mono-num font-semibold">{counts.places}</span>{' '}
            {tr(lang, counts.places === 1 ? 'Place Tagged' : 'Places Tagged', 'સ્થળો જોડ્યા', 'टैग किए गए स्थान')}
          </span>
        </div>

        <GalleryUploadComposer
          lang={lang}
          tripDays={tripDays}
          crossedStops={crossedStops}
          isOpen={composerOpen}
          uploadTarget={uploadTarget}
          onAddCustomStop={onAddCustomStop}
          onUploadFiles={onUploadFiles}
          onJumpToStop={onJumpToStop}
        />

        {/* Day-by-Day AI Story Highlights Card (Synced into Memory Book) */}
        <div className="mb-6 rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#EFE8DA] dark:border-[#302A24]">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A3412] dark:text-[#F07C62]">
                <BookOpenText className="w-4 h-4" />
                <span>
                  {tr(lang, 'Daily Story Highlights (Day 1–6)', 'દૈનિક વાર્તા સારાંશ (દિવસ ૧–૬)', 'दैनिक कहानी सारांश (दिन 1–6)')}
                </span>
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {activeHighlightDayObj
                  ? `${t(activeHighlightDayObj.dateShort, lang)} — ${t(activeHighlightDayObj.title, lang)}`
                  : `Day ${highlightDay}`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {tripDays.map((day) => {
                const selected = day.dayNumber === highlightDay;
                const hasSaved = Boolean(dailyHighlights[day.dayNumber]?.trim());
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    onClick={() => setHighlightDay(day.dayNumber)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg font-mono-num text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white border-[#1D3557] dark:border-[#2A4D7D]'
                        : hasSaved
                          ? 'bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] border-[#CBE0D4] dark:border-[#29493B]'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] border-[#E4DBCB] dark:border-[#302A24]'
                    }`}
                  >
                    D{day.dayNumber}
                    {hasSaved ? ' ✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <textarea
              rows={3}
              maxLength={480}
              value={highlightDraft}
              onChange={(e) => setHighlightDraft(e.target.value)}
              placeholder={tr(
                lang,
                'Tap “AI Draft Day Highlight” to weave today’s visited stops, photo captions & journal notes into a Memory Book recap—or write your own.',
                'આજના પૂર્ણ થયેલા સ્થળો, ફોટો કેપ્શન અને નોંધો પરથી AI સ્ટોરી બનાવવા બટન દબાવો અથવા જાતે લખો.',
                'आज के पूर्ण पड़ावों, फ़ोटो कैप्शन व नोट्स से AI सारांश बनाने के लिए बटन दबाएँ या स्वयं लिखें।',
              )}
              className="w-full rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />

            {highlightError && (
              <p className="text-xs text-[#C4452B] dark:text-[#F39B87]">{highlightError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={generatingHighlight}
                onClick={() => void handleGenerateDailyHighlight()}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C4452B] hover:bg-[#AA3720] disabled:opacity-55 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                {generatingHighlight ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {generatingHighlight
                    ? tr(lang, 'Crafting day highlight…', 'દિવસની વાર્તા બની રહી છે…', 'दिन की कहानी बन रही है…')
                    : tr(lang, 'AI Draft Day Highlight', 'AI થી દિવસનો સારાંશ લખો', 'AI से दिन का सारांश लिखें')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateDailyHighlight(highlightDay, highlightDraft)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2D2721] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>{tr(lang, 'Save Highlight to Book', 'મેમરી બુકમાં સેવ કરો', 'मेमोरी बुक में सहेजें')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Always-Visible Filter & Sort Toolbar (by Trip Day, Itinerary Stop, Sort Order & Media Type) */}
        <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mr-1">
                <Filter className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
                <span>{tr(lang, 'Filter & Sort', 'ફિલ્ટર અને ક્રમ', 'फ़िल्टर व क्रम')}</span>
              </span>

              {/* Trip Day Filter Dropdown */}
              <select
                aria-label={tr(lang, 'Filter gallery by trip day', 'દિવસ પ્રમાણે ફિલ્ટર કરો', 'दिन के अनुसार फ़िल्टर करें')}
                value={filterDay}
                onChange={(e) => {
                  const val = e.target.value;
                  setFilterDay(val === 'all' ? 'all' : Number(val));
                  setFilterStopId('all');
                }}
                className="rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              >
                <option value="all">{tr(lang, 'All 6 Trip Days', 'બધા ૬ દિવસ', 'सभी 6 दिन')}</option>
                {tripDays.map((d) => {
                  const cnt = countByDay[d.dayNumber] ?? 0;
                  return (
                    <option key={d.dayNumber} value={d.dayNumber}>
                      {t(d.dateShort, lang)}
                      {cnt > 0 ? ` (${cnt})` : ''}
                    </option>
                  );
                })}
              </select>

              {/* Itinerary Stop Filter Dropdown (all stops, grouped by day when All Days selected) */}
              <select
                aria-label={tr(lang, 'Filter gallery by itinerary stop', 'સ્થળ પ્રમાણે ફિલ્ટર કરો', 'स्थान के अनुसार फ़िल्टर करें')}
                value={filterStopId}
                onChange={(e) => setFilterStopId(e.target.value)}
                className="rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] max-w-[260px] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              >
                <option value="all">
                  {tr(lang, 'All Itinerary Stops', 'બધા પ્રવાસ સ્થળો', 'सभी यात्रा स्थान')}
                </option>
                {filterDay === 'all'
                  ? tripDays.map((day) => (
                      <optgroup
                        key={day.dayNumber}
                        label={`${t(day.dateShort, lang)} — ${t(day.title, lang)}`}
                      >
                        {day.stops.map((stop, idx) => {
                          const cnt = countByStop[stop.id] ?? 0;
                          return (
                            <option key={stop.id} value={stop.id}>
                              {crossedStops[stop.id] ? '✓ ' : ''}
                              {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                              {cnt > 0 ? ` (${cnt})` : ''}
                            </option>
                          );
                        })}
                      </optgroup>
                    ))
                  : (tripDays.find((d) => d.dayNumber === filterDay)?.stops ?? []).map((stop, idx) => {
                      const cnt = countByStop[stop.id] ?? 0;
                      return (
                        <option key={stop.id} value={stop.id}>
                          {crossedStops[stop.id] ? '✓ ' : ''}
                          {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                          {cnt > 0 ? ` (${cnt})` : ''}
                        </option>
                      );
                    })}
              </select>

              {/* Sort By Dropdown (Trip Day, Itinerary Stop, or Upload Time) */}
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#847A6D] dark:text-[#9A9083] shrink-0" />
                <select
                  aria-label={tr(lang, 'Sort gallery items', 'ફોટા ક્રમબદ્ધ કરો', 'गैलरी क्रमबद्ध करें')}
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'newest' | 'trip_day' | 'stop_order' | 'stop_alpha' | 'oldest',
                    )
                  }
                  className="bg-transparent dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none cursor-pointer"
                >
                  <option value="trip_day">
                    {tr(lang, 'Sort: Trip Day (Day 1 → 6)', 'ક્રમ: પ્રવાસ દિવસ (૧ → ૬)', 'क्रम: यात्रा दिन (1 → 6)')}
                  </option>
                  <option value="stop_order">
                    {tr(lang, 'Sort: Itinerary Stop Order', 'ક્રમ: ટાઇમલાઇન સ્થળ ક્રમ', 'क्रम: टाइमलाइन स्थान क्रम')}
                  </option>
                  <option value="stop_alpha">
                    {tr(lang, 'Sort: Stop Name (A–Z)', 'ક્રમ: સ્થળ નામ (A–Z)', 'क्रम: स्थान का नाम (A–Z)')}
                  </option>
                  <option value="newest">
                    {tr(lang, 'Sort: Newest Uploaded', 'ક્રમ: સૌથી નવા અપલોડ', 'क्रम: सबसे नए अपलोड')}
                  </option>
                  <option value="oldest">
                    {tr(lang, 'Sort: Oldest Uploaded', 'ક્રમ: સૌથી જૂના અપલોડ', 'क्रम: सबसे पुराने अपलोड')}
                  </option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
              {/* Media Type Segmented Filter */}
              <div className="inline-flex items-center gap-1 p-1 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-lg border border-[#E4DBCB] dark:border-[#302A24]">
                {(
                  [
                    { id: 'all', label: tr(lang, 'All', 'બધું', 'सभी') },
                    { id: 'photo', label: tr(lang, 'Photos', 'ફોટા', 'फ़ोटो') },
                    { id: 'video', label: tr(lang, 'Videos', 'વિડિયો', 'वीडियो') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterMediaType(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      filterMediaType === tab.id
                        ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-2xs'
                        : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterMediaType('all');
                    setFilterDay('all');
                    setFilterStopId('all');
                  }}
                  className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] hover:underline whitespace-nowrap cursor-pointer"
                >
                  {tr(lang, 'Clear', 'રીસેટ', 'साफ़ करें')}
                </button>
              )}

              <span className="text-xs font-mono-num text-[#847A6D] dark:text-[#9A9083] whitespace-nowrap">
                {filteredItems.length} / {galleryItems.length}
              </span>
            </div>
          </div>
        </div>

        {/* Photo & Video Gallery Grid or Clean Empty State */}
        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-center mx-auto mb-3 text-[#C4452B] dark:text-[#F07C62]">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {galleryItems.length === 0
                ? tr(
                    lang,
                    'Your Kutch Photo & Video Album Awaits',
                    'તમારું કચ્છ ફોટો અને વિડિયો આલ્બમ તૈયાર છે',
                    'आपका कच्छ फ़ोटो और वीडियो एल्बम तैयार है',
                  )
                : tr(
                    lang,
                    'No memories match this filter',
                    'આ ફિલ્ટરમાં કોઈ ફોટા કે વિડિયો નથી',
                    'इस फ़िल्टर में कोई फ़ोटो या वीडियो नहीं है',
                  )}
            </h3>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B] max-w-md mx-auto">
              {galleryItems.length === 0
                ? tr(
                    lang,
                    'Upload photos or videos above and link them to any stop on your 6-day itinerary—or add new stops on the fly.',
                    'ઉપરથી ફોટા કે વિડિયો અપલોડ કરો અને ૬-દિવસની ટાઇમલાઇનના કોઈપણ સ્થળ સાથે જોડો.',
                    'ऊपर से फ़ोटो या वीडियो अपलोड करें और उन्हें अपनी 6-दिन की टाइमलाइन के किसी भी स्थान से जोड़ें।',
                  )
                : tr(
                    lang,
                    'Try switching to All Days or All Places to see your uploaded family memories.',
                    'તમામ અપલોડ કરેલા ફોટા જોવા માટે બધા દિવસ પસંદ કરો.',
                    'अपनी सभी अपलोड की गई यादें देखने के लिए सभी दिन या सभी स्थान चुनें।',
                  )}
            </p>
            {galleryItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterMediaType('all');
                  setFilterDay('all');
                  setFilterStopId('all');
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-medium cursor-pointer"
              >
                {tr(lang, 'Show All Memories', 'બધી યાદો જુઓ', 'सभी यादें देखें')}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const found = stopLookup[item.stopId];
              const placeTitle = found ? t(found.stop.title, lang) : item.stopId;
              const dayShort = found ? t(found.day.dateShort, lang) : `Day ${item.dayNumber}`;
              const isPlaceCrossed = Boolean(crossedStops[item.stopId]);

              return (
                <article
                  key={item.id}
                  className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] overflow-hidden flex flex-col group shadow-[0_4px_16px_rgba(29,26,23,0.04)] dark:shadow-none hover:border-[#1D3557]/35 dark:hover:border-[#88B4EB]/45 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onChangeLightboxItemId(item.id)}
                    className="relative aspect-[4/3] w-full bg-[#1B1714] overflow-hidden text-left cursor-pointer"
                  >
                    {item.mediaType === 'video' ? (
                      <>
                        <video
                          src={item.url}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <span className="w-12 h-12 rounded-full bg-[#C4452B]/95 text-white ring-2 ring-white/85 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </div>
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/65 text-[#FAF8F4] text-[10px] font-mono-num font-semibold inline-flex items-center gap-1">
                          <Film className="w-3 h-3" />
                          VIDEO
                        </span>
                      </>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.caption || placeTitle}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    )}
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                        <span className="font-mono-num font-semibold text-[#C4452B] dark:text-[#F07C62]">{dayShort}</span>
                        {isPlaceCrossed && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onJumpToStop(item.dayNumber, item.stopId)}
                        className="text-left font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] hover:text-[#1D3557] dark:hover:text-[#88B4EB] inline-flex items-start gap-1.5 cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 text-[#1D3557] dark:text-[#88B4EB] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{placeTitle}</span>
                      </button>

                      {item.caption && (
                        <p className="mt-1.5 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] line-clamp-2 leading-relaxed">
                          {item.caption}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-2 text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                      <span className="font-mono-num">
                        {new Date(item.createdAt).toLocaleDateString(
                          lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
                          {
                            day: 'numeric',
                            month: 'short',
                          },
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeLightboxItemId(item.id)}
                        className="font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                      >
                        {item.mediaType === 'video'
                          ? tr(lang, 'Watch & Details', 'જુઓ અને વિગતો', 'देखें और विवरण')
                          : tr(lang, 'Open & Edit', 'ખોલો અને એડિટ કરો', 'खोलें व संपादित करें')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <GalleryLightboxModal
        lang={lang}
        tripDays={tripDays}
        filteredItems={filteredItems}
        activeLightboxIdx={activeLightboxIdx}
        activeLightboxItem={activeLightboxItem}
        stopLookup={stopLookup}
        crossedStops={crossedStops}
        onChangeLightboxItemId={onChangeLightboxItemId}
        onToggleStopCrossed={onToggleStopCrossed}
        onJumpToStop={onJumpToStop}
        onAddCustomStop={onAddCustomStop}
        onUpdateMedia={onUpdateMedia}
        onDeleteMedia={onDeleteMedia}
      />
    </section>
  );
}
