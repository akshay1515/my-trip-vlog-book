import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Cloud,
  CloudOff,
  Pencil,
  Send,
  Share2,
} from 'lucide-react';
import { LanguageDropdown } from './LanguageDropdown';
import { ThemeToggle } from './ThemeToggle';
import { tr } from '../data/tripData';
import type { SyncStatus } from '../hooks/useTripStorage';
import type { Lang, TripMeta, TripStatus } from '../types/trip';
import { formatChapterIndex, partitionTripsForBook } from '../utils/tripChapters';

interface TripWorkspaceBarProps {
  lang: Lang;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectLang: (lang: Lang) => void;
  isSignedIn: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  authError: string | null;
  onBackToBookshelf: () => void;
  onSelectTrip: (tripId: string) => void;
  onOpenEditTrip: () => void;
  onQuickStatusChange: (status: TripStatus) => void;
  onShareOrExport: () => void;
  onPublishToUpcoming: () => void;
  onOpenCloudSync: () => void;
}

const STATUS_STYLES: Record<TripStatus, string> = {
  planning:
    'bg-[#EFF6FF] dark:bg-[#162336] text-[#1D4ED8] dark:text-[#93C5FD] border-[#BFDBFE] dark:border-[#2A4266]',
  active:
    'bg-[#FFF7ED] dark:bg-[#2F1B12] text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-[#5D3320]',
  completed:
    'bg-[#F0FDF4] dark:bg-[#14261B] text-[#15803D] dark:text-[#4ADE80] border-[#BBF7D0] dark:border-[#244932]',
};

export function TripWorkspaceBar({
  lang,
  availableTrips,
  activeTripMeta,
  theme,
  onToggleTheme,
  onSelectLang,
  isSignedIn,
  syncStatus,
  syncError,
  authError,
  onBackToBookshelf,
  onSelectTrip,
  onOpenEditTrip,
  onQuickStatusChange,
  onShareOrExport,
  onPublishToUpcoming,
  onOpenCloudSync,
}: TripWorkspaceBarProps) {
  const { orderedTrips, chapterNumberByTripId } = partitionTripsForBook(availableTrips);
  const currentCh = formatChapterIndex(chapterNumberByTripId[activeTripMeta.id] ?? 1);

  const statusLabel = (status: TripStatus) => {
    if (status === 'planning') return tr(lang, 'Loading · Plan', 'લોડિંગ · પ્લાન', 'लोडिंग · प्लान');
    if (status === 'active') return tr(lang, 'Loading · Live', 'લોડિંગ · ચાલુ', 'लोडिंग · लाइव');
    return tr(lang, 'Completed', 'પૂર્ણ', 'पूर्ण');
  };

  return (
    <header
      aria-label={tr(lang, 'Chapter Header', 'ચેપ્ટર હેડર', 'अध्याय हेडर')}
      className="sticky top-0 z-40 bg-[#FAF8F5]/95 dark:bg-[#111315]/95 backdrop-blur-sm border-b border-[#E5DFD3] dark:border-[#2A2F37] print:hidden"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Back to Bookshelf + Chapter Selector / Title / Dates / Status */}
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBackToBookshelf}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#181B1F] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{tr(lang, 'Bookshelf', 'બુકશેલ્ફ', 'बुकशेल्फ़')}</span>
          </button>

          <select
            aria-label={tr(lang, 'Switch trip chapter', 'ચેપ્ટર બદલો', 'अध्याय बदलें')}
            value={activeTripMeta.id}
            onChange={(e) => onSelectTrip(e.target.value)}
            className="min-h-[38px] max-w-[210px] sm:max-w-[290px] truncate rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#181B1F] px-2.5 py-1.5 font-display text-xs sm:text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-[#C2410C] cursor-pointer"
          >
            {orderedTrips.map((trip) => {
              const ch = formatChapterIndex(chapterNumberByTripId[trip.id] ?? 1);
              return (
                <option key={trip.id} value={trip.id}>
                  Ch. {ch} · {trip.title}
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

          {activeTripMeta.startDate && (
            <span className="hidden xl:inline-flex items-center gap-1 text-xs font-mono-num text-[#71717A] dark:text-[#A1A1AA]">
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span>
                Ch. {currentCh} · {activeTripMeta.startDate}
                {activeTripMeta.endDate && activeTripMeta.endDate !== activeTripMeta.startDate
                  ? ` – ${activeTripMeta.endDate}`
                  : ''}
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={onOpenEditTrip}
            title={tr(lang, 'Edit chapter details', 'ચેપ્ટર વિગતો બદલો', 'अध्याय विवरण बदलें')}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Post / Share & Export / Cloud Sync / Theme / Lang */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onPublishToUpcoming}
            title={tr(lang, 'Post to Upcoming Board', 'આગામી બોર્ડ પર પોસ્ટ કરો', 'आगामी बोर्ड पर पोस्ट करें')}
            className="hidden md:inline-flex min-h-[36px] items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#181B1F] text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F3EFE8] dark:hover:bg-[#20242A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#F97316]" />
            <span>{tr(lang, 'Post', 'પોસ્ટ', 'पोस्ट')}</span>
          </button>

          <button
            type="button"
            onClick={onShareOrExport}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-[#FAF8F5] dark:text-[#111315] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{tr(lang, 'Share / Export', 'શેર / એક્સપોર્ટ', 'शेयर / एक्सपोर्ट')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCloudSync}
            aria-label={tr(lang, 'Cloud sync', 'ક્લાઉડ સિંક', 'क्लाउड सिंक')}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E5DFD3] dark:border-[#2A2F37] bg-white dark:bg-[#181B1F] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] whitespace-nowrap cursor-pointer"
          >
            {syncError || authError ? (
              <AlertCircle className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#F97316]" />
            ) : syncStatus === 'offline' || !isSignedIn ? (
              <CloudOff className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
            )}
            <span className="hidden xl:inline">
              {isSignedIn
                ? tr(lang, 'Synced', 'સિંક', 'सिंक')
                : tr(lang, 'Sync', 'સિંક', 'सिंक')}
            </span>
          </button>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} lang={lang} />
          <LanguageDropdown lang={lang} onSelectLang={onSelectLang} size="sm" />
        </div>
      </div>
    </header>
  );
}
