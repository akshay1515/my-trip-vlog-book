import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Baby,
  BedDouble,
  Car,
  Check,
  CheckCircle2,
  CloudSun,
  Coffee,
  Compass,
  Copy,
  Download,
  Droplets,
  Gauge,
  HeartHandshake,
  MapPin,
  Moon,
  Navigation,
  RefreshCw,
  Send,
  Smile,
  Sun,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { UI_COPY, buildFullDayOsmUrl, buildOpenStreetMapUrl, t, tr } from '../data/tripData';
import { WEATHER_ROUTE_STOPS, type RouteWeatherResponse } from '../data/weatherStopsData';
import { fetchRouteWeatherWithFallback } from '../infrastructure/api/weatherGateway';
import { downloadGrandparentsOfflineHtml, getShareableGrandparentsUrl } from '../utils/shareUrl';
import { LanguageDropdown } from './LanguageDropdown';
import { ThemeToggle } from './ThemeToggle';
import { AppLogo } from './AppLogo';
import type { ThemeMode } from '../hooks/useTheme';
import type {
  CrossedStopRecord,
  DriverId,
  DriverShiftState,
  ElderComfortNudge,
  ElderComfortState,
  ElderNudgeKind,
  JourneyStatus,
  Lang,
  LiveTripPulseState,
  ToddlerRoutineConfig,
  TripDay,
  TripStop,
  VehicleProfile,
} from '../types/trip';
import type { SyncStatus } from '../hooks/useTripStorage';
import {
  formatNudgeClock,
  getElderNudgeTitle,
  getElderSenderLabel,
} from '../utils/elderComfortHelpers';
import { analyzeDayToddlerSync, formatMinutes12h, parse24hMinutes } from '../utils/toddlerRoutineSync';

interface GrandparentsViewProps {
  lang: Lang;
  onSelectLang: (lang: Lang) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  driverByStop: Record<string, DriverId>;
  dayNotes: Record<number, string>;
  activeVehicle: VehicleProfile;
  toddlerRoutine: ToddlerRoutineConfig;
  journeyStatus: JourneyStatus;
  driverShift: DriverShiftState;
  liveStatus?: LiveTripPulseState;
  elderComfort: ElderComfortState;
  onSendElderNudge: (
    kind: ElderNudgeKind,
    options?: {
      senderRole?: ElderComfortNudge['senderRole'];
      note?: string;
      dayNumber?: number;
      stopId?: string;
      stopTitle?: string;
    },
  ) => void;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  onRefreshSync: () => void;
  onExitSimpleView: () => void;
}

interface DayWeatherBrief {
  stopName: string;
  currentTempC?: number;
  maxTempC?: number;
  minTempC?: number;
  windKmh?: number;
}

const DAY_WEATHER_STOP_ID: Record<number, string> = {
  1: 'bhuj',
  2: 'mata-no-madh',
  3: 'mandvi',
  4: 'dhordo',
  5: 'dholavira',
  6: 'modhera',
};

