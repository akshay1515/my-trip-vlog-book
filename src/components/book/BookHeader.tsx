import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Cloud,
  Loader2,
  LogIn,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { OrganizerTripBook } from '../../types/organizerBook';
import { ThemeToggle } from '../ThemeToggle';

interface BookHeaderProps {
  trip: OrganizerTripBook;
  trips: OrganizerTripBook[];
  theme: ThemeMode;
  signedInUser: { displayName: string | null; email: string | null } | null;
  cloudSyncStatus: 'local' | 'syncing' | 'synced' | 'error';
  onBackToBookshelf: () => void;
  onSignIn: () => Promise<void>;
  onShareTrip: (tripId: string) => Promise<{ shareUrl: string }>;
  onToggleTheme: () => void;
  onSwitchTrip: (tripId: string) => void;
  onOpenNewTrip: () => void;
  onDeleteTrip: (tripId: string) => void;
  onResetSample: () => void;
  onUpdateFields: (
    patch: Partial<
      Pick<
        OrganizerTripBook,
        'title' | 'startDate' | 'endDate' | 'travelerCount' | 'budgetTrackingEnabled' | 'status'
      >
    >,
  ) => void;
  onPrintBook: () => void;
}

function getCountdownLabel(startDate: string, endDate: string): string {
  const today = new Date();
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Dates flexible';
  }
  const diffStart = Math.round((start.getTime() - todayDay.getTime()) / (1000 * 60 * 60 * 24));
  const diffEnd = Math.round((end.getTime() - todayDay.getTime()) / (1000 * 60 * 60 * 24));
  if (diffStart > 1) return `${diffStart} days to departure`;
  if (diffStart === 1) return 'Departing tomorrow';
  if (diffStart === 0) return 'Departure Day';
  if (diffEnd >= 0) return `Day ${Math.abs(diffStart) + 1} in progress`;
  return 'Completed Chapter';
}

