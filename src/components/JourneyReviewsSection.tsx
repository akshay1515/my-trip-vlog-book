import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flag,
  RotateCcw,
  Star,
  Thermometer,
  Trash2,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import {
  buildJourneyWeatherSummaryText,
  computeJourneyWeatherStats,
  formatLoggedTemp,
  type TempUnit,
} from '../utils/journeyWeatherLogger';
import type {
  CrossedStopRecord,
  JourneyStatus,
  JourneyWeatherSnapshot,
  Lang,
  ReviewCategory,
  ReviewVerdict,
  TripDay,
  TripReviewItem,
  VehicleProfile,
} from '../types/trip';
import type { AddTripReviewInput } from '../hooks/useTripStorage';
import { formatINR } from '../hooks/useFuelCalculator';
import { ReviewComposerCard } from './reviews/ReviewComposerCard';
import {
  AUTHOR_PRESETS,
  CATEGORY_LABELS,
  VERDICT_LABELS,
} from './reviews/reviewLabels';
import { WeatherArchivePanel } from './reviews/WeatherArchivePanel';

interface JourneyReviewsSectionProps {
  lang: Lang;
  tripDays: TripDay[];
  crossedStops: Record<string, CrossedStopRecord>;
  activeVehicle: VehicleProfile;
  estimatedFuelTotal: number;
  estimatedTripKm: number;
  journeyStatus: JourneyStatus;
  weatherLog: JourneyWeatherSnapshot[];
  onCaptureWeatherNow: () => void;
  onSetJourneyFinished: (finished: boolean) => void;
  onUpdateJourneySummary: (updates: Partial<JourneyStatus>) => void;
  reviews: TripReviewItem[];
  onAddReview: (input: AddTripReviewInput) => Promise<TripReviewItem>;
  onDeleteReview: (id: string) => Promise<void>;
}

