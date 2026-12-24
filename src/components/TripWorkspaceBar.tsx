import { BookOpen, CalendarDays, MapPin, Pencil, Plus, Send, Sparkles } from 'lucide-react';
import { tr } from '../data/tripData';
import type { Lang, TripMeta, TripStatus } from '../types/trip';
import { formatChapterIndex, partitionTripsForBook } from '../utils/tripChapters';

interface TripWorkspaceBarProps {
  lang: Lang;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  onSelectTrip: (tripId: string) => void;
  onOpenCreateTrip: () => void;
  onOpenEditTrip: () => void;
  onQuickStatusChange: (status: TripStatus) => void;
  onPublishToUpcoming: () => void;
}

const STATUS_STYLES: Record<TripStatus, string> = {
  planning:
    'bg-[#EFF6FF] dark:bg-[#162336] text-[#1D4ED8] dark:text-[#93C5FD] border-[#BFDBFE] dark:border-[#2A4266]',
  active:
    'bg-[#FEF3EC] dark:bg-[#2F1B15] text-[#C4452B] dark:text-[#F4937A] border-[#F6D3C3] dark:border-[#5D3327]',
  completed:
    'bg-[#EEF5F1] dark:bg-[#152820] text-[#2E634D] dark:text-[#8CD4B5] border-[#C9E0D3] dark:border-[#2A4D3E]',
};

export function TripWorkspaceBar({
  lang,
  availableTrips,
  activeTripMeta,
  onSelectTrip,
  onOpenCreateTrip,
  onOpenEditTrip,
  onQuickStatusChange,
  onPublishToUpcoming,
}: TripWorkspaceBarProps) {
  const { orderedTrips, chapterNumberByTripId } = partitionTripsForBook(availableTrips);

  const statusLabel = (status: TripStatus) => {
    if (status === 'planning') return tr(lang, 'Chapter Loading · Plan', 'ચેપ્ટર લોડિંગ · પ્લાન', 'चैप्टर लोडिंग · प्लान');
    if (status === 'active') return tr(lang, 'Chapter Loading · Live', 'ચેપ્ટર લોડિંગ · ચાલુ', 'चैप्टर लोडिंग · लाइव');
    return tr(lang, 'Completed Chapter', 'પૂર્ણ ચેપ્ટર', 'पूर्ण अध्याय');
  };

  return (
    <section
      aria-label={tr(lang, 'Trip Book Chapter Switcher', 'ચેપ્ટર પસંદગી', 'अध्याय चयन')}
      className="bg-[#F5EFE5] dark:bg-[#171411] border-b border-[#E4DBCB] dark:border-[#2B251F]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Chapter Selector + Destination & Dates */}
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B]">
            <BookOpen className="w-4 h-4 text-[#C4452B] shrink-0" />
            <span className="hidden sm:inline">{tr(lang, 'Chapter:', 'ચેપ્ટર:', 'अध्याय:')}</span>
          </div>

          <select
            aria-label={tr(lang, 'Switch trip chapter', 'ચેપ્ટર બદલો', 'अध्याय बदलें')}
            value={activeTripMeta.id}
            onChange={(e) => onSelectTrip(e.target.value)}
            className="min-h-[38px] max-w-[270px] sm:max-w-xs truncate rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] cursor-pointer"
          >
            {orderedTrips.map((trip) => {
              const ch = formatChapterIndex(chapterNumberByTripId[trip.id] ?? 1);
              const suffix =
                trip.status === 'completed'
                  ? tr(lang, 'Completed', 'પૂર્ણ', 'पूर्ण')
                  : tr(lang, 'Loading…', 'લોડિંગ…', 'लोडिंग…');
              return (
                <option key={trip.id} value={trip.id}>
                  Ch. {ch} · {trip.title} ({suffix})
                </option>
              );
            })}
          </select>

          <select
            aria-label={tr(lang, 'Chapter status', 'ચેપ્ટર સ્થિતિ', 'अध्याय स्थिति')}
            value={activeTripMeta.status}
            onChange={(e) => onQuickStatusChange(e.target.value as TripStatus)}
            className={`min-h-[34px] rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer focus:outline-none ${STATUS_STYLES[activeTripMeta.status]}`}
          >
            <option value="planning">{statusLabel('planning')}</option>
            <option value="active">{statusLabel('active')}</option>
            <option value="completed">{statusLabel('completed')}</option>
          </select>

          <span className="hidden md:inline-flex items-center gap-1 text-xs text-[#5E564C] dark:text-[#B5AA9B] truncate">
            <MapPin className="w-3.5 h-3.5 text-[#847A6D] shrink-0" />
            <span className="truncate">{activeTripMeta.destination}</span>
          </span>

          {activeTripMeta.startDate && (
            <span className="hidden lg:inline-flex items-center gap-1 text-xs font-mono-num text-[#6E655A] dark:text-[#9A9083]">
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span>
                {activeTripMeta.startDate}
                {activeTripMeta.endDate && activeTripMeta.endDate !== activeTripMeta.startDate
                  ? ` → ${activeTripMeta.endDate}`
                  : ''}
              </span>
            </span>
          )}
        </div>

        {/* Right: Edit / Post Upcoming / Plan New Trip */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenEditTrip}
            title={tr(lang, 'Edit chapter details', 'ચેપ્ટર વિગતો બદલો', 'अध्याय विवरण बदलें')}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-xs font-medium text-[#1D1A17] dark:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#2E2924] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{tr(lang, 'Details', 'વિગતો', 'विवरण')}</span>
          </button>

          <button
            type="button"
            onClick={onPublishToUpcoming}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#BBD0E6] dark:border-[#2C4666] bg-[#EFF5FB] dark:bg-[#162334] text-xs font-semibold text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#E2EDF8] dark:hover:bg-[#1E314A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{tr(lang, 'Post Plan', 'પોસ્ટ કરો', 'प्लान पोस्ट करें')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateTrip}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] hover:bg-[#AA3720] text-[#FAF8F4] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr(lang, 'Plan New Trip', 'નવો પ્રવાસ પ્લાન', 'नई यात्रा प्लान')}</span>
            <Sparkles className="w-3 h-3 hidden sm:inline opacity-80" />
          </button>
        </div>
      </div>
    </section>
  );
}