export function BookHeader({
  trip,
  trips,
  theme,
  signedInUser,
  cloudSyncStatus,
  onBackToBookshelf,
  onSignIn,
  onShareTrip,
  onToggleTheme,
  onSwitchTrip,
  onOpenNewTrip,
  onDeleteTrip,
  onResetSample,
  onUpdateFields,
  onPrintBook,
}: BookHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [shareHint, setShareHint] = useState<string | null>(null);

  const handleShareClick = async () => {
    if (!signedInUser) {
      setShareHint('Sign in with Google to generate a share link.');
      window.setTimeout(() => setShareHint(null), 4000);
      return;
    }
    setSharing(true);
    setShareHint(null);
    try {
      const { shareUrl } = await onShareTrip(trip.id);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      setCopiedUrl(shareUrl);
      setShareHint('Share link copied to clipboard.');
      window.setTimeout(() => {
        setCopiedUrl(null);
        setShareHint(null);
      }, 3500);
    } catch (err) {
      setShareHint(err instanceof Error ? err.message : 'Unable to generate share link.');
    } finally {
      setSharing(false);
    }
  };

  const totalStops = trip.days.reduce((sum, d) => sum + d.stops.length, 0);
  const visitedOrBookedStops = trip.days.reduce(
    (sum, d) => sum + d.stops.filter((s) => s.status === 'Booked' || s.status === 'Visited').length,
    0,
  );
  const totalPacking = trip.packingList.length;
  const packedCount = trip.packingList.filter((i) => i.packed).length;
  const totalUnits = totalStops + totalPacking + trip.permits.length;
  const readyPermits = trip.permits.filter((p) => p.status !== 'Pending').length;
  const progressPct =
    totalUnits > 0
      ? Math.round(((visitedOrBookedStops + packedCount + readyPermits) / totalUnits) * 100)
      : 0;
  const countdownText = getCountdownLabel(trip.startDate, trip.endDate);

  return (
    <header className="no-print sticky top-0 z-30 bg-[#FAF7F2]/95 dark:bg-[#141619]/95 backdrop-blur-md border-b border-[#E8E2D8] dark:border-[#2E343E]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Left: Back to Bookshelf, Editable Title & Inline Trip Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBackToBookshelf}
                title="Back to Trip Bookshelf"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#C2593F] shrink-0 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bookshelf</span>
              </button>
              <div className="w-9 h-9 rounded-lg bg-[#C2593F] text-white flex items-center justify-center shrink-0 shadow-xs">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={trip.title}
                    onChange={(e) => onUpdateFields({ title: e.target.value })}
                    aria-label="Editable trip title"
                    className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1E2430] dark:text-[#F2EFE9] bg-transparent border-b border-transparent hover:border-[#E8E2D8] dark:hover:border-[#2E343E] focus:border-[#C2593F] focus:outline-none px-0.5 py-0 w-full max-w-[260px] transition-colors"
                  />
                  {/* Reusable Multi-Trip Switcher */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMenuOpen((v) => !v)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6] hover:bg-[#F3EDE3] dark:hover:bg-[#23272E] border border-[#E8E2D8] dark:border-[#2E343E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{trips.length} {trips.length === 1 ? 'Book' : 'Books'}</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>

                    {menuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setMenuOpen(false)}
                        />
                        <div className="absolute left-0 mt-1.5 w-72 rounded-xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-lg z-50 p-1.5 space-y-1">
                          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7B8290]">
                            Your Trip Books
                          </div>
                          {trips.map((item) => {
                            const active = item.id === trip.id;
                            return (
                              <div
                                key={item.id}
                                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs ${
                                  active
                                    ? 'bg-[#FAF7F2] dark:bg-[#23272E] text-[#C2593F] dark:text-[#D97257] font-semibold'
                                    : 'text-[#1E2430] dark:text-[#F2EFE9] hover:bg-[#FAF7F2] dark:hover:bg-[#23272E]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSwitchTrip(item.id);
                                    setMenuOpen(false);
                                  }}
                                  className="flex-1 text-left truncate cursor-pointer"
                                >
                                  <div className="truncate">{item.title}</div>
                                  <div className="text-[11px] font-normal text-[#7B8290] truncate">
                                    {item.region} · {item.days.length}d
                                  </div>
                                </button>
                                {trips.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTrip(item.id)}
                                    title="Delete trip book"
                                    className="p-1 rounded text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                          <div className="pt-1 border-t border-[#E8E2D8] dark:border-[#2E343E] flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setMenuOpen(false);
                                onOpenNewTrip();
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-medium hover:bg-[#A94830] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              New Future Trip
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onResetSample();
                                setMenuOpen(false);
                              }}
                              title="Restore 5-day Kutch sample book"
                              className="px-2 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs text-[#525B6B] dark:text-[#B7BCC6] hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#7B8290] truncate">{trip.region}</p>
              </div>
            </div>

            {/* Editable Dates + Traveler Count */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525B6B] dark:text-[#B7BCC6]">
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E]">
                <Calendar className="w-3.5 h-3.5 text-[#C2593F]" />
                <input
                  type="date"
                  value={trip.startDate}
                  onChange={(e) => onUpdateFields({ startDate: e.target.value })}
                  aria-label="Start date"
                  className="bg-transparent font-mono-num text-xs focus:outline-none w-[108px]"
                />
                <span className="text-[#7B8290]">→</span>
                <input
                  type="date"
                  value={trip.endDate}
                  onChange={(e) => onUpdateFields({ endDate: e.target.value })}
                  aria-label="End date"
                  className="bg-transparent font-mono-num text-xs focus:outline-none w-[108px]"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E]">
                <Users className="w-3.5 h-3.5 text-[#C2593F]" />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={trip.travelerCount}
                  onChange={(e) =>
                    onUpdateFields({
                      travelerCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  aria-label="Traveler count"
                  className="w-9 bg-transparent font-mono-num text-xs font-semibold text-center focus:outline-none"
                />
                <span className="text-[11px] text-[#7B8290]">travelers</span>
              </label>
            </div>
          </div>

          {/* Right: Budget Toggle, Print/PDF, New Trip, Theme */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
            {/* Optional Budget Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={trip.budgetTrackingEnabled}
              onClick={() =>
                onUpdateFields({ budgetTrackingEnabled: !trip.budgetTrackingEnabled })
              }
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                trip.budgetTrackingEnabled
                  ? 'bg-[#C2593F]/10 border-[#C2593F]/40 text-[#C2593F] dark:text-[#E5836A]'
                  : 'bg-white dark:bg-[#1C1F24] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
              }`}
              title="Show or hide Budget & Expenses tab and cost columns"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Budget &amp; Expenses</span>
              <span
                className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded ${
                  trip.budgetTrackingEnabled
                    ? 'bg-[#C2593F] text-white'
                    : 'bg-[#E8E2D8] dark:bg-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                }`}
              >
                {trip.budgetTrackingEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            {signedInUser ? (
              <button
                type="button"
                onClick={() => void handleShareClick()}
                disabled={sharing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[#1E2430] dark:text-[#F2EFE9] text-xs font-medium hover:bg-[#F3EDE3] dark:hover:bg-[#23272E] cursor-pointer whitespace-nowrap shrink-0"
              >
                {sharing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2593F]" />
                ) : copiedUrl ? (
                  <Check className="w-3.5 h-3.5 text-[#2D6A4F]" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-[#C2593F]" />
                )}
                <span>{copiedUrl ? 'Link Copied' : 'Share'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[#1E2430] dark:text-[#F2EFE9] text-xs font-medium hover:bg-[#F3EDE3] dark:hover:bg-[#23272E] cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-[#C2593F]" />
                <span>Sign in Sync</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenNewTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-medium hover:bg-[#2F3748] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Trip</span>
            </button>

            <button
              type="button"
              onClick={onPrintBook}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[#1E2430] dark:text-[#F2EFE9] text-xs font-medium hover:bg-[#F3EDE3] dark:hover:bg-[#23272E] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5 text-[#C2593F]" />
              <span>Print / PDF</span>
            </button>

            <ThemeToggle theme={theme} onToggle={onToggleTheme} lang="en" size="sm" />
          </div>
        </div>

        {/* Subtle Countdown + Book Readiness Progress Bar */}
        <div className="mt-2.5 flex items-center gap-3">
          <div className="flex-1 h-1.5 rounded-full bg-[#E8E2D8] dark:bg-[#2E343E] overflow-hidden">
            <div
              className="h-full bg-[#C2593F] dark:bg-[#D97257] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono-num text-[11px] text-[#7B8290] whitespace-nowrap flex items-center gap-2">
            <span>
              <span className="font-semibold text-[#C2593F]">{countdownText}</span> · {progressPct}% ready · {trip.days.length} days · {totalStops} stops
            </span>
            {signedInUser && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[#2D6A4F] dark:text-[#52B788]">
                <Cloud className="w-3 h-3" />
                {cloudSyncStatus === 'syncing' ? 'Syncing' : 'Cloud'}
              </span>
            )}
          </span>
        </div>
        {shareHint && (
          <div className="mt-1.5 text-[11px] text-[#C2593F] font-medium">{shareHint}</div>
        )}
      </div>
    </header>
  );
}
