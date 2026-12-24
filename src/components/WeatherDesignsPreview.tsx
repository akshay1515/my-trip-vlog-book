import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Droplets,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import {
  WEATHER_ROUTE_STOPS,
  buildWeatherAdvisory,
  describeWmoCode,
  formatWindDirection,
  resolveVisualWeatherIcon,
  type RouteWeatherResponse,
  type WeatherIconKind,
  type WeatherRouteStop,
} from '../data/weatherStopsData';
import { t, tr } from '../data/tripData';
import { readLocalString, writeLocalString } from '../infrastructure/storage/localJsonStorage';
import {
  ATMOSPHERE_THEMES,
  HERO_EMBLEM_DRIFT_PARTICLES,
  PARTICLES_STORAGE_KEY,
  SKY_MODE_ORDER,
  getTimeInZone,
  resolveLiveAtmosphere,
  resolveZoneSnapshot,
  type AtmospherePhase,
  type SkyMode,
  type WeatherTempUnit,
} from '../domain/weather/atmosphereTheme';
import type { Lang } from '../types/trip';
import { getLunarPhaseQuick } from '../utils/celestialPlanner';
import {
  CelestialPlannerPanel,
  type CelestialFocusRequest,
} from './CelestialPlannerPanel';
import { WeatherDayHeroSkeleton } from './WeatherDaySkeletons';
import { AtmosphericSkyBackdrop } from './weather/AtmosphericSkyBackdrop';
import { TemperatureWaveStrip } from './weather/TemperatureWaveStrip';
import { WhiteRannMoonBadge } from './weather/WhiteRannMoonBadge';

export type { WeatherTempUnit, AtmospherePhase };

interface WeatherDesignSharedProps {
  lang: Lang;
  data: RouteWeatherResponse;
  unit: WeatherTempUnit;
  tzMode: 'place' | 'user';
  activeTimeZone: string;
  activeTzLabel: string;
  userTzLabel: string;
  onToggleTzMode: () => void;
  selectedDay?: number;
  activeStopId: string;
  onSelectStop: (stopId: string) => void;
  onJumpToDay: (dayNumber: number) => void;
  WeatherGlyph: (props: {
    kind: WeatherIconKind;
    className?: string;
    onDark?: boolean;
    animate?: boolean;
    phaseDelay?: number;
    variant?: 'hero' | 'compact';
  }) => React.JSX.Element;
  formatTemp: (celsius: number, unit: WeatherTempUnit) => string;
  formatDayShort: (
    isoDate: string,
    index: number,
    lang: Lang,
  ) => { weekday: string; dateLabel: string };
  routeStops?: WeatherRouteStop[];
  isKutchTrip?: boolean;
}

function readInitialParticlesEnabled(): boolean {
  return readLocalString(PARTICLES_STORAGE_KEY) !== '0';
}

