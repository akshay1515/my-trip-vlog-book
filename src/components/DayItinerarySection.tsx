import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Baby,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Coffee,
  Edit3,
  Expand,
  Eye,
  EyeOff,
  Film,
  Flag,
  Fuel,
  ImagePlus,
  MapPin,
  Moon,
  Navigation,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Thermometer,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { UI_COPY, buildOpenStreetMapUrl, t, tr } from '../data/tripData';
import type { InAppNavTarget } from '../types/navigation';
import type {
  CrossedStopRecord,
  CustomTripStop,
  DayScheduleOverride,
  DriverId,
  GalleryMediaItem,
  JourneyStatus,
  Lang,
  StopKind,
  StopScheduleOverride,
  ToddlerRoutineConfig,
  TripDay,
  TripStop,
} from '../types/trip';
import type { AddCustomStopInput } from '../hooks/useTripStorage';
import {
  analyzeDayToddlerSync,
  formatMinutes12h,
  parse24hMinutes,
} from '../utils/toddlerRoutineSync';
import { CaricatureAvatar } from './Caricatures';
import {
  ParallaxImage,
  ParallaxStopCard,
  ParallaxTimelineTrack,
} from './ParallaxLayer';
import { RannUtsavScheduleWidget } from './RannUtsavScheduleWidget';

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
}

