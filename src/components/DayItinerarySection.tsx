import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Baby,
  Check,
  CheckCircle2,
  Clock,
  Expand,
  EyeOff,
  Flag,
  Fuel,
  Navigation,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Thermometer,
  Trash2,
  X,
} from 'lucide-react';
import { UI_COPY, t, tr } from '../data/tripData';
import type { InAppNavTarget } from '../types/navigation';
import type {
  CrossedStopRecord,
  CustomTripStop,
  DayScheduleOverride,
  DriverId,
  GalleryMediaItem,
  JourneyStatus,
  Lang,
  StopScheduleOverride,
  ToddlerRoutineConfig,
  TripDay,
  TripStop,
} from '../types/trip';
import type { AddCustomStopInput } from '../hooks/useTripStorage';
import { useIntersectionReveal } from '../hooks/useIntersectionReveal';
import { analyzeDayToddlerSync } from '../utils/toddlerRoutineSync';
import { ParallaxTimelineTrack } from './ParallaxLayer';
import { RannUtsavScheduleWidget } from './RannUtsavScheduleWidget';
import { ItineraryOverviewTable } from './itinerary/ItineraryOverviewTable';
import { DayCustomizersPanel } from './itinerary/DayCustomizersPanel';
import { StopTimelineCard } from './itinerary/StopTimelineCard';

interface DayItinerarySectionProps {
  lang: Lang;
  tripDays: TripDay[];
  hiddenStopsByDay: Record<number, TripStop[]>;
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  driverByStop: Record<string, DriverId>;
  onToggleDriver: (stopId: string) => void;
  dayNotes: Record<number, string>;
  onUpdateDayNote: (dayNumber: number, text: string) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  onToggleStopCrossed: (stopId: string) => void;
  onAddCustomStop: (input: AddCustomStopInput) => Promise<CustomTripStop | unknown>;
  onRemoveCustomStop: (stopId: string) => void;
  onUpdateDayOverride: (dayNumber: number, override: DayScheduleOverride) => void;
  onUpdateStopOverride: (stopId: string, override: StopScheduleOverride) => void;
  onToggleHideStop: (stopId: string) => void;
  onMoveStopOrder: (dayNumber: number, stopId: string, direction: 'up' | 'down') => void;
  onResetDaySchedule: (dayNumber: number) => void;
  journeyStatus: JourneyStatus;
  weatherLogCount?: number;
  onStartJourney?: () => void;
  onMarkJourneyFinishedAndReview: () => void;
  galleryItems: GalleryMediaItem[];
  onQuickAddMedia: (dayNumber: number, stopId: string) => void;
  onOpenGalleryMedia: (itemId: string) => void;
  toddlerRoutine: ToddlerRoutineConfig;
  onUpdateToddlerRoutine: (patch: Partial<ToddlerRoutineConfig>) => void;
  onResetToddlerRoutine: () => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
  onOpenEndTripEarly?: () => void;
  onRestoreHiddenStops?: (stopIds?: string[]) => void;
  isKutchTrip?: boolean;
  onAddTripDay?: () => void;
  onRemoveTripDay?: (dayNumber: number) => void;
}