export function WeatherDesignCockpit({
  lang,
  data,
  unit,
  tzMode,
  activeTimeZone,
  activeTzLabel,
  userTzLabel,
  onToggleTzMode,
  selectedDay,
  activeStopId,
  onSelectStop,
  onJumpToDay,
  WeatherGlyph,
  formatTemp,
  formatDayShort,
  routeStops,
  isKutchTrip = true,
}: WeatherDesignSharedProps) {
  const prefersReducedMotion = useReducedMotion();
  const userRightLabel =
    userTzLabel === 'IST' ? tr(lang, 'Local', 'સ્થાનિક', 'लोकल') : userTzLabel;
  const [zoneTime, setZoneTime] = useState(() => getTimeInZone(activeTimeZone));
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [isSwitchingDay, setIsSwitchingDay] = useState(false);
  const [cockpitTab, setCockpitTab] = useState<'forecast' | 'celestial'>('forecast');
  const [skyMode, setSkyMode] = useState<SkyMode>('auto');
  const [particlesEnabled, setParticlesEnabled] = useState<boolean>(() =>
    readInitialParticlesEnabled(),
  );
  const [celestialFocusRequest, setCelestialFocusRequest] =
    useState<CelestialFocusRequest | null>(null);
  const daySwitchTimerRef = useRef<number | null>(null);
  const prevStopIdRef = useRef<string>(activeStopId);

  const toggleParticles = () => {
    setParticlesEnabled((prev) => {
      const next = !prev;
      writeLocalString(PARTICLES_STORAGE_KEY, next ? '1' : '0');
      return next;
    });
  };

  const cycleSkyMode = () => {
    setSkyMode((prev) => {
      const idx = SKY_MODE_ORDER.indexOf(prev);
      return SKY_MODE_ORDER[(idx + 1) % SKY_MODE_ORDER.length];
    });
  };

  const triggerDaySwitchTransition = () => {
    if (prefersReducedMotion) return;
    if (daySwitchTimerRef.current !== null) {
      window.clearTimeout(daySwitchTimerRef.current);
    }
    setIsSwitchingDay(true);
    daySwitchTimerRef.current = window.setTimeout(() => {
      setIsSwitchingDay(false);
      daySwitchTimerRef.current = null;
    }, 340);
  };

  useEffect(() => {
    return () => {
      if (daySwitchTimerRef.current !== null) {
        window.clearTimeout(daySwitchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (prevStopIdRef.current !== activeStopId) {
      prevStopIdRef.current = activeStopId;
      triggerDaySwitchTransition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStopId]);

  useEffect(() => {
    setZoneTime(getTimeInZone(activeTimeZone));
    const id = window.setInterval(() => {
      setZoneTime(getTimeInZone(activeTimeZone));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [activeTimeZone]);

  const stopsList =
    routeStops && routeStops.length > 0 ? routeStops : WEATHER_ROUTE_STOPS;
  const activeMeta =
    stopsList.find((s) => s.id === activeStopId) ?? stopsList[0] ?? WEATHER_ROUTE_STOPS[1];
  const activeSnap = data.stops[activeMeta.id] ?? Object.values(data.stops)[0];
  if (!activeSnap) return null;

  const daily = activeSnap.daily.slice(0, 7);
  const clampedIdx = Math.min(selectedDayIdx, Math.max(0, daily.length - 1));
  const focusedDay = daily[clampedIdx] ?? daily[0];
  const liveAtmosphere = resolveLiveAtmosphere(activeSnap, zoneTime.minutes);
  const atmosphere: AtmospherePhase =
    skyMode !== 'auto'
      ? skyMode
      : cockpitTab === 'celestial'
        ? 'night'
        : clampedIdx > 0
          ? 'day'
          : liveAtmosphere;
  const theme = ATMOSPHERE_THEMES[atmosphere];

  const heroZoneSnap = resolveZoneSnapshot(activeSnap, tzMode, zoneTime);
  const heroTemp =
    clampedIdx === 0
      ? heroZoneSnap.temperature
      : focusedDay?.tempMax ?? heroZoneSnap.temperature;
  const heroCode =
    clampedIdx === 0
      ? heroZoneSnap.weatherCode
      : focusedDay?.weatherCode ?? heroZoneSnap.weatherCode;
  const focusedWmo = describeWmoCode(heroCode, atmosphere !== 'night');
  const heroVisualIcon = resolveVisualWeatherIcon(
    heroCode,
    heroTemp,
    clampedIdx === 0 ? atmosphere : 'day',
  );
  const whiteRannDay4Moon = getLunarPhaseQuick('2026-12-22', activeTimeZone);

  const heroSubLabel =
    clampedIdx === 0
      ? tzMode === 'place'
        ? tr(lang, 'Live now', 'હાલનું તાપમાન', 'अभी का तापमान')
        : `${zoneTime.timeLabel} ${activeTzLabel}`
      : tr(lang, 'Day high', 'દિવસનું મહત્તમ', 'दिन का अधिकतम');

  return (
    <div
      data-weather-atmosphere={atmosphere}
      className={`relative overflow-hidden text-white ${
        atmosphere === 'night' ? 'bg-[#070E1E]' : 'bg-[#3B1506]'
      }`}
    >
      <AtmosphericSkyBackdrop
        atmosphere={atmosphere}
        theme={theme}
        particlesEnabled={particlesEnabled}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* FOREGROUND UNIFIED CONTENT */}
      <div className="relative z-10 px-5 sm:px-8 pt-5 pb-4 space-y-5">
        {/* Clean Single Top Row: Stop Title + View Switch + iOS Timezone Switch */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/75">
              <span className="font-mono-num">
                {tr(
                  lang,
                  `Day ${activeMeta.dayNumber}`,
                  `દિવસ ${activeMeta.dayNumber}`,
                  `दिन ${activeMeta.dayNumber}`,
                )}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onJumpToDay(activeMeta.dayNumber)}
                className="inline-flex items-center gap-1 font-medium text-white/85 hover:text-amber-200 transition-colors cursor-pointer"
              >
                <span>{tr(lang, 'Timetable', 'સમયસારણી', 'टाइमटेबल')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <h3 className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {t(activeMeta.name, lang)}
            </h3>
          </div>

          {/* Compact Top-Right Controls: Mode Switch + Sky Phase Cycler + Smooth Particles Toggle + iOS Timezone Switch */}
          <div className="inline-flex flex-wrap items-center gap-2 self-start md:self-auto">
            <div
              role="group"
              aria-label={tr(lang, 'Weather view mode', 'હવામાન વ્યૂ મોડ', 'मौसम व्यू मोड')}
              className="inline-flex items-center p-0.5 rounded-lg bg-black/25 border border-white/15 text-[11px] font-medium"
            >
              <button
                type="button"
                onClick={() => setCockpitTab('forecast')}
                aria-pressed={cockpitTab === 'forecast'}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cockpitTab === 'forecast'
                    ? 'bg-white text-[#0B1220] font-semibold shadow-2xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {tr(lang, 'Forecast', 'હવામાન', 'पूर्वानुमान')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCelestialFocusRequest(null);
                  setCockpitTab('celestial');
                }}
                aria-pressed={cockpitTab === 'celestial'}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cockpitTab === 'celestial'
                    ? 'bg-white text-[#0B1220] font-semibold shadow-2xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {tr(lang, 'Sunset & Moon', 'સૂર્યાસ્ત અને ચંદ્ર', 'सूर्यास्त व चाँद')}
              </button>
            </div>

            <button
              type="button"
              data-weather-sky-toggle="true"
              onClick={cycleSkyMode}
              title={tr(
                lang,
                'Preview Dawn, Day, Dusk & Night sky transitions',
                'સવાર, દિવસ, સાંજ અને રાત્રિના આકાશના રંગ બદલો',
                'भोर, दिन, संध्या और रात के आकाश का रंग बदलें',
              )}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 hover:bg-black/40 border border-white/18 text-[11px] font-medium text-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {atmosphere === 'dawn' ? (
                <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              ) : atmosphere === 'day' ? (
                <Sun className="w-3.5 h-3.5 text-yellow-300 shrink-0" aria-hidden="true" />
              ) : atmosphere === 'evening' ? (
                <Sunset className="w-3.5 h-3.5 text-orange-300 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-sky-200 shrink-0" aria-hidden="true" />
              )}
              <span>
                {skyMode === 'auto'
                  ? tr(lang, 'Sky: Auto', 'આકાશ: ઓટો', 'आकाश: ऑटो')
                  : skyMode === 'dawn'
                    ? tr(lang, 'Dawn', 'પ્રભાત', 'भोर')
                    : skyMode === 'day'
                      ? tr(lang, 'Day', 'દિવસ', 'दिन')
                      : skyMode === 'evening'
                        ? tr(lang, 'Dusk', 'સંધ્યા', 'संध्या')
                        : tr(lang, 'Night', 'રાત્રિ', 'रात')}
              </span>
            </button>

            <button
              type="button"
              data-weather-particles-toggle="true"
              onClick={toggleParticles}
              aria-pressed={particlesEnabled}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                particlesEnabled
                  ? 'bg-white/15 border-amber-200/45 text-white shadow-[0_0_12px_rgba(253,230,138,0.18)]'
                  : 'bg-black/25 border-white/15 text-white/60 hover:text-white/90'
              }`}
            >
              <Sparkles
                className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                  particlesEnabled ? 'text-amber-200' : 'text-white/45'
                }`}
                aria-hidden="true"
              />
              <span>{tr(lang, 'Particles', 'કણો', 'कण')}</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={tzMode === 'user'}
              aria-label={tr(
                lang,
                `Switch timezone between Place (IST) and Your Time (${userTzLabel})`,
                `સ્થળ (IST) અને તમારો સમય (${userTzLabel}) વચ્ચે સમય ઝોન બદલો`,
                `स्थान (IST) और आपका समय (${userTzLabel}) के बीच समय क्षेत्र बदलें`,
              )}
              onClick={onToggleTzMode}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full backdrop-blur-md border shadow-sm transition-colors duration-500 cursor-pointer select-none ${theme.switchCapsuleClass}`}
            >
              <span
                className={`text-[10px] font-mono-num font-semibold leading-none transition-colors ${
                  tzMode === 'place' ? 'text-white' : 'text-white/65'
                }`}
              >
                IST
              </span>
              <span
                aria-hidden="true"
                className={`relative inline-flex items-center w-7 h-4 rounded-full p-[2px] transition-all duration-300 ${
                  tzMode === 'user' ? theme.switchActiveTrackClass : theme.switchIdleTrackClass
                }`}
              >
                <motion.span
                  initial={false}
                  animate={{ x: tzMode === 'user' ? 12 : 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 }
                  }
                  className="block w-3 h-3 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                />
              </span>
              <span
                className={`text-[10px] font-mono-num font-semibold leading-none transition-colors ${
                  tzMode === 'user' ? 'text-white' : 'text-white/65'
                }`}
              >
                {userRightLabel}
              </span>
            </button>
          </div>
        </div>

        {cockpitTab === 'celestial' ? (
          <CelestialPlannerPanel
            lang={lang}
            activeStopId={activeStopId}
            selectedDay={selectedDay}
            activeTimeZone={activeTimeZone}
            activeTzLabel={activeTzLabel}
            focusRequest={celestialFocusRequest}
            onSelectStop={onSelectStop}
            onJumpToDay={onJumpToDay}
          />
        ) : (
          <>
        {/* CALM, SPACIOUS HERO STAGE WITH SMOOTH DAY-SWITCH FADE & SKELETON LOADER */}
        <AnimatePresence mode="wait">
          {isSwitchingDay ? (
            <motion.div
              key="weather-day-skeleton"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, transition: { duration: 0.12, ease: 'easeOut' } }
              }
              transition={{ duration: 0.12, ease: 'easeOut' }}
            >
              <WeatherDayHeroSkeleton />
            </motion.div>
          ) : (
            <motion.div
              key={`${activeMeta.id}-${focusedDay?.date ?? 'cur'}-${atmosphere}-${tzMode}`}
              data-weather-day-active={focusedDay?.date ?? 'cur'}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, y: -3, transition: { duration: 0.1, ease: 'easeOut' } }
              }
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center py-1"
            >
            {/* Left 5 Cols: Floating Luminous Halo Emblem + Single Clean Temperature Cluster */}
            <div className="lg:col-span-5 flex items-center gap-5 sm:gap-6">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
                {prefersReducedMotion ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 rounded-full blur-xl opacity-65"
                    style={{ background: theme.glowColor }}
                  />
                ) : (
                  <>
                    {/* Outer breathing floating luminous halo */}
                    <motion.span
                      aria-hidden="true"
                      animate={{
                        scale: [0.92, 1.24, 0.92],
                        opacity: [0.38, 0.78, 0.38],
                        x: [-2, 2.5, -2],
                        y: [2, -3.5, 2],
                      }}
                      transition={{
                        duration: 5.8,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="pointer-events-none absolute -inset-2 rounded-full blur-xl will-change-transform"
                      style={{ background: theme.glowColor }}
                    />

                    {/* Soft floating concentric halo ring */}
                    <motion.span
                      aria-hidden="true"
                      animate={{
                        scale: [0.94, 1.16, 0.94],
                        opacity: [0.16, 0.44, 0.16],
                        y: [1.5, -2.5, 1.5],
                      }}
                      transition={{
                        duration: 6.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="pointer-events-none absolute inset-0 rounded-full border will-change-transform"
                      style={{ borderColor: theme.accentStroke }}
                    />

                    {/* Subtle orbital particle drift around hero emblem */}
                    <AnimatePresence>
                      {particlesEnabled && (
                        <motion.span
                          key="hero-emblem-particles"
                          aria-hidden="true"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          className="pointer-events-none absolute -inset-2"
                        >
                          {HERO_EMBLEM_DRIFT_PARTICLES.map((pt, idx) => {
                            const color =
                              idx % 2 === 0 ? theme.particlePrimary : theme.particleSecondary;
                            return (
                              <motion.span
                                key={idx}
                                className="absolute rounded-full will-change-transform"
                                style={{
                                  left: pt.left,
                                  top: pt.top,
                                  width: pt.size,
                                  height: pt.size,
                                  backgroundColor: color,
                                  boxShadow: `0 0 5px ${color}`,
                                }}
                                animate={{
                                  x: [0, pt.dx, -pt.dx * 0.35, 0],
                                  y: [0, pt.dy, pt.dy * 0.4, 0],
                                  scale: [0.75, 1.25, 0.85, 0.75],
                                  opacity: [0, pt.peak, pt.peak * 0.55, 0],
                                }}
                                transition={{
                                  duration: pt.duration,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: pt.delay,
                                }}
                              />
                            );
                          })}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </>
                )}

                <WeatherGlyph
                  kind={heroVisualIcon}
                  variant="hero"
                  className="relative w-16 h-16 sm:w-20 sm:h-20"
                  onDark
                  animate
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-num tabular-nums text-5xl sm:text-[54px] font-semibold tracking-tight leading-none text-white">
                    {formatTemp(heroTemp, unit)}
                  </span>
                  <span className="text-xs font-medium text-white/70">
                    {heroSubLabel}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm text-white/90">
                  <span className="font-medium">{t(focusedWmo.label, lang)}</span>
                  {focusedDay && (
                    <>
                      <span className="text-white/35" aria-hidden="true">·</span>
                      <span className="font-mono-num tabular-nums text-white/80">
                        H {formatTemp(focusedDay.tempMax, unit)} / L {formatTemp(focusedDay.tempMin, unit)}
                      </span>
                    </>
                  )}
                </div>

                {focusedDay && (
                  <div className="mt-1 text-xs text-white/65">
                    {formatDayShort(focusedDay.date, clampedIdx, lang).weekday} ·{' '}
                    <span className="font-mono-num">
                      {formatDayShort(focusedDay.date, clampedIdx, lang).dateLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right 7 Cols: 3 Essential Metrics + Advisory & Quiet Moon Link */}
            <div className="lg:col-span-7 space-y-4">
              <dl className="grid grid-cols-3 gap-4 pb-4 border-b border-white/12">
                <div>
                  <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'Feels Like', 'અનુભવ', 'महसूस')}</span>
                  </dt>
                  <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                    {formatTemp(
                      clampedIdx === 0
                        ? heroZoneSnap.apparentTemperature
                        : activeSnap.current.apparentTemperature,
                      unit,
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'Humidity', 'ભેજ', 'नमी')}</span>
                  </dt>
                  <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                    {Math.round(activeSnap.current.humidity)}%
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'Wind', 'પવન', 'हवा')}</span>
                  </dt>
                  <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                    {Math.round(
                      clampedIdx === 0
                        ? heroZoneSnap.windSpeed
                        : focusedDay?.windSpeedMax ?? heroZoneSnap.windSpeed,
                    )}{' '}
                    km/h <span className="text-xs font-normal text-white/75">{formatWindDirection(activeSnap.current.windDirection, lang)}</span>
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed">
                  {buildWeatherAdvisory(activeSnap, lang)}
                </p>

                {isKutchTrip && (
                  <WhiteRannMoonBadge
                    lang={lang}
                    illuminationPct={whiteRannDay4Moon.illuminationPct}
                    isWaxing={whiteRannDay4Moon.isWaxing}
                    moonPhaseLabel={whiteRannDay4Moon.moonPhaseLabel}
                    particlesEnabled={particlesEnabled}
                    prefersReducedMotion={prefersReducedMotion}
                    onOpenCelestial={() => {
                      onSelectStop('dhordo');
                      setCelestialFocusRequest({
                        dayNumber: 4,
                        viewpointId: 'dhordo',
                        dateMode: 'trip',
                        nonce: Date.now(),
                      });
                      setCockpitTab('celestial');
                    }}
                  />
                )}
              </div>
            </div>
          </motion.div>
          )}
        </AnimatePresence>

        <TemperatureWaveStrip
          lang={lang}
          unit={unit}
          daily={daily}
          clampedIdx={clampedIdx}
          atmosphere={atmosphere}
          theme={theme}
          activeStopId={activeMeta.id}
          plannedDateIso={activeMeta.plannedDateIso}
          selectedDay={selectedDay}
          heroZoneWeatherCode={heroZoneSnap.weatherCode}
          heroZoneTemp={heroZoneSnap.temperature}
          prefersReducedMotion={prefersReducedMotion}
          onSelectDayIdx={(i) => {
            if (i !== clampedIdx) {
              triggerDaySwitchTransition();
              setSelectedDayIdx(i);
            }
          }}
          WeatherGlyph={WeatherGlyph}
          formatTemp={formatTemp}
          formatDayShort={formatDayShort}
        />

        {/* QUIET SINGLE-LINE ROUTE STOP SELECTOR (Zero Box Clutter) */}
        <div className="pt-2 border-t border-white/12 flex items-center gap-4 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {stopsList.map((stop) => {
            const snap = data.stops[stop.id];
            if (!snap) return null;
            const isSelected = stop.id === activeMeta.id;
            const stopDay = snap.daily[clampedIdx] ?? snap.daily[0];
            const stopZoneSnap = resolveZoneSnapshot(snap, tzMode, zoneTime);
            const stopTemp =
              clampedIdx === 0
                ? stopZoneSnap.temperature
                : stopDay?.tempMax ?? stopZoneSnap.temperature;

            return (
              <button
                key={stop.id}
                type="button"
                data-weather-stop-btn={stop.id}
                onClick={() => {
                  if (stop.id !== activeMeta.id) {
                    onSelectStop(stop.id);
                  }
                }}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1.5 py-1.5 border-b-2 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-amber-300 text-white font-semibold'
                    : 'border-transparent text-white/60 hover:text-white/95'
                }`}
              >
                <span>{t(stop.name, lang)}</span>
                <span
                  className={`font-mono-num tabular-nums ${
                    isSelected ? 'text-amber-200' : 'text-white/45'
                  }`}
                >
                  {formatTemp(stopTemp, unit)}
                </span>
              </button>
            );
          })}
        </div>
          </>
        )}
      </div>
    </div>
  );
}