const STOP_KIND_OPTIONS: StopKind[] = [
  'departure',
  'break',
  'sightseeing',
  'temple',
  'cng',
  'stay',
  'arrival',
];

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
}: DayItinerarySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [lightboxDay, setLightboxDay] = useState<TripDay | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [editingDayPanel, setEditingDayPanel] = useState(false);
  const [addingStopPanel, setAddingStopPanel] = useState(false);
  const [editingStopId, setEditingStopId] = useState<string | null>(null);
  const [editingRoutinePanel, setEditingRoutinePanel] = useState(false);
  const [showOverviewTable, setShowOverviewTable] = useState(false);
  const [recentlyAddedStopId, setRecentlyAddedStopId] = useState<string | null>(null);

  // Day override form state
  const [dayDateDraft, setDayDateDraft] = useState('');
  const [dayTitleDraft, setDayTitleDraft] = useState('');
  const [dayStayDraft, setDayStayDraft] = useState('');
  const [dayStayStatusDraft, setDayStayStatusDraft] = useState<'confirmed' | 'book' | 'home'>('confirmed');
  const [dayKmDraft, setDayKmDraft] = useState('');

  // Add stop form state
  const [newStopTitle, setNewStopTitle] = useState('');
  const [newStopTime, setNewStopTime] = useState('');
  const [newStopKind, setNewStopKind] = useState<StopKind>('sightseeing');
  const [newStopNote, setNewStopNote] = useState('');
  const [addingStopBusy, setAddingStopBusy] = useState(false);

  // Inline stop edit draft state
  const [stopTimeDraft, setStopTimeDraft] = useState('');
  const [stopTitleDraft, setStopTitleDraft] = useState('');
  const [stopSubtitleDraft, setStopSubtitleDraft] = useState('');
  const [stopDurationDraft, setStopDurationDraft] = useState('');
  const [stopKindDraft, setStopKindDraft] = useState<StopKind>('sightseeing');

  const activeDay = tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0];
  const hiddenStopsForActiveDay = hiddenStopsByDay[activeDay.dayNumber] ?? [];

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

  const handleCreateStop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStopTitle.trim().length < 2) return;
    setAddingStopBusy(true);
    try {
      const created = (await onAddCustomStop({
        dayNumber: activeDay.dayNumber,
        title: newStopTitle.trim(),
        time: newStopTime.trim() || 'Flexible',
        kind: newStopKind,
        note: newStopNote.trim(),
      })) as CustomTripStop | undefined;
      setNewStopTitle('');
      setNewStopTime('');
      setNewStopNote('');
      setAddingStopPanel(false);
      if (created?.id) {
        setRecentlyAddedStopId(created.id);
        window.setTimeout(() => {
          document.getElementById(`stop-${created.id}`)?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'center',
          });
        }, 140);
      }
    } finally {
      setAddingStopBusy(false);
    }
  };

  const startEditingStop = (stop: TripStop) => {
    setEditingStopId(stop.id);
    setStopTimeDraft(stop.time);
    setStopTitleDraft(t(stop.title, lang));
    setStopSubtitleDraft(t(stop.subtitle, lang));
    setStopDurationDraft(t(stop.durationLabel, lang));
    setStopKindDraft(stop.kind);
  };

  const handleSaveStopEdit = (e: React.FormEvent, stopId: string) => {
    e.preventDefault();
    onUpdateStopOverride(stopId, {
      time: stopTimeDraft.trim() || undefined,
      title: stopTitleDraft.trim() || undefined,
      subtitle: stopSubtitleDraft.trim(),
      durationLabel: stopDurationDraft.trim() || undefined,
      kind: stopKindDraft,
    });
    setEditingStopId(null);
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

  const cngTone =
    activeDay.cngStatus === 'reliable'
      ? 'text-[#2E634D] bg-[#EEF5F1] border-[#CBE0D4] dark:text-[#8CD4B5] dark:bg-[#162921] dark:border-[#29493B]'
      : activeDay.cngStatus === 'caution'
        ? 'text-[#9A5810] bg-[#FDF5E7] border-[#ECD5AC] dark:text-[#F4C983] dark:bg-[#2B2112] dark:border-[#4D3B1D]'
        : 'text-[#A23620] bg-[#FBECE8] border-[#EBC6BC] dark:text-[#F39B87] dark:bg-[#2E1814] dark:border-[#532B24]';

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

  const formatCrossedTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(
        lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
        {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        },
      );
    } catch {
      return '';
    }
  };

  return (
    <section id="itinerary" className="relative overflow-x-clip py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] dark:bg-[#12100E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '05. Six-Day Journal', '૦૫. ૬-દિવસનો પ્રવાસ', '05. छह दिन की यात्रा डायरी')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.itinerary.heading, lang)}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {t(UI_COPY.itinerary.subheading, lang)}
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
                <span>{tr(lang, '6-Day Overview', '૬-દિવસ સારાંશ', '6-दिन सारांश')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Master Trip Overview & Accommodation Summary Table */}
        {showOverviewTable && (
        <div className="mb-6 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-4">
            <h3 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.itinerary.overviewTitle, lang)}
            </h3>
            <span className="font-mono-num text-xs text-[#847A6D] dark:text-[#9A9083]">
              {tr(lang, '19–24 Dec 2026 · ~1,490 km', '૧૯–૨૪ ડિસે. ૨૦૨૬ · ~૧,૪૯૦ કિમી', '19–24 दिसं 2026 · ~1,490 किमी')}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#EFE8DA] dark:border-[#302A24] text-[11px] font-semibold text-[#847A6D] dark:text-[#9A9083] bg-[#FAF8F4] dark:bg-[#231F1B]">
                  <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.dateDay, lang)}</th>
                  <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.route, lang)}</th>
                  <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.drive, lang)}</th>
                  <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.focus, lang)}</th>
                  <th className="py-2.5 px-4">{tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')}</th>
                  <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.stay, lang)}</th>
                  <th className="py-2.5 px-4 text-right">{tr(lang, 'Full Route', 'પૂરો રૂટ', 'पूरा रूट')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DA] dark:divide-[#302A24] text-xs sm:text-[13px]">
                {tripDays.map((day) => {
                  const isSelected = day.dayNumber === selectedDay;
                  const crossedCount = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
                  const allDone = day.stops.length > 0 && crossedCount === day.stops.length;
                  const stayColor =
                    day.stayStatus === 'confirmed'
                      ? 'text-[#2E634D] dark:text-[#6EC29E]'
                      : day.stayStatus === 'book'
                        ? 'text-[#C4452B] dark:text-[#F07C62]'
                        : 'text-[#1D3557] dark:text-[#88B4EB]';

                  return (
                    <tr
                      key={day.dayNumber}
                      onClick={() => onSelectDay(day.dayNumber)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#F5EFE4] dark:bg-[#2A241E]'
                          : 'hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]'
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap font-mono-num">
                        {t(day.dateShort, lang)}
                      </td>
                      <td className="py-3 px-4 text-[#3E3832] dark:text-[#D5CCC0]">
                        <span>{t(day.routeSummary, lang)}</span>
                        <span className="ml-1.5 font-mono-num text-[#847A6D] dark:text-[#9A9083] whitespace-nowrap">
                          (~{day.totalKm} km)
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-[#5E564C] dark:text-[#B5AA9B] whitespace-nowrap">
                        ~{day.pureDriveHours} hrs
                      </td>
                      <td className="py-3 px-4 font-medium text-[#1D1A17] dark:text-[#F4EFE6] whitespace-nowrap">
                        {t(day.focusLabel, lang)}
                      </td>
                      <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            allDone
                              ? 'text-[#2E634D] dark:text-[#6EC29E]'
                              : crossedCount > 0
                                ? 'text-[#C97D20] dark:text-[#F4B972]'
                                : 'text-[#847A6D] dark:text-[#9A9083]'
                          }`}
                        >
                          {allDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {crossedCount}/{day.stops.length}
                        </span>
                      </td>
                      <td className={`py-3 px-4 font-semibold whitespace-nowrap ${stayColor}`}>
                        {t(day.stayBase, lang)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateInApp({
                              mode: 'day',
                              dayNumber: day.dayNumber,
                              nonce: Date.now(),
                            });
                          }}
                          title={tr(
                            lang,
                            `Navigate all ${day.stops.length} stops of Day ${day.dayNumber} inside the app`,
                            `દિવસ ${day.dayNumber} ના તમામ ${day.stops.length} સ્થળો એપની અંદર નેવિગેટ કરો`,
                            `दिन ${day.dayNumber} के सभी ${day.stops.length} स्थान ऐप के अंदर नेविगेट करें`,
                          )}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] hover:bg-[#1D3557] dark:hover:bg-[#2A4D7D] hover:text-[#FAF8F4] hover:border-[#1D3557] dark:hover:border-[#2A4D7D] text-[#1D3557] dark:text-[#9BC0EE] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>{tr(lang, 'Navigate', 'નેવિગેટ', 'नेविगेट')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Clean Segmented Day Selector */}
        <div className="flex items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl overflow-x-auto mb-6 border border-[#E4DBCB] dark:border-[#302A24]">
          {tripDays.map((day) => {
            const isSelected = day.dayNumber === selectedDay;
            const crossedCount = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
            const allDone = day.stops.length > 0 && crossedCount === day.stops.length;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => onSelectDay(day.dayNumber)}
                className={`flex-1 min-w-[144px] px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D3557] flex items-center justify-center gap-1.5 ${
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
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay.dayNumber}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Editorial Split Day Feature Header with Opposing Multi-Layer Depth */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-8">
              <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#E4DBCB] dark:border-[#302A24] bg-[#EAE1D2] dark:bg-[#231F1B] h-[280px] sm:h-[340px] lg:h-auto lg:min-h-[420px]">
                {!failedImages[activeDay.heroImage] ? (
                  <ParallaxImage
                    src={activeDay.heroImage}
                    alt={t(activeDay.heroCaption, lang)}
                    distance={64}
                    scale={1.12}
                    showDepthGlow
                    cinematicSweep
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeDay.heroImage]: true }))
                    }
                    className="absolute inset-0"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFE6D5] to-[#E2D4BC] dark:from-[#231F1B] dark:to-[#181512]">
                    <MapPin className="w-7 h-7 text-[#1D3557] dark:text-[#88B4EB] mb-2" />
                    <span className="font-display text-lg text-[#1D1A17] dark:text-[#F4EFE6]">
                      {t(activeDay.title, lang)}
                    </span>
                  </div>
                )}

                {/* Clean Day & Distance Stamp */}
                <div className="pointer-events-none absolute top-3.5 left-3.5 rounded-lg bg-[#1D1A17]/72 backdrop-blur-xs border border-white/15 px-3 py-1.5 text-[11px] font-mono-num font-medium text-[#FAF8F4] tracking-wide">
                  {tr(
                    lang,
                    `Day ${activeDay.dayNumber} · ${activeDay.totalKm} km`,
                    `દિવસ ${activeDay.dayNumber} · ${activeDay.totalKm} કિ.મી.`,
                    `दिन ${activeDay.dayNumber} · ${activeDay.totalKm} किमी`,
                  )}
                </div>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/82 via-black/45 to-transparent p-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#FAF8F4]/95 leading-snug line-clamp-2">
                      {t(activeDay.heroCaption, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxDay(activeDay)}
                    aria-label={t(UI_COPY.itinerary.expandPhoto, lang)}
                    className="p-2 rounded-lg bg-black/50 text-white hover:bg-black/75 transition-colors shrink-0 cursor-pointer"
                  >
                    <Expand className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 flex">
                <div className="w-full bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#C4452B] dark:text-[#F07C62] mb-2">
                    {t(activeDay.dateFull, lang)}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                    {t(activeDay.title, lang)}
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-[15px] text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                    {t(activeDay.tagline, lang)}
                  </p>

                  {/* Route Corridor Line + Single-Click Full-Day In-App Navigation Button */}
                  <div className="mt-4 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-[#1D3557] dark:text-[#88B4EB] font-medium leading-relaxed">
                      {t(activeDay.routeSummary, lang)}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateInApp({
                          mode: 'day',
                          dayNumber: activeDay.dayNumber,
                          nonce: Date.now(),
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap shrink-0 shadow-2xs cursor-pointer"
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
                      <span className="font-mono-num text-[11px] opacity-80">
                        ({activeDay.stops.length})
                      </span>
                    </button>
                  </div>

                  {/* Unboxed 4-Column Operational Metrics */}
                  <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24]">
                    <div>
                      <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.itinerary.distance, lang)}</dt>
                      <dd className="mt-0.5 font-mono-num text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                        {activeDay.totalKm} km
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.itinerary.pureDrive, lang)}</dt>
                      <dd className="mt-0.5 font-mono-num text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                        ~{activeDay.pureDriveHours} hrs
                      </dd>
                      {activeDayFilStats.totalMin > 0 && (
                        <p
                          className={`mt-0.5 text-[11px] font-mono-num font-medium ${
                            activeDayFilStats.isOverCap ? 'text-[#C4452B] dark:text-[#F07C62]' : 'text-[#2E634D] dark:text-[#6EC29E]'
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
                      <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.itinerary.breaks, lang)}</dt>
                      <dd className="mt-0.5 font-mono-num text-base font-semibold text-[#C97D20] dark:text-[#F4B972]">
                        {formatBreakHours(activeDay.totalBreakMinutes)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">{t(UI_COPY.itinerary.stay, lang)}</dt>
                      <dd className="mt-0.5 text-xs sm:text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                        {t(activeDay.stayBase, lang)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* CNG Alert Strip + Playful Day Crew & Tata Punch Strip */}
                <div className="mt-6 space-y-3">
                  <div className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${cngTone}`}>
                    <Fuel className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">
                        {t(UI_COPY.helpers.cngStatusLabels[activeDay.cngStatus], lang)}:{' '}
                      </span>
                      <span>{t(activeDay.cngBannerText, lang)}</span>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5E564C] dark:text-[#B5AA9B]">
                    {t(activeDay.highlightNote, lang)}
                  </p>
                </div>
                </div>
              </div>
            </div>

            {/* Unified Compact Day Utility & Toddler Sync Toolbar */}
            <div className="mb-6 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] px-4 py-3 sm:px-5 space-y-3">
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

                  <button
                    type="button"
                    onClick={() => {
                      onResetDaySchedule(activeDay.dayNumber);
                      setEditingDayPanel(false);
                      setEditingStopId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Reset', 'રીસેટ', 'रीसेट')}</span>
                  </button>
                </div>
              </div>

              {/* Inline Add Stop Form */}
              {addingStopPanel && (
                <form
                  onSubmit={handleCreateStop}
                  className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-4">
                    <label htmlFor="new-stop-title" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Place / Stop Name', 'સ્થળનું નામ', 'स्थान / स्टॉप का नाम')}
                    </label>
                    <input
                      id="new-stop-title"
                      type="text"
                      required
                      maxLength={120}
                      value={newStopTitle}
                      onChange={(e) => setNewStopTitle(e.target.value)}
                      placeholder={tr(lang, 'e.g. Bhujodi Craft Village', 'દા.ત. ભુજોડી હસ્તકલા ગામ', 'उदा. भुजोड़ी हस्तकला गाँव')}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="new-stop-time" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Time', 'સમય', 'समय')}
                    </label>
                    <input
                      id="new-stop-time"
                      type="text"
                      maxLength={32}
                      value={newStopTime}
                      onChange={(e) => setNewStopTime(e.target.value)}
                      placeholder="4:00 PM"
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="new-stop-kind" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Type', 'પ્રકાર', 'प्रकार')}
                    </label>
                    <select
                      id="new-stop-kind"
                      value={newStopKind}
                      onChange={(e) => setNewStopKind(e.target.value as StopKind)}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    >
                      {STOP_KIND_OPTIONS.map((k) => (
                        <option key={k} value={k}>
                          {t(UI_COPY.itinerary.stopTypes[k], lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="new-stop-note" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Quick Note', 'નોંધ', 'संक्षिप्त नोट')}
                    </label>
                    <input
                      id="new-stop-note"
                      type="text"
                      maxLength={200}
                      value={newStopNote}
                      onChange={(e) => setNewStopNote(e.target.value)}
                      placeholder={tr(lang, 'Optional note', 'વૈકલ્પિક', 'वैकल्पिक')}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={addingStopBusy}
                      className="w-full px-3 py-2 rounded-lg bg-[#2E634D] text-white text-xs font-semibold hover:bg-[#234E3C] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {addingStopBusy ? '...' : tr(lang, 'Save Stop', 'ઉમેરો', 'स्थान सहेजें')}
                    </button>
                  </div>
                </form>
              )}

              {/* Inline Day Metadata & Overnight Stay Editor */}
              {editingDayPanel && (
                <form
                  onSubmit={handleSaveDayOverride}
                  className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-2">
                    <label htmlFor="edit-day-date" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Date Label', 'તારીખ', 'तिथि')}
                    </label>
                    <input
                      id="edit-day-date"
                      type="text"
                      maxLength={40}
                      value={dayDateDraft}
                      onChange={(e) => setDayDateDraft(e.target.value)}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="edit-day-title" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Day Title', 'દિવસ શીર્ષક', 'दिन का शीर्षक')}
                    </label>
                    <input
                      id="edit-day-title"
                      type="text"
                      maxLength={120}
                      value={dayTitleDraft}
                      onChange={(e) => setDayTitleDraft(e.target.value)}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="edit-day-stay" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Overnight Hotel / Stay', 'રાત્રિ રોકાણ / હોટેલ', 'रात्रि विश्राम / होटल')}
                    </label>
                    <input
                      id="edit-day-stay"
                      type="text"
                      maxLength={120}
                      value={dayStayDraft}
                      onChange={(e) => setDayStayDraft(e.target.value)}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="edit-day-status" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                      {tr(lang, 'Booking', 'બુકિંગ', 'बुकिंग')}
                    </label>
                    <select
                      id="edit-day-status"
                      value={dayStayStatusDraft}
                      onChange={(e) =>
                        setDayStayStatusDraft(e.target.value as 'confirmed' | 'book' | 'home')
                      }
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    >
                      <option value="confirmed">{t(UI_COPY.itinerary.stayStatusLabels.confirmed, lang)}</option>
                      <option value="book">{t(UI_COPY.itinerary.stayStatusLabels.book, lang)}</option>
                      <option value="home">{t(UI_COPY.itinerary.stayStatusLabels.home, lang)}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full px-3 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
                    >
                      {tr(lang, 'Save Day', 'સાચવો', 'सहेजें')}
                    </button>
                  </div>
                </form>
              )}

              {/* Restore Hidden Stops Bar */}
              {hiddenStopsForActiveDay.length > 0 && (
                <div className="pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#847A6D] dark:text-[#9A9083] font-medium">
                    {tr(
                      lang,
                      `Hidden stops (${hiddenStopsForActiveDay.length}):`,
                      `છુપાવેલા સ્થળો (${hiddenStopsForActiveDay.length}):`,
                      `छिपाए गए स्थान (${hiddenStopsForActiveDay.length}):`,
                    )}
                  </span>
                  {hiddenStopsForActiveDay.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => onToggleHideStop(hs.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F2ECE1] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#E4DBCB] dark:hover:bg-[#2E2924] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>{t(hs.title, lang)}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Customizable Toddler Routine Form (expanded on click) */}
              {editingRoutinePanel && (
                <div className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] space-y-3">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#5E564C] dark:text-[#B5AA9B] pb-2">
                    <span>
                      <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Milk:', 'દૂધ:', 'दूध:')}</strong>{' '}
                      <span className="font-mono-num">{formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))}</span>
                    </span>
                    <span>
                      <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Lunch:', 'ભોજન:', 'लंच:')}</strong>{' '}
                      <span className="font-mono-num">{formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))}</span>
                    </span>
                    <span>
                      <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Nap:', 'ઊંઘ:', 'झपकी:')}</strong>{' '}
                      <span className="font-mono-num">{routineSync.napWindowLabel}</span>
                    </span>
                    <span>
                      <strong className="dark:text-[#F4EFE6]">{tr(lang, 'Dinner:', 'રાત્રિભોજન:', 'डिनर:')}</strong>{' '}
                      <span className="font-mono-num">{formatMinutes12h(parse24hMinutes(toddlerRoutine.dinnerTime))}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div>
                      <label htmlFor="tr-milk" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Morning Milk', 'સવારનું દૂધ', 'सुबह का दूध')}
                      </label>
                      <input
                        id="tr-milk"
                        type="time"
                        value={toddlerRoutine.morningMilkTime}
                        onChange={(e) => onUpdateToddlerRoutine({ morningMilkTime: e.target.value })}
                        className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tr-lunch" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Lunch Time', 'બપોરનું ભોજન', 'दोपहर का भोजन')}
                      </label>
                      <input
                        id="tr-lunch"
                        type="time"
                        value={toddlerRoutine.lunchTime}
                        onChange={(e) => onUpdateToddlerRoutine({ lunchTime: e.target.value })}
                        className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tr-nap" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Nap Start', 'ઊંઘનો સમય', 'झपकी शुरू')}
                      </label>
                      <input
                        id="tr-nap"
                        type="time"
                        value={toddlerRoutine.napStartTime}
                        onChange={(e) => onUpdateToddlerRoutine({ napStartTime: e.target.value })}
                        className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tr-nap-dur" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Nap Length', 'ઊંઘ કેટલી મિ.', 'झपकी अवधि')}
                      </label>
                      <select
                        id="tr-nap-dur"
                        value={toddlerRoutine.napDurationMin}
                        onChange={(e) =>
                          onUpdateToddlerRoutine({ napDurationMin: Number.parseInt(e.target.value, 10) || 90 })
                        }
                        className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      >
                        <option value={60}>60 min</option>
                        <option value={90}>90 min</option>
                        <option value={120}>120 min</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tr-snack" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Evening Snack', 'સાંજનો નાસ્તો', 'शाम का स्नैक')}
                      </label>
                      <input
                        id="tr-snack"
                        type="time"
                        value={toddlerRoutine.eveningSnackTime}
                        onChange={(e) => onUpdateToddlerRoutine({ eveningSnackTime: e.target.value })}
                        className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tr-dinner" className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Dinner Time', 'રાત્રિભોજન', 'रात का खाना')}
                      </label>
                      <input
                        id="tr-dinner"
                        type="time"
                        value={toddlerRoutine.dinnerTime}
                        onChange={(e) => onUpdateToddlerRoutine({ dinnerTime: e.target.value })}
                        className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-2.5 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
                    <span>
                      {t(routineSync.idealDepartureDetail, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={onResetToddlerRoutine}
                      className="text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                    >
                      {tr(lang, 'Reset Default Routine', 'ડિફૉલ્ટ સમય પર લાવો', 'डिफ़ॉल्ट रूटीन पर लौटें')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Chronological Stop-by-Stop Timeline with Scroll-Linked Route Rail */}
            <ParallaxTimelineTrack key={`track-day-${activeDay.dayNumber}`}>
              <AnimatePresence initial={false}>
                {activeDay.stops.map((stop, idx) => {
                  const isBreak = stop.kind === 'break';
                  const isCustom = Boolean(stop.isCustom);
                  const isNewlyAdded = stop.id === recentlyAddedStopId;
                  const currentDriver = stop.defaultDriver ? driverByStop[stop.id] ?? stop.defaultDriver : null;
                  const crossedRecord = crossedStops[stop.id];
                  const isCrossed = Boolean(crossedRecord);
                  const stopMedia = mediaByStopId[stop.id] ?? [];
                  const isEditingThisStop = editingStopId === stop.id;
                  const stopCues = toddlerRoutine.enabled ? routineSync.cuesByStopId[stop.id] ?? [] : [];

                  const cardSurfaceClass = isCrossed
                    ? 'bg-[#F3F8F5] border-[#9EC5B2] dark:bg-[#14221C] dark:border-[#29493B]'
                    : isCustom
                      ? isBreak
                        ? 'bg-[#FFFBF4] border-[#E5C996] dark:bg-[#231D13] dark:border-[#4D3B1D]'
                        : 'bg-[#FFF9F6] border-[#E4C2B5] dark:bg-[#241815] dark:border-[#532B24]'
                      : isBreak
                        ? 'bg-[#FCF8EE] border-[#E5D3B3] dark:bg-[#211C13] dark:border-[#4D3B1D]'
                        : 'bg-white border-[#E4DBCB] dark:bg-[#1B1815] dark:border-[#302A24]';

                  const highlightRingClass = isNewlyAdded
                    ? isBreak
                      ? 'ring-2 ring-[#C97D20]/45'
                      : 'ring-2 ring-[#C4452B]/40'
                    : '';

                  return (
                    <motion.div
                      key={stop.id}
                      layout={prefersReducedMotion ? false : 'position'}
                      initial={
                        isCustom && !prefersReducedMotion
                          ? { opacity: 0, y: 18, scale: 0.975 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -10, scale: 0.97 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 320, damping: 26, mass: 0.75 }
                      }
                    >
                      <ParallaxStopCard
                        index={idx}
                        isCrossed={isCrossed}
                        isBreak={isBreak}
                        isCustom={isCustom}
                      >
                        <article
                          id={`stop-${stop.id}`}
                          className={`rounded-2xl border p-5 sm:p-6 transition-all duration-300 ${cardSurfaceClass} ${highlightRingClass}`}
                        >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          {/* Left Content Block */}
                          <div className="flex-1 min-w-0">
                            {/* Clean Inline Metadata Row (zero pill sandwiches) */}
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#665E54] dark:text-[#A89E90] mb-1.5">
                              <span className="font-mono-num font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                                {String(idx + 1).padStart(2, '0')}. {stop.time}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={isBreak ? 'font-semibold text-[#9A5810] dark:text-[#F4B972]' : 'font-medium text-[#5E564C] dark:text-[#B5AA9B]'}>
                                {isBreak && <Coffee className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />}
                                {t(UI_COPY.itinerary.stopTypes[stop.kind], lang)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num">{t(stop.durationLabel, lang)}</span>
                              {stop.hasCng && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#2E634D] dark:text-[#6EC29E] font-semibold inline-flex items-center gap-1">
                                    <Fuel className="w-3.5 h-3.5" />
                                    CNG
                                  </span>
                                </>
                              )}
                              {isCustom && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className={`font-semibold ${isBreak ? 'text-[#8A4F0B] dark:text-[#F4C983]' : 'text-[#9A3412] dark:text-[#F39B87]'}`}>
                                    {isBreak
                                      ? tr(lang, 'Custom Break', 'કસ્ટમ બ્રેક', 'कस्टम ब्रेक')
                                      : tr(lang, 'Custom Halt', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट')}
                                  </span>
                                </>
                              )}
                              {isNewlyAdded && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-bold uppercase tracking-wide text-[#C4452B] dark:text-[#F07C62] text-[11px]">
                                    {tr(lang, 'New', 'નવું', 'नया')}
                                  </span>
                                </>
                              )}
                              {isCrossed && crossedRecord?.crossedAt && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#2E634D] dark:text-[#6EC29E] font-semibold inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')}{' '}
                                    <span className="font-mono-num font-normal opacity-80">
                                      ({formatCrossedTime(crossedRecord.crossedAt)})
                                    </span>
                                  </span>
                                </>
                              )}
                              {stopCues.map((cue) => (
                                <span
                                  key={cue.kind}
                                  className={`inline-flex items-center gap-1 font-semibold ${
                                    cue.kind === 'nap'
                                      ? 'text-[#1D3557] dark:text-[#88B4EB]'
                                      : cue.kind === 'lunch' || cue.kind === 'dinner'
                                        ? 'text-[#A23620] dark:text-[#F07C62]'
                                        : 'text-[#9A5810] dark:text-[#F4B972]'
                                  }`}
                                >
                                  <span aria-hidden="true" className="text-[#BDB3A1] dark:text-[#6A6054] font-normal">·</span>
                                  {cue.kind === 'nap' ? (
                                    <Moon className="w-3 h-3" />
                                  ) : cue.kind === 'lunch' || cue.kind === 'dinner' ? (
                                    <Utensils className="w-3 h-3" />
                                  ) : (
                                    <Baby className="w-3 h-3" />
                                  )}
                                  <span>{t(cue.label, lang)}</span>
                                </span>
                              ))}
                            </div>

                        {isEditingThisStop ? (
                          <form
                            onSubmit={(e) => handleSaveStopEdit(e, stop.id)}
                            className="my-2 p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#D8CDB9] dark:border-[#3A332B] space-y-3"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <input
                                type="text"
                                value={stopTimeDraft}
                                onChange={(e) => setStopTimeDraft(e.target.value)}
                                placeholder={tr(lang, 'Time (e.g. 9:30 AM)', 'સમય (જેમ કે 9:30 AM)', 'समय (उदा. 9:30 AM)')}
                                className="rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-1.5 text-xs font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                              />
                              <input
                                type="text"
                                value={stopDurationDraft}
                                onChange={(e) => setStopDurationDraft(e.target.value)}
                                placeholder={tr(lang, 'Duration (e.g. 45 min)', 'સમયગાળો (જેમ કે 45 મિનિટ)', 'अवधि (उदा. 45 मिनट)')}
                                className="rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-1.5 text-xs text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                              />
                              <select
                                value={stopKindDraft}
                                onChange={(e) => setStopKindDraft(e.target.value as StopKind)}
                                className="rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-2.5 py-1.5 text-xs text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                              >
                                {STOP_KIND_OPTIONS.map((k) => (
                                  <option key={k} value={k}>
                                    {t(UI_COPY.itinerary.stopTypes[k], lang)}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <input
                              type="text"
                              required
                              value={stopTitleDraft}
                              onChange={(e) => setStopTitleDraft(e.target.value)}
                              placeholder={tr(lang, 'Stop title', 'સ્થળનું નામ', 'स्थान का नाम')}
                              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-2 text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                            />
                            <input
                              type="text"
                              value={stopSubtitleDraft}
                              onChange={(e) => setStopSubtitleDraft(e.target.value)}
                              placeholder={tr(lang, 'Subtitle / custom note', 'પેટાશીર્ષક / નોંધ', 'उपशीर्षक / नोट')}
                              className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-3 py-1.5 text-xs text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                className="px-3.5 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] cursor-pointer"
                              >
                                {tr(lang, 'Save Changes', 'ફેરફાર સાચવો', 'बदलाव सहेजें')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingStopId(null)}
                                className="px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] text-xs text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] cursor-pointer"
                              >
                                {tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <h4
                              className={`font-display text-xl font-semibold ${
                                isCrossed ? 'text-[#204938] dark:text-[#8CD4B5]' : 'text-[#1D1A17] dark:text-[#F4EFE6]'
                              }`}
                            >
                              {t(stop.title, lang)}
                            </h4>
                            <p className="text-xs sm:text-sm text-[#847A6D] dark:text-[#9A9083] mt-0.5">
                              {t(stop.subtitle, lang)}
                            </p>
                            <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#3E3832] dark:text-[#D5CCC0] max-w-3xl">
                              {t(stop.description, lang)}
                            </p>
                          </>
                        )}

                        {/* Attached Family Photos & Videos Preview Strip */}
                        {stopMedia.length > 0 && (
                          <div className="mt-4 pt-3 border-t border-[#E4DBCB]/80 dark:border-[#302A24]">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] inline-flex items-center gap-1.5">
                                <Camera className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
                                {tr(
                                  lang,
                                  `${stopMedia.length} Attached ${stopMedia.length === 1 ? 'Memory' : 'Memories'}`,
                                  `${stopMedia.length} જોડેલ ફોટા / વિડિયો`,
                                  `${stopMedia.length} संलग्न फ़ोटो / वीडियो`,
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => onQuickAddMedia(activeDay.dayNumber, stop.id)}
                                className="text-[11px] font-semibold text-[#C4452B] dark:text-[#F07C62] hover:underline cursor-pointer"
                              >
                                {tr(lang, '+ Add more', '+ વધુ ઉમેરો', '+ और जोड़ें')}
                              </button>
                            </div>
                            <div className="flex items-center gap-2 overflow-x-auto pb-1">
                              {stopMedia.map((media) => (
                                <button
                                  key={media.id}
                                  type="button"
                                  onClick={() => onOpenGalleryMedia(media.id)}
                                  className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E4DBCB] dark:border-[#3A332B] bg-[#1D1A17] shrink-0 group cursor-pointer"
                                  title={media.caption || t(stop.title, lang)}
                                >
                                  {media.mediaType === 'video' ? (
                                    <>
                                      <video
                                        src={media.url}
                                        muted
                                        playsInline
                                        preload="metadata"
                                        className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform"
                                      />
                                      <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                                        <Film className="w-4 h-4 text-white" />
                                      </span>
                                    </>
                                  ) : (
                                    <img
                                      src={media.url}
                                      alt={media.caption || t(stop.title, lang)}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Practical Family Cues */}
                        <div className="mt-4 pt-3 border-t border-[#EAE2D3] dark:border-[#302A24] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                          <div className="text-[#5E564C] dark:text-[#B5AA9B]">
                            <span className="font-semibold text-[#C97D20] dark:text-[#F4B972]">
                              {t(UI_COPY.itinerary.toddlerCue, lang)}:{' '}
                            </span>
                            {t(stop.toddlerTip, lang)}
                          </div>

                          {stop.elderTip && (
                            <div className="text-[#5E564C] dark:text-[#B5AA9B]">
                              <span className="font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                                {t(UI_COPY.itinerary.elderCue, lang)}:{' '}
                              </span>
                              {t(stop.elderTip, lang)}
                            </div>
                          )}

                          {stop.cngNote && (
                            <div className="flex items-start gap-2 text-[#2E634D] dark:text-[#6EC29E] sm:col-span-2 pt-2 border-t border-[#EFE8DA] dark:border-[#302A24]">
                              <Fuel className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-semibold">{t(UI_COPY.itinerary.cngAlert, lang)}: </span>
                                {t(stop.cngNote, lang)}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right Functional Action Controls */}
                      <div className="flex flex-wrap md:flex-col items-center md:items-end gap-2.5 shrink-0 pt-2 md:pt-0">
                        {/* Primary Mark Crossed Toggle */}
                        <button
                          type="button"
                          onClick={() => onToggleStopCrossed(stop.id)}
                          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isCrossed
                              ? 'bg-[#2E634D] dark:bg-[#2E634D] text-[#FAF8F4] hover:bg-[#24503E]'
                              : 'bg-white dark:bg-[#231F1B] border border-[#2E634D]/45 dark:border-[#29493B] text-[#2E634D] dark:text-[#8CD4B5] hover:bg-[#EEF5F1] dark:hover:bg-[#162921]'
                          }`}
                        >
                          {isCrossed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Circle className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isCrossed
                              ? tr(lang, 'Crossed', 'પૂર્ણ થયું', 'पूर्ण हुआ')
                              : tr(lang, 'Mark Crossed', 'પૂર્ણ માર્ક કરો', 'पूर्ण चिह्नित करें')}
                          </span>
                        </button>

                        {/* Quick Attach Photo/Video to this Place */}
                        <button
                          type="button"
                          onClick={() => onQuickAddMedia(activeDay.dayNumber, stop.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] hover:bg-[#F2ECE1] dark:hover:bg-[#2E2924] text-xs font-medium text-[#C4452B] dark:text-[#F07C62] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{tr(lang, 'Add Photos / Video', 'ફોટો / વિડિયો ઉમેરો', 'फ़ोटो / वीडियो जोड़ें')}</span>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateInApp({
                                mode: 'point',
                                dayNumber: activeDay.dayNumber,
                                destinationQuery: stop.mapsQuery,
                                destinationLabel: t(stop.title, lang),
                                originQuery: idx > 0 ? activeDay.stops[idx - 1].mapsQuery : undefined,
                                originLabel:
                                  idx > 0 ? t(activeDay.stops[idx - 1].title, lang) : undefined,
                                preferGpsOrigin: idx === 0,
                                stopId: stop.id,
                                nonce: Date.now(),
                              })
                            }
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>{t(UI_COPY.itinerary.mapsCta, lang)}</span>
                          </button>
                          <a
                            href={buildOpenStreetMapUrl(stop.mapsQuery)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={tr(lang, 'Open in OpenStreetMap', 'OpenStreetMap માં ખોલો', 'OpenStreetMap में खोलें')}
                            className="p-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D3557] dark:hover:text-[#9BC0EE] hover:bg-[#FAF8F4] dark:hover:bg-[#2E2924] transition-colors shrink-0"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </a>
                        </div>

                        {currentDriver && (
                          <button
                            type="button"
                            onClick={() => onToggleDriver(stop.id)}
                            title={tr(
                              lang,
                              'Click to swap driver between Me and FIL',
                              'ડ્રાઇવર બદલવા ક્લિક કરો',
                              'मेरे और पापा के बीच ड्राइवर बदलने के लिए क्लिक करें',
                            )}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] hover:bg-[#F2ECE1] dark:hover:bg-[#2E2924] hover:border-[#1D3557]/40 dark:hover:border-[#88B4EB]/50 text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
                          >
                            <CaricatureAvatar
                              role={currentDriver}
                              size={28}
                              animate={false}
                              variant="sticker"
                              tilt={currentDriver === 'me' ? -3 : 3}
                            />
                            <div className="text-left leading-tight">
                              <span className="block text-[10px] text-[#847A6D] dark:text-[#9A9083]">
                                {t(UI_COPY.itinerary.driverLabel, lang)}
                              </span>
                              <span className="font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                                {currentDriver === 'me'
                                  ? t(UI_COPY.itinerary.me, lang)
                                  : t(UI_COPY.itinerary.fil, lang)}
                              </span>
                            </div>
                            <Repeat className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62] ml-0.5" />
                          </button>
                        )}

                        {/* Inline Schedule Reorder, Edit & Hide Controls */}
                        <div className="flex items-center gap-1 pt-1">
                          <button
                            type="button"
                            onClick={() => onMoveStopOrder(activeDay.dayNumber, stop.id, 'up')}
                            disabled={idx === 0}
                            title={tr(lang, 'Move earlier in day', 'ઉપર ખસેડો', 'ऊपर ले जाएँ')}
                            className="p-1.5 rounded-md border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] disabled:opacity-35 transition-colors cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveStopOrder(activeDay.dayNumber, stop.id, 'down')}
                            disabled={idx === activeDay.stops.length - 1}
                            title={tr(lang, 'Move later in day', 'નીચે ખસેડો', 'नीचे ले जाएँ')}
                            className="p-1.5 rounded-md border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] disabled:opacity-35 transition-colors cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isEditingThisStop ? setEditingStopId(null) : startEditingStop(stop)
                            }
                            title={tr(lang, 'Edit time or title', 'સમય કે નામ બદલો', 'समय या नाम बदलें')}
                            className="p-1.5 rounded-md border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EAEFF5] dark:hover:bg-[#1E2E42] transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleHideStop(stop.id)}
                            title={tr(lang, 'Skip / hide stop from schedule', 'સ્થળ છુપાવો', 'स्थान छिपाएँ')}
                            className="p-1.5 rounded-md border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {stop.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomStop(stop.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{tr(lang, 'Remove Added Place', 'ઉમેરેલ સ્થળ હટાવો', 'जोड़ा गया स्थान हटाएँ')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    </article>
                  </ParallaxStopCard>
                  </motion.div>
                );
              })}
              </AnimatePresence>
            </ParallaxTimelineTrack>

            {/* Per-Day Local Family Notes */}
            <div className="mt-6 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6">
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
                className="w-full rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-4 py-3 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] transition-colors resize-y"
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dedicated Rann Utsav Cultural Show & Folk Dance Timings Widget (Days 4 & 5) */}
        <RannUtsavScheduleWidget
          lang={lang}
          selectedDay={selectedDay}
          onSelectDay={onSelectDay}
          onNavigateInApp={onNavigateInApp}
        />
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