export function DayItinerarySection({
  lang,
  tripDays,
  hiddenStopsByDay,
  selectedDay,
  onSelectDay,
  driverByStop,
  onToggleDriver,
  dayNotes,
  onUpdateDayNote,
  crossedStops,
  onToggleStopCrossed,
  onAddCustomStop,
  onRemoveCustomStop,
  onUpdateDayOverride,
  onUpdateStopOverride,
  onToggleHideStop,
  onMoveStopOrder,
  onResetDaySchedule,
  journeyStatus,
  weatherLogCount = 0,
  onStartJourney,
  onMarkJourneyFinishedAndReview,
  galleryItems,
  onQuickAddMedia,
  onOpenGalleryMedia,
  toddlerRoutine,
  onUpdateToddlerRoutine,
  onResetToddlerRoutine,
  onNavigateInApp,
  onOpenEndTripEarly,
  onRestoreHiddenStops,
  isKutchTrip = true,
  onAddTripDay,
  onRemoveTripDay,
}: DayItinerarySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [lightboxDay, setLightboxDay] = useState<TripDay | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [editingDayPanel, setEditingDayPanel] = useState(false);
  const [addingStopPanel, setAddingStopPanel] = useState(false);
  const [editingRoutinePanel, setEditingRoutinePanel] = useState(false);
  const [showOverviewTable, setShowOverviewTable] = useState(false);
  const [recentlyAddedStopId, setRecentlyAddedStopId] = useState<string | null>(null);

  // Day override form state
  const [dayDateDraft, setDayDateDraft] = useState('');
  const [dayTitleDraft, setDayTitleDraft] = useState('');
  const [dayStayDraft, setDayStayDraft] = useState('');
  const [dayStayStatusDraft, setDayStayStatusDraft] = useState<'confirmed' | 'book' | 'home'>('confirmed');
  const [dayKmDraft, setDayKmDraft] = useState('');

  const activeDay = tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0];
  const hiddenStopsForActiveDay = hiddenStopsByDay[activeDay.dayNumber] ?? [];
  const { ref: toolbarRevealRef, isVisible: isToolbarVisible } = useIntersectionReveal<HTMLDivElement>({
    threshold: 0.06,
    rootMargin: '0px 0px -20px 0px',
    resetKey: activeDay.dayNumber,
  });
  const { ref: notesRevealRef, isVisible: isNotesVisible } = useIntersectionReveal<HTMLDivElement>({
    threshold: 0.06,
    rootMargin: '0px 0px -20px 0px',
    resetKey: activeDay.dayNumber,
  });

  const openDayEditor = () => {
    setDayDateDraft(t(activeDay.dateShort, lang));
    setDayTitleDraft(t(activeDay.title, lang));
    setDayStayDraft(t(activeDay.stayBase, lang));
    setDayStayStatusDraft(activeDay.stayStatus);
    setDayKmDraft(String(activeDay.totalKm));
    setAddingStopPanel(false);
    setEditingDayPanel((v) => !v);
  };

  const handleSaveDayOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedKm = Number.parseInt(dayKmDraft, 10);
    onUpdateDayOverride(activeDay.dayNumber, {
      dateShort: dayDateDraft.trim() || undefined,
      title: dayTitleDraft.trim() || undefined,
      stayBase: dayStayDraft.trim() || undefined,
      stayStatus: dayStayStatusDraft,
      totalKm: Number.isFinite(parsedKm) && parsedKm >= 0 ? parsedKm : activeDay.totalKm,
    });
    setEditingDayPanel(false);
  };

  useEffect(() => {
    if (!recentlyAddedStopId) return;
    const timeout = window.setTimeout(() => {
      setRecentlyAddedStopId(null);
    }, 4500);
    return () => window.clearTimeout(timeout);
  }, [recentlyAddedStopId]);

  const handleStopAdded = (stopId: string) => {
    setRecentlyAddedStopId(stopId);
    window.setTimeout(() => {
      document.getElementById(`stop-${stopId}`)?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 140);
  };

  useEffect(() => {
    if (!lightboxDay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxDay(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxDay]);

  // Preload all 6 day hero photos so switching day tabs renders instantly with zero flicker
  useEffect(() => {
    const seen = new Set<string>();
    for (const day of tripDays) {
      if (day.heroImage && !seen.has(day.heroImage)) {
        seen.add(day.heroImage);
        const img = new Image();
        img.src = day.heroImage;
      }
    }
  }, [tripDays]);

  const journeyProgress = useMemo(() => {
    let total = 0;
    let crossed = 0;
    for (const d of tripDays) {
      total += d.stops.length;
      for (const s of d.stops) {
        if (crossedStops[s.id]) crossed += 1;
      }
    }
    const pct = total > 0 ? Math.round((crossed / total) * 100) : 0;
    return { total, crossed, pct };
  }, [tripDays, crossedStops]);

  const mediaByStopId = useMemo(() => {
    const map: Record<string, GalleryMediaItem[]> = {};
    for (const item of galleryItems) {
      if (!map[item.stopId]) map[item.stopId] = [];
      map[item.stopId].push(item);
    }
    return map;
  }, [galleryItems]);

  const routineSync = useMemo(
    () => analyzeDayToddlerSync(activeDay, toddlerRoutine, lang),
    [activeDay, toddlerRoutine, lang],
  );

  const cngLabelTone =
    activeDay.cngStatus === 'reliable'
      ? 'text-[#8CD4B5]'
      : activeDay.cngStatus === 'caution'
        ? 'text-[#FDE68A]'
        : 'text-[#FCA5A5]';

  const activeDayFilStats = useMemo(() => {
    let filMin = 0;
    let totalMin = 0;
    for (const stop of activeDay.stops) {
      if (stop.defaultDriver && (stop.driveMinutes ?? 0) > 0) {
        const assigned = driverByStop[stop.id] ?? stop.defaultDriver;
        const mins = stop.driveMinutes ?? 0;
        totalMin += mins;
        if (assigned === 'fil') filMin += mins;
      }
    }
    const pct = totalMin > 0 ? Math.round((filMin / totalMin) * 100) : 0;
    const isOverCap = totalMin > 0 && (filMin / totalMin) * 100 >= 25;
    return { filMin, totalMin, pct, isOverCap };
  }, [activeDay.stops, driverByStop]);

  const formatBreakHours = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const rem = minutes % 60;
    if (hrs === 0) return `${rem}m`;
    if (rem === 0) return `${hrs}h`;
    return `${hrs}h ${rem}m`;
  };

  return (
    <section id="itinerary" className="relative overflow-x-clip py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] dark:bg-[#12100E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(
                lang,
                `05. ${tripDays.length}-Day Trip Journal`,
                `૦૫. ${tripDays.length}-દિવસનો પ્રવાસ`,
                `05. ${tripDays.length}-दिन की यात्रा डायरी`,
              )}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {isKutchTrip
                ? t(UI_COPY.itinerary.heading, lang)
                : tr(lang, 'Day-by-Day Plan & Route Stops', 'દિવસ મુજબનો પ્રવાસ અને સ્થળો', 'दिन-वार यात्रा और स्टॉप')}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {isKutchTrip
                ? t(UI_COPY.itinerary.subheading, lang)
                : tr(
                    lang,
                    'Customize stops, times, overnight stays, and track progress across every day of your trip.',
                    'તમારા પ્રવાસના દરેક દિવસના સ્થળો, સમય અને રોકાણ ગોઠવો અને ટ્રેક કરો.',
                    'अपनी यात्रा के हर दिन के स्टॉप, समय और ठहरने की जगह को अपडेट और ट्रैक करें।',
                  )}
            </p>
          </div>

          {/* Compact Live Crossed-Places Progress + Start / Overview Controls */}
          <div className="min-w-[270px] shrink-0 bg-white dark:bg-[#1B1815] rounded-xl border border-[#E4DBCB] dark:border-[#302A24] px-4 py-3.5 space-y-2.5">
            <div>
              <div className="flex items-center justify-between gap-4 text-xs mb-1.5">
                <span className="font-semibold text-[#2E634D] dark:text-[#6EC29E] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {tr(lang, 'Places Crossed', 'પૂર્ણ થયેલ સ્થળો', 'पूर्ण किए गए स्थान')}
                </span>
                <span className="font-mono-num tabular-nums font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {journeyProgress.crossed} / {journeyProgress.total} ({journeyProgress.pct}%)
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#EFE8DA] dark:bg-[#302A24] overflow-hidden">
                <div
                  className="h-full bg-[#2E634D] dark:bg-[#499C79] transition-all duration-300"
                  style={{ width: `${journeyProgress.pct}%` }}
                />
              </div>
            </div>

            {journeyStatus.isStarted && !journeyStatus.isFinished && (
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#234E3C] dark:text-[#8CD4B5]">
                <span className="inline-flex items-center gap-1.5">
                  <Thermometer className="w-3 h-3 shrink-0" />
                  <span>
                    {tr(lang, 'Logging route temps', 'તાપમાન રેકોર્ડ ચાલુ', 'तापमान सहेजा जा रहा है')}
                  </span>
                </span>
                <span className="font-mono-num font-semibold">{weatherLogCount}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              {!journeyStatus.isStarted && !journeyStatus.isFinished && onStartJourney ? (
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] text-[#FAF8F4] text-xs font-semibold hover:bg-[#AA3720] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {tr(lang, 'Start Journey', 'પ્રવાસ શરૂ કરો', 'यात्रा शुरू करें')}
                  </span>
                </button>
              ) : journeyStatus.isFinished ? (
                <button
                  type="button"
                  onClick={onMarkJourneyFinishedAndReview}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] hover:bg-[#DCECE3] dark:hover:bg-[#1F382D]"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      lang,
                      'Finished · Reviews',
                      'પૂર્ણ · રિવ્યુ',
                      'पूर्ण · रिव्यू',
                    )}
                  </span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setShowOverviewTable((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  showOverviewTable
                    ? 'border-[#1D3557] dark:border-[#2A4D7D] bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                    : 'border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#F2ECE1] dark:hover:bg-[#2E2924]'
                }`}
              >
                <span>
                  {tr(
                    lang,
                    `${tripDays.length}-Day Overview`,
                    `${tripDays.length}-દિવસ સારાંશ`,
                    `${tripDays.length}-दिन सारांश`,
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Master Trip Overview & Accommodation Summary Table */}
        {showOverviewTable && (
          <ItineraryOverviewTable
            lang={lang}
            tripDays={tripDays}
            selectedDay={selectedDay}
            crossedStops={crossedStops}
            onSelectDay={onSelectDay}
            onNavigateInApp={onNavigateInApp}
          />
        )}

        {/* Clean Segmented Day Selector + Add Day Button */}
        <div className="flex items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl overflow-x-auto mb-6 border border-[#E4DBCB] dark:border-[#302A24]">
          {tripDays.map((day) => {
            const isSelected = day.dayNumber === activeDay.dayNumber;
            const crossedCount = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
            const allDone = day.stops.length > 0 && crossedCount === day.stops.length;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => onSelectDay(day.dayNumber)}
                className={`flex-1 min-w-[136px] px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D3557] flex items-center justify-center gap-1.5 ${
                  isSelected
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <span>{t(day.dateShort, lang)}</span>
                {crossedCount > 0 && (
                  <span
                    className={`font-mono-num text-[11px] font-semibold ${
                      allDone ? 'text-[#2E634D] dark:text-[#6EC29E]' : 'text-[#847A6D] dark:text-[#9A9083]'
                    }`}
                  >
                    · {crossedCount}/{day.stops.length}
                  </span>
                )}
              </button>
            );
          })}

          {onAddTripDay && tripDays.length < 14 && (
            <button
              type="button"
              onClick={onAddTripDay}
              className="px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] hover:bg-[#162944] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr(lang, 'Add Day', 'દિવસ ઉમેરો', 'दिन जोड़ें')}</span>
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay.dayNumber}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-clip rounded-3xl border border-[#E4DBCB] dark:border-[#302A24] shadow-[0_16px_42px_rgba(29,26,23,0.12)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.52)]"
          >
            {/* Day Image Background with Obscured Black Semi-Transparent Liquid-Glass Mask */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-clip"
            >
              <div className="sticky top-0 z-0 w-full h-screen min-h-[560px] overflow-hidden bg-[#1D1A17]">
                {activeDay.heroImage && !failedImages[activeDay.heroImage] ? (
                  <img
                    src={activeDay.heroImage}
                    alt=""
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeDay.heroImage]: true }))
                    }
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#2C241E] via-[#1D2D42] to-[#13110F]" />
                )}
              </div>
              {/* Semi-transparent black liquid-glass mask (1.5px subtle blur, 0.60 black opacity) + subtle top highlight */}
              <div className="absolute inset-0 z-10 bg-black/60 backdrop-blur-[1.5px] backdrop-saturate-[1.15]" />
              <div className="absolute inset-0 z-10 bg-[radial-gradient(120%_70%_at_18%_0%,rgba(255,255,255,0.08)_0%,transparent_48%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]" />
            </div>

            {/* Foreground Schedule Content sitting over the Liquid-Glass Black Mask */}
            <div className="relative z-10 p-4 sm:p-6 lg:p-8">
              {/* Day Feature Header directly over Masked Day Image */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
                }
                className="mb-7 pb-6 border-b border-white/25 text-[#FAF8F4] [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center rounded-lg bg-black/40 backdrop-blur-xs border border-white/20 px-3 py-1 text-[11px] font-mono-num font-semibold text-[#FAF8F4] tracking-wide">
                      {tr(
                        lang,
                        `Day ${activeDay.dayNumber} · ${activeDay.totalKm} km`,
                        `દિવસ ${activeDay.dayNumber} · ${activeDay.totalKm} કિ.મી.`,
                        `दिन ${activeDay.dayNumber} · ${activeDay.totalKm} किमी`,
                      )}
                    </span>
                    <span className="text-xs font-semibold text-[#FDE68A]">
                      {t(activeDay.dateFull, lang)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 max-w-md">
                    <p className="hidden sm:block text-xs text-[#FAF8F4]/88 truncate">
                      {t(activeDay.heroCaption, lang)}
                    </p>
                    {activeDay.heroImage && (
                      <button
                        type="button"
                        onClick={() => setLightboxDay(activeDay)}
                        aria-label={t(UI_COPY.itinerary.expandPhoto, lang)}
                        title={t(UI_COPY.itinerary.expandPhoto, lang)}
                        className="p-2 rounded-lg bg-black/45 backdrop-blur-xs border border-white/20 text-white hover:bg-black/70 transition-colors shrink-0 cursor-pointer"
                      >
                        <Expand className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold text-white leading-tight">
                  {t(activeDay.title, lang)}
                </h3>
                <p className="mt-2.5 text-sm sm:text-[15px] text-[#FAF8F4]/92 leading-relaxed max-w-3xl">
                  {t(activeDay.tagline, lang)}
                </p>

                {/* Route Corridor Line + Single-Click Full-Day In-App Navigation Button */}
                <div className="mt-5 pt-4 border-t border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#DCEBFF] font-medium leading-relaxed">
                    {t(activeDay.routeSummary, lang)}
                  </p>
                  {activeDay.stops.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateInApp({
                          mode: 'day',
                          dayNumber: activeDay.dayNumber,
                          nonce: Date.now(),
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] hover:bg-[#162944] border border-white/20 text-[#FAF8F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-md cursor-pointer [text-shadow:none]"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          lang,
                          `Navigate Full Day ${activeDay.dayNumber} In-App`,
                          `દિવસ ${activeDay.dayNumber} નો પૂરો રૂટ એપમાં નેવિગેટ કરો`,
                          `दिन ${activeDay.dayNumber} का पूरा रूट ऐप में नेविगेट करें`,
                        )}
                      </span>
                      <span className="font-mono-num text-[11px] opacity-85">
                        ({activeDay.stops.length})
                      </span>
                    </button>
                  )}
                </div>

                {/* Unboxed 4-Column Operational Metrics */}
                <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/20">
                  <div>
                    <dt className="text-[11px] text-[#FAF8F4]/78">{t(UI_COPY.itinerary.distance, lang)}</dt>
                    <dd className="mt-0.5 font-mono-num text-base font-semibold text-white">
                      {activeDay.totalKm} km
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#FAF8F4]/78">{t(UI_COPY.itinerary.pureDrive, lang)}</dt>
                    <dd className="mt-0.5 font-mono-num text-base font-semibold text-white">
                      ~{activeDay.pureDriveHours} hrs
                    </dd>
                    {activeDayFilStats.totalMin > 0 && (
                      <p
                        className={`mt-0.5 text-[11px] font-mono-num font-medium ${
                          activeDayFilStats.isOverCap ? 'text-[#FCA5A5]' : 'text-[#8CD4B5]'
                        }`}
                      >
                        {tr(
                          lang,
                          `FIL: ${activeDayFilStats.pct}% (${activeDayFilStats.filMin}m)${activeDayFilStats.isOverCap ? ' · ≥25%!' : ''}`,
                          `પપ્પા: ${activeDayFilStats.pct}% (${activeDayFilStats.filMin}મિ)${activeDayFilStats.isOverCap ? ' · ≥૨૫%!' : ''}`,
                          `पापा: ${activeDayFilStats.pct}% (${activeDayFilStats.filMin}मि)${activeDayFilStats.isOverCap ? ' · ≥25%!' : ''}`,
                        )}
                      </p>
                    )}
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#FAF8F4]/78">{t(UI_COPY.itinerary.breaks, lang)}</dt>
                    <dd className="mt-0.5 font-mono-num text-base font-semibold text-[#FDE68A]">
                      {formatBreakHours(activeDay.totalBreakMinutes)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#FAF8F4]/78">{t(UI_COPY.itinerary.stay, lang)}</dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold text-white leading-snug">
                      {t(activeDay.stayBase, lang)}
                    </dd>
                  </div>
                </dl>

                {/* CNG Alert Strip & Highlight Note */}
                <div className="mt-5 space-y-2.5 [text-shadow:none]">
                  <div className="rounded-xl border border-white/20 bg-black/38 backdrop-blur-xs px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 text-[#FAF8F4]">
                    <Fuel className={`w-4 h-4 shrink-0 mt-0.5 ${cngLabelTone}`} />
                    <div>
                      <span className={`font-semibold ${cngLabelTone}`}>
                        {t(UI_COPY.helpers.cngStatusLabels[activeDay.cngStatus], lang)}:{' '}
                      </span>
                      <span className="text-[#FAF8F4]/92">{t(activeDay.cngBannerText, lang)}</span>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#FAF8F4]/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.65)]">
                    {t(activeDay.highlightNote, lang)}
                  </p>
                </div>
              </motion.div>

            {/* Unified Compact Day Utility & Toddler Sync Toolbar */}
            <div
              ref={toolbarRevealRef}
              className={`transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isToolbarVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
            <div
              className="mb-6 bg-white/90 dark:bg-[#1B1815]/88 backdrop-blur-md rounded-2xl border border-white/45 dark:border-white/15 hover:border-white/75 dark:hover:border-white/25 hover:shadow-[0_10px_24px_-8px_rgba(29,26,23,0.16)] dark:hover:shadow-[0_12px_26px_-8px_rgba(0,0,0,0.52)] transition-[box-shadow,border-color] duration-200 px-4 py-3 sm:px-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Toddler Sync Summary & Toggle */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#9A5810] dark:text-[#F4B972]">
                    <Baby className="w-4 h-4" />
                    <span>{tr(lang, 'Child & Nap Routine', 'નાના સિતારાનું રૂટિન', 'नन्हे सितारे का रूटीन')}</span>
                  </span>
                  {toddlerRoutine.enabled ? (
                    <>
                      <span className="text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">·</span>
                      <span className="font-mono-num text-[#5E564C] dark:text-[#B5AA9B]">
                        {tr(lang, 'Nap', 'ઊંઘ', 'झपकी')} {routineSync.napWindowLabel}
                      </span>
                      <span className="text-[#847A6D] dark:text-[#9A9083]" aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          routineSync.status === 'great'
                            ? 'text-[#2E634D] dark:text-[#6EC29E]'
                            : routineSync.status === 'adjust'
                              ? 'text-[#A23620] dark:text-[#F07C62]'
                              : 'text-[#1D3557] dark:text-[#88B4EB]'
                        }`}
                      >
                        {t(routineSync.idealDepartureTitle, lang)}
                      </span>
                    </>
                  ) : (
                    <span className="text-[#847A6D] dark:text-[#9A9083]">
                      · {tr(lang, 'Paused', 'બંધ', 'बंद')}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdateToddlerRoutine({ enabled: !toddlerRoutine.enabled })}
                    className={`ml-1 px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                      toddlerRoutine.enabled
                        ? 'border-[#2E634D]/40 dark:border-[#29493B] bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5]'
                        : 'border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B]'
                    }`}
                  >
                    {toddlerRoutine.enabled
                      ? tr(lang, 'On', 'ચાલુ', 'चालू')
                      : tr(lang, 'Off', 'બંધ', 'बंद')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingStopPanel(false);
                      setEditingDayPanel(false);
                      setEditingRoutinePanel((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                      editingRoutinePanel
                        ? 'border-[#1D3557] dark:border-[#2A4D7D] bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                        : 'border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#F2ECE1] dark:hover:bg-[#2E2924]'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{tr(lang, 'Routine', 'સમય', 'रूटीन')}</span>
                  </button>
                </div>

                {/* Day Customization Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDayPanel(false);
                      setEditingRoutinePanel(false);
                      setAddingStopPanel((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      addingStopPanel
                        ? 'bg-[#C4452B] text-white'
                        : 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] hover:bg-[#162944] dark:hover:bg-[#345C92]'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Add Stop', 'સ્થળ ઉમેરો', 'स्थान जोड़ें')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingRoutinePanel(false);
                      openDayEditor();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      editingDayPanel
                        ? 'border-[#1D3557] dark:border-[#3D649A] bg-[#EAEFF5] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#9BC0EE]'
                        : 'border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#2E2924]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Edit Day', 'દિવસ બદલો', 'दिन बदलें')}</span>
                  </button>

                  {onOpenEndTripEarly && (
                    <button
                      type="button"
                      onClick={onOpenEndTripEarly}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8B7A9] dark:border-[#5B2E26] bg-[#FDF3EF] dark:bg-[#2B1713] text-xs font-semibold text-[#A23620] dark:text-[#F39B87] hover:bg-[#F9E4DC] dark:hover:bg-[#381E19] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>
                        {tr(lang, 'Trim Unvisited / End Early', 'બાકી સ્થળો હટાવો / વહેલો અંત', 'शेष स्थान हटाएँ / जल्दी समाप्त')}
                      </span>
                    </button>
                  )}

                  {onRemoveTripDay && tripDays.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const fallbackDay =
                          tripDays.find((d) => d.dayNumber !== activeDay.dayNumber)?.dayNumber ?? 1;
                        onRemoveTripDay(activeDay.dayNumber);
                        onSelectDay(fallbackDay);
                        setEditingDayPanel(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E8B7A9] dark:border-[#5B2E26] text-xs font-medium text-[#A23620] dark:text-[#F39B87] hover:bg-[#FDF3EF] dark:hover:bg-[#2E1814] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'Delete Day', 'દિવસ હટાવો', 'दिन हटाएँ')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onResetDaySchedule(activeDay.dayNumber);
                      setEditingDayPanel(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Reset', 'રીસેટ', 'रीसेट')}</span>
                  </button>
                </div>
              </div>

              {toddlerRoutine.enabled && routineSync.conflicts.length > 0 && (
                <div
                  role="status"
                  className="rounded-xl border border-[#E8B7A9] dark:border-[#532B24] bg-[#FDF3EF] dark:bg-[#2E1814] px-3.5 py-2.5 text-xs text-[#8F2F1B] dark:text-[#F39B87] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {tr(
                          lang,
                          `Nap-Window & Road Conflict (${routineSync.conflicts.length})`,
                          `ઊંઘ અને રસ્તાનો ટકરાવ (${routineSync.conflicts.length})`,
                          `झपकी और सड़क टकराव अलर्ट (${routineSync.conflicts.length})`,
                        )}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingRoutinePanel(true)}
                      className="underline font-semibold hover:opacity-80 cursor-pointer"
                    >
                      {tr(lang, 'Adjust Nap Window', 'ઊંઘ સમય બદલો', 'झपकी समय बदलें')}
                    </button>
                  </div>
                  {routineSync.conflicts.map((conflict) => (
                    <p key={`${conflict.stopId}-${conflict.kind}`} className="leading-snug opacity-95">
                      <strong className="font-semibold">{t(conflict.surfaceLabel, lang)}:</strong>{' '}
                      {t(conflict.advice, lang)}
                    </p>
                  ))}
                </div>
              )}

              <DayCustomizersPanel
                lang={lang}
                activeDay={activeDay}
                addingStopPanel={addingStopPanel}
                editingDayPanel={editingDayPanel}
                editingRoutinePanel={editingRoutinePanel}
                hiddenStopsForActiveDay={hiddenStopsForActiveDay}
                toddlerRoutine={toddlerRoutine}
                routineSync={routineSync}
                dayDateDraft={dayDateDraft}
                dayTitleDraft={dayTitleDraft}
                dayStayDraft={dayStayDraft}
                dayStayStatusDraft={dayStayStatusDraft}
                onChangeDayDateDraft={setDayDateDraft}
                onChangeDayTitleDraft={setDayTitleDraft}
                onChangeDayStayDraft={setDayStayDraft}
                onChangeDayStayStatusDraft={setDayStayStatusDraft}
                onSaveDayOverride={handleSaveDayOverride}
                onAddCustomStop={onAddCustomStop}
                onStopAdded={handleStopAdded}
                onCloseAddStopPanel={() => setAddingStopPanel(false)}
                onToggleHideStop={onToggleHideStop}
                onRestoreAllDayStops={
                  onRestoreHiddenStops && hiddenStopsForActiveDay.length > 0
                    ? () => onRestoreHiddenStops(hiddenStopsForActiveDay.map((s) => s.id))
                    : undefined
                }
                onUpdateToddlerRoutine={onUpdateToddlerRoutine}
                onResetToddlerRoutine={onResetToddlerRoutine}
              />
            </div>
            </div>

            {/* Chronological Stop-by-Stop Timeline with Scroll-Linked Route Rail */}
            {activeDay.stops.length === 0 ? (
              <div className="bg-white/92 dark:bg-[#1B1815]/92 backdrop-blur-md rounded-2xl border border-white/45 dark:border-white/15 p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(
                    lang,
                    `All planned places on Day ${activeDay.dayNumber} have been skipped or removed.`,
                    `દિવસ ${activeDay.dayNumber} ના બધા સ્થળો પ્રવાસમાંથી હટાવવામાં આવ્યા છે.`,
                    `दिन ${activeDay.dayNumber} के सभी स्थान यात्रा से हटा दिए गए हैं।`,
                  )}
                </p>
                {hiddenStopsForActiveDay.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onRestoreHiddenStops
                        ? onRestoreHiddenStops(hiddenStopsForActiveDay.map((s) => s.id))
                        : onResetDaySchedule(activeDay.dayNumber)
                    }
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {tr(
                        lang,
                        `Restore Day ${activeDay.dayNumber} Places (${hiddenStopsForActiveDay.length})`,
                        `દિવસ ${activeDay.dayNumber} ના સ્થળો ફરી લાવો (${hiddenStopsForActiveDay.length})`,
                        `दिन ${activeDay.dayNumber} के स्थान वापस लाएँ (${hiddenStopsForActiveDay.length})`,
                      )}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <ParallaxTimelineTrack key={`track-day-${activeDay.dayNumber}`}>
                <AnimatePresence initial={false}>
                  {activeDay.stops.map((stop, idx) => (
                    <StopTimelineCard
                      key={stop.id}
                      lang={lang}
                      activeDay={activeDay}
                      stop={stop}
                      idx={idx}
                      prefersReducedMotion={prefersReducedMotion}
                      isNewlyAdded={stop.id === recentlyAddedStopId}
                      currentDriver={stop.defaultDriver ? driverByStop[stop.id] ?? stop.defaultDriver : null}
                      crossedRecord={crossedStops[stop.id]}
                      stopMedia={mediaByStopId[stop.id] ?? []}
                      stopCues={toddlerRoutine.enabled ? routineSync.cuesByStopId[stop.id] ?? [] : []}
                      onToggleStopCrossed={onToggleStopCrossed}
                      onQuickAddMedia={onQuickAddMedia}
                      onOpenGalleryMedia={onOpenGalleryMedia}
                      onNavigateInApp={onNavigateInApp}
                      onToggleDriver={onToggleDriver}
                      onMoveStopOrder={onMoveStopOrder}
                      onUpdateStopOverride={onUpdateStopOverride}
                      onToggleHideStop={onToggleHideStop}
                      onRemoveCustomStop={onRemoveCustomStop}
                    />
                  ))}
                </AnimatePresence>
              </ParallaxTimelineTrack>
            )}

            {/* Per-Day Local Family Notes */}
            <div
              ref={notesRevealRef}
              className={`mt-6 transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isNotesVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
            <div
              className={`bg-white/90 dark:bg-[#1B1815]/88 backdrop-blur-md rounded-2xl border border-white/45 dark:border-white/15 hover:border-white/75 dark:hover:border-white/25 hover:shadow-[0_10px_26px_-8px_rgba(29,26,23,0.16)] dark:hover:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.52)] transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] p-5 sm:p-6 will-change-transform ${
                prefersReducedMotion ? '' : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center justify-between gap-4 mb-2.5">
                <label
                  htmlFor={`day-note-${activeDay.dayNumber}`}
                  className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]"
                >
                  {t(UI_COPY.itinerary.dayNotesTitle, lang)} ({t(activeDay.dateShort, lang)})
                </label>
                <span className="inline-flex items-center gap-1 text-xs text-[#2E634D] dark:text-[#6EC29E]">
                  <Check className="w-3.5 h-3.5" />
                  {t(UI_COPY.itinerary.notesSaved, lang)}
                </span>
              </div>
              <textarea
                id={`day-note-${activeDay.dayNumber}`}
                rows={2}
                value={dayNotes[activeDay.dayNumber] ?? ''}
                onChange={(e) => onUpdateDayNote(activeDay.dayNumber, e.target.value)}
                placeholder={t(UI_COPY.itinerary.dayNotesPlaceholder, lang)}
                className="w-full rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4]/90 dark:bg-[#231F1B]/90 px-4 py-3 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] transition-colors resize-y"
              />
            </div>
            </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dedicated Rann Utsav Cultural Show & Folk Dance Timings Widget (Kutch flagship trip only) */}
        {isKutchTrip && (
          <RannUtsavScheduleWidget
            lang={lang}
            selectedDay={selectedDay}
            onSelectDay={onSelectDay}
            onNavigateInApp={onNavigateInApp}
          />
        )}
      </div>

      {/* Fullscreen Editorial Photo Lightbox */}
      <AnimatePresence>
        {lightboxDay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxDay(null)}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#1D1A17] rounded-2xl overflow-hidden border border-white/15"
            >
              <button
                type="button"
                onClick={() => setLightboxDay(null)}
                aria-label={tr(lang, 'Close photo viewer', 'ફોટો બંધ કરો', 'फ़ोटो व्यूअर बंद करें')}
                className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-black/60 text-white hover:bg-black/85 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={lightboxDay.heroImage}
                alt={t(lightboxDay.heroCaption, lang)}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain bg-black"
              />
              <div className="px-6 py-4 text-[#FAF8F4]">
                <p className="text-xs text-[#D6CEBE] font-mono-num">
                  {t(lightboxDay.dateFull, lang)}
                </p>
                <p className="text-sm mt-1">{t(lightboxDay.heroCaption, lang)}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