function detectDefaultTripDay(): number {
  const now = new Date();
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const map: Record<string, number> = {
    '2026-12-19': 1,
    '2026-12-20': 2,
    '2026-12-21': 3,
    '2026-12-22': 4,
    '2026-12-23': 5,
    '2026-12-24': 6,
  };
  return map[iso] ?? 1;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function GrandparentsView({
  lang,
  onSelectLang,
  theme,
  onToggleTheme,
  tripDays,
  selectedDay,
  onSelectDay,
  crossedStops,
  driverByStop,
  dayNotes,
  activeVehicle,
  toddlerRoutine,
  journeyStatus,
  driverShift,
  liveStatus,
  elderComfort,
  onSendElderNudge,
  syncStatus,
  lastSyncedAt,
  onRefreshSync,
  onExitSimpleView,
}: GrandparentsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [weatherByStop, setWeatherByStop] = useState<Record<string, DayWeatherBrief>>({});
  const [nudgeSenderRole, setNudgeSenderRole] =
    useState<ElderComfortNudge['senderRole']>('nana_nani');
  const [nudgeNoteDraft, setNudgeNoteDraft] = useState('');

  // Default to today's trip day if landing during Dec 19-24
  useEffect(() => {
    const todayTripDay = detectDefaultTripDay();
    if (todayTripDay > 1 && selectedDay === 1) {
      onSelectDay(todayTripDay);
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch light weather summary for the 6 day destinations
  useEffect(() => {
    let active = true;
    fetchRouteWeatherWithFallback({ provider: 'auto', directDays: 7 })
      .then((payload: RouteWeatherResponse) => {
        if (!active || !payload?.stops) return;
        const map: Record<string, DayWeatherBrief> = {};
        for (const [id, st] of Object.entries(payload.stops)) {
          const meta = WEATHER_ROUTE_STOPS.find((w) => w.id === id);
          map[id] = {
            stopName: meta ? t(meta.name, lang) : id,
            currentTempC: st.current?.temperature,
            maxTempC: st.daily?.[0]?.tempMax,
            minTempC: st.daily?.[0]?.tempMin,
            windKmh: st.current?.windSpeed,
          };
        }
        setWeatherByStop(map);
      })
      .catch(() => {
        // Weather card gracefully hides if offline
      });
    return () => {
      active = false;
    };
  }, [lang]);

  const activeDay = tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0];
  const weatherStopId = DAY_WEATHER_STOP_ID[activeDay.dayNumber] ?? 'bhuj';
  const weatherMeta = WEATHER_ROUTE_STOPS.find((w) => w.id === weatherStopId);
  const activeWeather = weatherByStop[weatherStopId];
  const routineSync = useMemo(
    () => analyzeDayToddlerSync(activeDay, toddlerRoutine, lang),
    [activeDay, toddlerRoutine, lang],
  );

  const liveProgress = useMemo(() => {
    let totalStops = 0;
    let completedStops = 0;
    let lastCrossed: { dayNumber: number; stop: TripStop; crossedAt: string } | null = null;
    let nextPending: { dayNumber: number; stop: TripStop; stayBase: TripDay['stayBase'] } | null = null;

    for (const day of tripDays) {
      for (const stop of day.stops) {
        totalStops += 1;
        const rec = crossedStops[stop.id];
        if (rec) {
          completedStops += 1;
          if (!lastCrossed || rec.crossedAt >= lastCrossed.crossedAt) {
            lastCrossed = { dayNumber: day.dayNumber, stop, crossedAt: rec.crossedAt };
          }
        } else if (!nextPending) {
          nextPending = { dayNumber: day.dayNumber, stop, stayBase: day.stayBase };
        }
      }
    }

    const pct = totalStops > 0 ? Math.round((completedStops / totalStops) * 100) : 0;
    const currentDriver: DriverId = driverShift.shiftStartedAt
      ? driverShift.activeDriver
      : nextPending
        ? driverByStop[nextPending.stop.id] ?? nextPending.stop.defaultDriver ?? 'me'
        : 'me';

    const shiftMinutes = driverShift.shiftStartedAt
      ? Math.max(0, Math.round((Date.now() - new Date(driverShift.shiftStartedAt).getTime()) / 60000))
      : null;

    return {
      totalStops,
      completedStops,
      pct,
      lastCrossed,
      nextPending,
      currentDriver,
      shiftMinutes,
    };
  }, [tripDays, crossedStops, driverShift, driverByStop]);

  const pulseLabel = useMemo(() => {
    if (journeyStatus.isFinished) {
      return tr(lang, 'Trip Completed · Back Home Safely', 'યાત્રા પૂર્ણ · સુરક્ષિત ઘરે પરત', 'यात्रा पूर्ण · सुरक्षित घर वापसी');
    }
    if (liveStatus?.mode === 'cruising') {
      return tr(lang, 'On the Road · Cruising Smoothly', 'હાઇવે પર ડ્રાઇવિંગ ચાલુ', 'सड़क पर यात्रा जारी');
    }
    if (liveStatus?.mode === 'break') {
      return tr(lang, 'Chai, Snack & Stretch Break', 'ચા-નાસ્તો અને આરામ બ્રેક', 'चाय-नाश्ता और आराम ब्रेक');
    }
    if (liveStatus?.mode === 'darshan') {
      return tr(lang, 'Darshan / Exploring Stop', 'દર્શન / સ્થળ મુલાકાત ચાલુ', 'दर्शन / भ्रमण जारी');
    }
    if (liveStatus?.mode === 'settled') {
      return tr(lang, 'Settled Comfortably at Hotel', 'હોટેલમાં આરામથી પહોંચી ગયા', 'होटल में आराम से पहुँच गए');
    }
    if (journeyStatus.isStarted || liveProgress.completedStops > 0) {
      return tr(lang, 'Journey Underway', 'પ્રવાસ ચાલુ છે', 'यात्रा जारी है');
    }
    return tr(lang, 'Ready for Departure · 19 Dec', 'પ્રસ્થાન માટે તૈયાર · ૧૯ ડિસે.', 'प्रस्थान के लिए तैयार · 19 दिस.');
  }, [journeyStatus.isFinished, journeyStatus.isStarted, lang, liveProgress.completedStops, liveStatus]);

  const crossedCount = activeDay.stops.filter((s) => Boolean(crossedStops[s.id])).length;
  const noteForDay = dayNotes[activeDay.dayNumber]?.trim();

  const handleCopyGrandparentsLink = async () => {
    const shareUrl = getShareableGrandparentsUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    }
  };

  const handleDownloadOfflineHtml = () => {
    downloadGrandparentsOfflineHtml({
      lang,
      tripDays,
      crossedStops,
      driverByStop,
      dayNotes,
      activeVehicle,
      toddlerRoutine,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#12100E] text-[#1D1A17] dark:text-[#F4EFE6] flex flex-col">
      {/* Large, Accessible Read-Only Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 dark:bg-[#12100E]/95 backdrop-blur-sm border-b border-[#E4DBCB] dark:border-[#302A24]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitSimpleView}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-sm font-medium text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F2ECE1] dark:hover:bg-[#26211C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{tr(lang, 'Full Site', 'પૂરી સાઇટ', 'पूरी साइट')}</span>
            </button>
            <div className="flex items-center gap-2.5">
              <AppLogo size="md" />
              <div>
                <p className="font-display text-lg sm:text-xl font-semibold text-[#1D3557] dark:text-[#88B4EB] leading-tight">
                  {t(UI_COPY.brand, lang)}
                </p>
                <p className="text-xs font-medium text-[#2E634D] dark:text-[#6EC29E]">
                  {tr(
                    lang,
                    'Simple Read-Only View · Live Synced',
                    'સરળ વાંચન વ્યૂ · લાઇવ સિંક',
                    'सरल पठनीय व्यू · लाइव सिंक',
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Toggle + Language Dropdown (Large Touch Targets) */}
            <ThemeToggle theme={theme} onToggle={onToggleTheme} lang={lang} size="md" />
            <LanguageDropdown lang={lang} onSelectLang={onSelectLang} size="lg" />

            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-sm font-medium hover:bg-[#24503E] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{tr(lang, 'Offline HTML', 'ઓફલાઇન HTML', 'ऑफ़लाइन HTML')}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyGrandparentsLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {copiedLink
                  ? tr(lang, 'Link Copied!', 'લિંક કોપી થઈ!', 'लिंक कॉपी हुआ!')
                  : tr(lang, 'Copy Link', 'લિંક કોપી', 'लिंक कॉपी')}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Live Cross-Device Sync Status Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5 text-[#3F3A34] dark:text-[#D5CCC0]">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                syncStatus === 'synced'
                  ? 'bg-[#2E634D] dark:bg-[#6EC29E]'
                  : syncStatus === 'syncing'
                    ? 'bg-[#C97D20] dark:bg-[#F4B972]'
                    : 'bg-[#A23620] dark:bg-[#F07C62]'
              }`}
            />
            <span>
              {syncStatus === 'synced'
                ? tr(
                    lang,
                    `Synced with family phones${lastSyncedAt ? ` · Updated ${formatSyncTime(lastSyncedAt)}` : ''}`,
                    `પરિવારના ફોન સાથે સિંક${lastSyncedAt ? ` · અપડેટ ${formatSyncTime(lastSyncedAt)}` : ''}`,
                    `परिवार के फ़ोन से सिंक${lastSyncedAt ? ` · अपडेट ${formatSyncTime(lastSyncedAt)}` : ''}`,
                  )
                : syncStatus === 'syncing'
                  ? tr(lang, 'Updating latest plan...', 'તાજો પ્લાન અપડેટ થાય છે...', 'नया प्लान अपडेट हो रहा है...')
                  : tr(
                      lang,
                      'Offline mode — showing last saved trip plan',
                      'ઓફલાઇન — છેલ્લે સાચવેલ પ્લાન બતાવે છે',
                      'ऑफ़लाइन मोड — अंतिम सहेजा गया प्लान दिख रहा है',
                    )}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefreshSync}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3D352E] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
            <span>{tr(lang, 'Refresh Now', 'તાજું કરો', 'रिफ्रेश करें')}</span>
          </button>
        </div>

        {/* Live Family Trip Progress Card (Auto-Synced from Road Cockpit) */}
        <section
          aria-label={tr(lang, 'Live Trip Progress', 'લાઇવ પ્રવાસ સ્થિતિ', 'लाइव यात्रा प्रगति')}
          className="rounded-3xl border border-[#CBE0D4] dark:border-[#29493B] bg-white dark:bg-[#1B1815] p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(46,99,77,0.06)] dark:shadow-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#6EC29E]">
                <Compass className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2E634D] dark:text-[#6EC29E]">
                  {tr(lang, 'Live Family Trip Tracker', 'પરિવાર લાઇવ પ્રવાસ સ્થિતિ', 'परिवार लाइव यात्रा स्थिति')}
                </p>
                <p className="text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {pulseLabel}
                  {liveStatus?.updatedAt && (
                    <span className="ml-2 text-xs font-mono-num font-normal text-[#665E54] dark:text-[#A89E90]">
                      ({formatSyncTime(liveStatus.updatedAt)})
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="font-mono-num text-sm sm:text-base font-bold text-[#1D3557] dark:text-[#88B4EB]">
                {liveProgress.completedStops} / {liveProgress.totalStops}{' '}
                <span className="text-xs font-medium text-[#665E54] dark:text-[#A89E90]">
                  ({liveProgress.pct}%)
                </span>
              </p>
              <div className="mt-1 w-36 sm:w-44 h-2 rounded-full bg-[#EFE8DA] dark:bg-[#302A24] overflow-hidden">
                <div
                  className="h-full bg-[#2E634D] dark:bg-[#6EC29E] transition-all duration-300"
                  style={{ width: `${liveProgress.pct}%` }}
                />
              </div>
            </div>
          </div>

          {liveStatus?.note && (
            <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#3F3A34] dark:text-[#D5CCC0]">
              <strong className="text-[#1D3557] dark:text-[#88B4EB]">
                {tr(lang, 'Road Update:', 'તાજો સંદેશ:', 'ताज़ा संदेश:')}{' '}
              </strong>
              {liveStatus.note}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Last Crossed Stop */}
            <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3.5">
              <p className="text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                {tr(lang, 'Last Crossed Stop', 'છેલ્લે પાર કરેલ સ્થળ', 'अंतिम पूर्ण पड़ाव')}
              </p>
              {liveProgress.lastCrossed ? (
                <>
                  <p className="mt-1 text-sm sm:text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                    {t(liveProgress.lastCrossed.stop.title, lang)}
                  </p>
                  <p className="mt-1 text-xs font-mono-num text-[#665E54] dark:text-[#A89E90]">
                    {tr(lang, `Day ${liveProgress.lastCrossed.dayNumber}`, `દિવસ ${liveProgress.lastCrossed.dayNumber}`, `दिन ${liveProgress.lastCrossed.dayNumber}`)} ·{' '}
                    {formatSyncTime(liveProgress.lastCrossed.crossedAt)}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-[#665E54] dark:text-[#A89E90]">
                  {tr(lang, 'No stops crossed yet', 'હજી મુસાફરી શરૂ થવાની છે', 'अभी कोई पड़ाव पार नहीं हुआ')}
                </p>
              )}
            </div>

            {/* Next Stop Ahead */}
            <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62]">
                  {tr(lang, 'Next Stop Ahead', 'હવે પછીનું સ્થળ', 'अगला पड़ाव')}
                </p>
                {liveProgress.nextPending && liveProgress.nextPending.dayNumber !== activeDay.dayNumber && (
                  <button
                    type="button"
                    onClick={() => onSelectDay(liveProgress.nextPending!.dayNumber)}
                    className="text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                  >
                    {tr(lang, `View Day ${liveProgress.nextPending.dayNumber} →`, `દિવસ ${liveProgress.nextPending.dayNumber} જુઓ →`, `दिन ${liveProgress.nextPending.dayNumber} देखें →`)}
                  </button>
                )}
              </div>
              {liveProgress.nextPending ? (
                <>
                  <p className="mt-1 text-sm sm:text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                    {t(liveProgress.nextPending.stop.title, lang)}
                  </p>
                  <p className="mt-1 text-xs font-mono-num text-[#665E54] dark:text-[#A89E90]">
                    {tr(lang, `Day ${liveProgress.nextPending.dayNumber}`, `દિવસ ${liveProgress.nextPending.dayNumber}`, `दिन ${liveProgress.nextPending.dayNumber}`)} ·{' '}
                    {liveProgress.nextPending.stop.time}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm font-semibold text-[#2E634D] dark:text-[#8CD4B5]">
                  {tr(lang, 'All 6 Days Completed!', 'બધા ૬ દિવસ પૂર્ણ!', 'सभी 6 दिन पूर्ण!')}
                </p>
              )}
            </div>

            {/* Active Driver & Tonight's Base */}
            <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3.5">
              <p className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {tr(lang, 'At the Wheel Now', 'અત્યારે ડ્રાઇવિંગ', 'अभी ड्राइविंग')}
              </p>
              <p className="mt-1 text-sm sm:text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {liveProgress.currentDriver === 'me'
                  ? tr(lang, 'Son-in-law (Primary)', 'જમાઈ (મુખ્ય)', 'दामाद (मुख्य)')
                  : tr(lang, 'Papa (FIL)', 'પપ્પા (સસરાજી)', 'पापाजी')}
                {liveProgress.shiftMinutes !== null && (
                  <span className="ml-1.5 font-mono-num text-xs text-[#2E634D] dark:text-[#6EC29E]">
                    · {liveProgress.shiftMinutes}m
                  </span>
                )}
              </p>
              <p className="mt-1 text-xs text-[#665E54] dark:text-[#A89E90] truncate">
                {activeVehicle.name}
              </p>
            </div>
          </div>
        </section>

        {/* Two-Way Comfort & Chai Nudge Card (One-Tap Request to Driver) */}
        {(() => {
          const curNudge = elderComfort.currentNudge;
          const isPending = curNudge?.status === 'active';
          const isAck = curNudge?.status === 'acknowledged';

          const triggerNudge = (kind: ElderNudgeKind) => {
            onSendElderNudge(kind, {
              senderRole: nudgeSenderRole,
              note: nudgeNoteDraft.trim() || undefined,
              dayNumber: liveProgress.nextPending?.dayNumber ?? activeDay.dayNumber,
              stopId: liveProgress.nextPending?.stop.id,
              stopTitle: liveProgress.nextPending
                ? t(liveProgress.nextPending.stop.title, lang)
                : undefined,
            });
            setNudgeNoteDraft('');
          };

          return (
            <section
              aria-label={tr(lang, 'Comfort & Chai Request', 'આરામ અને ચા વિનંતી', 'आराम और चाय अनुरोध')}
              className="rounded-3xl border border-[#E5D3B3] dark:border-[#4D3B1D] bg-white dark:bg-[#1B1815] p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(201,125,32,0.06)] dark:shadow-none"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#FDF5E7] dark:bg-[#2B2112] text-[#9A5810] dark:text-[#F4B972]">
                    <HeartHandshake className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9A5810] dark:text-[#F4B972]">
                      {tr(lang, 'Direct Line to Driver', 'ડ્રાઇવરને સીધો સંદેશ', 'ड्राइवर को सीधा संदेश')}
                    </p>
                    <h2 className="text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {tr(
                        lang,
                        'Need Tea, Washroom or a Quick Halt?',
                        'ચા, વોશરૂમ કે આરામ માટે બ્રેક જોઈએ છે?',
                        'चाय, वॉशरूम या आराम के लिए रुकना है?',
                      )}
                    </h2>
                  </div>
                </div>

                {/* Who is tapping selector */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {
                        role: 'nana_nani' as const,
                        label: tr(lang, 'Nana / Nani', 'નાના / નાની', 'नाना / नानी'),
                      },
                      {
                        role: 'dada_dadi' as const,
                        label: tr(lang, 'Mummy / Papa', 'મમ્મી / પપ્પા', 'मम्मी / पापा'),
                      },
                    ] as const
                  ).map((who) => (
                    <button
                      key={who.role}
                      type="button"
                      onClick={() => setNudgeSenderRole(who.role)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        nudgeSenderRole === who.role
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#DFD2BA] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B]'
                      }`}
                    >
                      {who.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Two-Way Feedback Banner */}
              {curNudge && (
                <div
                  role="status"
                  className={`rounded-2xl border px-4 py-3.5 text-sm sm:text-base flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    isPending
                      ? 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#5E451F] text-[#7D470C] dark:text-[#F4C983]'
                      : isAck
                        ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#9EC5B2] dark:border-[#2F5A46] text-[#204938] dark:text-[#8CD4B5]'
                        : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] text-[#3F3A34] dark:text-[#D5CCC0]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold flex flex-wrap items-center gap-2">
                      <span>
                        {isPending
                          ? tr(
                              lang,
                              'Sent to Driver · Waiting for reply',
                              'ડ્રાઇવરને મોકલ્યું · જવાબની રાહ છે',
                              'ड्राइवर को भेजा · जवाब की प्रतीक्षा',
                            )
                          : isAck
                            ? tr(
                                lang,
                                `Driver Confirmed${typeof curNudge.etaMinutes === 'number' ? ` · Stopping in ~${curNudge.etaMinutes} min` : ''}`,
                                `ડ્રાઇવરે વાંચ્યું${typeof curNudge.etaMinutes === 'number' ? ` · ~${curNudge.etaMinutes} મિનિટમાં રોકાશે` : ''}`,
                                `ड्राइवर ने देखा${typeof curNudge.etaMinutes === 'number' ? ` · ~${curNudge.etaMinutes} मिनट में रुकेंगे` : ''}`,
                              )
                            : tr(lang, 'Completed / Comfortable', 'પૂર્ણ / આરામદાયક', 'पूर्ण / आरामदायक')}
                      </span>
                      <span className="font-mono-num text-xs opacity-75">
                        ({getElderSenderLabel(curNudge.senderRole, curNudge.senderLabel, lang)} ·{' '}
                        {formatNudgeClock(curNudge.createdAt)})
                      </span>
                    </p>
                    <p className="text-sm opacity-90">
                      {getElderNudgeTitle(curNudge.kind, lang)}
                      {curNudge.note ? ` — “${curNudge.note}”` : ''}
                    </p>
                    {curNudge.driverReply && (
                      <p className="text-sm font-medium pt-0.5">
                        <strong>{tr(lang, 'Driver Reply:', 'ડ્રાઇવર જવાબ:', 'ड्राइवर का जवाब:')}</strong>{' '}
                        {curNudge.driverReply}
                      </p>
                    )}
                  </div>

                  {(isPending || isAck) && (
                    <button
                      type="button"
                      onClick={() => triggerNudge('all_good')}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#1B1815] border border-current/25 text-xs sm:text-sm font-semibold hover:bg-black/5 cursor-pointer shrink-0"
                    >
                      <Smile className="w-4 h-4" />
                      <span>{tr(lang, 'All Good Now ✓', 'હવે બરાબર ✓', 'अब ठीक है ✓')}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Large One-Tap Comfort Request Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerNudge('tea_rest')}
                  className="min-h-[58px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-[#E5C996] dark:border-[#5E451F] bg-[#FDF5E7] dark:bg-[#2B2112] text-[#7D470C] dark:text-[#F4C983] text-sm sm:text-base font-semibold hover:bg-[#F9EBD0] dark:hover:bg-[#382B16] transition-colors cursor-pointer"
                >
                  <Coffee className="w-5 h-5 shrink-0" />
                  <span>{tr(lang, 'Tea / Rest', 'ચા / આરામ', 'चाय / आराम')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerNudge('washroom')}
                  className="min-h-[58px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-[#E8B7A9] dark:border-[#532B24] bg-[#FDF3EF] dark:bg-[#2E1814] text-[#8F2F1B] dark:text-[#F39B87] text-sm sm:text-base font-semibold hover:bg-[#F9E3DC] dark:hover:bg-[#3C201A] transition-colors cursor-pointer"
                >
                  <MapPin className="w-5 h-5 shrink-0" />
                  <span>{tr(lang, 'Washroom Soon', 'વોશરૂમ', 'वॉशरूम')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerNudge('water_stretch')}
                  className="min-h-[58px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-[#BFD2E6] dark:border-[#2C4563] bg-[#F1F6FB] dark:bg-[#162333] text-[#1D3557] dark:text-[#9BC0EE] text-sm sm:text-base font-semibold hover:bg-[#E4EEF8] dark:hover:bg-[#1E3046] transition-colors cursor-pointer"
                >
                  <Droplets className="w-5 h-5 shrink-0" />
                  <span>{tr(lang, 'Water & Stretch', 'પાણી / સ્ટ્રેચ', 'पानी / स्ट्रेच')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerNudge('slow_down')}
                  className="min-h-[58px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-[#DFD2BA] dark:border-[#3D352B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#4F473E] dark:text-[#D5CCC0] text-sm sm:text-base font-semibold hover:bg-[#EFE8DA] dark:hover:bg-[#2E2923] transition-colors cursor-pointer"
                >
                  <Gauge className="w-5 h-5 shrink-0" />
                  <span>{tr(lang, 'Go Gentle', 'ધીમે ચલાવો', 'धीमे चलाएँ')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerNudge('all_good')}
                  className="min-h-[58px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-[#9EC5B2] dark:border-[#2F5A46] bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] text-sm sm:text-base font-semibold hover:bg-[#E0EFE7] dark:hover:bg-[#1E382D] transition-colors cursor-pointer"
                >
                  <Smile className="w-5 h-5 shrink-0" />
                  <span>{tr(lang, 'All Good ✓', 'બધું બરાબર ✓', 'सब ठीक ✓')}</span>
                </button>
              </div>

              {/* Optional Quick Note Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!nudgeNoteDraft.trim()) return;
                  triggerNudge('tea_rest');
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={nudgeNoteDraft}
                  onChange={(e) => setNudgeNoteDraft(e.target.value)}
                  maxLength={160}
                  placeholder={tr(
                    lang,
                    'Optional note for driver (e.g. "Warm masala chai at next stall")',
                    'ડ્રાઇવર માટે ટૂંકો સંદેશ (દા.ત. "આગળ ગરમ ચા માટે રોકો")',
                    'ड्राइवर के लिए छोटा संदेश (जैसे "अगले स्टॉल पर गरम चाय पीनी है")',
                  )}
                  className="flex-1 min-h-[46px] rounded-xl border border-[#DFD2BA] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
                <button
                  type="submit"
                  disabled={!nudgeNoteDraft.trim()}
                  className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-white text-sm font-semibold hover:bg-[#162944] disabled:opacity-45 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{tr(lang, 'Send Note', 'સંદેશ મોકલો', 'संदेश भेजें')}</span>
                </button>
              </form>
            </section>
          );
        })()}

        {/* Big Tap 6-Day Selector */}
        <section aria-label={tr(lang, 'Select Trip Day', 'દિવસ પસંદ કરો', 'दिन चुनें')}>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {tripDays.map((day) => {
              const isSelected = day.dayNumber === activeDay.dayNumber;
              const doneForDay = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
              return (
                <button
                  key={day.dayNumber}
                  type="button"
                  onClick={() => onSelectDay(day.dayNumber)}
                  className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] border-[#1D3557] dark:border-[#4A76B0] shadow-sm'
                      : 'bg-white dark:bg-[#1B1815] text-[#1D1A17] dark:text-[#F4EFE6] border-[#E4DBCB] dark:border-[#302A24] hover:bg-[#F5EFE4] dark:hover:bg-[#25201B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        isSelected ? 'text-[#F4B972]' : 'text-[#C4452B] dark:text-[#F07C62]'
                      }`}
                    >
                      {tr(lang, `Day ${day.dayNumber}`, `દિવસ ${day.dayNumber}`, `दिन ${day.dayNumber}`)}
                    </p>
                    <span
                      className={`font-mono-num text-[11px] font-semibold ${
                        isSelected
                          ? 'text-[#8CD4B5]'
                          : doneForDay === day.stops.length && day.stops.length > 0
                            ? 'text-[#2E634D] dark:text-[#6EC29E]'
                            : 'text-[#847A6D] dark:text-[#9A9083]'
                      }`}
                    >
                      {doneForDay}/{day.stops.length}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold leading-snug">
                    {t(day.dateShort, lang).replace(/^Day \d+\s*·\s*/i, '')}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Big Clear Today's Overview Card */}
        <section className="rounded-3xl border border-[#DFD2BA] dark:border-[#352E28] bg-white dark:bg-[#1B1815] p-5 sm:p-7 space-y-5 shadow-[0_8px_24px_rgba(29,26,23,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#C4452B] dark:text-[#F07C62]">{t(activeDay.dateFull, lang)}</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                {t(activeDay.title, lang)}
              </h1>
              <p className="mt-2 text-base text-[#4F473E] dark:text-[#C5BBB0] leading-relaxed">
                {t(activeDay.routeSummary, lang)}
              </p>
            </div>

            <a
              href={buildFullDayOsmUrl(activeDay.stops)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-base font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors shrink-0"
            >
              <Navigation className="w-5 h-5" />
              <span>{tr(lang, "Open Today's Map", 'આજનો નકશો ખોલો', 'आज का मैप खोलें')}</span>
            </a>
          </div>

          {/* 3 High-Contrast Essentials Cards: Hotel Stay, Weather & Comfort, Drive/Progress */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* Overnight Hotel / Stay */}
            <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                <BedDouble className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
                <span>{tr(lang, "Tonight's Stay", 'આજનું રાત્રિ રોકાણ', 'आज का रात्रि विश्राम')}</span>
              </div>
              <p className="mt-1.5 text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                {t(activeDay.stayBase, lang)}
              </p>
              <p className="mt-1 text-sm font-medium text-[#2E634D] dark:text-[#6EC29E]">
                {t(UI_COPY.itinerary.stayStatusLabels[activeDay.stayStatus], lang)}
              </p>
            </div>

            {/* Weather & Sweater Guidance */}
            <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                <CloudSun className="w-4 h-4 text-[#C97D20] dark:text-[#F4B972]" />
                <span>
                  {weatherMeta ? t(weatherMeta.name, lang) : tr(lang, 'Weather', 'હવામાન', 'मौसम')}
                </span>
              </div>
              {activeWeather && activeWeather.maxTempC !== undefined ? (
                <>
                  <p className="mt-1.5 text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] font-mono-num">
                    {Math.round(activeWeather.maxTempC)}°C / {Math.round(activeWeather.minTempC ?? 14)}°C
                  </p>
                  <p className="mt-1 text-sm text-[#4F473E] dark:text-[#C5BBB0]">
                    {(activeWeather.minTempC ?? 16) <= 15
                      ? tr(
                          lang,
                          'Carry warm shawl/jacket for morning & evening breeze.',
                          'સવાર-સાંજની ઠંડી માટે શાલ અને સ્વેટર સાથે રાખો.',
                          'सुबह-शाम की ठंड के लिए शॉल और स्वेटर साथ रखें।',
                        )
                      : tr(
                          lang,
                          'Pleasant sunny day; light cotton + evening layer.',
                          'સુખદ તડકો; સાંજ માટે હળવું સ્વેટર સાથે રાખો.',
                          'सुहावनी धूप; शाम के लिए हल्का स्वेटर साथ रखें।',
                        )}
                  </p>
                </>
              ) : (
                <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Winter days (~27°C) & cool evenings (~13°C) — keep shawl handy.',
                    'દિવસે હળવો તડકો અને સાંજે ઠંડી — શાલ/સ્વેટર સાથે રાખો.',
                    'दिन में सुहावनी धूप और शाम को ठंड — शॉल/स्वेटर साथ रखें।',
                  )}
                </p>
              )}
            </div>

            {/* Drive & Car Details */}
            <div className="rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                <Car className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
                <span>{activeVehicle.name}</span>
              </div>
              <p className="mt-1.5 text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] font-mono-num">
                {activeDay.totalKm} km · ~{activeDay.pureDriveHours} hrs
              </p>
              <p className="mt-1 text-sm text-[#4F473E] dark:text-[#C5BBB0]">
                {tr(
                  lang,
                  `${crossedCount} of ${activeDay.stops.length} stops completed`,
                  `${activeDay.stops.length} માંથી ${crossedCount} સ્થળો પૂર્ણ`,
                  `${activeDay.stops.length} में से ${crossedCount} स्थान पूर्ण`,
                )}
              </p>
            </div>
          </div>

          {/* Toddler Schedule Summary for Nani & Nanaji */}
          {toddlerRoutine.enabled && (
            <div className="rounded-2xl border border-[#ECE0CA] dark:border-[#4D3B1D] bg-[#FDF9F1] dark:bg-[#251D11] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Baby className="w-5 h-5 text-[#9A5810] dark:text-[#F4B972] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {t(routineSync.idealDepartureTitle, lang)}
                  </p>
                  <p className="mt-0.5 text-sm text-[#5E564C] dark:text-[#C5BBB0]">
                    {tr(
                      lang,
                      `Milk ${formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))} · Lunch ${formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))} · Nap ${routineSync.napWindowLabel}`,
                      `દૂધ ${formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))} · ભોજન ${formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))} · ઊંઘ ${routineSync.napWindowLabel}`,
                      `दूध ${formatMinutes12h(parse24hMinutes(toddlerRoutine.morningMilkTime))} · लंच ${formatMinutes12h(parse24hMinutes(toddlerRoutine.lunchTime))} · झपकी ${routineSync.napWindowLabel}`,
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {noteForDay && (
            <div className="rounded-2xl border border-[#CBE0D4] dark:border-[#29493B] bg-[#EEF5F1] dark:bg-[#162921] px-4 py-3 text-base text-[#1D1A17] dark:text-[#E5F2EC]">
              <strong className="text-[#2E634D] dark:text-[#8CD4B5]">{tr(lang, 'Family Note:', 'પરિવાર નોંધ:', 'परिवार नोट:')} </strong>
              {noteForDay}
            </div>
          )}
        </section>

        {/* Simple Large-Text Stop-by-Stop Timeline (Read-Only) */}
        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
            {tr(lang, "Today's Schedule Step-by-Step", 'આજનો ક્રમવાર કાર્યક્રમ', 'आज का क्रमवार कार्यक्रम')}
          </h2>

          <div className="space-y-3.5">
            {activeDay.stops.map((stop, idx) => {
              const isCrossed = Boolean(crossedStops[stop.id]);
              const isBreak = stop.kind === 'break';
              const driver = stop.defaultDriver ? driverByStop[stop.id] ?? stop.defaultDriver : null;
              const cues = toddlerRoutine.enabled ? routineSync.cuesByStopId[stop.id] ?? [] : [];

              return (
                <article
                  key={stop.id}
                  className={`rounded-2xl border p-5 sm:p-6 ${
                    isCrossed
                      ? 'bg-[#F3F8F5] dark:bg-[#16251E] border-[#9EC5B2] dark:border-[#2C5442]'
                      : isBreak
                        ? 'bg-[#FCF8EE] dark:bg-[#231C11] border-[#E5D3B3] dark:border-[#4D3B1D]'
                        : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold">
                        <span className="font-mono-num text-[#1D3557] dark:text-[#9BC0EE] bg-[#EAEFF5] dark:bg-[#1E2E42] px-2.5 py-1 rounded-lg">
                          {String(idx + 1).padStart(2, '0')}. {stop.time}
                        </span>
                        <span className="text-[#665E54] dark:text-[#B5AA9B]">{t(stop.durationLabel, lang)}</span>
                        {isCrossed && (
                          <span className="inline-flex items-center gap-1 text-[#2E634D] dark:text-[#8CD4B5] bg-[#E3F1EA] dark:bg-[#193328] px-2.5 py-1 rounded-lg">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{tr(lang, 'Done', 'પૂર્ણ', 'पूर्ण')}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                        {t(stop.title, lang)}
                      </h3>
                      <p className="text-base text-[#4F473E] dark:text-[#C5BBB0] leading-relaxed">
                        {t(stop.subtitle, lang)}
                      </p>

                      {(stop.elderTip || stop.toddlerTip) && (
                        <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EAE1D0] dark:border-[#362F28] px-4 py-3 text-sm sm:text-base text-[#3F3A34] dark:text-[#D5CCC0]">
                          <Sun className="w-4 h-4 inline mr-1.5 -mt-0.5 text-[#C97D20] dark:text-[#F4B972]" />
                          {t(stop.elderTip ?? stop.toddlerTip, lang)}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                        {driver && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D3557] dark:text-[#88B4EB]">
                            <UserCheck className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
                            {driver === 'me'
                              ? tr(lang, 'Driver: Son-in-law', 'ડ્રાઇવર: જમાઈ', 'ड्राइवर: दामाद')
                              : tr(lang, 'Driver: Papa (FIL)', 'ડ્રાઇવર: પપ્પા', 'ड्राइवर: पापाजी')}
                          </span>
                        )}

                        {cues.map((cue) => (
                          <span
                            key={`${cue.kind}-${cue.label.en}`}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              cue.kind === 'nap_conflict'
                                ? 'bg-[#FDF3EF] dark:bg-[#2E1814] text-[#8F2F1B] dark:text-[#F39B87] border border-[#E8B7A9] dark:border-[#532B24]'
                                : 'bg-[#FDF4E2] dark:bg-[#2B2112] text-[#9A5810] dark:text-[#F4B972]'
                            }`}
                          >
                            {cue.kind === 'nap_conflict' ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : cue.kind === 'nap' ? (
                              <Moon className="w-3.5 h-3.5" />
                            ) : cue.kind === 'lunch' || cue.kind === 'dinner' ? (
                              <Utensils className="w-3.5 h-3.5" />
                            ) : (
                              <Coffee className="w-3.5 h-3.5" />
                            )}
                            <span>{t(cue.label, lang)}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <a
                      href={buildOpenStreetMapUrl(stop.mapsQuery)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D8CDB9] dark:border-[#3D352E] bg-[#FAF8F4] dark:bg-[#231F1B] text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors shrink-0"
                    >
                      <MapPin className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
                      <span>{tr(lang, 'Map', 'નકશો', 'मैप')}</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
