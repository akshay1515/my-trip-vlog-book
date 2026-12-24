import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  BedDouble,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coffee,
  Compass,
  EyeOff,
  Flag,
  Fuel,
  HeartHandshake,
  HeartPulse,
  IndianRupee,
  LocateFixed,
  MessageCircle,
  Moon,
  Navigation,
  Radio,
  Repeat,
  Sparkles,
  Sunset,
  Timer,
  WifiOff,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import { assessCngRange, estimateStopEta } from '../domain/navigation/gpsTelemetry';
import type { LiveGpsState } from '../hooks/useLiveGps';
import type { InAppNavTarget } from '../types/navigation';
import type {
  CachedDayBrief,
  CngRefillState,
  CrossedStopRecord,
  DriverId,
  DriverShiftState,
  ElderComfortState,
  ExpenseCategory,
  JourneyStatus,
  Lang,
  LivePulseMode,
  LiveTripPulseState,
  PacePlannerSettings,
  ToddlerRoutineConfig,
  TripDay,
  TripMeta,
  TripStop,
  VehicleProfile,
} from '../types/trip';
import {
  formatNudgeClock,
  getElderNudgeTitle,
  getElderSenderLabel,
} from '../utils/elderComfortHelpers';
import {
  DEFAULT_PACE_SETTINGS,
  analyzeDayPaceAndSunset,
  getSignalBadgeLabel,
} from '../utils/paceAndSunsetEngine';
import {
  analyzeDayToddlerSync,
  formatMinutes12h,
  parse24hMinutes,
} from '../utils/toddlerRoutineSync';
import type { HelperTab } from './RoadTripHelpersSection';

interface LiveTripCockpitProps {
  lang: Lang;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  driverByStop: Record<string, DriverId>;
  driverShift: DriverShiftState;
  activeVehicle: VehicleProfile;
  cngRefill?: CngRefillState;
  toddlerRoutine: ToddlerRoutineConfig;
  journeyStatus: JourneyStatus;
  liveGps: LiveGpsState;
  onToggleLiveGps: () => void;
  onToggleStopCrossed: (stopId: string) => void;
  onToggleDriver: (stopId: string) => void;
  onStartDriverShift: (driver?: DriverId) => void;
  onSwapAndLogDriverShift: (options?: { stopLabel?: string; note?: string }) => void;
  onLogDriverBreakReset: (note?: string) => void;
  onMarkCngRefilled: (stationName?: string) => void;
  onStartJourney: () => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
  onQuickAddMedia: (dayNumber: number, stopId: string) => void;
  onOpenHelperTab: (tab: HelperTab) => void;
  onOpenCompanion: () => void;
  onOpenCheckIn: () => void;
  onJumpToStop: (dayNumber: number, stopId: string) => void;
  totalExpenseSpend: number;
  todayExpenseSpend: number;
  onOpenQuickExpense: (defaultCategory?: ExpenseCategory) => void;
  onOpenExpenseLedger: () => void;
  liveStatus?: LiveTripPulseState;
  onUpdateLivePulse: (
    mode: LivePulseMode,
    options?: { dayNumber?: number; stopId?: string; stopTitle?: string },
  ) => void;
  elderComfort?: ElderComfortState;
  onOpenElderComfortPanel?: () => void;
  paceSettings?: PacePlannerSettings;
  cachedDayBriefs?: Record<number, CachedDayBrief>;
  onOpenPacePlanner?: (dayNumber: number) => void;
  onOpenMedicalEmergency?: () => void;
  onSkipStop?: (stopId: string) => void;
  onOpenEndTripEarly?: () => void;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
}

