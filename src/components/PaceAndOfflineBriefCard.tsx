import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudDownload,
  Compass,
  Fuel,
  HardDriveDownload,
  Save,
  Sunset,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import type {
  CachedDayBrief,
  CrossedStopRecord,
  Lang,
  PacePlannerSettings,
  TripDay,
  TripMeta,
} from '../types/trip';
import {
  analyzeDayPaceAndSunset,
  getSignalBadgeLabel,
} from '../utils/paceAndSunsetEngine';
import { formatMinutes12h } from '../utils/toddlerRoutineSync';

interface PaceAndOfflineBriefCardProps {
  lang: Lang;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  paceSettings: PacePlannerSettings;
  cachedDayBriefs: Record<number, CachedDayBrief>;
  onSetDayDepartureShift: (dayNumber: number, shiftMinutes: number) => void;
  onSetSunsetAlertThreshold: (minutes: number) => void;
  onCacheDayBrief: (dayNumber: number, lang: Lang, offlineNote?: string) => void;
  onCacheAllDayBriefs: (lang: Lang) => void;
  onUpdateCachedBriefNote: (dayNumber: number, note: string, lang: Lang) => void;
  onOpenDayPlan: (dayNumber: number) => void;
  onOpenOfflineMapGuide: () => void;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
}

const SHIFT_PRESETS = [-30, 0, 30, 60, 90] as const;
const BUFFER_PRESETS = [25, 35, 45] as const;

