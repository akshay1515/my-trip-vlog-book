import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Baby,
  Camera,
  CheckCircle2,
  Circle,
  Coffee,
  Edit3,
  EyeOff,
  Film,
  Fuel,
  ImagePlus,
  MapPin,
  Moon,
  Navigation,
  Repeat,
  Trash2,
  Utensils,
} from 'lucide-react';
import { UI_COPY, buildOpenStreetMapUrl, t, tr } from '../../data/tripData';
import type { InAppNavTarget } from '../../types/navigation';
import type {
  CrossedStopRecord,
  DriverId,
  GalleryMediaItem,
  Lang,
  StopKind,
  StopScheduleOverride,
  TripDay,
  TripStop,
} from '../../types/trip';
import { useIntersectionReveal } from '../../hooks/useIntersectionReveal';
import type { StopRoutineCue } from '../../utils/toddlerRoutineSync';
import { CaricatureAvatar } from '../Caricatures';
import { ParallaxStopCard } from '../ParallaxLayer';
import { STOP_KIND_OPTIONS, formatCrossedTime } from './itineraryConstants';

interface StopTimelineCardProps {
  lang: Lang;
  activeDay: TripDay;
  stop: TripStop;
  idx: number;
  prefersReducedMotion: boolean | null;
  isNewlyAdded: boolean;
  currentDriver: DriverId | null;
  crossedRecord?: CrossedStopRecord;
  stopMedia: GalleryMediaItem[];
  stopCues: StopRoutineCue[];
  onToggleStopCrossed: (stopId: string) => void;
  onQuickAddMedia: (dayNumber: number, stopId: string) => void;
  onOpenGalleryMedia: (itemId: string) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
  onToggleDriver: (stopId: string) => void;
  onMoveStopOrder: (dayNumber: number, stopId: string, direction: 'up' | 'down') => void;
  onUpdateStopOverride: (stopId: string, override: StopScheduleOverride) => void;
  onToggleHideStop: (stopId: string) => void;
  onRemoveCustomStop: (stopId: string) => void;
}

