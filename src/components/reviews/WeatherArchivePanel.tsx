import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import { tr } from '../../data/tripData';
import { downloadTextFile } from '../../infrastructure/browser/fileDownload';
import type {
  JourneyStatus,
  JourneyWeatherSnapshot,
  JourneyWeatherTrigger,
  Lang,
} from '../../types/trip';
import {
  buildJourneyWeatherCsv,
  buildJourneyWeatherSummaryText,
  type computeJourneyWeatherStats,
  formatLoggedTemp,
  type TempUnit,
} from '../../utils/journeyWeatherLogger';
import { formatLocalizedDateTime } from './reviewLabels';

interface WeatherArchivePanelProps {
  lang: Lang;
  journeyStatus: JourneyStatus;
  weatherLog: JourneyWeatherSnapshot[];
  weatherStats: ReturnType<typeof computeJourneyWeatherStats>;
  weatherUnit: TempUnit;
  onChangeWeatherUnit: (unit: TempUnit) => void;
  stopLookup: Record<string, { label: string; dayNumber: number }>;
  onUseWeatherInReview: () => void;
}

export function WeatherArchivePanel({
  lang,
  journeyStatus,
  weatherLog,
  weatherStats,
  weatherUnit,
  onChangeWeatherUnit,
  stopLookup,
  onUseWeatherInReview,
}: WeatherArchivePanelProps) {
  const [copiedWeather, setCopiedWeather] = useState(false);
  const [showAllCheckpoints, setShowAllCheckpoints] = useState(false);

  const sortedWeatherLog = useMemo(
    () =>
      [...weatherLog].sort(
        (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
      ),
    [weatherLog],
  );

  const handleCopyWeatherLog = async () => {
    const text = buildJourneyWeatherSummaryText(weatherLog, journeyStatus, lang, weatherUnit);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard error
    }
    setCopiedWeather(true);
    window.setTimeout(() => setCopiedWeather(false), 2400);
  };

  const handleDownloadWeatherCsv = () => {
    if (weatherLog.length === 0) return;
    downloadTextFile(
      buildJourneyWeatherCsv(weatherLog),
      'kutch-yatra-weather-log.csv',
      'text/csv;charset=utf-8;',
    );
  };

  const formatTriggerLabel = (trigger: JourneyWeatherTrigger) => {
    switch (trigger) {
      case 'journey_start':
        return tr(lang, 'Journey Started', 'પ્રવાસ શરૂ', 'यात्रा शुरू');
      case 'journey_end':
        return tr(lang, 'Journey Ended', 'પ્રવાસ પૂર્ણ', 'यात्रा समाप्त');
      case 'stop_crossed':
        return tr(lang, 'Stop Crossed', 'સ્થળ પૂર્ણ', 'स्थान पूर्ण');
      case 'auto_interval':
        return tr(lang, 'Auto Checkpoint', 'ઓટો નોંધ', 'ऑटो रिकॉर्ड');
      case 'manual':
        return tr(lang, 'Manual Reading', 'મેન્યુઅલ નોંધ', 'मैन्युअल रीडिंग');
    }
  };

  return (
    <div
      id="journey-weather-archive"
      className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#D8CDB9] dark:border-[#302A24] p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFE8DA] dark:border-[#302A24]">
        <div>
          <p className="text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] inline-flex items-center gap-1.5">
            <Thermometer className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
            <span>
              {tr(
                lang,
                'Saved Journey Weather & Temperatures',
                'પ્રવાસ દરમિયાન સાચવેલ હવામાન અને તાપમાન',
                'यात्रा के दौरान सहेजा गया मौसम और तापमान',
              )}
            </span>
          </p>
          <h4 className="mt-1 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
            {tr(lang, 'Post-Trip Temperature Archive', 'પ્રવાસ તાપમાન આર્કાઇવ', 'यात्रा तापमान आर्काइव')}
          </h4>
          {(journeyStatus.startedAt || journeyStatus.finishedAt) && (
            <p className="mt-1 text-xs text-[#665E54] dark:text-[#A89E90]">
              {journeyStatus.startedAt
                ? `${tr(lang, 'Recorded from', 'શરૂ:', 'रिकॉर्ड शुरू:')} ${formatLocalizedDateTime(journeyStatus.startedAt, lang)}`
                : ''}
              {journeyStatus.finishedAt
                ? ` → ${formatLocalizedDateTime(journeyStatus.finishedAt, lang)}`
                : ''}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EFE8DA] dark:bg-[#231F1B] text-xs font-mono-num font-semibold">
            {(['C', 'F'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChangeWeatherUnit(u)}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  weatherUnit === u
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-2xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B]'
                }`}
              >
                °{u}
              </button>
            ))}
          </div>
          {weatherStats.snapshotCount > 0 && (
            <>
              <button
                type="button"
                onClick={onUseWeatherInReview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Use in Review', 'રિવ્યુમાં વાપરો', 'रिव्यू में उपयोग करें')}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyWeatherLog}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#FAF8F4] dark:hover:bg-[#2C2721] transition-colors cursor-pointer"
              >
                {copiedWeather ? (
                  <Check className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedWeather
                    ? tr(lang, 'Copied!', 'કોપી થયું!', 'कॉपी हुआ!')
                    : tr(lang, 'Copy Temps', 'તાપમાન કોપી', 'कॉपी करें')}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDownloadWeatherCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#FAF8F4] dark:hover:bg-[#2C2721] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </>
          )}
        </div>
      </div>

      {weatherStats.snapshotCount === 0 ? (
        <p className="text-sm text-[#5E564C] dark:text-[#B5AA9B]">
          {tr(
            lang,
            'No weather snapshots were logged during this run. Reopen the trip and click Start Journey to record live temperatures.',
            'આ પ્રવાસ દરમિયાન કોઈ તાપમાન નોંધાયું નથી. તાપમાન સાચવવા માટે પ્રવાસ ફરી ચાલુ કરીને "પ્રવાસ શરૂ કરો" પર ક્લિક કરો.',
            'इस यात्रा में कोई तापमान रिकॉर्ड नहीं हुआ। लाइव तापमान सहेजने के लिए यात्रा फिर खोलकर "यात्रा शुरू करें" चुनें।',
          )}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
              <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                {tr(lang, 'Saved Checkpoints', 'સાચવેલ નોંધો', 'सहेजे गए रिकॉर्ड')}
              </p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {weatherStats.snapshotCount}
              </p>
              <p className="text-[11px] text-[#665E54] dark:text-[#A89E90]">
                {weatherStats.totalReadingsCount} {tr(lang, 'stop readings', 'સ્થળ રીડિંગ્સ', 'स्टॉप रीडिंग')}
              </p>
            </div>
            <div className="rounded-xl bg-[#EEF4FA] dark:bg-[#1E2E42] border border-[#C7D7E8] dark:border-[#2B405D] p-3.5">
              <p className="text-[11px] font-medium text-[#1D3557] dark:text-[#9BC0EE]">
                {tr(lang, 'Coldest Temp', 'સૌથી ઠંડું', 'सबसे ठंडा')}
              </p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {weatherStats.coldest
                  ? formatLoggedTemp(weatherStats.coldest.tempCelsius, weatherUnit)
                  : '—'}
              </p>
              {weatherStats.coldest && (
                <p className="text-[11px] text-[#5E564C] dark:text-[#B5AA9B] truncate">
                  {weatherStats.coldest.stopName} · {formatLocalizedDateTime(weatherStats.coldest.recordedAt, lang)}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-[#FDF2EC] dark:bg-[#2E1814] border border-[#E8C5B5] dark:border-[#532B24] p-3.5">
              <p className="text-[11px] font-medium text-[#9A3412] dark:text-[#F39B87]">
                {tr(lang, 'Warmest Temp', 'સૌથી ગરમ', 'सबसे गर्म')}
              </p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-[#9A3412] dark:text-[#F07C62]">
                {weatherStats.warmest
                  ? formatLoggedTemp(weatherStats.warmest.tempCelsius, weatherUnit)
                  : '—'}
              </p>
              {weatherStats.warmest && (
                <p className="text-[11px] text-[#5E564C] dark:text-[#B5AA9B] truncate">
                  {weatherStats.warmest.stopName} · {formatLocalizedDateTime(weatherStats.warmest.recordedAt, lang)}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-[#F3F8F5] dark:bg-[#162921] border border-[#CBE0D4] dark:border-[#29493B] p-3.5">
              <p className="text-[11px] font-medium text-[#234E3C] dark:text-[#8CD4B5]">
                {tr(lang, 'Trip Average', 'સરેરાશ', 'औसत')}
              </p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-[#234E3C] dark:text-[#6EC29E]">
                {weatherStats.overallAvgC !== null
                  ? formatLoggedTemp(weatherStats.overallAvgC, weatherUnit)
                  : '—'}
              </p>
              <p className="text-[11px] text-[#5E564C] dark:text-[#B5AA9B]">
                {tr(lang, 'Across all stops', 'બધા સ્થળોમાં', 'सभी पड़ावों पर')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {weatherStats.byStop.map((s) => (
              <div
                key={s.stopId}
                className="rounded-xl border border-[#EFE8DA] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  <span className="truncate">{s.stopName}</span>
                  <span className="font-mono-num text-[#1D3557] dark:text-[#88B4EB] shrink-0">
                    {formatLoggedTemp(s.avgC, weatherUnit)}
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-mono-num text-[#665E54] dark:text-[#A89E90] flex items-center justify-between">
                  <span>
                    {formatLoggedTemp(s.minC, weatherUnit)} – {formatLoggedTemp(s.maxC, weatherUnit)}
                  </span>
                  <span>{s.count}x</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#EFE8DA] dark:border-[#302A24]">
            <button
              type="button"
              onClick={() => setShowAllCheckpoints((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors cursor-pointer"
            >
              {showAllCheckpoints ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              <span>
                {showAllCheckpoints
                  ? tr(lang, 'Hide chronological checkpoints', 'બધી નોંધો છુપાવો', 'सभी चेकपॉइंट्स छिपाएं')
                  : tr(
                      lang,
                      `Inspect all ${sortedWeatherLog.length} recorded checkpoints`,
                      `બધી ${sortedWeatherLog.length} નોંધો જુઓ`,
                      `सभी ${sortedWeatherLog.length} रिकॉर्ड देखें`,
                    )}
              </span>
            </button>

            {showAllCheckpoints && (
              <div className="mt-3 max-h-72 overflow-y-auto space-y-2 pr-1">
                {sortedWeatherLog.map((snap) => {
                  const readingList = Object.values(snap.readings);
                  const temps = readingList.map((r) => r.tempCelsius);
                  const minT = temps.length > 0 ? Math.min(...temps) : null;
                  const maxT = temps.length > 0 ? Math.max(...temps) : null;
                  const linkedStopLabel = snap.stopId ? stopLookup[snap.stopId]?.label : null;
                  return (
                    <div
                      key={snap.id}
                      className="rounded-xl border border-[#EFE8DA] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#1B1815] border border-[#D8CDB9] dark:border-[#3A332B] text-[10px] font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                            {formatTriggerLabel(snap.trigger)}
                          </span>
                          {linkedStopLabel && (
                            <span className="font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                              {linkedStopLabel}
                            </span>
                          )}
                          <span className="font-mono-num text-[#665E54] dark:text-[#A89E90]">
                            {formatLocalizedDateTime(snap.recordedAt, lang)}
                          </span>
                        </div>
                        {minT !== null && maxT !== null && (
                          <span className="font-mono-num font-semibold text-[#9A3412] dark:text-[#F07C62]">
                            {formatLoggedTemp(minT, weatherUnit)} – {formatLoggedTemp(maxT, weatherUnit)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#5E564C] dark:text-[#B5AA9B]">
                        {readingList.map((r) => (
                          <span key={r.stopId} className="font-mono-num">
                            {r.stopName}:{' '}
                            <strong className="text-[#1D1A17] dark:text-[#F4EFE6]">
                              {formatLoggedTemp(r.tempCelsius, weatherUnit)}
                            </strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
