import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Coffee,
  Fuel,
  MapPin,
  Navigation,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  CNG_STATIONS,
  TODDLER_ACTIVITIES,
  TRIP_DAYS,
  UI_COPY,
  buildOpenStreetMapUrl,
  t,
  tr,
} from '../data/tripData';
import type {
  CngZoneStatus,
  CustomBreakCategory,
  CustomBreakPreset,
  CustomRoadTripActivity,
  DriverId,
  Lang,
  RoadTripActivityMode,
  VehicleProfile,
} from '../types/trip';
import type { InAppNavTarget } from '../types/navigation';
import { CaricatureAvatar } from './Caricatures';
import { FuelCalculatorCard } from './FuelCalculatorCard';
import type { CityPricePreset, FuelCalcResults, FuelCalcState } from '../hooks/useFuelCalculator';

export type HelperTab = 'calculator' | 'cng' | 'drivers' | 'toddler';

interface RoadTripHelpersSectionProps {
  lang: Lang;
  activeVehicle: VehicleProfile;
  driverByStop: Record<string, DriverId>;
  onToggleDriver: (stopId: string) => void;
  onResetDrivers: () => void;
  fuelState: FuelCalcState;
  fuelCalc: FuelCalcResults;
  onUpdateFuelField: <K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => void;
  onApplyCityPreset: (preset: CityPricePreset) => void;
  onResetFuelDefaults: () => void;
  onBuildFuelSummaryText: (lang: Lang) => string;
  requestedTab?: { tab: HelperTab; nonce: number } | null;
  onNavigateInApp: (target: InAppNavTarget) => void;
  customBreaks: CustomBreakPreset[];
  onAddCustomBreak: (input: {
    label: string;
    minutes: number;
    category: CustomBreakCategory;
  }) => CustomBreakPreset;
  onRemoveCustomBreak: (id: string) => void;
  customActivities: CustomRoadTripActivity[];
  onAddCustomActivity: (input: {
    mode: RoadTripActivityMode;
    title: string;
    durationMinutes: number;
    description: string;
    bestForDay: string;
  }) => CustomRoadTripActivity;
  onRemoveCustomActivity: (id: string) => void;
}

const TIMER_PRESETS_MIN = [30, 45, 60];

function parseMinutesFromDurationText(text: string): number | null {
  const match = /(\d{1,3})/.exec(text);
  if (!match) return null;
  const val = Number.parseInt(match[1], 10);
  return Number.isFinite(val) && val > 0 && val <= 240 ? val : null;
}