export function LiveTripCockpit({
  lang,
  tripDays,
  selectedDay,
  onSelectDay,
  crossedStops,
  driverByStop,
  driverShift,
  activeVehicle,
  cngRefill,
  toddlerRoutine,
  journeyStatus,
  liveGps,
  onToggleLiveGps,
  onToggleStopCrossed,
  onToggleDriver,
  onStartDriverShift,
  onSwapAndLogDriverShift,
  onLogDriverBreakReset,
  onMarkCngRefilled,
  onStartJourney,
  onNavigateInApp,
  onQuickAddMedia,
  onOpenHelperTab,
  onOpenCompanion,
  onOpenCheckIn,
  onJumpToStop,
  totalExpenseSpend,
  todayExpenseSpend,
  onOpenQuickExpense,
  onOpenExpenseLedger,
  liveStatus,
  onUpdateLivePulse,
  elderComfort,
  onOpenElderComfortPanel,
  paceSettings,
  cachedDayBriefs,
  onOpenPacePlanner,
  onOpenMedicalEmergency,
  onSkipStop,
  onOpenEndTripEarly,
  tripMeta,
  isKutchTrip = true,
}: LiveTripCockpitProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const activeDay = useMemo(
    () => tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0],
    [tripDays, selectedDay],
  );

  const overallStats = useMemo(() => {
    let total = 0;
    let crossed = 0;
    for (const day of tripDays) {
      total += day.stops.length;
      for (const stop of day.stops) {
        if (crossedStops[stop.id]) crossed += 1;
      }
    }
    return {
      total,
      crossed,
      pct: total > 0 ? Math.round((crossed / total) * 100) : 0,
    };
  }, [tripDays, crossedStops]);

  const { nextStop, nextStopIndex, dayCrossedCount } = useMemo(() => {
    const stops = activeDay.stops;
    const crossedCount = stops.filter((s) => Boolean(crossedStops[s.id])).length;
    const idx = stops.findIndex((s) => !crossedStops[s.id]);
    const target: TripStop | null =
      idx >= 0 ? stops[idx] : stops.length > 0 ? stops[stops.length - 1] : null;
    return {
      nextStop: target,
      nextStopIndex: idx >= 0 ? idx : Math.max(0, stops.length - 1),
      dayCrossedCount: crossedCount,
    };
  }, [activeDay, crossedStops]);

  const isNextAlreadyCrossed = nextStop ? Boolean(crossedStops[nextStop.id]) : false;

  const stopEta = useMemo(() => {
    if (!nextStop || !liveGps.coords) return null;
    return estimateStopEta(
      liveGps.coords,
      nextStop,
      liveGps.speedMetersPerSec,
      activeDay.cngStatus,
    );
  }, [nextStop, liveGps.coords, liveGps.speedMetersPerSec, activeDay.cngStatus]);

  const cngAssessment = useMemo(
    () =>
      assessCngRange({
        vehicle: activeVehicle,
        cngRefill,
        tripDays,
        crossedStops,
        currentOrigin: liveGps.coords,
        gpsSpeedMetersPerSec: liveGps.speedMetersPerSec,
        activeStop: nextStop,
      }),
    [
      activeVehicle,
      cngRefill,
      tripDays,
      crossedStops,
      liveGps.coords,
      liveGps.speedMetersPerSec,
      nextStop,
    ],
  );

  const activeDriver: DriverId = driverShift.shiftStartedAt
    ? driverShift.activeDriver
    : nextStop
      ? driverByStop[nextStop.id] ?? nextStop.defaultDriver ?? 'me'
      : 'me';

  const shiftElapsedMin = driverShift.shiftStartedAt
    ? Math.max(0, Math.round((nowMs - new Date(driverShift.shiftStartedAt).getTime()) / 60000))
    : null;
  const fatigueThresholdMin = activeDriver === 'fil' ? 75 : 120;
  const isFatigueDue = shiftElapsedMin !== null && shiftElapsedMin >= fatigueThresholdMin;

  const nextToddlerSlot = useMemo(() => {
    const slots = [
      { label: tr(lang, 'Morning Milk', 'સવારનું દૂધ', 'सुबह का दूध'), time: toddlerRoutine.morningMilkTime },
      { label: tr(lang, 'Early Lunch', 'બપોરનું ભોજન', 'दोपहर का भोजन'), time: toddlerRoutine.lunchTime },
      { label: tr(lang, 'Car Nap', 'કારમાં ઊંઘ', 'कार झपकी'), time: toddlerRoutine.napStartTime },
      { label: tr(lang, 'Evening Snack', 'સાંજનો નાસ્તો', 'शाम का नाश्ता'), time: toddlerRoutine.eveningSnackTime },
      { label: tr(lang, 'Dinner', 'રાત્રિ ભોજન', 'रात का खाना'), time: toddlerRoutine.dinnerTime },
    ];
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const upcoming =
      slots.find((slot) => parse24hMinutes(slot.time) >= nowMinutes) ?? slots[0];
    return {
      ...upcoming,
      formatted: formatMinutes12h(parse24hMinutes(upcoming.time)),
    };
  }, [lang, toddlerRoutine]);

  const routineSync = useMemo(
    () => analyzeDayToddlerSync(activeDay, toddlerRoutine, lang),
    [activeDay, toddlerRoutine, lang],
  );
  const primaryNapConflict = toddlerRoutine.enabled ? routineSync.conflicts[0] ?? null : null;

  const paceAnalysis = useMemo(
    () =>
      analyzeDayPaceAndSunset(activeDay, crossedStops, paceSettings ?? DEFAULT_PACE_SETTINGS, {
        isKutchTrip,
        tripStartDate: tripMeta?.startDate,
      }),
    [activeDay, crossedStops, paceSettings, isKutchTrip, tripMeta?.startDate],
  );
  const activeDayBrief = cachedDayBriefs?.[activeDay.dayNumber];

  return (
    <section
      id="cockpit"
      aria-label={tr(lang, 'Live Road-Trip Cockpit', 'લાઇવ રોડ-ટ્રિપ કોકપિટ', 'लाइव रोड-ट्रिप कॉकपिट')}
      className="pt-5 pb-6 lg:pt-7 lg:pb-8 bg-[#FAF8F4] dark:bg-[#12100E]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        {/* Horizontal Day Selector + Live GPS + Overall Progress */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {tripDays.map((day) => {
              const done = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
              const isSelected = day.dayNumber === activeDay.dayNumber;
              return (
                <button
                  key={day.dayNumber}
                  type="button"
                  onClick={() => onSelectDay(day.dayNumber)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                    isSelected
                      ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] dark:border-[#2A4D7D] text-[#FAF8F4]'
                      : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24] text-[#3F3A34] dark:text-[#D5CCC0] hover:border-[#1D3557]/40'
                  }`}
                >
                  <span className="font-mono-num text-xs font-semibold">D{day.dayNumber}</span>
                  <span
                    className={`font-mono-num text-[11px] tabular-nums ${
                      isSelected ? 'text-[#F4B972]' : 'text-[#847A6D] dark:text-[#9A9083]'
                    }`}
                  >
                    {done}/{day.stops.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 text-xs">
            <span className="font-mono-num tabular-nums text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                `${overallStats.crossed}/${overallStats.total} stops (${overallStats.pct}%)`,
                `${overallStats.crossed}/${overallStats.total} સ્થળો (${overallStats.pct}%)`,
                `${overallStats.crossed}/${overallStats.total} पड़ाव (${overallStats.pct}%)`,
              )}
            </span>

            <button
              type="button"
              onClick={onToggleLiveGps}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                liveGps.isTracking
                  ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#9EC5B2] dark:border-[#2F5A46] text-[#2E634D] dark:text-[#8CD4B5]'
                  : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24] text-[#1D3557] dark:text-[#88B4EB]'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>
                {liveGps.isTracking
                  ? tr(lang, 'GPS Live', 'GPS ચાલુ', 'GPS लाइव')
                  : tr(lang, 'Enable GPS ETA', 'GPS ETA ચાલુ કરો', 'GPS ETA चालू करें')}
              </span>
            </button>

            {!journeyStatus.isStarted && (
              <button
                type="button"
                onClick={onStartJourney}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#234E3C] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Start Trip', 'પ્રવાસ શરૂ', 'यात्रा शुरू')}</span>
              </button>
            )}

            {onOpenEndTripEarly && (
              <button
                type="button"
                onClick={onOpenEndTripEarly}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8B7A9] dark:border-[#5B2E26] bg-[#FDF3EF] dark:bg-[#2B1713] text-[#A23620] dark:text-[#F39B87] text-xs font-semibold hover:bg-[#F9E4DC] dark:hover:bg-[#381E19] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>
                  {journeyStatus.isFinished
                    ? tr(lang, 'Trim Unvisited', 'બાકી સ્થળો હટાવો', 'शेष स्थान हटाएँ')
                    : tr(lang, 'End Trip Early', 'પ્રવાસ વહેલો પૂર્ણ', 'यात्रा जल्दी समाप्त')}
                </span>
              </button>
            )}
          </div>
        </div>

        {liveGps.error && (
          <div className="rounded-xl border border-[#ECD5AC] dark:border-[#4D3B1D] bg-[#FDF5E7] dark:bg-[#2B2112] px-3.5 py-2 text-xs text-[#7D470C] dark:text-[#F4C983]">
            {liveGps.error}
          </div>
        )}

        {/* CNG Low-Range Safety Banner */}
        {(cngAssessment.alertLevel === 'critical' || cngAssessment.alertLevel === 'low') && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
              cngAssessment.alertLevel === 'critical'
                ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]'
                : 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#4D3B1D] text-[#7D470C] dark:text-[#F4C983]'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {cngAssessment.alertLevel === 'critical'
                  ? tr(
                      lang,
                      `Low CNG Alert: ~${cngAssessment.estimatedRemainingKm} km left. Nearest station ${cngAssessment.nearestStation ? `${t(cngAssessment.nearestStation.station.name, lang)} (${cngAssessment.nearestStation.distanceKm} km)` : 'is ahead'} — refuel or run Petrol backup.`,
                      `ઓછી CNG ચેતવણી: આશરે ${cngAssessment.estimatedRemainingKm} કિ.મી. બાકી. નજીકનું સ્ટેશન ${cngAssessment.nearestStation ? `${t(cngAssessment.nearestStation.station.name, lang)} (${cngAssessment.nearestStation.distanceKm} કિ.મી.)` : 'આગળ છે'}.`,
                      `कम CNG चेतावनी: लगभग ${cngAssessment.estimatedRemainingKm} किमी शेष। निकटतम स्टेशन ${cngAssessment.nearestStation ? `${t(cngAssessment.nearestStation.station.name, lang)} (${cngAssessment.nearestStation.distanceKm} किमी)` : 'आगे है'}।`,
                    )
                  : tr(
                      lang,
                      `CNG Advisory: ~${cngAssessment.estimatedRemainingKm} km left (${cngAssessment.pctRemaining}%). Top up soon${cngAssessment.nearestStation ? ` at ${t(cngAssessment.nearestStation.station.name, lang)} (${cngAssessment.nearestStation.distanceKm} km)` : ''}.`,
                      `CNG સૂચના: આશરે ${cngAssessment.estimatedRemainingKm} કિ.મી. બાકી (${cngAssessment.pctRemaining}%). વહેલું ભરાવી લો.`,
                      `CNG सलाह: लगभग ${cngAssessment.estimatedRemainingKm} किमी शेष (${cngAssessment.pctRemaining}%)। जल्दी टॉप-अप कराएँ।`,
                    )}
              </span>
            </div>

            {cngAssessment.nearestStation && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onMarkCngRefilled(t(cngAssessment.nearestStation!.station.name, lang))
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-current/25 text-xs font-semibold hover:bg-black/5 cursor-pointer whitespace-nowrap"
                >
                  {tr(lang, 'Filled Tank ✓', 'ટેન્ક ફુલ ✓', 'टैंक फुल ✓')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateInApp({
                      mode: 'point',
                      destinationQuery: cngAssessment.nearestStation!.station.mapsQuery,
                      destinationLabel: t(cngAssessment.nearestStation!.station.name, lang),
                      preferGpsOrigin: true,
                      nonce: Date.now(),
                    })
                  }
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] text-white text-xs font-semibold hover:bg-[#162944] cursor-pointer whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Route to CNG', 'CNG રૂટ', 'CNG रूट')}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Driver Fatigue Prompt Banner */}
        {isFatigueDue && (
          <div
            role="status"
            className="rounded-2xl bg-[#FDF3EF] dark:bg-[#2E1814] border border-[#E8B7A9] dark:border-[#532B24] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#8F2F1B] dark:text-[#F39B87]"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {tr(
                  lang,
                  `Fatigue Break Prompt: ${activeDriver === 'me' ? 'Son-in-law' : 'Papa'} has been driving for ${shiftElapsedMin} min. Take a chai break or swap wheels.`,
                  `આરામ સૂચના: ${activeDriver === 'me' ? 'જમાઈ' : 'પપ્પા'} ${shiftElapsedMin} મિનિટથી ડ્રાઇવ કરી રહ્યા છે — ચાનો બ્રેક લો અથવા ડ્રાઇવર બદલો.`,
                  `आराम चेतावनी: ${activeDriver === 'me' ? 'दामाद' : 'पापाजी'} ${shiftElapsedMin} मिनट से ड्राइव कर रहे हैं — चाय ब्रेक लें या ड्राइवर बदलें।`,
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onLogDriverBreakReset()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-current/25 text-xs font-semibold hover:bg-black/5 cursor-pointer whitespace-nowrap"
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Chai Break', 'ચા બ્રેક', 'चाय ब्रेक')}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSwapAndLogDriverShift({
                    stopLabel: nextStop ? t(nextStop.title, lang) : undefined,
                  })
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] text-white text-xs font-semibold hover:bg-[#A63821] cursor-pointer whitespace-nowrap"
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Swap & Log', 'બદલો અને નોંધો', 'बदलें व दर्ज करें')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Kid Nap-Window & Bumpy-Road Conflict Alert */}
        {primaryNapConflict && (
          <div
            role="status"
            className="rounded-2xl bg-[#FDF5E7] dark:bg-[#2B2112] border border-[#ECD5AC] dark:border-[#4D3B1D] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#7D470C] dark:text-[#F4C983]"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <Moon className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#C97D20] dark:text-[#F4B972]" />
              <span>
                <strong>
                  {tr(lang, 'Kid Nap & Road Alert', 'બાળકની ઊંઘ અને રસ્તાની ચેતવણી', 'झपकी और रास्ता अलर्ट')}{' '}
                  ({t(primaryNapConflict.surfaceLabel, lang)}):
                </strong>{' '}
                {t(primaryNapConflict.advice, lang)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onJumpToStop(activeDay.dayNumber, primaryNapConflict.stopId)}
              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-current/25 text-xs font-semibold hover:bg-black/5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <span>{tr(lang, 'Inspect Leg →', 'સ્થળ જુઓ →', 'पड़ाव देखें →')}</span>
            </button>
          </div>
        )}

        {/* Active Two-Way Elder Comfort Request Banner */}
        {elderComfort?.currentNudge?.status === 'active' && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
              elderComfort.currentNudge.kind === 'washroom'
                ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]'
                : 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#4D3B1D] text-[#7D470C] dark:text-[#F4C983]'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <HeartHandshake className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong>
                  {getElderSenderLabel(
                    elderComfort.currentNudge.senderRole,
                    elderComfort.currentNudge.senderLabel,
                    lang,
                  )}
                  :
                </strong>{' '}
                {getElderNudgeTitle(elderComfort.currentNudge.kind, lang)}
                {elderComfort.currentNudge.note ? ` — “${elderComfort.currentNudge.note}”` : ''}
                <span className="ml-1.5 font-mono-num text-[11px] opacity-80">
                  ({formatNudgeClock(elderComfort.currentNudge.createdAt)})
                </span>
              </span>
            </div>
            {onOpenElderComfortPanel && (
              <button
                type="button"
                onClick={onOpenElderComfortPanel}
                className="min-h-[38px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#1D3557] text-white text-xs font-semibold hover:bg-[#162944] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <span>{tr(lang, 'Reply to Elders →', 'વડીલોને જવાબ આપો →', 'बड़ों को जवाब दें →')}</span>
              </button>
            )}
          </div>
        )}

        {/* Sunset Catcher Pace Alert Banner */}
        {(paceAnalysis.risk === 'at_risk' || paceAnalysis.risk === 'tight') && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
              paceAnalysis.risk === 'at_risk'
                ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]'
                : 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#4D3B1D] text-[#7D470C] dark:text-[#F4C983]'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <Sunset className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong>
                  {tr(lang, 'Sunset Catcher', 'સૂર્યાસ્ત સમય', 'सूर्यास्त अलर्ट')} (
                  {paceAnalysis.sunsetTimeStr}):
                </strong>{' '}
                {t(paceAnalysis.recommendation, lang)}
              </span>
            </div>
            {onOpenPacePlanner && (
              <button
                type="button"
                onClick={() => onOpenPacePlanner(activeDay.dayNumber)}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-current/25 text-xs font-semibold hover:bg-black/5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <span>{tr(lang, 'Adjust Pace & Cache →', 'સમય અને ઓફલાઇન →', 'गति व ऑफ़लाइन →')}</span>
              </button>
            )}
          </div>
        )}

        {/* Cockpit Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Primary Card: Next Active Stop + Live GPS ETA */}
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1B1815] border border-[#DFD2BA] dark:border-[#352F28] p-4 sm:p-6 flex flex-col justify-between gap-4 shadow-[0_6px_20px_rgba(29,26,23,0.04)] dark:shadow-none">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#C4452B] dark:text-[#F07C62] inline-flex items-center gap-2">
                  <span
                    data-testid="active-stop-icon"
                    data-gps-tracking={liveGps.isTracking ? 'true' : 'false'}
                    className={`relative inline-flex items-center justify-center w-5 h-5 rounded-full shrink-0 transition-colors ${
                      liveGps.isTracking ? 'bg-[#C4452B]/12 dark:bg-[#F07C62]/15' : ''
                    }`}
                  >
                    {liveGps.isTracking && (
                      <>
                        <span
                          aria-hidden="true"
                          className="gps-radar-ping pointer-events-none absolute inset-0 rounded-full border border-[#C4452B]/60 dark:border-[#F07C62]/60 bg-[#C4452B]/20 dark:bg-[#F07C62]/20"
                        />
                        <span
                          aria-hidden="true"
                          className="gps-radar-ping-delayed pointer-events-none absolute inset-0 rounded-full border border-[#C4452B]/45 dark:border-[#F07C62]/45"
                        />
                      </>
                    )}
                    <Compass className="relative z-10 w-3.5 h-3.5" />
                  </span>
                  <span>
                    {isNextAlreadyCrossed
                      ? tr(
                          lang,
                          `Day ${activeDay.dayNumber} Completed (${dayCrossedCount}/${activeDay.stops.length})`,
                          `દિવસ ${activeDay.dayNumber} પૂર્ણ (${dayCrossedCount}/${activeDay.stops.length})`,
                          `दिन ${activeDay.dayNumber} पूर्ण (${dayCrossedCount}/${activeDay.stops.length})`,
                        )
                      : tr(
                          lang,
                          `Up Next · Day ${activeDay.dayNumber} · Stop ${nextStopIndex + 1} of ${activeDay.stops.length}`,
                          `આગળનું સ્થળ · દિવસ ${activeDay.dayNumber} · ${nextStopIndex + 1}/${activeDay.stops.length}`,
                          `अगला पड़ाव · दिन ${activeDay.dayNumber} · ${nextStopIndex + 1}/${activeDay.stops.length}`,
                        )}
                  </span>
                </span>

                {nextStop && (
                  <button
                    type="button"
                    onClick={() => onJumpToStop(activeDay.dayNumber, nextStop.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                  >
                    <span>{tr(lang, 'Full stop note', 'વિગત જુઓ', 'पूरा विवरण')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {nextStop ? (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                      {nextStop.time}
                    </span>
                    {(stopEta || liveGps.isTracking || nextStop.distanceFromPrevKm > 0) && (
                      <span
                        data-testid="next-stop-distance-badge"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border font-mono-num text-xs transition-all duration-300 ${
                          liveGps.isTracking
                            ? 'gps-distance-pulse bg-[#EEF5F1] dark:bg-[#162921] border-[#9EC5B2] dark:border-[#2F5A46] text-[#2E634D] dark:text-[#8CD4B5] font-semibold'
                            : stopEta
                              ? 'bg-[#F5F2EB] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#352F28] text-[#2E634D] dark:text-[#6EC29E] font-semibold'
                              : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#352F28] text-[#665E54] dark:text-[#A89E90]'
                        }`}
                      >
                        {liveGps.isTracking && (
                          <span className="relative inline-flex w-2 h-2 shrink-0" aria-hidden="true">
                            <span className="gps-beacon-ring absolute inset-0 rounded-full bg-[#2E634D] dark:bg-[#6EC29E]" />
                            <span className="relative inline-flex w-2 h-2 rounded-full bg-[#2E634D] dark:bg-[#6EC29E]" />
                          </span>
                        )}
                        <span>
                          {stopEta
                            ? `${stopEta.distanceKm} km · GPS ETA ${stopEta.etaMinutes} min @ ${stopEta.speedKmh} km/h`
                            : liveGps.isTracking
                              ? nextStop.distanceFromPrevKm > 0
                                ? `+${nextStop.distanceFromPrevKm} km · ${tr(lang, 'GPS Live', 'GPS ચાલુ', 'GPS लाइव')}`
                                : tr(lang, 'Locating GPS…', 'GPS શોધી રહ્યું છે…', 'GPS खोज रहा है…')
                              : `+${nextStop.distanceFromPrevKm} km`}
                        </span>
                      </span>
                    )}
                    <span className="text-xs text-[#847A6D] dark:text-[#9A9083]">
                      · {t(nextStop.durationLabel, lang)}
                    </span>
                  </div>

                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                    {t(nextStop.title, lang)}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] line-clamp-2">
                    {t(nextStop.toddlerTip, lang)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(lang, 'No stops configured for this day.', 'આ દિવસ માટે કોઈ સ્થળ નથી.', 'इस दिन के लिए कोई पड़ाव नहीं है।')}
                </p>
              )}

              {activeDay.cngStatus !== 'reliable' && (
                <div className="rounded-xl border border-[#ECD5AC] dark:border-[#4D3B1D] bg-[#FDF5E7] dark:bg-[#2B2112] px-3.5 py-2.5 text-xs text-[#7D470C] dark:text-[#F4C983] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-snug">{t(activeDay.cngBannerText, lang)}</span>
                </div>
              )}

              {/* Compact Sunset Target + Zero-Network Brief Status Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium ${
                      paceAnalysis.risk === 'at_risk'
                        ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]'
                        : paceAnalysis.risk === 'tight'
                          ? 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#4D3B1D] text-[#7D470C] dark:text-[#F4C983]'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#352F28] text-[#5E564C] dark:text-[#C8BEB0]'
                    }`}
                  >
                    <Sunset className="w-3.5 h-3.5 shrink-0 text-[#C4452B] dark:text-[#F07C62]" />
                    <span className="font-mono-num">
                      {tr(lang, 'Sunset', 'સૂર્યાસ્ત', 'सूर्यास्त')} {paceAnalysis.sunsetTimeStr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {paceAnalysis.risk === 'at_risk'
                        ? tr(lang, 'At Risk', 'જોખમ', 'जोखिम')
                        : paceAnalysis.risk === 'tight'
                          ? tr(lang, 'Tight', 'ઓછો સમય', 'कम अंतर')
                          : tr(lang, 'On Pace', 'સમયસર', 'समय पर')}
                    </span>
                  </span>

                  {(paceAnalysis.signalProfile.risk !== 'good' || activeDayBrief) && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium ${
                        activeDayBrief
                          ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#9EC5B2] dark:border-[#2F5A46] text-[#204938] dark:text-[#8CD4B5]'
                          : 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#4D3B1D] text-[#7D470C] dark:text-[#F4C983]'
                      }`}
                    >
                      <WifiOff className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {activeDayBrief
                          ? tr(lang, 'Brief Cached ✓', 'બ્રીફ સેવ ✓', 'ब्रीफ़ सेव ✓')
                          : getSignalBadgeLabel(paceAnalysis.signalProfile.risk, lang)}
                      </span>
                    </span>
                  )}
                </div>

                {onOpenPacePlanner && (
                  <button
                    type="button"
                    onClick={() => onOpenPacePlanner(activeDay.dayNumber)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                  >
                    <span>
                      {activeDayBrief
                        ? tr(lang, 'Open Offline Brief', 'ઓફલાઇન બ્રીફ ખોલો', 'ऑफ़लाइन ब्रीफ़ खोलें')
                        : tr(lang, 'Cache Day Brief →', 'ઓફલાઇન સેવ →', 'ऑफ़लाइन सेव →')}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Primary Thumb-Friendly Actions */}
            {nextStop && (
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-2 border-t border-[#EFE8DA] dark:border-[#302A24]">
                <button
                  type="button"
                  onClick={() => onToggleStopCrossed(nextStop.id)}
                  className={`min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isNextAlreadyCrossed
                      ? 'bg-[#EEF5F1] dark:bg-[#162921] border border-[#9EC5B2] dark:border-[#2F5A46] text-[#2E634D] dark:text-[#8CD4B5]'
                      : 'bg-[#2E634D] text-[#FAF8F4] hover:bg-[#234E3C]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {isNextAlreadyCrossed
                      ? tr(lang, 'All Crossed ✓', 'બધા પૂર્ણ ✓', 'सभी पूर्ण ✓')
                      : tr(lang, 'Mark Crossed', 'પૂર્ણ માર્ક કરો', 'पूर्ण चिह्नित करें')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onNavigateInApp({
                      mode: 'point',
                      dayNumber: activeDay.dayNumber,
                      destinationQuery: nextStop.mapsQuery,
                      destinationLabel: t(nextStop.title, lang),
                      originQuery:
                        nextStopIndex > 0 ? activeDay.stops[nextStopIndex - 1].mapsQuery : undefined,
                      originLabel:
                        nextStopIndex > 0
                          ? t(activeDay.stops[nextStopIndex - 1].title, lang)
                          : undefined,
                      preferGpsOrigin: nextStopIndex === 0 || Boolean(liveGps.coords),
                      stopId: nextStop.id,
                      nonce: Date.now(),
                    })
                  }
                  className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4 shrink-0" />
                  <span>{tr(lang, 'Navigate', 'નેવિગેટ કરો', 'नेविगेट करें')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onQuickAddMedia(activeDay.dayNumber, nextStop.id)}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D1A17] dark:text-[#F4EFE6] text-xs font-semibold hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
                  <span>{tr(lang, 'Photo', 'ફોટો', 'फ़ोटो')}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCompanion}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E5C9C0] dark:border-[#532B24] bg-[#FDF5F2] dark:bg-[#2B1A16] text-[#C4452B] dark:text-[#F07C62] text-xs font-semibold hover:bg-[#F9EAE4] dark:hover:bg-[#38211C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{tr(lang, 'AI Guide', 'AI ગાઇડ', 'AI गाइड')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenQuickExpense('cng')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D4C7AE] dark:border-[#3D352B] bg-[#F7F1E5] dark:bg-[#26211B] text-[#7D470C] dark:text-[#F4B972] text-xs font-semibold hover:bg-[#EFE5D2] dark:hover:bg-[#312A22] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <IndianRupee className="w-4 h-4 shrink-0" />
                  <span>{tr(lang, '+ Expense', '+ ખર્ચ નોંધો', '+ खर्च जोड़ें')}</span>
                </button>

                {onSkipStop && !isNextAlreadyCrossed && (
                  <button
                    type="button"
                    onClick={() => onSkipStop(nextStop.id)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] text-xs font-semibold hover:border-[#C4452B]/45 hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <EyeOff className="w-4 h-4 shrink-0" />
                    <span>{tr(lang, 'Skip / Remove', 'સ્થળ હટાવો', 'स्थान हटाएँ')}</span>
                  </button>
                )}

                {onOpenMedicalEmergency && (
                  <button
                    type="button"
                    onClick={onOpenMedicalEmergency}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E8B7A9] dark:border-[#5B2E26] bg-[#FDF3EF] dark:bg-[#2B1713] text-[#A23620] dark:text-[#F39B87] text-xs font-semibold hover:bg-[#F9E4DC] dark:hover:bg-[#381E19] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <HeartPulse className="w-4 h-4 shrink-0" />
                    <span>{tr(lang, 'Medical SOS', 'મેડિકલ SOS', 'मेडिकल SOS')}</span>
                  </button>
                )}
              </div>
            )}

            {/* Live Family Pulse Bar (Synced to Elders View) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE8DA] dark:border-[#302A24] text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                <Radio className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Family & Elders Pulse:', 'પરિવાર લાઇવ સ્થિતિ:', 'परिवार लाइव स्थिति:')}</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      mode: 'cruising' as LivePulseMode,
                      label: tr(lang, 'Cruising', 'ડ્રાઇવ ચાલુ', 'यात्रा जारी'),
                    },
                    {
                      mode: 'break' as LivePulseMode,
                      label: tr(lang, 'Chai / Rest', 'ચા-બ્રેક', 'चाय-ब्रेक'),
                    },
                    {
                      mode: 'darshan' as LivePulseMode,
                      label: tr(lang, 'Darshan', 'દર્શન', 'दर्शन'),
                    },
                    {
                      mode: 'settled' as LivePulseMode,
                      label: tr(lang, 'At Hotel', 'હોટેલમાં', 'होटल में'),
                    },
                  ] as const
                ).map((item) => {
                  const active = liveStatus?.mode === item.mode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() =>
                        onUpdateLivePulse(item.mode, {
                          dayNumber: activeDay.dayNumber,
                          stopId: nextStop?.id,
                          stopTitle: nextStop ? t(nextStop.title, lang) : undefined,
                        })
                      }
                      className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#2E634D] dark:bg-[#2E634D] border-[#2E634D] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#DFD2BA] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:border-[#2E634D]/50 hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {item.mode === 'settled' && <BedDouble className="w-3 h-3" />}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Live Spend Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE8DA] dark:border-[#302A24] text-xs">
              <div className="flex flex-wrap items-center gap-2 text-[#5E564C] dark:text-[#B5AA9B]">
                <span className="font-mono-num tabular-nums font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(
                    lang,
                    `Spent ₹${totalExpenseSpend.toLocaleString('en-IN')}`,
                    `કુલ ખર્ચ ₹${totalExpenseSpend.toLocaleString('en-IN')}`,
                    `कुल खर्च ₹${totalExpenseSpend.toLocaleString('en-IN')}`,
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num tabular-nums">
                  {tr(
                    lang,
                    `Day ${activeDay.dayNumber}: ₹${todayExpenseSpend.toLocaleString('en-IN')}`,
                    `દિવસ ${activeDay.dayNumber}: ₹${todayExpenseSpend.toLocaleString('en-IN')}`,
                    `दिन ${activeDay.dayNumber}: ₹${todayExpenseSpend.toLocaleString('en-IN')}`,
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenExpenseLedger}
                className="font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer whitespace-nowrap"
              >
                {tr(lang, 'Expense Ledger →', 'ખર્ચ હિસાબ →', 'खर्च बही →')}
              </button>
            </div>
          </div>

          {/* Secondary Operational Tiles */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {/* Driver Shift & Swap Tile */}
            <div className="min-h-[110px] rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
                <span>{tr(lang, 'Driver Shift', 'ડ્રાઇવર શિફ્ટ', 'ड्राइवर शिफ़्ट')}</span>
                <Repeat className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB]" />
              </div>
              <div>
                <p className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                  {activeDriver === 'me'
                    ? tr(lang, 'Son-in-law', 'જમાઈ', 'दामाद')
                    : tr(lang, 'Papa (FIL)', 'પપ્પા', 'पापाजी')}
                  {shiftElapsedMin !== null && (
                    <span className="ml-1.5 font-mono-num text-xs font-medium text-[#1D3557] dark:text-[#88B4EB]">
                      {shiftElapsedMin}m
                    </span>
                  )}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                  {shiftElapsedMin === null ? (
                    <button
                      type="button"
                      onClick={() => onStartDriverShift(activeDriver)}
                      className="font-semibold text-[#2E634D] dark:text-[#6EC29E] hover:underline cursor-pointer"
                    >
                      {tr(lang, 'Start Clock', 'ઘડિયાળ શરૂ કરો', 'शिफ़्ट शुरू')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onSwapAndLogDriverShift({
                          stopLabel: nextStop ? t(nextStop.title, lang) : undefined,
                        })
                      }
                      className="font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                    >
                      {tr(lang, 'Swap & Log', 'બદલો + નોંધો', 'बदलें + दर्ज')}
                    </button>
                  )}
                  <span className="text-[#D8CDB9]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (nextStop) onToggleDriver(nextStop.id);
                      onOpenHelperTab('drivers');
                    }}
                    className="text-[#665E54] dark:text-[#A89E90] hover:underline cursor-pointer"
                  >
                    {tr(lang, 'Logs', 'હિસાબ', 'लॉग्स')}
                  </button>
                </div>
              </div>
            </div>

            {/* Toddler Routine Tile */}
            <button
              type="button"
              onClick={() => onOpenHelperTab('toddler')}
              className="min-h-[110px] rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-4 text-left flex flex-col justify-between hover:border-[#C97D20]/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
                <span>{tr(lang, 'Toddler Watch', 'બેબી રૂટિન', 'बेबी रूटीन')}</span>
                <Baby className="w-3.5 h-3.5 text-[#C97D20] dark:text-[#F4B972]" />
              </div>
              <div>
                <p className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight truncate">
                  {nextToddlerSlot.label}
                </p>
                <p className="mt-1 font-mono-num text-[11px] font-medium text-[#C97D20] dark:text-[#F4B972]">
                  {nextToddlerSlot.formatted} · {tr(lang, 'Break Timer →', 'બ્રેક ટાઇમર →', 'ब्रेक टाइमर →')}
                </p>
              </div>
            </button>

            {/* CNG Range & Nearest Pump Tile */}
            <div className="min-h-[104px] rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-4 flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
                <span>{tr(lang, 'CNG Gauge', 'CNG રેન્જ', 'CNG रेंज')}</span>
                <Fuel
                  className={`w-3.5 h-3.5 ${
                    cngAssessment.alertLevel === 'critical'
                      ? 'text-[#C4452B]'
                      : cngAssessment.alertLevel === 'low'
                        ? 'text-[#C97D20]'
                        : 'text-[#2E634D] dark:text-[#6EC29E]'
                  }`}
                />
              </div>
              <div>
                <p className="font-mono-num text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {cngAssessment.alertLevel === 'non_cng'
                    ? activeVehicle.name
                    : `~${cngAssessment.estimatedRemainingKm} / ${cngAssessment.fullTankRangeKm} km`}
                </p>
                <div className="mt-1 flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onOpenHelperTab('cng')}
                    className="font-medium text-[#2E634D] dark:text-[#6EC29E] hover:underline cursor-pointer"
                  >
                    {cngAssessment.nearestStation
                      ? `${cngAssessment.nearestStation.distanceKm} km pump`
                      : tr(lang, 'Stations →', 'સ્ટેશન →', 'स्टेशन →')}
                  </button>
                  {cngAssessment.alertLevel !== 'non_cng' && (
                    <>
                      <span className="text-[#D8CDB9]" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onMarkCngRefilled()}
                        className="font-medium text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                      >
                        {tr(lang, 'Refill', 'ફુલ કર્યું', 'रीफिल')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Family WhatsApp Check-In */}
            <button
              type="button"
              onClick={onOpenCheckIn}
              className="min-h-[104px] rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-4 text-left flex flex-col justify-between hover:border-[#2E634D]/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
                <span>{tr(lang, 'Family Update', 'પરિવાર અપડેટ', 'परिवार अपडेट')}</span>
                <MessageCircle className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(lang, 'WhatsApp Check-In', 'WhatsApp ચેક-ઇન', 'WhatsApp चेक-इन')}
                </p>
                <p className="mt-0.5 text-[11px] text-[#2E634D] dark:text-[#6EC29E] font-medium inline-flex items-center gap-1 truncate max-w-full">
                  <Timer className="w-3 h-3 shrink-0" />
                  <span className="truncate">{t(activeDay.stayBase, lang)}</span>
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