export function JourneyReviewsSection({
  lang,
  tripDays,
  crossedStops,
  activeVehicle,
  estimatedFuelTotal,
  estimatedTripKm,
  journeyStatus,
  weatherLog,
  onCaptureWeatherNow,
  onSetJourneyFinished,
  onUpdateJourneySummary,
  reviews,
  onAddReview,
  onDeleteReview,
}: JourneyReviewsSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReviewCategory>('all');
  const [category, setCategory] = useState<ReviewCategory>('place');
  const [selectedDayNum, setSelectedDayNum] = useState<number>(1);
  const [selectedStopId, setSelectedStopId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [rating, setRating] = useState(5);
  const [author, setAuthor] = useState(AUTHOR_PRESETS[0].value);
  const [verdict, setVerdict] = useState<ReviewVerdict>('must_do');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedGuide, setCopiedGuide] = useState(false);
  const [weatherUnit, setWeatherUnit] = useState<TempUnit>('C');

  const [actualKmDraft, setActualKmDraft] = useState(
    journeyStatus.actualKm ? String(journeyStatus.actualKm) : String(estimatedTripKm),
  );
  const [actualFuelDraft, setActualFuelDraft] = useState(
    journeyStatus.actualFuelSpend ? String(journeyStatus.actualFuelSpend) : String(Math.round(estimatedFuelTotal)),
  );
  const [highlightDraft, setHighlightDraft] = useState(journeyStatus.favoriteHighlight ?? '');
  const [closingNoteDraft, setClosingNoteDraft] = useState(journeyStatus.closingNote ?? '');
  const [summarySaved, setSummarySaved] = useState(false);

  const weatherStats = useMemo(
    () => computeJourneyWeatherStats(weatherLog, lang),
    [weatherLog, lang],
  );

  const journeyProgress = useMemo(() => {
    let total = 0;
    let crossed = 0;
    for (const day of tripDays) {
      total += day.stops.length;
      for (const stop of day.stops) {
        if (crossedStops[stop.id]) crossed += 1;
      }
    }
    return { total, crossed, pct: total > 0 ? Math.round((crossed / total) * 100) : 0 };
  }, [tripDays, crossedStops]);

  const stopLookup = useMemo(() => {
    const map: Record<string, { label: string; dayNumber: number }> = {};
    for (const day of tripDays) {
      for (const stop of day.stops) {
        map[stop.id] = { label: t(stop.title, lang), dayNumber: day.dayNumber };
      }
    }
    return map;
  }, [tripDays, lang]);

  const activeDayStops = useMemo(
    () => tripDays.find((d) => d.dayNumber === selectedDayNum)?.stops ?? [],
    [tripDays, selectedDayNum],
  );

  const filteredReviews = useMemo(() => {
    if (categoryFilter === 'all') return reviews;
    return reviews.filter((r) => r.category === categoryFilter);
  }, [reviews, categoryFilter]);

  const handleSaveWrapUp = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedKm = Number.parseInt(actualKmDraft, 10);
    const parsedFuel = Number.parseInt(actualFuelDraft, 10);
    onUpdateJourneySummary({
      actualKm: Number.isFinite(parsedKm) && parsedKm > 0 ? parsedKm : undefined,
      actualFuelSpend: Number.isFinite(parsedFuel) && parsedFuel >= 0 ? parsedFuel : undefined,
      favoriteHighlight: highlightDraft.trim() || undefined,
      closingNote: closingNoteDraft.trim() || undefined,
    });
    setSummarySaved(true);
    window.setTimeout(() => setSummarySaved(false), 2200);
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 2 || content.trim().length < 4) {
      setFormError(
        tr(
          lang,
          'Please enter a short headline and your tip or review.',
          'કૃપા કરીને શીર્ષક અને તમારો અનુભવ અથવા ટિપ લખો.',
          'कृपया एक संक्षिप्त शीर्षक और अपना अनुभव या टिप लिखें।',
        ),
      );
      return;
    }

    setSubmitting(true);
    try {
      await onAddReview({
        category,
        title: title.trim(),
        content: content.trim(),
        rating,
        author: author.trim() || 'Family Crew',
        verdict,
        dayNumber: category === 'place' || selectedStopId ? selectedDayNum : undefined,
        stopId: selectedStopId || undefined,
      });
      setTitle('');
      setContent('');
      setRating(5);
      setVerdict('must_do');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPostTripGuide = async () => {
    const header = tr(
      lang,
      'KUTCH YATRA — Completed Family Road-Trip Review',
      'કચ્છ યાત્રા — પૂર્ણ થયેલ પરિવાર રોડ-ટ્રિપ રિવ્યુ',
      'कच्छ यात्रा — पूर्ण पारिवारिक रोड-ट्रिप रिव्यू',
    );
    const statsLine = tr(
      lang,
      `Overall Rating: ${journeyStatus.overallRating ?? 5}/5 · Distance: ${journeyStatus.actualKm ?? estimatedTripKm} km · Fuel Spend: ${formatINR(journeyStatus.actualFuelSpend ?? estimatedFuelTotal)}`,
      `કુલ રેટિંગ: ${journeyStatus.overallRating ?? 5}/5 · અંતર: ${journeyStatus.actualKm ?? estimatedTripKm} કિમી · ફ્યુઅલ ખર્ચ: ${formatINR(journeyStatus.actualFuelSpend ?? estimatedFuelTotal)}`,
      `कुल रेटिंग: ${journeyStatus.overallRating ?? 5}/5 · दूरी: ${journeyStatus.actualKm ?? estimatedTripKm} किमी · ईंधन खर्च: ${formatINR(journeyStatus.actualFuelSpend ?? estimatedFuelTotal)}`,
    );
    const highlightLine = journeyStatus.favoriteHighlight
      ? `${tr(lang, 'Favorite Highlight', 'સૌથી ગમતી ક્ષણ', 'सबसे यादगार पल')}: ${journeyStatus.favoriteHighlight}`
      : '';
    const weatherLine =
      weatherStats.snapshotCount > 0 && weatherStats.coldest && weatherStats.warmest
        ? tr(
            lang,
            `Recorded Route Temps: ${formatLoggedTemp(weatherStats.coldest.tempCelsius, weatherUnit)} (${weatherStats.coldest.stopName}) to ${formatLoggedTemp(weatherStats.warmest.tempCelsius, weatherUnit)} (${weatherStats.warmest.stopName})`,
            `નોંધાયેલ તાપમાન: ${formatLoggedTemp(weatherStats.coldest.tempCelsius, weatherUnit)} (${weatherStats.coldest.stopName}) થી ${formatLoggedTemp(weatherStats.warmest.tempCelsius, weatherUnit)} (${weatherStats.warmest.stopName})`,
            `दर्ज तापमान: ${formatLoggedTemp(weatherStats.coldest.tempCelsius, weatherUnit)} (${weatherStats.coldest.stopName}) से ${formatLoggedTemp(weatherStats.warmest.tempCelsius, weatherUnit)} (${weatherStats.warmest.stopName})`,
          )
        : '';
    const reviewLines = reviews.map(
      (r) =>
        `• [${t(CATEGORY_LABELS[r.category], lang)} · ${r.rating}★ · ${t(VERDICT_LABELS[r.verdict], lang)}] ${r.title}: ${r.content} — ${r.author}`,
    );

    const text = [header, statsLine, weatherLine, highlightLine, '', ...reviewLines]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedGuide(true);
    window.setTimeout(() => setCopiedGuide(false), 2400);
  };

  const handleUseWeatherInReview = () => {
    const summaryText = buildJourneyWeatherSummaryText(weatherLog, journeyStatus, lang, weatherUnit);
    if (!summaryText) return;
    if (!journeyStatus.isFinished) {
      onSetJourneyFinished(true);
    }
    setCategory('road');
    setTitle(
      tr(
        lang,
        'Recorded Kutch Route Temperatures & Layering Tip',
        'કચ્છ પ્રવાસમાં નોંધાયેલ તાપમાન અને કપડાં માટે ટિપ',
        'कच्छ यात्रा में दर्ज तापमान और कपड़ों के लिए टिप',
      ),
    );
    setContent(summaryText);
    window.setTimeout(() => {
      document.getElementById('review-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString(
        lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
        {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        },
      );
    } catch {
      return '';
    }
  };

  return (
    <section id="reviews" className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#F5F0E6]/45 dark:bg-[#161412] scroll-mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Journey Finish Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '10. Post-Trip Journal', '૧૦. પ્રવાસ પૂર્ણ થયા પછી', '10. यात्रा के बाद की डायरी')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'Journey Wrap-Up, Tips & Family Reviews',
                'પ્રવાસ પૂર્ણતા, ટિપ્સ અને પરિવારના રિવ્યુ',
                'यात्रा समापन, टिप्स और परिवार के रिव्यू',
              )}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Mark the journey finished after returning home to record mileage, weather history, and family place reviews.',
                'ઘરે પરત ફર્યા પછી પ્રવાસ પૂર્ણ માર્ક કરી કિમી, તાપમાન ઇતિહાસ અને રિવ્યુ સાચવો.',
                'घर लौटने के बाद यात्रा पूर्ण चिह्नित करें और किमी, तापमान रिकॉर्ड तथा परिवार के रिव्यू सहेजें।',
              )}
            </p>
          </div>

          {journeyStatus.isFinished && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyPostTripGuide}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedGuide ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copiedGuide
                    ? tr(lang, 'Post-Trip Guide Copied!', 'ગાઇડ કોપી થઈ ગઈ!', 'यात्रा गाइड कॉपी हो गई!')
                    : tr(lang, 'Copy Tips & Reviews', 'ટિપ્સ અને રિવ્યુ કોપી કરો', 'टिप्स व रिव्यू कॉपी करें')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSetJourneyFinished(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Reopen Trip', 'ફરી ચાલુ કરો', 'यात्रा फिर खोलें')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Pre-Completion Lock / Progress Callout */}
        {!journeyStatus.isFinished ? (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#C97D20] dark:text-[#F4B972]">
                  <Flag className="w-4 h-4" />
                  <span>
                    {journeyStatus.isStarted
                      ? tr(
                          lang,
                          `Journey Active · ${journeyProgress.crossed} of ${journeyProgress.total} places crossed (${journeyProgress.pct}%)`,
                          `પ્રવાસ ચાલુ · ${journeyProgress.crossed}/${journeyProgress.total} સ્થળો પૂર્ણ (${journeyProgress.pct}%)`,
                          `यात्रा जारी · ${journeyProgress.crossed}/${journeyProgress.total} स्थान पूर्ण (${journeyProgress.pct}%)`,
                        )
                      : tr(
                          lang,
                          `Ready to Depart · ${journeyProgress.crossed} of ${journeyProgress.total} places crossed`,
                          `પ્રસ્થાન માટે તૈયાર · ${journeyProgress.crossed}/${journeyProgress.total} સ્થળો પૂર્ણ`,
                          `प्रस्थान के लिए तैयार · ${journeyProgress.crossed}/${journeyProgress.total} स्थान पूर्ण`,
                        )}
                  </span>
                  {journeyStatus.isStarted && (
                    <span className="text-[#2E634D] dark:text-[#6EC29E] font-mono-num">
                      · {tr(
                        lang,
                        `Logging temps (${weatherStats.snapshotCount})`,
                        `તાપમાન નોંધ (${weatherStats.snapshotCount})`,
                        `तापमान रिकॉर्ड (${weatherStats.snapshotCount})`,
                      )}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {journeyStatus.isStarted
                    ? tr(
                        lang,
                        'Ready to unlock Post-Trip Tips & Weather Archive?',
                        'પ્રવાસ પૂર્ણ થયા પછીના રિવ્યુ અને તાપમાન આર્કાઇવ ખોલવા તૈયાર છો?',
                        'यात्रा के बाद के रिव्यू और मौसम आर्काइव खोलने के लिए तैयार हैं?',
                      )
                    : tr(
                        lang,
                        'Start Your Journey to Save Route Temperatures Automatically',
                        'પ્રવાસ શરૂ કરો અને રૂટનું તાપમાન આપમેળે સાચવો',
                        'यात्रा शुरू करें और रूट का तापमान अपने-आप सहेजें',
                      )}
                </h3>
                <p className="text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                  {tr(
                    lang,
                    'Route temperatures are logged automatically once you depart and summarized here when the trip finishes.',
                    'પ્રવાસ શરૂ કરતા જ કચ્છના દરેક પડાવનું તાપમાન આપમેળે અહીં સચવાશે.',
                    'यात्रा शुरू करते ही कच्छ के हर पड़ाव का तापमान अपने-आप यहाँ सहेजा जाएगा।',
                  )}
                </p>
                <div className="pt-2 max-w-md">
                  <div className="w-full h-2 rounded-full bg-[#EFE8DA] dark:bg-[#302A24] overflow-hidden">
                    <div
                      className="h-full bg-[#2E634D] dark:bg-[#499C79] transition-all duration-300"
                      style={{ width: `${journeyProgress.pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
                {journeyStatus.isStarted && (
                  <button
                    type="button"
                    onClick={onCaptureWeatherNow}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBE0D4] dark:border-[#29493B] bg-[#F3F8F5] dark:bg-[#162921] text-[#234E3C] dark:text-[#8CD4B5] text-xs font-semibold hover:bg-[#E4F0EA] dark:hover:bg-[#1F382D] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Thermometer className="w-4 h-4" />
                    <span>{tr(lang, 'Save Temp Reading Now', 'અત્યારનું તાપમાન સાચવો', 'अभी तापमान रीडिंग सहेजें')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onSetJourneyFinished(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#234E3C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{tr(lang, 'Mark Journey Finished Now', 'હવે પ્રવાસ પૂર્ણ માર્ક કરો', 'अभी यात्रा पूर्ण चिह्नित करें')}</span>
                </button>
              </div>
            </div>

            {weatherStats.snapshotCount > 0 && (
              <div id="journey-weather-archive" className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#D8CDB9] dark:border-[#3A332B] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFE8DA] dark:border-[#302A24]">
                  <div>
                    <p className="text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] inline-flex items-center gap-1.5">
                      <Thermometer className="w-4 h-4" />
                      <span>
                        {tr(
                          lang,
                          'Live Recorded Journey Temperatures',
                          'પ્રવાસ દરમિયાન નોંધાયેલ તાપમાન',
                          'यात्रा के दौरान दर्ज लाइव तापमान',
                        )}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-[#665E54] dark:text-[#A89E90]">
                      {journeyStatus.startedAt
                        ? `${tr(lang, 'Recording since', 'શરૂઆત:', 'रिकॉर्डिंग शुरू:')} ${formatDateTime(journeyStatus.startedAt)}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EFE8DA] dark:bg-[#231F1B] text-xs font-mono-num font-semibold">
                      {(['C', 'F'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setWeatherUnit(u)}
                          className={`px-2 py-1 rounded-md cursor-pointer ${
                            weatherUnit === u
                              ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-2xs'
                              : 'text-[#5E564C] dark:text-[#B5AA9B]'
                          }`}
                        >
                          °{u}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyWeatherLog}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-medium text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] cursor-pointer"
                    >
                      {copiedWeather ? <Check className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedWeather ? tr(lang, 'Copied!', 'કોપી થયું!', 'कॉपी हुआ!') : tr(lang, 'Copy', 'કોપી', 'कॉपी')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadWeatherCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] text-xs font-medium text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-3">
                    <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">{tr(lang, 'Checkpoints', 'નોંધાયેલ સમય', 'चेकपॉइंट्स')}</p>
                    <p className="mt-1 font-mono-num text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">{weatherStats.snapshotCount}</p>
                  </div>
                  <div className="rounded-xl bg-[#EEF4FA] dark:bg-[#1E2E42] border border-[#C7D7E8] dark:border-[#2B405D] p-3">
                    <p className="text-[11px] text-[#1D3557] dark:text-[#9BC0EE]">{tr(lang, 'Coldest Logged', 'સૌથી ઠંડું', 'सबसे ठंडा')}</p>
                    <p className="mt-1 font-mono-num text-xl font-semibold text-[#1D3557] dark:text-[#9BC0EE]">
                      {weatherStats.coldest ? formatLoggedTemp(weatherStats.coldest.tempCelsius, weatherUnit) : '—'}
                    </p>
                    {weatherStats.coldest && (
                      <p className="text-[11px] text-[#5E564C] dark:text-[#B5AA9B] truncate">{weatherStats.coldest.stopName}</p>
                    )}
                  </div>
                  <div className="rounded-xl bg-[#FDF2EC] dark:bg-[#2E1814] border border-[#E8C5B5] dark:border-[#532B24] p-3">
                    <p className="text-[11px] text-[#9A3412] dark:text-[#F39B87]">{tr(lang, 'Warmest Logged', 'સૌથી ગરમ', 'सबसे गर्म')}</p>
                    <p className="mt-1 font-mono-num text-xl font-semibold text-[#9A3412] dark:text-[#F39B87]">
                      {weatherStats.warmest ? formatLoggedTemp(weatherStats.warmest.tempCelsius, weatherUnit) : '—'}
                    </p>
                    {weatherStats.warmest && (
                      <p className="text-[11px] text-[#5E564C] dark:text-[#B5AA9B] truncate">{weatherStats.warmest.stopName}</p>
                    )}
                  </div>
                  <div className="rounded-xl bg-[#F3F8F5] dark:bg-[#162921] border border-[#CBE0D4] dark:border-[#29493B] p-3">
                    <p className="text-[11px] text-[#234E3C] dark:text-[#8CD4B5]">{tr(lang, 'Route Average', 'સરેરાશ તાપમાન', 'औसत तापमान')}</p>
                    <p className="mt-1 font-mono-num text-xl font-semibold text-[#234E3C] dark:text-[#8CD4B5]">
                      {weatherStats.overallAvgC !== null ? formatLoggedTemp(weatherStats.overallAvgC, weatherUnit) : '—'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {weatherStats.byStop.map((s) => (
                    <div key={s.stopId} className="rounded-xl border border-[#EFE8DA] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                        <span className="truncate">{s.stopName}</span>
                        <span className="font-mono-num text-[#1D3557] dark:text-[#88B4EB] shrink-0">
                          {formatLoggedTemp(s.latestC, weatherUnit)}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] font-mono-num text-[#665E54] dark:text-[#A89E90] flex items-center justify-between">
                        <span>
                          {formatLoggedTemp(s.minC, weatherUnit)}–{formatLoggedTemp(s.maxC, weatherUnit)}
                        </span>
                        <span>{s.count}x</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* 1. Completed Journey Summary & Actuals Card */}
            <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#9EC5B2] dark:border-[#2F5A46] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFE8DA] dark:border-[#302A24]">
                <div>
                  <p className="text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {tr(lang, 'Journey Completed', 'પ્રવાસ સફળતાપૂર્વક પૂર્ણ', 'यात्रा सफलतापूर्वक पूर्ण')}
                      {journeyStatus.finishedAt ? ` · ${formatDate(journeyStatus.finishedAt)}` : ''}
                    </span>
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(
                      lang,
                      'Kutch Family Journey Wrap-Up',
                      'કચ્છ પરિવાર પ્રવાસ સારાંશ',
                      'कच्छ पारिवारिक यात्रा सारांश',
                    )}
                  </h3>
                </div>

                {/* Overall Star Rating Selector */}
                <div className="flex flex-col items-start sm:items-end gap-1">
                  <span className="text-xs text-[#847A6D] dark:text-[#9A9083]">
                    {tr(lang, 'Overall Trip Rating', 'સંપૂર્ણ પ્રવાસ રેટિંગ', 'संपूर्ण यात्रा रेटिंग')}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= (journeyStatus.overallRating ?? 5);
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => onUpdateJourneySummary({ overallRating: star })}
                          aria-label={tr(
                            lang,
                            `Rate trip ${star} out of 5`,
                            `પ્રવાસને ૫ માંથી ${star} સ્ટાર આપો`,
                            `यात्रा को 5 में से ${star} स्टार दें`,
                          )}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              active ? 'fill-[#C97D20] text-[#C97D20] dark:fill-[#F4B972] dark:text-[#F4B972]' : 'text-[#D8CDB9] dark:text-[#4A4137]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveWrapUp} className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-3">
                  <label htmlFor="actual-km-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                    {tr(lang, 'Actual Odometer (km)', 'ખરેખર અંતર (કિમી)', 'वास्तविक दूरी (किमी)')}
                  </label>
                  <input
                    id="actual-km-input"
                    type="number"
                    min={0}
                    max={20000}
                    value={actualKmDraft}
                    onChange={(e) => setActualKmDraft(e.target.value)}
                    className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 font-mono-num tabular-nums text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                </div>

                <div className="md:col-span-3">
                  <label htmlFor="actual-fuel-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                    {tr(lang, 'Actual Fuel Spent (₹)', 'ખરેખર ફ્યુઅલ ખર્ચ (₹)', 'वास्तविक ईंधन खर्च (₹)')}
                  </label>
                  <input
                    id="actual-fuel-input"
                    type="number"
                    min={0}
                    max={500000}
                    value={actualFuelDraft}
                    onChange={(e) => setActualFuelDraft(e.target.value)}
                    className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 font-mono-num tabular-nums text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label htmlFor="favorite-highlight-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                    {tr(lang, 'Family Favorite Highlight', 'પરિવારની સૌથી યાદગાર ક્ષણ', 'परिवार का सबसे यादगार पल')}
                  </label>
                  <input
                    id="favorite-highlight-input"
                    type="text"
                    maxLength={160}
                    value={highlightDraft}
                    onChange={(e) => setHighlightDraft(e.target.value)}
                    placeholder={tr(
                      lang,
                      'e.g. White Rann sunset bonfire & Road to Heaven',
                      'દા.ત. સફેદ રણ બોનફાયર અને રોડ ટુ હેવન',
                      'उदा. सफ़ेद रण का सूर्यास्त बोनफायर और रोड टू हेवन',
                    )}
                    className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="w-full px-4 py-2 rounded-lg bg-[#2E634D] dark:bg-[#285A45] text-[#FAF8F4] text-xs font-semibold hover:bg-[#234E3C] dark:hover:bg-[#326D54] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {summarySaved
                      ? tr(lang, 'Saved!', 'સાચવ્યું!', 'सहेजा गया!')
                      : tr(lang, 'Save Log', 'સાચવો', 'लॉग सहेजें')}
                  </button>
                </div>

                <div className="md:col-span-12">
                  <label htmlFor="closing-note-input" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
                    {tr(
                      lang,
                      'Closing Family Reflection (Optional)',
                      'પ્રવાસનો સંક્ષિપ્ત અનુભવ (વૈકલ્પિક)',
                      'यात्रा का संक्षिप्त अनुभव (वैकल्पिक)',
                    )}
                  </label>
                  <textarea
                    id="closing-note-input"
                    rows={2}
                    maxLength={600}
                    value={closingNoteDraft}
                    onChange={(e) => setClosingNoteDraft(e.target.value)}
                    placeholder={tr(
                      lang,
                      'How did the pace, stays, routes, and family comfort feel overall?',
                      'સમયપત્રક, હોટેલ, રૂટ અને પરિવારના આરામનો એકંદર અનુભવ કેવો રહ્યો?',
                      'यात्रा की गति, होटल, मार्ग और परिवार के आराम का कुल अनुभव कैसा रहा?',
                    )}
                    className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] resize-y"
                  />
                </div>
              </form>
            </div>

            <WeatherArchivePanel
              lang={lang}
              journeyStatus={journeyStatus}
              weatherLog={weatherLog}
              weatherStats={weatherStats}
              weatherUnit={weatherUnit}
              onChangeWeatherUnit={setWeatherUnit}
              stopLookup={stopLookup}
              onUseWeatherInReview={handleUseWeatherInReview}
            />

            {/* 2. Split: Add Tip / Review Form (Left) + Published Family Tips & Reviews Feed (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <ReviewComposerCard
                lang={lang}
                tripDays={tripDays}
                activeDayStops={activeDayStops}
                category={category}
                verdict={verdict}
                selectedDayNum={selectedDayNum}
                selectedStopId={selectedStopId}
                title={title}
                content={content}
                author={author}
                rating={rating}
                submitting={submitting}
                formError={formError}
                onChangeCategory={setCategory}
                onChangeVerdict={setVerdict}
                onChangeSelectedDayNum={setSelectedDayNum}
                onChangeSelectedStopId={setSelectedStopId}
                onChangeTitle={setTitle}
                onChangeContent={setContent}
                onChangeAuthor={setAuthor}
                onChangeRating={setRating}
                onSubmit={handleAddReview}
              />

              {/* Published Tips & Reviews List */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-lg border border-[#E4DBCB] dark:border-[#302A24]">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        categoryFilter === 'all'
                          ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                          : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {tr(lang, `All (${reviews.length})`, `બધા (${reviews.length})`, `सभी (${reviews.length})`)}
                    </button>
                    {(Object.keys(CATEGORY_LABELS) as ReviewCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          categoryFilter === cat
                            ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                            : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                        }`}
                      >
                        {t(CATEGORY_LABELS[cat], lang)}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReviews.length === 0 ? (
                  <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-8 text-center">
                    <p className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {tr(
                        lang,
                        'No post-trip tips or reviews yet',
                        'હજુ સુધી કોઈ રિવ્યુ અથવા ટિપ ઉમેરેલ નથી',
                        'अभी तक कोई रिव्यू या टिप नहीं जोड़ा गया है',
                      )}
                    </p>
                    <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                      {tr(
                        lang,
                        'Add your first road tip, hotel review, or favorite snack spot using the form on the left.',
                        'ડાબી બાજુના ફોર્મમાંથી તમારો પ્રથમ અનુભવ, હોટેલ રિવ્યુ અથવા રોડ ટિપ ઉમેરો.',
                        'बाईं ओर दिए गए फ़ॉर्म से अपना पहला रोड टिप, होटल रिव्यू या पसंदीदा चाय स्पॉट जोड़ें।',
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredReviews.map((review) => {
                      const linkedStop = review.stopId ? stopLookup[review.stopId] : null;
                      return (
                        <article
                          key={review.id}
                          className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#665E54] dark:text-[#A89E90] mb-1.5">
                                <span className="font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                                  {t(CATEGORY_LABELS[review.category], lang)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className={`font-semibold ${VERDICT_LABELS[review.verdict].tone}`}>
                                  {t(VERDICT_LABELS[review.verdict], lang)}
                                </span>
                                {linkedStop && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {tr(
                                        lang,
                                        `Day ${linkedStop.dayNumber}`,
                                        `દિવસ ${linkedStop.dayNumber}`,
                                        `दिन ${linkedStop.dayNumber}`,
                                      )}
                                      : {linkedStop.label}
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num text-[#C97D20] dark:text-[#F4B972] font-semibold">
                                  {'★'.repeat(review.rating)}
                                  {'☆'.repeat(Math.max(0, 5 - review.rating))}
                                </span>
                              </div>

                              <h5 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                                {review.title}
                              </h5>
                              <p className="mt-1.5 text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed whitespace-pre-line">
                                {review.content}
                              </p>
                              <p className="mt-3 pt-2.5 border-t border-[#EFE8DA] dark:border-[#302A24] text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                                {review.author} · {formatDate(review.createdAt)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => void onDeleteReview(review.id)}
                              title={tr(lang, 'Delete entry', 'દૂર કરો', 'हटाएँ')}
                              className="p-2 rounded-lg text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:bg-[#FBECE8] dark:hover:bg-[#2E1814] transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
