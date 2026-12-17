import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Baby,
  BedDouble,
  Car,
  Check,
  CheckCircle2,
  CloudSun,
  Coffee,
  Copy,
  Download,
  MapPin,
  Moon,
  Navigation,
  RefreshCw,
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
  Lang,
  ToddlerRoutineConfig,
  TripDay,
  VehicleProfile,
} from '../types/trip';
import type { SyncStatus } from '../hooks/useTripStorage';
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
  syncStatus,
  lastSyncedAt,
  onRefreshSync,
  onExitSimpleView,
}: GrandparentsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [weatherByStop, setWeatherByStop] = useState<Record<string, DayWeatherBrief>>({});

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

        {/* Big Tap 6-Day Selector */}
        <section aria-label={tr(lang, 'Select Trip Day', 'દિવસ પસંદ કરો', 'दिन चुनें')}>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {tripDays.map((day) => {
              const isSelected = day.dayNumber === activeDay.dayNumber;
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
                  <p
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      isSelected ? 'text-[#F4B972]' : 'text-[#C4452B] dark:text-[#F07C62]'
                    }`}
                  >
                    {tr(lang, `Day ${day.dayNumber}`, `દિવસ ${day.dayNumber}`, `दिन ${day.dayNumber}`)}
                  </p>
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
                            key={cue.kind}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FDF4E2] dark:bg-[#2B2112] text-[#9A5810] dark:text-[#F4B972] text-xs font-semibold"
                          >
                            {cue.kind === 'nap' ? (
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