export function StopTimelineCard({
  lang,
  activeDay,
  stop,
  idx,
  prefersReducedMotion,
  isNewlyAdded,
  currentDriver,
  crossedRecord,
  stopMedia,
  stopCues,
  onToggleStopCrossed,
  onQuickAddMedia,
  onOpenGalleryMedia,
  onNavigateInApp,
  onToggleDriver,
  onMoveStopOrder,
  onUpdateStopOverride,
  onToggleHideStop,
  onRemoveCustomStop,
}: StopTimelineCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [stopTimeDraft, setStopTimeDraft] = useState('');
  const [stopTitleDraft, setStopTitleDraft] = useState('');
  const [stopSubtitleDraft, setStopSubtitleDraft] = useState('');
  const [stopDurationDraft, setStopDurationDraft] = useState('');
  const [stopKindDraft, setStopKindDraft] = useState<StopKind>('sightseeing');

  const { ref: revealRef, isVisible } = useIntersectionReveal<HTMLDivElement>({
    threshold: 0.06,
    rootMargin: '0px 0px -24px 0px',
    resetKey: activeDay.dayNumber,
  });

  const isBreak = stop.kind === 'break';
  const isCustom = Boolean(stop.isCustom);
  const isCrossed = Boolean(crossedRecord);

  const startEditing = () => {
    setStopTimeDraft(stop.time);
    setStopTitleDraft(t(stop.title, lang));
    setStopSubtitleDraft(t(stop.subtitle, lang));
    setStopDurationDraft(t(stop.durationLabel, lang));
    setStopKindDraft(stop.kind);
    setIsEditing(true);
  };

  const handleSaveStopEdit = (e: FormEvent) => {
    e.preventDefault();
    onUpdateStopOverride(stop.id, {
      time: stopTimeDraft.trim() || undefined,
      title: stopTitleDraft.trim() || undefined,
      subtitle: stopSubtitleDraft.trim(),
      durationLabel: stopDurationDraft.trim() || undefined,
      kind: stopKindDraft,
    });
    setIsEditing(false);
  };

  const cardSurfaceClass = isCrossed
    ? 'bg-[#F3F8F5]/92 backdrop-blur-md border-[#9EC5B2] hover:border-[#6BA588] hover:shadow-[0_12px_28px_-8px_rgba(46,99,77,0.22)] dark:bg-[#14221C]/88 dark:border-[#29493B] dark:hover:border-[#3D6F59] dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.56)]'
    : isCustom
      ? isBreak
        ? 'bg-[#FFFBF4]/92 backdrop-blur-md border-[#E5C996] hover:border-[#D39E4D] hover:shadow-[0_12px_28px_-8px_rgba(201,125,32,0.22)] dark:bg-[#231D13]/88 dark:border-[#4D3B1D] dark:hover:border-[#7B5F2E] dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.56)]'
        : 'bg-[#FFF9F6]/92 backdrop-blur-md border-[#E4C2B5] hover:border-[#D9947A] hover:shadow-[0_12px_28px_-8px_rgba(196,69,43,0.20)] dark:bg-[#241815]/88 dark:border-[#532B24] dark:hover:border-[#7C4035] dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.56)]'
      : isBreak
        ? 'bg-[#FCF8EE]/92 backdrop-blur-md border-[#E5D3B3] hover:border-[#D5B582] hover:shadow-[0_12px_28px_-8px_rgba(201,125,32,0.20)] dark:bg-[#211C13]/88 dark:border-[#4D3B1D] dark:hover:border-[#73592C] dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.56)]'
        : 'bg-white/90 backdrop-blur-md border-white/50 hover:border-white/80 hover:shadow-[0_12px_28px_-8px_rgba(29,26,23,0.18)] dark:bg-[#1B1815]/88 dark:border-white/15 dark:hover:border-white/30 dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.56)]';

  const highlightRingClass = isNewlyAdded
    ? isBreak
      ? 'ring-2 ring-[#C97D20]/45'
      : 'ring-2 ring-[#C4452B]/40'
    : '';

  return (
    <motion.div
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
        <div
          ref={revealRef}
          style={
            !prefersReducedMotion && !isVisible
              ? { transitionDelay: `${Math.min((idx % 4) * 55, 165)}ms` }
              : !prefersReducedMotion
                ? { transitionDelay: `${Math.min((idx % 4) * 55, 165)}ms` }
                : undefined
          }
          className={`transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
        <article
          id={`stop-${stop.id}`}
          className={`rounded-2xl border p-5 sm:p-6 transition-[transform,box-shadow,border-color,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
            prefersReducedMotion ? '' : 'hover:-translate-y-[3px]'
          } ${cardSurfaceClass} ${highlightRingClass}`}
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            {/* Left Content Block */}
            <div className="flex-1 min-w-0">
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
                        ({formatCrossedTime(crossedRecord.crossedAt, lang)})
                      </span>
                    </span>
                  </>
                )}
                {stopCues.map((cue) => (
                  <span
                    key={`${cue.kind}-${cue.label.en}`}
                    className={`inline-flex items-center gap-1 font-semibold ${
                      cue.kind === 'nap_conflict'
                        ? 'text-[#A23620] dark:text-[#F39B87]'
                        : cue.kind === 'nap'
                          ? 'text-[#1D3557] dark:text-[#88B4EB]'
                          : cue.kind === 'lunch' || cue.kind === 'dinner'
                            ? 'text-[#A23620] dark:text-[#F07C62]'
                            : 'text-[#9A5810] dark:text-[#F4B972]'
                    }`}
                  >
                    <span aria-hidden="true" className="text-[#BDB3A1] dark:text-[#6A6054] font-normal">·</span>
                    {cue.kind === 'nap_conflict' ? (
                      <AlertTriangle className="w-3 h-3" />
                    ) : cue.kind === 'nap' ? (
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

              {isEditing ? (
                <form
                  onSubmit={handleSaveStopEdit}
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
                      onClick={() => setIsEditing(false)}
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
                  onClick={() => (isEditing ? setIsEditing(false) : startEditing())}
                  title={tr(lang, 'Edit time or title', 'સમય કે નામ બદલો', 'समय या नाम बदलें')}
                  className="p-1.5 rounded-md border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EAEFF5] dark:hover:bg-[#1E2E42] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleHideStop(stop.id)}
                  title={tr(
                    lang,
                    'Skip or remove this unvisited place from itinerary',
                    'આ સ્થળ પ્રવાસમાંથી હટાવો',
                    'इस स्थान को यात्रा कार्यक्रम से हटाएँ',
                  )}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-[11px] font-medium text-[#665E54] dark:text-[#A89E90] hover:border-[#C4452B]/45 hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr(lang, 'Skip', 'હટાવો', 'हटाएँ')}</span>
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
        </div>
      </ParallaxStopCard>
    </motion.div>
  );
}
