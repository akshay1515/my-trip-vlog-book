import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  Eye,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { TripExpenseSummary } from '../application/hooks/useExpenses';
import {
  downloadFamilyMemoryBookHtml,
  type FamilyMemoryBookOptions,
} from '../domain/export/familyMemoryBook';
import type {
  CrossedStopRecord,
  GalleryMediaItem,
  JourneyStatus,
  JourneyWeatherSnapshot,
  Lang,
  TripDay,
  TripMeta,
  TripReviewItem,
  VehicleProfile,
} from '../types/trip';

interface FamilyMemoryBookSectionProps {
  lang: Lang;
  tripDays: TripDay[];
  crossedStops: Record<string, CrossedStopRecord>;
  dayNotes: Record<number, string>;
  dailyHighlights?: Record<number, string>;
  galleryItems: GalleryMediaItem[];
  reviews: TripReviewItem[];
  journeyStatus: JourneyStatus;
  weatherLog: JourneyWeatherSnapshot[];
  activeVehicle: VehicleProfile;
  estimatedKm: number;
  estimatedFuelSpend: number;
  expenseSummary?: TripExpenseSummary;
  expenseCount?: number;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
  chapterNumber?: number;
}

export function FamilyMemoryBookSection({
  lang,
  tripDays,
  crossedStops,
  dayNotes,
  dailyHighlights,
  galleryItems,
  reviews,
  journeyStatus,
  weatherLog,
  activeVehicle,
  estimatedKm,
  estimatedFuelSpend,
  expenseSummary,
  expenseCount = 0,
  tripMeta,
  isKutchTrip = true,
  chapterNumber = 1,
}: FamilyMemoryBookSectionProps) {
  const defaultBookTitle = isKutchTrip
    ? tr(
        lang,
        'Our Kutch Yatra — Six Days Across the Salt Desert',
        'અમારી કચ્છ યાત્રા — સફેદ રણના ૬ યાદગાર દિવસો',
        'हमारी कच्छ यात्रा — सफ़ेद रण के 6 यादगार दिन',
      )
    : tripMeta?.title || 'My Trip Book Chapter';

  const defaultDedication = isKutchTrip
    ? tr(
        lang,
        'For Baby, Parents & Grandparents — moments along NH-27, Mandvi waves & White Rann.',
        'નાનકડી દીકરી, મમ્મી-પપ્પા અને નાની-નાનાજી માટે કચ્છની યાદગાર ક્ષણો.',
        'नन्ही परी, माता-पिता और नाना-नानी के लिए कच्छ की अनमोल यादें।',
      )
    : `${tripMeta?.origin || 'Home'} → ${tripMeta?.destination || 'Destination'}${
        tripMeta?.startDate ? ` · ${tripMeta.startDate}` : ''
      }`;

  const [bookTitle, setBookTitle] = useState(defaultBookTitle);
  const [dedication, setDedication] = useState(defaultDedication);

  useEffect(() => {
    setBookTitle(defaultBookTitle);
    setDedication(defaultDedication);
  }, [tripMeta?.id, defaultBookTitle, defaultDedication]);

  const [includeStatsAndWeather, setIncludeStatsAndWeather] = useState(true);
  const [includeDayChapters, setIncludeDayChapters] = useState(true);
  const [includePhotos, setIncludePhotos] = useState(true);
  const [includeReviews, setIncludeReviews] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [downloadedNotice, setDownloadedNotice] = useState(false);

  const options: FamilyMemoryBookOptions = {
    bookTitle: bookTitle.trim() || defaultBookTitle,
    dedication: dedication.trim() || defaultDedication,
    includeStatsAndWeather,
    includeDayChapters,
    includePhotos,
    includeReviews,
  };

  const photoItems = useMemo(
    () => galleryItems.filter((item) => item.mediaType === 'photo'),
    [galleryItems],
  );

  const crossedCount = useMemo(
    () =>
      tripDays.reduce(
        (sum, day) => sum + day.stops.filter((s) => Boolean(crossedStops[s.id])).length,
        0,
      ),
    [tripDays, crossedStops],
  );

  const noteCount = useMemo(
    () =>
      Object.values(dayNotes).filter((v) => v && v.trim().length > 0).length +
      Object.values(dailyHighlights ?? {}).filter((v) => v && v.trim().length > 0).length,
    [dailyHighlights, dayNotes],
  );

  const handleDownloadBook = () => {
    downloadFamilyMemoryBookHtml({
      lang,
      tripDays,
      crossedStops,
      dayNotes,
      dailyHighlights,
      galleryItems,
      reviews,
      journeyStatus,
      weatherLog,
      activeVehicle,
      estimatedKm,
      estimatedFuelSpend,
      expenseSummary,
      expenseCount,
      options,
    });
    setDownloadedNotice(true);
    window.setTimeout(() => setDownloadedNotice(false), 2600);
  };

  const handlePrintPdf = () => {
    setPreviewOpen(true);
    window.setTimeout(() => {
      window.print();
    }, 260);
  };

  return (
    <section
      id="memory-book"
      className="py-10 lg:py-14 bg-[#FAF8F4] dark:bg-[#12100E] border-b border-[#E4DBCB] dark:border-[#302A24]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 print:hidden">
        <div className="rounded-3xl bg-white dark:bg-[#1B1815] border border-[#DFD2BA] dark:border-[#352F28] p-5 sm:p-7 lg:p-8 shadow-[0_10px_28px_rgba(29,26,23,0.05)] dark:shadow-none">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#EFE8DA] dark:border-[#302A24]">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] mb-1.5">
                <BookOpen className="w-4 h-4" />
                <span>
                  {tr(lang, 'Chapter', 'ચેપ્ટર', 'अध्याय')} {String(chapterNumber).padStart(2, '0')} ·{' '}
                  {tripMeta?.status === 'completed'
                    ? tr(lang, 'Completed Chapter Keepsake', 'પૂર્ણ ચેપ્ટર પુસ્તક', 'पूर्ण अध्याय स्मृति पुस्तक')
                    : tr(lang, 'Chapter Loading · Draft Keepsake', 'ચેપ્ટર લોડિંગ · ડ્રાફ્ટ', 'चैप्टर लोडिंग · ड्राफ्ट')}
                </span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
                {tripMeta?.title || defaultBookTitle} —{' '}
                {tr(lang, 'Chapter Exporter', 'ચેપ્ટર બુક', 'अध्याय पुस्तक')}
              </h2>
              <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
                {tr(
                  lang,
                  'Compile your crossed milestones, day notes, weather extremes, reviews, and uploaded photos into a printable PDF or offline HTML chapter.',
                  'તમારા પૂર્ણ કરેલા સ્થળો, નોંધો, તાપમાન, રિવ્યુ અને ફોટાઓને પ્રિન્ટ કરી શકાય તેવી PDF કે ઓફલાઇન HTML ચેપ્ટરમાં સેવ કરો.',
                  'अपने पूर्ण पड़ाव, नोट्स, मौसम रिकॉर्ड, रिव्यू और फ़ोटो को प्रिंट करने योग्य PDF या ऑफ़लाइन HTML अध्याय में सहेजें।',
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#88B4EB] text-xs sm:text-sm font-semibold hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                <span>{tr(lang, 'Preview Book', 'બુક પ્રિવ્યુ', 'बुक प्रीव्यू')}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>{tr(lang, 'Save / Print PDF', 'PDF સેવ / પ્રિન્ટ કરો', 'PDF सहेजें / प्रिंट करें')}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadBook}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C4452B] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#AA3720] transition-colors cursor-pointer whitespace-nowrap"
              >
                {downloadedNotice ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                <span>
                  {downloadedNotice
                    ? tr(lang, 'Saved Memory Book!', 'બુક ડાઉનલોડ થઈ!', 'मेमोरी बुक सहेजी गई!')
                    : tr(lang, 'Download Keepsake HTML', 'ઓફલાઇન HTML ડાઉનલોડ', 'ऑफ़लाइन HTML डाउनलोड')}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Customize Title & Chapters */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label
                  htmlFor="memory-book-title"
                  className="block text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1.5"
                >
                  {tr(lang, 'Memory Book Title', 'પુસ્તકનું શીર્ષક', 'मेमोरी बुक का शीर्षक')}
                </label>
                <input
                  id="memory-book-title"
                  type="text"
                  maxLength={120}
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
              </div>

              <div>
                <label
                  htmlFor="memory-book-dedication"
                  className="block text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] mb-1.5"
                >
                  {tr(lang, 'Family Dedication Subtitle', 'પરિવાર માટે સંદેશ', 'पारिवारिक समर्पण संदेश')}
                </label>
                <input
                  id="memory-book-dedication"
                  type="text"
                  maxLength={180}
                  value={dedication}
                  onChange={(e) => setDedication(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {[
                  {
                    checked: includeStatsAndWeather,
                    onChange: setIncludeStatsAndWeather,
                    label: tr(lang, 'Journey Stats & Weather Extremes', 'મુસાફરી આંકડા અને તાપમાન', 'यात्रा आँकड़े व मौसम'),
                  },
                  {
                    checked: includeDayChapters,
                    onChange: setIncludeDayChapters,
                    label: tr(lang, '6-Day Stops & Family Notes', '૬ દિવસના સ્થળો અને નોંધો', '6-दिन के पड़ाव व नोट्स'),
                  },
                  {
                    checked: includePhotos,
                    onChange: setIncludePhotos,
                    label: tr(lang, `Uploaded Photos (${photoItems.length})`, `અપલોડ કરેલ ફોટા (${photoItems.length})`, `अपलोड किए फ़ोटो (${photoItems.length})`),
                  },
                  {
                    checked: includeReviews,
                    onChange: setIncludeReviews,
                    label: tr(lang, `Family Tips & Reviews (${reviews.length})`, `પરિવારના રિવ્યુ (${reviews.length})`, `परिवार के रिव्यू (${reviews.length})`),
                  },
                ].map((opt, idx) => (
                  <label
                    key={idx}
                    className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.onChange(e.target.checked)}
                      className="w-4 h-4 accent-[#1D3557]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Live Book Readiness Summary */}
            <div className="lg:col-span-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                  <Sparkles className="w-4 h-4" />
                  <span>{tr(lang, 'Ready inside your book', 'પુસ્તકમાં સામેલ વિગતો', 'पुस्तक में शामिल सामग्री')}</span>
                </span>
                <span className="font-mono-num text-xs text-[#665E54] dark:text-[#A89E90]">
                  19–24 Dec 2026
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3">
                  <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                    {tr(lang, 'Visited Stops', 'પૂર્ણ સ્થળો', 'पूर्ण पड़ाव')}
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                    {crossedCount}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3">
                  <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                    {tr(lang, 'Story Photos', 'ફોટા', 'फ़ोटो')}
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-semibold text-[#C4452B] dark:text-[#F07C62]">
                    {photoItems.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3">
                  <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                    {tr(lang, 'Day Notes', 'દિવસની નોંધ', 'दिन के नोट्स')}
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                    {noteCount}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-3">
                  <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                    {tr(lang, 'Reviews & Temps', 'રિવ્યુ / તાપમાન', 'रिव्यू / मौसम')}
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {reviews.length} / {weatherLog.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Keepsake Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 print:static print:inset-auto print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
          aria-label={options.bookTitle}
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#FAF8F4] text-[#1D1A17] border border-[#DFD2BA] shadow-2xl flex flex-col overflow-hidden print:max-h-none print:border-none print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-white border-b border-[#E4DBCB] flex items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D3557] truncate">
                <BookOpen className="w-4 h-4 text-[#C4452B] shrink-0" />
                <span className="truncate">{options.bookTitle}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D3557] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'Print / PDF', 'પ્રિન્ટ / PDF', 'प्रिंट / PDF')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label={tr(lang, 'Close preview', 'બંધ કરો', 'बंद करें')}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5E564C] hover:bg-[#EFEAE0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
              <header className="rounded-2xl bg-gradient-to-br from-[#1D3557] via-[#243C5A] to-[#8A3321] text-[#FAF8F4] p-6 sm:p-8">
                <p className="font-mono-num text-xs uppercase tracking-widest text-[#F4B972]">
                  {tr(lang, 'Kutch Yatra · Family Keepsake Book', 'કચ્છ યાત્રા · પરિવાર યાદગીરી પુસ્તક', 'कच्छ यात्रा · पारिवारिक स्मृति पुस्तक')}
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-4xl font-semibold leading-tight">
                  {options.bookTitle}
                </h2>
                <p className="mt-2 text-sm text-white/85">{options.dedication}</p>
                <p className="mt-4 pt-3 border-t border-white/20 text-xs font-mono-num text-white/75">
                  {activeVehicle.name} · 19–24 Dec 2026 · {(journeyStatus.actualKm ?? estimatedKm).toLocaleString('en-IN')} km
                  {expenseSummary && expenseCount > 0
                    ? ` · ${tr(lang, 'Logged Spend', 'કુલ ખર્ચ', 'कुल खर्च')} ₹${expenseSummary.totalSpend.toLocaleString('en-IN')}`
                    : ''}
                </p>
              </header>

              {includeDayChapters &&
                tripDays.map((day) => {
                  const note = dayNotes[day.dayNumber]?.trim();
                  const dayHighlight = dailyHighlights?.[day.dayNumber]?.trim();
                  const dayPhotos = includePhotos
                    ? photoItems.filter((p) => p.dayNumber === day.dayNumber)
                    : [];
                  return (
                    <article
                      key={day.dayNumber}
                      className="rounded-2xl bg-white border border-[#E4DBCB] p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EFE8DA] pb-3">
                        <div>
                          <p className="font-mono-num text-xs font-semibold text-[#C4452B]">
                            {t(day.dateFull, lang)} · {day.totalKm} km
                          </p>
                          <h3 className="font-display text-xl font-semibold text-[#1D1A17]">
                            {t(day.title, lang)}
                          </h3>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#2E634D]">
                          {day.stops.filter((s) => Boolean(crossedStops[s.id])).length}/{day.stops.length}
                        </span>
                      </div>

                      {dayHighlight && (
                        <div className="rounded-xl bg-[#EEF5F1] border border-[#CBE0D4] px-3.5 py-2.5 text-xs sm:text-sm text-[#1D3557]">
                          <span className="font-semibold text-[#2E634D] block text-[11px] mb-0.5">
                            {tr(lang, 'AI Day Highlight', 'દિવસની ખાસ વાર્તા', 'दिन की मुख्य कहानी')}
                          </span>
                          {dayHighlight}
                        </div>
                      )}

                      {note && (
                        <p className="rounded-xl bg-[#FDF9F1] border border-[#ECE0CA] px-3.5 py-2 text-xs sm:text-sm text-[#3F3A34]">
                          {note}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {day.stops.map((stop, idx) => (
                          <div
                            key={stop.id}
                            className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                              crossedStops[stop.id]
                                ? 'bg-[#F3F8F5] border-[#BBD8C8] text-[#1D1A17]'
                                : 'bg-[#FAF8F4] border-[#EFE8DA] text-[#5E564C]'
                            }`}
                          >
                            <span className="truncate font-medium">
                              {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                            </span>
                            <span className="font-mono-num text-[11px] shrink-0">
                              {crossedStops[stop.id] ? '✓' : stop.time}
                            </span>
                          </div>
                        ))}
                      </div>

                      {dayPhotos.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {dayPhotos.map((photo) => (
                            <figure
                              key={photo.id}
                              className="rounded-xl overflow-hidden border border-[#E4DBCB] bg-[#FAF8F4]"
                            >
                              <img
                                src={photo.url}
                                alt={photo.caption || t(day.title, lang)}
                                referrerPolicy="no-referrer"
                                className="w-full h-44 object-cover"
                              />
                              {photo.caption && (
                                <figcaption className="px-3 py-2 text-xs text-[#3E3832]">
                                  {photo.caption}
                                </figcaption>
                              )}
                            </figure>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}

              {includeReviews && reviews.length > 0 && (
                <section className="rounded-2xl bg-white border border-[#E4DBCB] p-5 space-y-3">
                  <h3 className="font-display text-xl font-semibold text-[#1D3557]">
                    {tr(lang, 'Family Reviews & Travel Wisdom', 'પરિવારના રિવ્યુ અને ટિપ્સ', 'परिवार के रिव्यू व टिप्स')}
                  </h3>
                  <div className="space-y-2.5">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl bg-[#FAF8F4] border border-[#EFE8DA] p-3.5 text-xs sm:text-sm"
                      >
                        <p className="font-mono-num text-[11px] font-semibold text-[#C97D20]">
                          {'★'.repeat(rev.rating)} · {rev.author}
                        </p>
                        <p className="font-semibold text-[#1D1A17] mt-0.5">{rev.title}</p>
                        <p className="text-[#5E564C] mt-1">{rev.content}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
