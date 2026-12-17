import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Camera, Moon, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { Lang } from '../types/trip';
import {
  CELESTIAL_VIEWPOINTS,
  TRIP_DAY_CALENDAR,
  buildAllTripNightsLunar,
  buildCelestialReport,
  formatTripCalendarDate,
  getTodayIsoInZone,
} from '../utils/celestialPlanner';
import { MoonPhaseSvg } from './MoonPhaseSvg';
import { CelestialDaySkeleton } from './WeatherDaySkeletons';

export interface CelestialFocusRequest {
  dayNumber: number;
  viewpointId: string;
  dateMode?: 'trip' | 'today';
  nonce: number;
}

interface CelestialPlannerPanelProps {
  lang: Lang;
  activeStopId: string;
  selectedDay?: number;
  activeTimeZone: string;
  activeTzLabel: string;
  focusRequest?: CelestialFocusRequest | null;
  onSelectStop?: (stopId: string) => void;
  onJumpToDay?: (dayNumber: number) => void;
}

type DateScopeMode = 'trip' | 'today';

export function CelestialPlannerPanel({
  lang,
  activeStopId,
  selectedDay,
  activeTimeZone,
  activeTzLabel,
  focusRequest,
  onSelectStop,
  onJumpToDay,
}: CelestialPlannerPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const [dateMode, setDateMode] = useState<DateScopeMode>(() =>
    focusRequest?.dateMode ?? 'trip',
  );
  const [tripDayNumber, setTripDayNumber] = useState<number>(() =>
    focusRequest?.dayNumber
      ? focusRequest.dayNumber
      : selectedDay && selectedDay >= 1 && selectedDay <= 6
        ? selectedDay
        : 4,
  );
  const [viewpointId, setViewpointId] = useState<string>(
    () => focusRequest?.viewpointId || activeStopId || 'dhordo',
  );
  const [isSwitchingDay, setIsSwitchingDay] = useState(false);
  const switchTimerRef = useRef<number | null>(null);

  const triggerCelestialSwitch = () => {
    if (prefersReducedMotion) return;
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
    }
    setIsSwitchingDay(true);
    switchTimerRef.current = window.setTimeout(() => {
      setIsSwitchingDay(false);
      switchTimerRef.current = null;
    }, 340);
  };

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (focusRequest) return;
    if (activeStopId) {
      setViewpointId(activeStopId);
    }
  }, [activeStopId, focusRequest]);

  useEffect(() => {
    if (focusRequest) return;
    if (selectedDay && selectedDay >= 1 && selectedDay <= 6) {
      setTripDayNumber(selectedDay);
    }
  }, [selectedDay, focusRequest]);

  useEffect(() => {
    if (!focusRequest) return;
    setDateMode(focusRequest.dateMode ?? 'trip');
    setTripDayNumber(focusRequest.dayNumber);
    setViewpointId(focusRequest.viewpointId);
  }, [focusRequest]);

  const activeTripDay =
    TRIP_DAY_CALENDAR.find((d) => d.dayNumber === tripDayNumber) ?? TRIP_DAY_CALENDAR[3];
  const todayIso = getTodayIsoInZone(activeTimeZone);
  const effectiveDateIso = dateMode === 'today' ? todayIso : activeTripDay.dateIso;

  const report = useMemo(
    () => buildCelestialReport(viewpointId, effectiveDateIso, activeTimeZone),
    [viewpointId, effectiveDateIso, activeTimeZone],
  );

  const tripNights = useMemo(
    () => buildAllTripNightsLunar(activeTimeZone),
    [activeTimeZone],
  );

  const handleSelectTripDay = (dayNumber: number) => {
    if (dateMode !== 'trip' || dayNumber !== tripDayNumber) {
      triggerCelestialSwitch();
    }
    setDateMode('trip');
    setTripDayNumber(dayNumber);
    const dayMeta = TRIP_DAY_CALENDAR.find((d) => d.dayNumber === dayNumber);
    if (dayMeta) {
      setViewpointId(dayMeta.defaultViewpointId);
      if (onSelectStop && dayMeta.defaultViewpointId !== 'kala-dungar') {
        onSelectStop(dayMeta.defaultViewpointId);
      }
    }
  };

  const handleSelectViewpoint = (id: string) => {
    if (id !== viewpointId) {
      triggerCelestialSwitch();
    }
    setViewpointId(id);
    if (onSelectStop && id !== 'kala-dungar') {
      onSelectStop(id);
    }
  };

  return (
    <div className="space-y-6 text-white">
      {/* Compact Top Bar: Date + Viewpoint + [Dec 19-24 | Today] */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/12">
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-white/80 font-mono-num tabular-nums">
            {formatTripCalendarDate(effectiveDateIso, lang)} · {activeTzLabel}
          </div>
          <span aria-hidden="true" className="text-white/25 hidden sm:inline">
            ·
          </span>
          <select
            aria-label={tr(lang, 'Select Kutch viewpoint', 'કચ્છ સ્થળ પસંદ કરો', 'कच्छ स्थान चुनें')}
            value={report.viewpoint.id}
            onChange={(e) => handleSelectViewpoint(e.target.value)}
            className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-medium text-white focus:outline-2 focus:outline-amber-300 cursor-pointer"
          >
            {CELESTIAL_VIEWPOINTS.map((vp) => (
              <option key={vp.id} value={vp.id} className="bg-[#0D1627] text-white">
                {t(vp.name, lang)}
              </option>
            ))}
          </select>
        </div>

        <div
          role="group"
          aria-label={tr(lang, 'Select date scope', 'તારીખ પસંદ કરો', 'तारीख चुनें')}
          className="inline-flex items-center p-0.5 rounded-lg bg-white/8 border border-white/10 text-xs font-medium shrink-0"
        >
          <button
            type="button"
            onClick={() => {
              if (dateMode !== 'trip') triggerCelestialSwitch();
              setDateMode('trip');
            }}
            aria-pressed={dateMode === 'trip'}
            className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              dateMode === 'trip'
                ? 'bg-[#C4452B] text-white font-semibold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            {tr(lang, 'Dec 19–24', '૧૯–૨૪ ડિસે', '19–24 दिसं')}
          </button>
          <button
            type="button"
            onClick={() => {
              if (dateMode !== 'today') triggerCelestialSwitch();
              setDateMode('today');
            }}
            aria-pressed={dateMode === 'today'}
            className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              dateMode === 'today'
                ? 'bg-white/20 text-white font-semibold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            {tr(lang, 'Today', 'આજે', 'आज')}
          </button>
        </div>
      </div>

      {/* Clean 6 Trip Nights Lunar Strip */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-2">
        {tripNights.map((night) => {
          const active = dateMode === 'trip' && night.dayNumber === tripDayNumber;
          const isWhiteRannNight = night.dayNumber === 4;
          const datePart = night.dateIso.slice(8, 10);
          return (
            <button
              key={night.dayNumber}
              type="button"
              onClick={() => handleSelectTripDay(night.dayNumber)}
              aria-pressed={active}
              className={`rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                active
                  ? 'bg-white/14 ring-1 ring-amber-300/60'
                  : isWhiteRannNight
                    ? 'bg-indigo-400/10 hover:bg-indigo-400/15'
                    : 'hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[11px] font-mono-num ${
                    active ? 'font-semibold text-amber-200' : 'text-white/70'
                  }`}
                >
                  {tr(lang, `Dec ${datePart}`, `${datePart} ડિસે`, `${datePart} दिसं`)}
                </span>
                {isWhiteRannNight && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[10px] font-medium text-indigo-200"
                    title={tr(lang, 'White Rann Stargazing Night', 'સફેદ રણ સ્ટારગેઝિંગ', 'सफ़ेद रण स्टारगेज़िंग')}
                  >
                    <Sparkles className="w-2.5 h-2.5 text-amber-200" aria-hidden="true" />
                    <span>{tr(lang, 'Rann', 'રણ', 'रण')}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <MoonPhaseSvg
                  illuminationPct={night.illuminationPct}
                  isWaxing={night.isWaxing}
                  size="sm"
                  showGlow={active || isWhiteRannNight}
                  pulseGlow={active || isWhiteRannNight}
                  lang={lang}
                />
                <span className="font-mono-num tabular-nums text-sm font-semibold text-[#F9E5B4]">
                  {night.illuminationPct}%
                </span>
              </div>

              <span className="text-[11px] text-white/70 truncate">
                {t(night.nightPlace, lang)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Unified Solar & Lunar Focal Stage with Smooth Fade & Skeleton Loader */}
      <AnimatePresence mode="wait">
        {isSwitchingDay ? (
          <motion.div
            key="celestial-day-skeleton"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, transition: { duration: 0.12, ease: 'easeOut' } }
            }
            transition={{ duration: 0.12, ease: 'easeOut' }}
          >
            <CelestialDaySkeleton />
          </motion.div>
        ) : (
          <motion.div
            key={`${report.viewpoint.id}-${effectiveDateIso}-${activeTimeZone}`}
            data-celestial-day-active={effectiveDateIso}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, y: -3, transition: { duration: 0.1, ease: 'easeOut' } }
            }
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-5 border-t border-white/12 items-start"
          >
        {/* Left 7 Cols: 3 Essential Solar Timings + Highlight Note */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sun className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>{t(report.viewpoint.name, lang)}</span>
          </div>

          <dl className="grid grid-cols-3 gap-4 pb-4 border-b border-white/10">
            <div>
              <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{tr(lang, 'Sunrise', 'સૂર્યોદય', 'सूर्योदय')}</span>
              </dt>
              <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                {report.sunriseStr}
              </dd>
            </div>

            <div>
              <dt className="text-[11px] text-amber-200 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{tr(lang, 'Golden Hour', 'ગોલ્ડન અવર', 'गोल्डन आवर')}</span>
              </dt>
              <dd className="mt-1 font-mono-num tabular-nums text-sm sm:text-base font-semibold text-amber-100">
                {report.eveningGoldenWindowStr}
              </dd>
            </div>

            <div>
              <dt className="text-[11px] text-orange-200 flex items-center gap-1.5">
                <Sunset className="w-3.5 h-3.5 text-orange-300 shrink-0" aria-hidden="true" />
                <span>{tr(lang, 'Sunset', 'સૂર્યાસ્ત', 'सूर्यास्त')}</span>
              </dt>
              <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                {report.sunsetStr}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
            <p className="leading-relaxed max-w-xl">{t(report.viewpoint.highlightNote, lang)}</p>
            {onJumpToDay && (
              <button
                type="button"
                onClick={() => onJumpToDay(report.viewpoint.dayNumber)}
                className="text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tr(
                  lang,
                  `Day ${report.viewpoint.dayNumber} plan →`,
                  `દિવસ ${report.viewpoint.dayNumber} પ્લાન →`,
                  `दिन ${report.viewpoint.dayNumber} प्लान →`,
                )}
              </button>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Lunar Disc, Rise/Set & Moonlight Verdict */}
        <div className="lg:col-span-5 lg:pl-6 lg:border-l lg:border-white/12 space-y-3">
          <div className="flex items-center gap-4">
            <MoonPhaseSvg
              illuminationPct={report.illuminationPct}
              isWaxing={report.isWaxing}
              size="lg"
              pulseGlow
              lang={lang}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-indigo-200/90 font-medium">
                <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t(report.moonPhaseLabel, lang)}</span>
              </div>
              <div className="mt-0.5 font-mono-num tabular-nums text-xl font-semibold text-[#F9E5B4]">
                {report.illuminationPct}%{' '}
                <span className="text-xs font-sans font-normal text-white/75">
                  {tr(lang, 'moonlit', 'ચંદ્રપ્રકાશ', 'चाँदनी')}
                </span>
              </div>
              <div className="mt-1 font-mono-num tabular-nums text-xs text-white/70">
                {tr(lang, 'Rise', 'ઉદય', 'उदय')} {report.moonriseStr} ·{' '}
                {tr(lang, 'Set', 'અસ્ત', 'अस्त')} {report.moonsetStr}
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-indigo-100/80 pt-3 border-t border-white/10">
            {t(report.moonlightVerdict, lang)}
          </p>
        </div>
      </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