export function RoadTripHelpersSection({
  lang,
  activeVehicle,
  driverByStop,
  onToggleDriver,
  onResetDrivers,
  fuelState,
  fuelCalc,
  onUpdateFuelField,
  onApplyCityPreset,
  onResetFuelDefaults,
  onBuildFuelSummaryText,
  requestedTab,
  onNavigateInApp,
  customBreaks,
  onAddCustomBreak,
  onRemoveCustomBreak,
  customActivities,
  onAddCustomActivity,
  onRemoveCustomActivity,
}: RoadTripHelpersSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<HelperTab>('calculator');
  const [activityFilter, setActivityFilter] = useState<'all' | RoadTripActivityMode>('all');

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab.tab);
    }
  }, [requestedTab]);

  // Tea & Toddler Break Countdown Timer
  const [presetMinutes, setPresetMinutes] = useState(45);
  const [activeTimerId, setActiveTimerId] = useState<string>('builtin-45');
  const [activeTimerLabel, setActiveTimerLabel] = useState<string | null>(null);
  const [activeTimerCategory, setActiveTimerCategory] = useState<CustomBreakCategory>('break');
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Custom Break / Halt Timer Creator
  const [showCustomTimerForm, setShowCustomTimerForm] = useState(false);
  const [newTimerCategory, setNewTimerCategory] = useState<CustomBreakCategory>('halt');
  const [newTimerLabel, setNewTimerLabel] = useState('');
  const [newTimerMinutes, setNewTimerMinutes] = useState('20');
  const [recentlyAddedBreakId, setRecentlyAddedBreakId] = useState<string | null>(null);

  // Custom Break / Halt / Activity Creator (Playbook)
  const [showCustomActivityForm, setShowCustomActivityForm] = useState(false);
  const [newActMode, setNewActMode] = useState<RoadTripActivityMode>('halt');
  const [newActTitle, setNewActTitle] = useState('');
  const [newActMinutes, setNewActMinutes] = useState('25');
  const [newActBestDay, setNewActBestDay] = useState('Day 1');
  const [newActDesc, setNewActDesc] = useState('');
  const [newActSyncTimer, setNewActSyncTimer] = useState(true);
  const [recentlyAddedActivityId, setRecentlyAddedActivityId] = useState<string | null>(null);

  useEffect(() => {
    if (!recentlyAddedBreakId) return;
    const timeout = window.setTimeout(() => setRecentlyAddedBreakId(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [recentlyAddedBreakId]);

  useEffect(() => {
    if (!recentlyAddedActivityId) return;
    const timeout = window.setTimeout(() => setRecentlyAddedActivityId(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [recentlyAddedActivityId]);

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const timeout = window.setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0);
        setTimerRunning(false);
      } else {
        setSecondsLeft(secondsLeft - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [timerRunning, secondsLeft]);

  const loadTimer = (
    mins: number,
    options?: {
      id?: string;
      label?: string | null;
      category?: CustomBreakCategory;
      autoStart?: boolean;
    },
  ) => {
    const safeMins = Math.max(1, Math.min(240, Math.round(mins)));
    setPresetMinutes(safeMins);
    setSecondsLeft(safeMins * 60);
    setActiveTimerId(options?.id ?? `builtin-${safeMins}`);
    setActiveTimerLabel(options?.label ?? null);
    setActiveTimerCategory(options?.category ?? 'break');
    setTimerRunning(Boolean(options?.autoStart));
  };

  const selectPreset = (mins: number) => {
    loadTimer(mins, { id: `builtin-${mins}`, label: null, category: 'break', autoStart: false });
  };

  const handleSaveCustomBreak = (autoStart: boolean) => {
    const parsedMins = Number.parseInt(newTimerMinutes, 10);
    const safeMins = Number.isFinite(parsedMins) ? Math.max(1, Math.min(240, parsedMins)) : 20;
    const defaultLabel =
      newTimerCategory === 'halt'
        ? tr(lang, 'Custom Halt', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट')
        : tr(lang, 'Custom Break', 'કસ્ટમ બ્રેક', 'कस्टम ब्रेक');
    const created = onAddCustomBreak({
      label: newTimerLabel.trim() || defaultLabel,
      minutes: safeMins,
      category: newTimerCategory,
    });
    setRecentlyAddedBreakId(created.id);
    loadTimer(created.minutes, {
      id: created.id,
      label: created.label,
      category: created.category,
      autoStart,
    });
    setNewTimerLabel('');
    setNewTimerMinutes('20');
    setShowCustomTimerForm(false);
  };

  const handleSubmitCustomActivity = (e: FormEvent) => {
    e.preventDefault();
    const title = newActTitle.trim();
    if (!title) return;
    const parsedMins = Number.parseInt(newActMinutes, 10);
    const safeMins = Number.isFinite(parsedMins) ? Math.max(1, Math.min(360, parsedMins)) : 25;
    const created = onAddCustomActivity({
      mode: newActMode,
      title,
      durationMinutes: safeMins,
      description: newActDesc.trim(),
      bestForDay: newActBestDay.trim() || tr(lang, 'Any Day', 'કોઈપણ દિવસ', 'किसी भी दिन'),
    });
    setRecentlyAddedActivityId(created.id);

    if (newActSyncTimer && (newActMode === 'tea_break' || newActMode === 'halt')) {
      const preset = onAddCustomBreak({
        label: created.title,
        minutes: Math.min(240, created.durationMinutes),
        category: created.mode === 'halt' ? 'halt' : 'break',
      });
      setRecentlyAddedBreakId(preset.id);
      loadTimer(preset.minutes, {
        id: preset.id,
        label: preset.label,
        category: preset.category,
        autoStart: false,
      });
    }

    setNewActTitle('');
    setNewActMinutes('25');
    setNewActDesc('');
    setShowCustomActivityForm(false);
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Compute driving leg split between Me & FIL
  const drivingLegs = useMemo(() => {
    const legs: Array<{
      stopId: string;
      dayNumber: number;
      dateShort: { en: string; gu: string; hi?: string };
      time: string;
      title: { en: string; gu: string; hi?: string };
      km: number;
      minutes: number;
      driver: DriverId;
    }> = [];

    for (const day of TRIP_DAYS) {
      for (const stop of day.stops) {
        if (stop.defaultDriver && (stop.driveMinutes ?? 0) > 0) {
          legs.push({
            stopId: stop.id,
            dayNumber: day.dayNumber,
            dateShort: day.dateShort,
            time: stop.time,
            title: stop.title,
            km: Math.max(stop.distanceFromPrevKm, 25),
            minutes: stop.driveMinutes ?? 0,
            driver: driverByStop[stop.id] ?? stop.defaultDriver,
          });
        }
      }
    }
    return legs;
  }, [driverByStop]);

  const FIL_MAX_PCT = 25;

  const driverStats = useMemo(() => {
    let meMin = 0;
    let filMin = 0;
    let meLegs = 0;
    let filLegs = 0;

    const perDayMap = new Map<number, { dayNumber: number; meMin: number; filMin: number }>();
    for (const day of TRIP_DAYS) {
      perDayMap.set(day.dayNumber, { dayNumber: day.dayNumber, meMin: 0, filMin: 0 });
    }

    for (const leg of drivingLegs) {
      const bucket = perDayMap.get(leg.dayNumber);
      if (leg.driver === 'me') {
        meMin += leg.minutes;
        meLegs += 1;
        if (bucket) bucket.meMin += leg.minutes;
      } else {
        filMin += leg.minutes;
        filLegs += 1;
        if (bucket) bucket.filMin += leg.minutes;
      }
    }

    const totalMin = Math.max(meMin + filMin, 1);
    const filExactPct = (filMin / totalMin) * 100;
    const filPct = Math.round(filExactPct);
    const mePct = 100 - filPct;

    const perDay = Array.from(perDayMap.values()).map((d) => {
      const dayTotal = Math.max(d.meMin + d.filMin, 1);
      const dayFilExact = (d.filMin / dayTotal) * 100;
      return {
        dayNumber: d.dayNumber,
        filMin: d.filMin,
        meMin: d.meMin,
        totalMin: d.meMin + d.filMin,
        filPct: Math.round(dayFilExact),
        isOverCap: dayFilExact >= FIL_MAX_PCT,
      };
    });

    const overCapDays = perDay.filter((d) => d.isOverCap).map((d) => d.dayNumber);
    const isOverallOverCap = filExactPct >= FIL_MAX_PCT;
    const remainingFilMinBeforeCap = Math.max(0, Math.floor(totalMin * 0.25 - 0.001) - filMin);

    return {
      meMin,
      filMin,
      totalMin,
      meHours: (meMin / 60).toFixed(1),
      filHours: (filMin / 60).toFixed(1),
      mePct,
      filPct,
      filExactPct,
      meLegs,
      filLegs,
      perDay,
      overCapDays,
      isOverallOverCap,
      isAllDaysCompliant: !isOverallOverCap && overCapDays.length === 0,
      remainingFilMinBeforeCap,
    };
  }, [drivingLegs]);

  const combinedActivities = useMemo(() => {
    const customList = customActivities.map((act) => ({
      id: act.id,
      mode: act.mode,
      isCustom: true as const,
      title: act.title,
      durationLabel: `${act.durationMinutes} ${tr(lang, 'min', 'મિનિટ', 'मिनट')}`,
      durationMinutes: act.durationMinutes,
      description: act.description,
      bestForDay: act.bestForDay,
    }));

    const builtinList = TODDLER_ACTIVITIES.map((act) => {
      const durationStr = t(act.duration, lang);
      return {
        id: act.id,
        mode: act.mode as RoadTripActivityMode,
        isCustom: false as const,
        title: t(act.title, lang),
        durationLabel: durationStr,
        durationMinutes: parseMinutesFromDurationText(t(act.duration, 'en')),
        description: t(act.description, lang),
        bestForDay: t(act.bestForDay, lang),
      };
    });

    const merged = [...customList, ...builtinList];
    if (activityFilter === 'all') return merged;
    return merged.filter((a) => a.mode === activityFilter);
  }, [activityFilter, customActivities, lang]);

  const renderStatusIcon = (status: CngZoneStatus) => {
    if (status === 'reliable') return <CheckCircle2 className="w-4 h-4 text-[#2E634D] shrink-0" />;
    if (status === 'caution') return <Fuel className="w-4 h-4 text-[#C97D20] shrink-0" />;
    return <AlertTriangle className="w-4 h-4 text-[#C4452B] shrink-0" />;
  };

  return (
    <section id="helpers" className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-6">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '08. Road-Trip Command', '૦૮. રોડ-ટ્રિપ સુવિધાઓ', '08. रोड-ट्रिप कमांड')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.helpers.heading, lang)}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {t(UI_COPY.helpers.subheading, lang)}
            </p>
          </div>

          {/* Clean 4-Tab Segmented Switcher */}
          <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl border border-[#E4DBCB] dark:border-[#302A24] mb-6">
            {(
              [
                {
                  id: 'calculator',
                  icon: Calculator,
                  label: { en: 'Fuel Cost & Mileage', gu: 'ફ્યુઅલ ખર્ચ અને માઇલેજ', hi: 'ईंधन खर्च और माइलेज' },
                },
                { id: 'cng', icon: Fuel, label: UI_COPY.helpers.tabs.cng },
                { id: 'drivers', icon: Repeat, label: UI_COPY.helpers.tabs.drivers },
                { id: 'toddler', icon: Coffee, label: UI_COPY.helpers.tabs.toddler },
              ] as const
            ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(tab.label, lang)}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 0: Interactive Tata Punch iCNG Fuel Cost & Mileage Calculator */}
        {activeTab === 'calculator' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <FuelCalculatorCard
              lang={lang}
              vehicle={activeVehicle}
              state={fuelState}
              calc={fuelCalc}
              onUpdateField={onUpdateFuelField}
              onApplyCityPreset={onApplyCityPreset}
              onResetDefaults={onResetFuelDefaults}
              onBuildSummaryText={onBuildFuelSummaryText}
            />
          </motion.div>
        )}

        {/* TAB 1: CNG & Fuel Zones */}
        {activeTab === 'cng' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {CNG_STATIONS.map((station) => {
              const statusColor =
                station.reliability === 'reliable'
                  ? 'text-[#2E634D] dark:text-[#6EC29E]'
                  : station.reliability === 'caution'
                    ? 'text-[#9A5810] dark:text-[#F4B972]'
                    : 'text-[#A23620] dark:text-[#F07C62]';

              return (
                <div
                  key={station.id}
                  className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs mb-2">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${statusColor}`}>
                        {renderStatusIcon(station.reliability)}
                        {t(UI_COPY.helpers.cngStatusLabels[station.reliability], lang)}
                      </span>
                      <span className="font-mono-num text-[#847A6D] dark:text-[#9A9083]">
                        {t(station.kmMarker, lang)}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {t(station.name, lang)}
                    </h3>
                    <p className="text-xs text-[#847A6D] dark:text-[#9A9083] mt-0.5">{t(station.corridor, lang)}</p>
                    <p className="mt-3 text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                      {t(station.actionTip, lang)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-3">
                    <span className="text-xs font-mono-num text-[#665E54] dark:text-[#A89E90]">
                      {tr(lang, 'Days:', 'દિવસ:', 'दिन:')} {station.dayTags.join(', ')}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateInApp({
                            mode: 'point',
                            destinationQuery: station.mapsQuery,
                            destinationLabel: t(station.name, lang),
                            preferGpsOrigin: true,
                            nonce: Date.now(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>{t(UI_COPY.helpers.findPump, lang)}</span>
                      </button>
                      <a
                        href={buildOpenStreetMapUrl(station.mapsQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium text-[#665E54] dark:text-[#A89E90] hover:text-[#1D3557] dark:hover:text-[#88B4EB] hover:underline whitespace-nowrap"
                      >
                        {tr(lang, 'External', 'બહાર ખોલો', 'बाहरी मैप')}
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {/* TAB 2: Interactive Driver Rotation Split */}
        {activeTab === 'drivers' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            {/* Driver Balance Summary Card */}
            <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <h3 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {t(UI_COPY.helpers.driverBalanceTitle, lang)}
                </h3>
                <button
                  type="button"
                  onClick={onResetDrivers}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t(UI_COPY.helpers.resetDrivers, lang)}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center mb-5">
                <div className="flex items-center gap-4">
                  <CaricatureAvatar role="me" size={64} animate variant="sticker" showCornerBadge tilt={-3} />
                  <div>
                    <p className="text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                      {t(UI_COPY.itinerary.me, lang)}
                    </p>
                    <p className="font-mono-num text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {driverStats.meHours}h{' '}
                      <span className="text-xs font-normal text-[#847A6D] dark:text-[#9A9083]">
                        ({driverStats.mePct}% · {driverStats.meLegs} {tr(lang, 'legs', 'ભાગ', 'लेग')})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <CaricatureAvatar role="fil" size={64} animate variant="sticker" showCornerBadge tilt={3} />
                  <div>
                    <p className="text-sm font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                      {t(UI_COPY.itinerary.fil, lang)}
                    </p>
                    <p className="font-mono-num text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {driverStats.filHours}h{' '}
                      <span className="text-xs font-normal text-[#847A6D] dark:text-[#9A9083]">
                        ({driverStats.filPct}% · {driverStats.filLegs} {tr(lang, 'legs', 'ભાગ', 'लेग')})
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Clean Balance Progress Bar with 25% FIL Max Cap Marker */}
              <div className="space-y-2">
                <div className="relative">
                  <div className="w-full h-3.5 rounded-full bg-[#EAF2EE] dark:bg-[#231F1B] overflow-hidden flex">
                    <div
                      className="h-full bg-[#1D3557] dark:bg-[#4E7EC0] transition-all duration-300"
                      style={{ width: `${driverStats.mePct}%` }}
                    />
                    <div
                      className={`h-full transition-all duration-300 ${
                        driverStats.isOverallOverCap ? 'bg-[#C4452B] dark:bg-[#E06348]' : 'bg-[#2E634D] dark:bg-[#4BA07B]'
                      }`}
                      style={{ width: `${driverStats.filPct}%` }}
                    />
                  </div>
                  {/* 25% FIL Cap Threshold Line (at 75% from left = 25% from right) */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#1D1A17]/80 dark:bg-[#F4EFE6]/80 pointer-events-none"
                    style={{ left: '75%' }}
                    title={tr(lang, '25% FIL Driving Cap', 'પપ્પાની ૨૫% ડ્રાઇવિંગ મર્યાદા', 'पापा की 25% ड्राइविंग सीमा')}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#665E54] dark:text-[#A89E90] font-mono-num">
                  <span>
                    {t(UI_COPY.itinerary.me, lang)}: {driverStats.mePct}%
                  </span>
                  <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(lang, 'FIL Cap: <25% throughout', 'પપ્પાની મર્યાદા: સતત <૨૫%', 'पापा की सीमा: हर दिन <25%')}
                  </span>
                  <span
                    className={
                      driverStats.isOverallOverCap
                        ? 'font-semibold text-[#C4452B] dark:text-[#F07C62]'
                        : 'font-semibold text-[#2E634D] dark:text-[#6EC29E]'
                    }
                  >
                    {t(UI_COPY.itinerary.fil, lang)}: {driverStats.filPct}%
                  </span>
                </div>
              </div>

              {/* Live <25% FIL Cap Guardrail Banner */}
              <div
                className={`mt-4 rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  driverStats.isAllDaysCompliant
                    ? 'bg-[#F3F8F5] dark:bg-[#162921] border-[#B8D8C6] dark:border-[#29493B] text-[#234E3C] dark:text-[#8CD4B5]'
                    : 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-2.5">
                  {driverStats.isAllDaysCompliant ? (
                    <CheckCircle2 className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E] shrink-0 mt-0.5 sm:mt-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62] shrink-0 mt-0.5 sm:mt-0" />
                  )}
                  <p className="leading-relaxed">
                    {driverStats.isAllDaysCompliant ? (
                      lang === 'gu' ? (
                        <>
                          <strong>પપ્પાની મર્યાદા જળવાઈ છે:</strong> કુલ{' '}
                          <span className="font-mono-num font-semibold">{driverStats.filPct}%</span>{' '}
                          ({driverStats.filHours} કલાક) અને{' '}
                          <strong>તમામ ૬ દિવસમાં ૨૫% થી ઓછું ડ્રાઇવિંગ</strong>.
                        </>
                      ) : lang === 'hi' ? (
                        <>
                          <strong>पापा की सीमा सुरक्षित है:</strong> कुल{' '}
                          <span className="font-mono-num font-semibold">{driverStats.filPct}%</span>{' '}
                          ({driverStats.filHours} घंटे) और{' '}
                          <strong>सभी 6 दिनों में 25% से कम ड्राइविंग</strong> (बफ़र:{' '}
                          <span className="font-mono-num">{driverStats.remainingFilMinBeforeCap} मिनट</span>)।
                        </>
                      ) : (
                        <>
                          <strong>FIL Target Met:</strong> Papa drives{' '}
                          <span className="font-mono-num font-semibold">{driverStats.filPct}%</span>{' '}
                          ({driverStats.filHours}h) overall and stays{' '}
                          <strong>strictly below 25% on every single day</strong> (buffer:{' '}
                          <span className="font-mono-num">{driverStats.remainingFilMinBeforeCap}m</span>{' '}
                          below cap).
                        </>
                      )
                    ) : lang === 'gu' ? (
                      <>
                        <strong>પપ્પાનો ૨૫% સમય વધી ગયો છે:</strong>{' '}
                        {driverStats.isOverallOverCap
                          ? `કુલ હિસ્સો ${driverStats.filPct}% થયો છે (<૨૫% રાખો). `
                          : ''}
                        {driverStats.overCapDays.length > 0
                          ? `દિવસ ${driverStats.overCapDays.join(', ')} માં ૨૫% થી વધુ છે. `
                          : ''}
                        કોઈ ભાગ ફરી તમારી પાસે લો અથવા મૂળ &lt;૨૫% વહેંચણી પાછી લાવો.
                      </>
                    ) : lang === 'hi' ? (
                      <>
                        <strong>पापा की 25% सीमा पार हो गई है:</strong>{' '}
                        {driverStats.isOverallOverCap
                          ? `कुल हिस्सा ${driverStats.filPct}% हो गया है (<25% रखें)। `
                          : ''}
                        {driverStats.overCapDays.length > 0
                          ? `दिन ${driverStats.overCapDays.join(', ')} में 25% से अधिक है। `
                          : ''}
                        कोई लेग वापस अपने पास लें या सुझाया गया &lt;25% विभाजन रीसेट करें।
                      </>
                    ) : (
                      <>
                        <strong>25% FIL Cap Exceeded:</strong>{' '}
                        {driverStats.isOverallOverCap
                          ? `Overall FIL share is ${driverStats.filPct}% (target <25%). `
                          : ''}
                        {driverStats.overCapDays.length > 0
                          ? `Day${driverStats.overCapDays.length > 1 ? 's' : ''} ${driverStats.overCapDays.join(', ')} crossed 25%.`
                          : ''}{' '}
                        Swap a leg back to You or restore the recommended &lt;25% split.
                      </>
                    )}
                  </p>
                </div>

                {!driverStats.isAllDaysCompliant && (
                  <button
                    type="button"
                    onClick={onResetDrivers}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] text-white font-semibold hover:bg-[#A63821] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {tr(lang, 'Restore <25% Split', '<૨૫% વહેંચણી પાછી લાવો', '<25% विभाजन रीसेट करें')}
                    </span>
                  </button>
                )}
              </div>

              {/* Per-Day FIL Share Verification Strip (Days 1–6) */}
              <div className="mt-4 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B]">
                    {tr(
                      lang,
                      'Per-Day FIL Driving Share (Target: <25% each day)',
                      'દરરોજ પપ્પાનો ડ્રાઇવિંગ હિસ્સો (લક્ષ્ય: દરરોજ <૨૫%)',
                      'प्रतिदिन पापा की ड्राइविंग हिस्सेदारी (लक्ष्य: हर दिन <25%)',
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {driverStats.perDay.map((dayStat) => (
                    <div
                      key={dayStat.dayNumber}
                      className={`rounded-xl border px-3 py-2 text-xs transition-colors ${
                        dayStat.isOverCap
                          ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24]'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                          {tr(lang, `Day ${dayStat.dayNumber}`, `દિવસ ${dayStat.dayNumber}`, `दिन ${dayStat.dayNumber}`)}
                        </span>
                        <span
                          className={`font-mono-num font-semibold ${
                            dayStat.isOverCap ? 'text-[#C4452B] dark:text-[#F07C62]' : 'text-[#2E634D] dark:text-[#6EC29E]'
                          }`}
                        >
                          {dayStat.filPct}%
                        </span>
                      </div>
                      <div className="mt-1.5 w-full h-1.5 rounded-full bg-[#E8E1D3] dark:bg-[#352E28] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            dayStat.isOverCap ? 'bg-[#C4452B] dark:bg-[#E06348]' : 'bg-[#2E634D] dark:bg-[#4BA07B]'
                          }`}
                          style={{ width: `${Math.min(dayStat.filPct, 100)}%` }}
                        />
                      </div>
                      <div className="mt-1 font-mono-num text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                        {tr(
                          lang,
                          `FIL ${dayStat.filMin}m / ${dayStat.totalMin}m`,
                          `પપ્પા ${dayStat.filMin}મિ / ${dayStat.totalMin}મિ`,
                          `पापा ${dayStat.filMin}मि / ${dayStat.totalMin}मि`,
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Leg-by-Leg Swap Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {drivingLegs.map((leg) => {
                const isMe = leg.driver === 'me';
                const dayBucket = driverStats.perDay.find((d) => d.dayNumber === leg.dayNumber);
                const wouldExceedOverall =
                  isMe && ((driverStats.filMin + leg.minutes) / driverStats.totalMin) * 100 >= FIL_MAX_PCT;
                const wouldExceedDay =
                  isMe &&
                  dayBucket != null &&
                  ((dayBucket.filMin + leg.minutes) / Math.max(dayBucket.totalMin, 1)) * 100 >= FIL_MAX_PCT;
                const wouldExceedCap = wouldExceedOverall || wouldExceedDay;

                return (
                  <button
                    key={leg.stopId}
                    type="button"
                    onClick={() => onToggleDriver(leg.stopId)}
                    className={`w-full text-left bg-white dark:bg-[#1B1815] rounded-xl border p-4 transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                      !isMe && dayBucket?.isOverCap
                        ? 'border-[#E8B7A9] dark:border-[#6A352C] hover:border-[#C4452B] dark:hover:border-[#F07C62]'
                        : 'border-[#E4DBCB] dark:border-[#302A24] hover:border-[#1D3557]/50 dark:hover:border-[#88B4EB]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#847A6D] dark:text-[#9A9083] font-mono-num flex flex-wrap items-center gap-x-1.5">
                        <span>
                          {t(leg.dateShort, lang)} · {leg.time} · ~{leg.minutes}m
                        </span>
                        {wouldExceedCap && (
                          <span className="text-[11px] font-sans font-medium text-[#9A5810] dark:text-[#F4B972]">
                            · {tr(lang, 'Swap pushes FIL ≥25%', 'બદલવાથી પપ્પા ≥૨૫%', 'बदलने पर पापा ≥25%')}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate mt-0.5">
                        {t(leg.title, lang)}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isMe
                          ? 'bg-[#EAEFF5] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#9BC0EE]'
                          : dayBucket?.isOverCap
                            ? 'bg-[#FDF3EF] dark:bg-[#2E1814] text-[#C4452B] dark:text-[#F07C62]'
                            : 'bg-[#EAF2EE] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5]'
                      }`}
                    >
                      <CaricatureAvatar role={leg.driver} size={24} animate={false} />
                      <span>{isMe ? t(UI_COPY.itinerary.me, lang) : t(UI_COPY.itinerary.fil, lang)}</span>
                      <Repeat className="w-3 h-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* TAB 3: Tea & Toddler Break Timer + Activity Playbook */}
        {activeTab === 'toddler' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Interactive 30 / 45 / 60 min + Custom Break & Halt Countdown Timer */}
            <div className="lg:col-span-5 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#C97D20] dark:text-[#F4B972] mb-2">
                    <Timer className="w-4 h-4" />
                    <span>{tr(lang, 'Tea & Rest Pacing', 'ચા અને આરામ સમય', 'चाय और आराम समय')}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {t(UI_COPY.helpers.timerTitle, lang)}
                  </h3>
                </div>
                <CaricatureAvatar role="toddler" lang={lang} size={60} animate variant="sticker" showCornerBadge tilt={-4} />
              </div>
              <p className="mt-2 text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                {t(UI_COPY.helpers.timerDesc, lang)}
              </p>

              {/* Built-in Preset Selector */}
              <div className="mt-5 flex items-center gap-2">
                {TIMER_PRESETS_MIN.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => selectPreset(mins)}
                    className={`flex-1 py-2 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                      activeTimerId === `builtin-${mins}`
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] border-[#1D3557] dark:border-[#2A4D7D]'
                        : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] border-[#E4DBCB] dark:border-[#302A24] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {mins} {tr(lang, 'min', 'મિ', 'मि')}
                  </button>
                ))}
              </div>

              {/* Saved Custom Break & Halt Presets */}
              {customBreaks.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <AnimatePresence initial={false}>
                    {customBreaks.map((cb) => {
                      const isSelected = activeTimerId === cb.id;
                      const isNewlyAdded = cb.id === recentlyAddedBreakId;
                      const isHalt = cb.category === 'halt';
                      return (
                        <motion.div
                          key={cb.id}
                          layout={prefersReducedMotion ? false : 'position'}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, scale: 0.88, y: 8 }
                          }
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.86, y: -4 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.01 }
                              : { type: 'spring', stiffness: 360, damping: 24 }
                          }
                          className={`inline-flex items-center rounded-lg border text-xs transition-all ${
                            isSelected
                              ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] border-[#1D3557] dark:border-[#2A4D7D] shadow-xs'
                              : isHalt
                                ? 'bg-[#F3F8F5] dark:bg-[#162921] text-[#1D1A17] dark:text-[#F4EFE6] border-[#B8D8C6] dark:border-[#29493B]'
                                : 'bg-[#FFF9EE] dark:bg-[#2B2112] text-[#1D1A17] dark:text-[#F4EFE6] border-[#E7C686] dark:border-[#4D3B1D]'
                          } ${
                            isNewlyAdded
                              ? isHalt
                                ? 'ring-2 ring-[#2E634D]/40 dark:ring-[#6EC29E]/40'
                                : 'ring-2 ring-[#C97D20]/45 dark:ring-[#F4B972]/45'
                              : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              loadTimer(cb.minutes, {
                                id: cb.id,
                                label: cb.label,
                                category: cb.category,
                                autoStart: false,
                              })
                            }
                            className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isHalt ? 'bg-[#2E634D] dark:bg-[#6EC29E]' : 'bg-[#C97D20] dark:bg-[#F4B972]'
                              } ${isNewlyAdded && !prefersReducedMotion ? 'animate-pulse' : ''}`}
                              aria-hidden="true"
                            />
                            <span className="font-medium max-w-[140px] truncate">{cb.label}</span>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase tracking-wide ${
                                isSelected
                                  ? 'bg-white/15 text-[#FAF8F4]'
                                  : isHalt
                                    ? 'bg-[#E3EFE8] dark:bg-[#1F3A2F] text-[#234E3C] dark:text-[#8CD4B5]'
                                    : 'bg-[#FDF0D5] dark:bg-[#3A2C16] text-[#8A4F0B] dark:text-[#F4C983]'
                              }`}
                            >
                              {isHalt
                                ? tr(lang, 'Halt', 'હોલ્ટ', 'हॉल्ट')
                                : tr(lang, 'Break', 'બ્રેક', 'ब्रेक')}
                            </span>
                            <span className="font-mono-num opacity-80">{cb.minutes}m</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onRemoveCustomBreak(cb.id);
                              if (activeTimerId === cb.id) {
                                selectPreset(45);
                              }
                            }}
                            aria-label={tr(
                              lang,
                              `Remove ${cb.label}`,
                              `${cb.label} હટાવો`,
                              `${cb.label} हटाएं`,
                            )}
                            className={`pr-2 pl-1 py-1.5 opacity-70 hover:opacity-100 cursor-pointer ${
                              isSelected ? 'text-[#FAF8F4]' : 'text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62]'
                            }`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}

              {/* Add Custom Break / Halt Preset Trigger & Inline Drawer */}
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowCustomTimerForm((v) => !v)}
                  aria-expanded={showCustomTimerForm}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C97D20] dark:hover:text-[#F4B972] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {showCustomTimerForm
                      ? tr(lang, 'Close custom timer', 'કસ્ટમ ટાઇમર બંધ કરો', 'कस्टम टाइमर बंद करें')
                      : tr(
                          lang,
                          'Add Custom Break / Halt Timer',
                          'કસ્ટમ બ્રેક / હોલ્ટ ટાઇમર ઉમેરો',
                          'कस्टम ब्रेक / हॉल्ट टाइमर जोड़ें',
                        )}
                  </span>
                </button>

                {showCustomTimerForm && (
                  <div className="mt-3 p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] space-y-3">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          {
                            id: 'break',
                            label: tr(lang, 'Tea / Rest Break', 'ચા / આરામ બ્રેક', 'चाय / आराम ब्रेक'),
                          },
                          {
                            id: 'halt',
                            label: tr(lang, 'Route / Sight Halt', 'રૂટ / વિરામ હોલ્ટ', 'रूट / पड़ाव हॉल्ट'),
                          },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setNewTimerCategory(cat.id)}
                          className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            newTimerCategory === cat.id
                              ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white border-[#1D3557] dark:border-[#2A4D7D]'
                              : 'bg-white dark:bg-[#1B1815] text-[#5E564C] dark:text-[#B5AA9B] border-[#E4DBCB] dark:border-[#3A332B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={newTimerLabel}
                        onChange={(e) => setNewTimerLabel(e.target.value)}
                        maxLength={60}
                        placeholder={tr(
                          lang,
                          newTimerCategory === 'halt' ? 'Halt name (e.g. Rapar)' : 'Break name (e.g. Chai)',
                          newTimerCategory === 'halt' ? 'હોલ્ટ નામ (જેમ કે, રાપર)' : 'બ્રેક નામ (જેમ કે, ચા)',
                          newTimerCategory === 'halt' ? 'हॉल्ट नाम (जैसे, रापर)' : 'ब्रेक नाम (जैसे, चाय)',
                        )}
                        aria-label={tr(lang, 'Custom break or halt name', 'કસ્ટમ બ્રેક અથવા હોલ્ટ નામ', 'कस्टम ब्रेक या हॉल्ट का नाम')}
                        className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                      <div className="relative">
                        <input
                          type="number"
                          min={1}
                          max={240}
                          value={newTimerMinutes}
                          onChange={(e) => setNewTimerMinutes(e.target.value)}
                          aria-label={tr(lang, 'Duration in minutes', 'સમયગાળો મિનિટમાં', 'अवधि मिनट में')}
                          className="w-full pl-3 pr-9 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-mono-num font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                          {tr(lang, 'min', 'મિ', 'मि')}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {[15, 20, 75, 90].map((quickMin) => (
                          <button
                            key={quickMin}
                            type="button"
                            onClick={() => setNewTimerMinutes(String(quickMin))}
                            className="px-2 py-1 rounded border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-[10px] font-mono-num text-[#5E564C] dark:text-[#B5AA9B] hover:border-[#1D3557] dark:hover:border-[#88B4EB] hover:text-[#1D3557] dark:hover:text-[#88B4EB] cursor-pointer"
                          >
                            {quickMin}m
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSaveCustomBreak(false)}
                          className="px-3 py-1.5 rounded-lg border border-[#1D3557] dark:border-[#88B4EB] text-[#1D3557] dark:text-[#88B4EB] text-xs font-semibold hover:bg-[#EAEFF5] dark:hover:bg-[#1E2E42] transition-colors cursor-pointer"
                        >
                          {tr(lang, 'Save Preset', 'સેવ કરો', 'सेव करें')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveCustomBreak(true)}
                          className="px-3 py-1.5 rounded-lg bg-[#C97D20] text-white text-xs font-semibold hover:bg-[#B06B18] transition-colors cursor-pointer"
                        >
                          {tr(lang, 'Save & Start', 'સેવ અને શરૂ', 'सेव व शुरू')}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Large Monospace Countdown Display */}
              <div className="my-5 py-6 px-4 rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EAE2D3] dark:border-[#302A24] text-center">
                {activeTimerLabel && (
                  <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                    {activeTimerCategory === 'halt' ? (
                      <MapPin className="w-3 h-3 text-[#2E634D] dark:text-[#6EC29E]" />
                    ) : (
                      <Coffee className="w-3 h-3 text-[#C97D20] dark:text-[#F4B972]" />
                    )}
                    <span className="truncate max-w-[200px]">{activeTimerLabel}</span>
                    <span className="font-mono-num text-[#847A6D] dark:text-[#9A9083]">· {presetMinutes}m</span>
                  </div>
                )}
                <div className="font-mono-num text-5xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
                  {formatTimer(secondsLeft)}
                </div>
                <p className="mt-2 text-xs text-[#847A6D] dark:text-[#9A9083]">
                  {secondsLeft === 0
                    ? tr(
                        lang,
                        'Break complete — ready to continue!',
                        'બ્રેક પૂર્ણ — હવે આગળ વધવાનો સમય!',
                        'ब्रेक पूरा हुआ — अब आगे चलने का समय!',
                      )
                    : timerRunning
                      ? tr(
                          lang,
                          'Enjoy hot chai & a relaxing stretch…',
                          'ગરમ ચા અને આરામદાયક બ્રેક માણો…',
                          'गरम चाय और सुकून भरे ब्रेक का आनंद लें…',
                        )
                      : tr(
                          lang,
                          'Ready for your next highway halt',
                          'આગામી હાઇવે બ્રેક માટે તૈયાર',
                          'अगले हाईवे ब्रेक के लिए तैयार',
                        )}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  disabled={secondsLeft === 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C97D20] text-white text-sm font-medium hover:bg-[#B06B18] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{t(timerRunning ? UI_COPY.helpers.pause : UI_COPY.helpers.start, lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    loadTimer(presetMinutes, {
                      id: activeTimerId,
                      label: activeTimerLabel,
                      category: activeTimerCategory,
                      autoStart: false,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-sm font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t(UI_COPY.helpers.reset, lang)}</span>
                </button>
              </div>
            </div>

            {/* Toddler Energy-Burn & Custom Break/Halt Activity Playbook */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-lg border border-[#E4DBCB] dark:border-[#302A24]">
                  {(
                    [
                      { id: 'all', label: t(UI_COPY.helpers.activityModes.all, lang) },
                      { id: 'tea_break', label: t(UI_COPY.helpers.activityModes.tea_break, lang) },
                      {
                        id: 'halt',
                        label: tr(lang, 'Custom Halts', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट'),
                      },
                      { id: 'in_car', label: t(UI_COPY.helpers.activityModes.in_car, lang) },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setActivityFilter(mode.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        activityFilter === mode.id
                          ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                          : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowCustomActivityForm((v) => !v)}
                  aria-expanded={showCustomActivityForm}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {showCustomActivityForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>
                    {showCustomActivityForm
                      ? tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')
                      : tr(
                          lang,
                          'Add Custom Break / Halt',
                          'કસ્ટમ બ્રેક / હોલ્ટ ઉમેરો',
                          'कस्टम ब्रेक / हॉल्ट जोड़ें',
                        )}
                  </span>
                </button>
              </div>

              {showCustomActivityForm && (
                <form
                  onSubmit={handleSubmitCustomActivity}
                  className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#D8CDB9] dark:border-[#302A24] p-5 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {tr(
                        lang,
                        'Add Custom Break, Halt, or Activity',
                        'કસ્ટમ બ્રેક, હોલ્ટ અથવા પ્રવૃત્તિ ઉમેરો',
                        'कस्टम ब्रेक, हॉल्ट या गतिविधि जोड़ें',
                      )}
                    </h4>
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
                      {(
                        [
                          {
                            id: 'halt',
                            label: tr(lang, 'Route Halt', 'રૂટ હોલ્ટ', 'रूट हॉल्ट'),
                          },
                          {
                            id: 'tea_break',
                            label: tr(lang, 'Tea Break', 'ચા બ્રેક', 'चाय ब्रेक'),
                          },
                          {
                            id: 'in_car',
                            label: tr(lang, 'In-Car Activity', 'કાર પ્રવૃત્તિ', 'कार गतिविधि'),
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setNewActMode(opt.id);
                            setNewActSyncTimer(opt.id !== 'in_car');
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            newActMode === opt.id
                              ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white'
                              : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Break / Halt Title *', 'બ્રેક / હોલ્ટનું નામ *', 'ब्रेक / हॉल्ट का नाम *')}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={newActTitle}
                        onChange={(e) => setNewActTitle(e.target.value)}
                        placeholder={tr(
                          lang,
                          'e.g., Bhujodia Craft Halt or Halvad Chai Stop',
                          'દા.ત., ભુજોડિયા ક્રાફ્ટ હોલ્ટ અથવા હળવદ ચા બ્રેક',
                          'उदा., भुजोडिया क्राफ़्ट हॉल्ट या हलवद चाय स्टॉप',
                        )}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Minutes', 'મિનિટ', 'मिनट')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={360}
                        value={newActMinutes}
                        onChange={(e) => setNewActMinutes(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm font-mono-num text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Day / Leg', 'દિવસ / રૂટ', 'दिन / मार्ग')}
                      </label>
                      <input
                        type="text"
                        maxLength={48}
                        value={newActBestDay}
                        onChange={(e) => setNewActBestDay(e.target.value)}
                        placeholder="Day 1 · NH-27"
                        className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                      />
                    </div>

                    <div className="sm:col-span-12">
                      <label className="block text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B] mb-1">
                        {tr(lang, 'Notes / Activity Plan (optional)', 'નોંધ / પ્રવૃત્તિ વિગત (વૈકલ્પિક)', 'नोट्स / विवरण (वैकल्पिक)')}
                      </label>
                      <textarea
                        rows={2}
                        maxLength={320}
                        value={newActDesc}
                        onChange={(e) => setNewActDesc(e.target.value)}
                        placeholder={tr(
                          lang,
                          'Tea, fruit snack, stretch legs, or nearby restroom stop…',
                          'ચા, ફળોનો નાસ્તો, થોડું ચાલવું અથવા વોશરૂમ બ્રેક…',
                          'चाय, फल-नाश्ता, थोड़ा टहलना या रेस्टरूम ब्रेक…',
                        )}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCD2BF] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] resize-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {newActMode !== 'in_car' ? (
                      <label className="inline-flex items-center gap-2 text-xs text-[#5E564C] dark:text-[#B5AA9B] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={newActSyncTimer}
                          onChange={(e) => setNewActSyncTimer(e.target.checked)}
                          className="rounded border-[#C8BEB0] dark:border-[#4A4137] text-[#1D3557] focus:ring-[#1D3557]"
                        />
                        <span>
                          {tr(
                            lang,
                            'Also add to Break Timer presets',
                            'બ્રેક ટાઇમર પ્રીસેટમાં પણ ઉમેરો',
                            'ब्रेक टाइमर प्रीसेट में भी जोड़ें',
                          )}
                        </span>
                      </label>
                    ) : (
                      <span />
                    )}

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C97D20] text-white text-xs font-semibold hover:bg-[#B06B18] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {tr(lang, 'Add to Playbook', 'પ્લેબુકમાં ઉમેરો', 'प्लेबुक में जोड़ें')}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {combinedActivities.length === 0 ? (
                <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] p-8 text-center space-y-3">
                  <MapPin className="w-6 h-6 text-[#2E634D] dark:text-[#6EC29E] mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(
                      lang,
                      'No custom halts added yet.',
                      'હજુ સુધી કોઈ કસ્ટમ હોલ્ટ ઉમેરાયો નથી.',
                      'अभी तक कोई कस्टम हॉल्ट नहीं जोड़ा गया है।',
                    )}
                  </p>
                  <p className="text-xs text-[#665E54] dark:text-[#A89E90] max-w-md mx-auto">
                    {tr(
                      lang,
                      'Save highway chai halts, temple breaks, or scenic photo stops and load them into the Break Timer in one tap.',
                      'હાઇવે ચા બ્રેક, મંદિર વિરામ અથવા ફોટો સ્ટોપ્સ ઉમેરો અને એક ક્લિકમાં ટાઇમરમાં શરૂ કરો.',
                      'हाईवे चाय ब्रेक, मंदिर विराम या फ़ोटो स्टॉप जोड़ें और एक टैप में टाइमर में लोड करें।',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNewActMode('halt');
                      setNewActSyncTimer(true);
                      setShowCustomActivityForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-white text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {tr(lang, 'Add First Custom Halt', 'પહેલો કસ્ટમ હોલ્ટ ઉમેરો', 'पहला कस्टम हॉल्ट जोड़ें')}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AnimatePresence initial={false}>
                    {combinedActivities.map((act) => {
                      const isNewlyAdded = act.id === recentlyAddedActivityId;
                      const badgeMeta =
                        act.mode === 'halt'
                          ? {
                              icon: MapPin,
                              textClass: 'text-[#234E3C] dark:text-[#8CD4B5]',
                              cardClass: 'bg-[#F3F8F5] dark:bg-[#162921] border-[#B9D5C6] dark:border-[#29493B]',
                              ringClass: 'ring-2 ring-[#2E634D]/40 dark:ring-[#6EC29E]/40',
                              label: tr(lang, 'Custom Halt', 'કસ્ટમ હોલ્ટ', 'कस्टम हॉल्ट'),
                            }
                          : act.mode === 'tea_break'
                            ? {
                                icon: Coffee,
                                textClass: 'text-[#8A4F0B] dark:text-[#F4B972]',
                                cardClass: 'bg-[#FFFBF4] dark:bg-[#2B2112] border-[#E5C996] dark:border-[#4D3B1D]',
                                ringClass: 'ring-2 ring-[#C97D20]/45 dark:ring-[#F4B972]/45',
                                label: act.isCustom
                                  ? tr(lang, 'Custom Break', 'કસ્ટમ બ્રેક', 'कस्टम ब्रेक')
                                  : t(UI_COPY.helpers.activityModes.tea_break, lang),
                              }
                            : {
                                icon: Sparkles,
                                textClass: 'text-[#1D3557] dark:text-[#88B4EB]',
                                cardClass: 'bg-[#F7F9FC] dark:bg-[#1E2E42] border-[#C5D2E0] dark:border-[#2B405D]',
                                ringClass: 'ring-2 ring-[#1D3557]/35 dark:ring-[#88B4EB]/40',
                                label: t(UI_COPY.helpers.activityModes.in_car, lang),
                              };
                      const BadgeIcon = badgeMeta.icon;

                      return (
                        <motion.div
                          key={act.id}
                          layout={prefersReducedMotion ? false : 'position'}
                          initial={
                            act.isCustom && !prefersReducedMotion
                              ? { opacity: 0, y: 16, scale: 0.96 }
                              : false
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.94, y: -8 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.01 }
                              : { type: 'spring', stiffness: 320, damping: 25, mass: 0.75 }
                          }
                          className={`rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 ${
                            act.isCustom ? badgeMeta.cardClass : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24]'
                          } ${isNewlyAdded ? badgeMeta.ringClass : ''}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-[#847A6D] dark:text-[#9A9083] mb-2">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                                <span className={`inline-flex items-center gap-1 font-semibold ${badgeMeta.textClass}`}>
                                  <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
                                  <span>{badgeMeta.label}</span>
                                </span>
                                {act.isCustom && !isNewlyAdded && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#5E564C] dark:text-[#B5AA9B] font-medium">
                                      {tr(lang, 'Custom', 'કસ્ટમ', 'कस्टम')}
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
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono-num font-medium">{act.durationLabel}</span>
                                {act.isCustom && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveCustomActivity(act.id)}
                                    aria-label={tr(
                                      lang,
                                      `Delete ${act.title}`,
                                      `${act.title} હટાવો`,
                                      `${act.title} हटाएं`,
                                    )}
                                    className="p-1 rounded text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:bg-[#FDF3EF] dark:hover:bg-[#2E1814] transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                              {act.title}
                            </h4>
                            {act.description && (
                              <p className="mt-2 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                                {act.description}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono-num text-[#847A6D] dark:text-[#9A9083] truncate">
                              {act.bestForDay}
                            </span>
                            {act.durationMinutes !== null && (
                              <button
                                type="button"
                                onClick={() =>
                                  loadTimer(act.durationMinutes as number, {
                                    id: act.id,
                                    label: act.title,
                                    category: act.mode === 'halt' ? 'halt' : 'break',
                                    autoStart: false,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C97D20] dark:hover:text-[#F4B972] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Timer className="w-3 h-3" />
                                <span>{tr(lang, 'Load in Timer', 'ટાઇમરમાં મૂકો', 'टाइमर में लगाएं')}</span>
                              </button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