export function PaceAndOfflineBriefCard({
  lang,
  tripDays,
  selectedDay,
  onSelectDay,
  crossedStops,
  paceSettings,
  cachedDayBriefs,
  onSetDayDepartureShift,
  onSetSunsetAlertThreshold,
  onCacheDayBrief,
  onCacheAllDayBriefs,
  onUpdateCachedBriefNote,
  onOpenDayPlan,
  onOpenOfflineMapGuide,
  tripMeta,
  isKutchTrip = true,
}: PaceAndOfflineBriefCardProps) {
  const [focusedDay, setFocusedDay] = useState<number>(selectedDay);
  const [noteDraft, setNoteDraft] = useState('');
  const [showStopsPreview, setShowStopsPreview] = useState(false);

  useEffect(() => {
    setFocusedDay(selectedDay);
  }, [selectedDay]);

  const analysesByDay = useMemo(() => {
    const out: Record<number, ReturnType<typeof analyzeDayPaceAndSunset>> = {};
    for (const day of tripDays) {
      out[day.dayNumber] = analyzeDayPaceAndSunset(day, crossedStops, paceSettings, {
        isKutchTrip,
        tripStartDate: tripMeta?.startDate,
      });
    }
    return out;
  }, [tripDays, crossedStops, paceSettings, isKutchTrip, tripMeta?.startDate]);

  const activeDay = tripDays.find((d) => d.dayNumber === focusedDay) ?? tripDays[0];
  const activeAnalysis = analysesByDay[activeDay.dayNumber];
  const activeBrief = cachedDayBriefs[activeDay.dayNumber];
  const cachedCount = tripDays.filter((d) => Boolean(cachedDayBriefs[d.dayNumber])).length;
  const currentShift = paceSettings.departureShiftByDay[activeDay.dayNumber] ?? 0;

  useEffect(() => {
    setNoteDraft(cachedDayBriefs[activeDay.dayNumber]?.offlineNote ?? '');
  }, [activeDay.dayNumber, cachedDayBriefs]);

  const handleSaveNote = (e: FormEvent) => {
    e.preventDefault();
    onUpdateCachedBriefNote(activeDay.dayNumber, noteDraft, lang);
  };

  const riskBadgeClass = (risk: 'comfortable' | 'tight' | 'at_risk') => {
    if (risk === 'at_risk') {
      return 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]';
    }
    if (risk === 'tight') {
      return 'bg-[#FDF5E7] dark:bg-[#2B2112] border-[#ECD5AC] dark:border-[#5E451F] text-[#7D470C] dark:text-[#F4C983]';
    }
    return 'bg-[#EEF5F1] dark:bg-[#162921] border-[#9EC5B2] dark:border-[#2F5A46] text-[#204938] dark:text-[#8CD4B5]';
  };

  const riskLabel = (risk: 'comfortable' | 'tight' | 'at_risk') => {
    if (risk === 'at_risk') return tr(lang, 'Sunset Risk', 'સૂર્યાસ્ત જોખમ', 'सूर्यास्त जोखिम');
    if (risk === 'tight') return tr(lang, 'Tight Margin', 'ઓછો સમય', 'कम अंतर');
    return tr(lang, 'On Pace', 'સમયસર', 'समय पर');
  };

  const formatCacheTime = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <section
      id="pace-sunset"
      aria-label={tr(
        lang,
        'Schedule Pace, Sunset Catcher and Offline Briefs',
        'સમય ગતિ, સૂર્યાસ્ત અને ઓફલાઇન બ્રીફ',
        'समय गति, सूर्यास्त व ऑफ़लाइन ब्रीफ़',
      )}
      className="py-10 sm:py-14 border-t border-[#E4DBCB] dark:border-[#302A24]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C4452B] dark:text-[#F07C62] inline-flex items-center gap-1.5">
              <Sunset className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'Schedule Pace · Sunset Catcher · Zero-Network Cache',
                  'પ્રવાસ ગતિ · સૂર્યાસ્ત સમય · ઝીરો-નેટવર્ક કેશ',
                  'यात्रा गति · सूर्यास्त समय · ज़ीरो-नेटवर्क कैश',
                )}
              </span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'Golden-Hour Pace Alerts & Offline Day Briefs',
                'સૂર્યાસ્ત એલર્ટ અને ઓફલાઇન દિવસ બ્રીફ',
                'सूर्यास्त अलर्ट और ऑफ़लाइन डे ब्रीफ़',
              )}
            </h2>
            <p className="text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Check if delays affect White Rann or Mandvi sunset, and pre-cache all 6 day briefs to family phones before entering zero-network stretches.',
                'મોડા નીકળવાથી સફેદ રણ કે માંડવી સૂર્યાસ્ત પર અસર પડશે કે નહીં તે તપાસો અને ઝીરો-નેટવર્ક વિસ્તાર પહેલાં બધા ૬ દિવસ ઓફલાઇન સેવ કરો.',
                'देखें कि देरी से सफ़ेद रण या मांडवी सूर्यास्त पर क्या असर पड़ेगा, और बिना नेटवर्क वाले क्षेत्रों से पहले सभी 6 दिनों का ब्रीफ़ सेव करें।',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Buffer selector */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BA] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] px-2.5 py-1.5 text-xs">
              <span className="text-[#665E54] dark:text-[#A89E90] font-medium">
                {tr(lang, 'Sunset Buffer:', 'બફર:', 'बफ़र:')}
              </span>
              {BUFFER_PRESETS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onSetSunsetAlertThreshold(min)}
                  className={`px-2 py-0.5 rounded-md font-mono-num font-semibold cursor-pointer transition-colors ${
                    paceSettings.sunsetAlertThresholdMin === min
                      ? 'bg-[#1D3557] text-white'
                      : 'text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]'
                  }`}
                >
                  {min}m
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onCacheAllDayBriefs(lang)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2E634D] text-white text-xs sm:text-sm font-semibold hover:bg-[#234E3C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <CloudDownload className="w-4 h-4" />
              <span>
                {cachedCount === tripDays.length
                  ? tr(
                      lang,
                      `Refresh All ${tripDays.length} Cached Days ✓`,
                      `બધા ${tripDays.length} દિવસ અપડેટ ✓`,
                      `सभी ${tripDays.length} दिन रीफ़्रेश ✓`,
                    )
                  : tr(
                      lang,
                      `Cache All ${tripDays.length} Days Offline (${cachedCount}/${tripDays.length})`,
                      `બધા ${tripDays.length} દિવસ ઓફલાઇન સેવ (${cachedCount}/${tripDays.length})`,
                      `सभी ${tripDays.length} दिन ऑफ़लाइन सेव (${cachedCount}/${tripDays.length})`,
                    )}
              </span>
            </button>
          </div>
        </div>

        {/* 6-Day Sunset & Signal Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {tripDays.map((day) => {
            const analysis = analysesByDay[day.dayNumber];
            const isSelected = day.dayNumber === activeDay.dayNumber;
            const isCached = Boolean(cachedDayBriefs[day.dayNumber]);
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => {
                  setFocusedDay(day.dayNumber);
                  onSelectDay(day.dayNumber);
                }}
                className={`text-left rounded-2xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] text-white shadow-sm'
                    : 'bg-white dark:bg-[#1B1815] border-[#E4DBCB] dark:border-[#302A24] text-[#1D1A17] dark:text-[#F4EFE6] hover:border-[#1D3557]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                  <span className={isSelected ? 'text-[#F4B972]' : 'text-[#C4452B] dark:text-[#F07C62]'}>
                    {tr(lang, `Day ${day.dayNumber}`, `દિવસ ${day.dayNumber}`, `दिन ${day.dayNumber}`)}
                  </span>
                  <span
                    className={`font-mono-num text-[11px] ${
                      isSelected
                        ? 'text-white/90'
                        : analysis.risk === 'at_risk'
                          ? 'text-[#C4452B] dark:text-[#F07C62]'
                          : analysis.risk === 'tight'
                            ? 'text-[#C97D20] dark:text-[#F4B972]'
                            : 'text-[#2E634D] dark:text-[#6EC29E]'
                    }`}
                  >
                    {riskLabel(analysis.risk)}
                  </span>
                </div>

                <p className="text-xs font-medium truncate">
                  {t(analysis.sunsetReport.viewpoint.name, lang)}
                </p>

                <div className="flex items-center justify-between gap-1 text-[11px] font-mono-num opacity-85">
                  <span>☀ {analysis.sunsetTimeStr}</span>
                  <span>
                    {analysis.signalProfile.risk === 'dead_zone'
                      ? 'No Net'
                      : analysis.signalProfile.risk === 'patchy'
                        ? 'Low Net'
                        : '4G'}
                    {isCached ? ' · ✓' : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Selected Day Split Card: Left Pace & Sunset, Right Zero-Network Cache */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Schedule Pace & Sunset Catcher */}
          <div className="lg:col-span-7 rounded-2xl border border-[#DFD2BA] dark:border-[#352F28] bg-white dark:bg-[#1B1815] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62]">
                  {t(activeDay.dateFull, lang)}
                </p>
                <h3 className="mt-0.5 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {activeAnalysis.sunsetStop
                    ? t(activeAnalysis.sunsetStop.title, lang)
                    : t(activeDay.title, lang)}
                </h3>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold ${riskBadgeClass(
                  activeAnalysis.risk,
                )}`}
              >
                {activeAnalysis.risk === 'comfortable' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                <span>{riskLabel(activeAnalysis.risk)}</span>
              </span>
            </div>

            {/* Key Astronomical & Arrival Numbers */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#EAE1D0] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3">
                <p className="text-[11px] font-medium text-[#665E54] dark:text-[#A89E90]">
                  {tr(lang, 'Golden Hour', 'ગોલ્ડન અવર', 'गोल्डन आवर')}
                </p>
                <p className="mt-1 font-mono-num text-sm font-semibold text-[#C97D20] dark:text-[#F4B972]">
                  {activeAnalysis.goldenWindowStr}
                </p>
              </div>

              <div className="rounded-xl border border-[#EAE1D0] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3">
                <p className="text-[11px] font-medium text-[#665E54] dark:text-[#A89E90]">
                  {tr(lang, 'Local Sunset', 'સ્થાનિક સૂર્યાસ્ત', 'स्थानीय सूर्यास्त')}
                </p>
                <p className="mt-1 font-mono-num text-sm font-semibold text-[#C4452B] dark:text-[#F07C62]">
                  {activeAnalysis.sunsetTimeStr}
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#EAE1D0] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] p-3">
                <p className="text-[11px] font-medium text-[#665E54] dark:text-[#A89E90]">
                  {tr(lang, 'Projected Arrival', 'અંદાજિત આગમન', 'अनुमानित पहुँच')}
                </p>
                <p className="mt-1 font-mono-num text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                  {formatMinutes12h(activeAnalysis.projectedArrivalMinutes)}
                </p>
              </div>
            </div>

            {/* Departure Shift / What-If Delay Simulator */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#3F3A34] dark:text-[#D5CCC0] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB]" />
                  <span>
                    {tr(
                      lang,
                      'Simulate Departure / Traffic Shift (synced):',
                      'પ્રસ્થાન / ટ્રાફિક ફેરફાર તપાસો (સિંક):',
                      'प्रस्थान / ट्रैफ़िक बदलाव जाँचें (सिंक):',
                    )}
                  </span>
                </span>
                <span className="font-mono-num text-[#665E54] dark:text-[#A89E90]">
                  {currentShift === 0
                    ? tr(lang, 'On scheduled time', 'નિયત સમય મુજબ', 'निर्धारित समय पर')
                    : currentShift < 0
                      ? tr(lang, `${Math.abs(currentShift)}m earlier`, `${Math.abs(currentShift)} મિ. વહેલા`, `${Math.abs(currentShift)} मि. पहले`)
                      : tr(lang, `+${currentShift}m later`, `+${currentShift} મિ. મોડું`, `+${currentShift} मि. देरी`)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {SHIFT_PRESETS.map((shiftMin) => {
                  const selected = currentShift === shiftMin;
                  return (
                    <button
                      key={shiftMin}
                      type="button"
                      onClick={() => onSetDayDepartureShift(activeDay.dayNumber, shiftMin)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg border font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#DFD2BA] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:border-[#1D3557]/40'
                      }`}
                    >
                      {shiftMin === 0
                        ? tr(lang, 'On Time', 'સમયસર', 'समय पर')
                        : shiftMin < 0
                          ? `${shiftMin}m`
                          : `+${shiftMin}m`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catcher Recommendation Banner */}
            <div
              className={`rounded-xl border px-4 py-3 text-xs sm:text-sm leading-relaxed ${riskBadgeClass(
                activeAnalysis.risk,
              )}`}
            >
              {t(activeAnalysis.recommendation, lang)}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE8DA] dark:border-[#302A24]">
              <span className="text-xs text-[#665E54] dark:text-[#A89E90]">
                {activeAnalysis.paceSource === 'live_crossed'
                  ? tr(
                      lang,
                      'Live pace synced from today’s crossed stop timestamps.',
                      'આજના પૂર્ણ થયેલ સ્થળોના સમય પરથી લાઇવ ગતિ.',
                      'आज के पूर्ण पड़ावों के समय से लाइव गति।',
                    )
                  : tr(
                      lang,
                      'Based on planned timetable + simulated shift.',
                      'નિયત સમયસારણી + અંદાજિત ફેરફાર મુજબ.',
                      'निर्धारित समय-सारणी + अनुमानित बदलाव के अनुसार।',
                    )}
              </span>

              <button
                type="button"
                onClick={() => onOpenDayPlan(activeDay.dayNumber)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>
                  {tr(
                    lang,
                    `Edit Day ${activeDay.dayNumber} Stops →`,
                    `દિવસ ${activeDay.dayNumber} સમયસારણી →`,
                    `दिन ${activeDay.dayNumber} समय-सारणी →`,
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Right 5 Cols: Cached Day Brief for Zero-Network Stretches */}
          <div className="lg:col-span-5 rounded-2xl border border-[#DFD2BA] dark:border-[#352F28] bg-white dark:bg-[#1B1815] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                      activeAnalysis.signalProfile.risk === 'dead_zone'
                        ? 'bg-[#FDF3EF] dark:bg-[#2E1814] text-[#8F2F1B] dark:text-[#F39B87]'
                        : activeAnalysis.signalProfile.risk === 'patchy'
                          ? 'bg-[#FDF5E7] dark:bg-[#2B2112] text-[#7D470C] dark:text-[#F4C983]'
                          : 'bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5]'
                    }`}
                  >
                    {activeAnalysis.signalProfile.risk === 'good' ? (
                      <Wifi className="w-3 h-3" />
                    ) : (
                      <WifiOff className="w-3 h-3" />
                    )}
                    <span>{getSignalBadgeLabel(activeAnalysis.signalProfile.risk, lang)}</span>
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(
                      lang,
                      `Day ${activeDay.dayNumber} Offline Road Brief`,
                      `દિવસ ${activeDay.dayNumber} ઓફલાઇન રોડ બ્રીફ`,
                      `दिन ${activeDay.dayNumber} ऑफ़लाइन रोड ब्रीफ़`,
                    )}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onCacheDayBrief(activeDay.dayNumber, lang, noteDraft)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-semibold text-[#2E634D] dark:text-[#8CD4B5] hover:bg-[#EEF5F1] dark:hover:bg-[#162921] cursor-pointer shrink-0"
                >
                  <HardDriveDownload className="w-3.5 h-3.5" />
                  <span>
                    {activeBrief
                      ? tr(lang, 'Re-Cache ✓', 'અપડેટ ✓', 'री-कैश ✓')
                      : tr(lang, 'Cache Day', 'સેવ કરો', 'सेव करें')}
                  </span>
                </button>
              </div>

              <p className="text-xs leading-relaxed text-[#5E564C] dark:text-[#B5AA9B]">
                <strong className="text-[#1D1A17] dark:text-[#F4EFE6]">
                  {t(activeAnalysis.signalProfile.stretchLabel, lang)}:
                </strong>{' '}
                {t(activeAnalysis.signalProfile.advice, lang)}
              </p>

              {/* Synced Offline Pin / Permit Note */}
              <form onSubmit={handleSaveNote} className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Offline Pin Note (Permit ID, Hotel Phone or Gate Info):',
                    'ઓફલાઇન નોંધ (પરમિટ નં., હોટેલ ફોન કે ગેટ વિગત):',
                    'ऑफ़लाइन नोट (परमिट नं., होटल फ़ोन या गेट जानकारी):',
                  )}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    maxLength={200}
                    placeholder={tr(
                      lang,
                      'e.g. Rann Permit #KR-204 · Resort Gate 2',
                      'દા.ત. રણ પરમિટ #KR-204 · રિસોર્ટ ગેટ ૨',
                      'जैसे रण परमिट #KR-204 · रिज़ॉर्ट गेट 2',
                    )}
                    className="flex-1 min-h-[38px] rounded-xl border border-[#DFD2BA] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-1.5 text-xs text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] focus:outline-none focus:border-[#1D3557]"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1D3557] text-white text-xs font-semibold hover:bg-[#162944] cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'Save', 'સેવ', 'सेव')}</span>
                  </button>
                </div>
              </form>

              {/* Cached Brief Snapshot Status */}
              {activeBrief ? (
                <div className="rounded-xl border border-[#CBE0D4] dark:border-[#29493B] bg-[#EEF5F1] dark:bg-[#162921] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 text-[#204938] dark:text-[#8CD4B5] font-semibold">
                    <span>
                      {tr(
                        lang,
                        `Cached & Cloud-Synced (${activeBrief.totalStops} stops · ${activeBrief.totalKm} km)`,
                        `ઓફલાઇન સેવ અને સિંક (${activeBrief.totalStops} સ્થળો · ${activeBrief.totalKm} કિમી)`,
                        `ऑफ़लाइन सेव व सिंक (${activeBrief.totalStops} पड़ाव · ${activeBrief.totalKm} किमी)`,
                      )}
                    </span>
                    <span className="font-mono-num opacity-80">
                      {formatCacheTime(activeBrief.cachedAt)}
                    </span>
                  </div>

                  <p className="text-[#3F3A34] dark:text-[#D5CCC0]">
                    <strong>{tr(lang, 'Stay:', 'રોકાણ:', 'ठहराव:')}</strong> {activeBrief.stayBase} ·{' '}
                    <strong>{tr(lang, 'Sunset:', 'સૂર્યાસ્ત:', 'सूर्यास्त:')}</strong>{' '}
                    {activeBrief.sunsetTargetTime}
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowStopsPreview((v) => !v)}
                    className="font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                  >
                    {showStopsPreview
                      ? tr(lang, 'Hide Offline Stops List ▲', 'ઓફલાઇન યાદી છુપાવો ▲', 'ऑफ़लाइन सूची छिपाएँ ▲')
                      : tr(lang, 'View Cached Offline Stops ▼', 'સેવ કરેલ ઓફલાઇન યાદી જુઓ ▼', 'सेव ऑफ़लाइन सूची देखें ▼')}
                  </button>

                  {showStopsPreview && (
                    <ul className="space-y-1 pt-1.5 border-t border-[#CBE0D4] dark:border-[#29493B] max-h-40 overflow-y-auto pr-1 text-[11px] text-[#1D1A17] dark:text-[#F4EFE6]">
                      {activeBrief.stopsDigest.map((st) => (
                        <li key={st.id} className="flex items-start justify-between gap-2">
                          <span className="truncate">
                            <span className="font-mono-num font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                              {st.time}
                            </span>{' '}
                            · {st.title}
                          </span>
                          {st.hasCng && (
                            <span className="inline-flex items-center gap-0.5 text-[#2E634D] dark:text-[#6EC29E] font-semibold shrink-0">
                              <Fuel className="w-3 h-3" />
                              CNG
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] p-3 text-xs text-[#665E54] dark:text-[#A89E90]">
                  {tr(
                    lang,
                    'Not cached yet — tap "Cache Day" or "Cache All" on Wi-Fi so this day works offline.',
                    'હજી ઓફલાઇન સેવ નથી — Wi-Fi પર "સેવ કરો" દબાવો જેથી નેટવર્ક વિના પણ ચાલે.',
                    'अभी ऑफ़लाइन सेव नहीं है — वाई-फ़ाई पर "सेव करें" दबाएँ ताकि बिना नेटवर्क भी दिखे।',
                  )}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={onOpenOfflineMapGuide}
                className="font-semibold text-[#2E634D] dark:text-[#6EC29E] hover:underline cursor-pointer"
              >
                {tr(lang, 'Offline Map Guide (OSM) →', 'ઓફલાઇન મેપ ગાઇડ (OSM) →', 'ऑफ़लाइन मैप गाइड (OSM) →')}
              </button>
              <span className="font-mono-num text-[#847A6D] dark:text-[#9A9083]">
                {cachedCount}/{tripDays.length} {tr(lang, 'cached', 'સેવ', 'सेव')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
