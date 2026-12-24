import {
  Archive,
  BookOpen,
  Check,
  Cloud,
  CloudOff,
  Compass,
  FolderOpen,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { deriveBookStatus } from '../../hooks/useOrganizerBook';
import type { ThemeMode } from '../../hooks/useTheme';
import type { SharedBookSnapshotRecord } from '../../infrastructure/firebase/organizerBookCloudRepository';
import type { BookLifecycleStatus, OrganizerTripBook } from '../../types/organizerBook';
import { ThemeToggle } from '../ThemeToggle';

interface BookshelfHomeViewProps {
  trips: OrganizerTripBook[];
  activeTripId: string;
  theme: ThemeMode;
  user: { uid: string; displayName: string | null; email: string | null; photoURL: string | null } | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  cloudSyncStatus: 'local' | 'syncing' | 'synced' | 'error';
  cloudSyncError: string | null;
  sharedPreview: SharedBookSnapshotRecord | null;
  sharedPreviewLoading: boolean;
  sharedPreviewError: string | null;
  onToggleTheme: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onOpenBook: (tripId: string) => void;
  onPrintBook: (tripId: string) => void;
  onNewTrip: () => void;
  onDeleteTrip: (tripId: string) => void;
  onResetSample: () => void;
  onSetStatus: (tripId: string, status: BookLifecycleStatus) => void;
  onPublishShareLink: (tripId: string) => Promise<{ shareUrl: string }>;
  onImportSharedBook: () => void;
  onDismissSharedPreview: () => void;
}

function getCountdownText(trip: OrganizerTripBook, status: BookLifecycleStatus): string {
  if (status === 'completed') return 'Completed Travelogue';
  const today = new Date();
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(`${trip.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 'Dates flexible';
  const diff = Math.round((start.getTime() - todayDay.getTime()) / (1000 * 60 * 60 * 24));
  if (diff > 1) return `${diff} days to departure`;
  if (diff === 1) return 'Departing tomorrow';
  if (diff === 0) return 'Departing today';
  return 'Active journey';
}

function computeReadiness(trip: OrganizerTripBook): number {
  const totalStops = trip.days.reduce((s, d) => s + d.stops.length, 0);
  const doneStops = trip.days.reduce(
    (s, d) => s + d.stops.filter((st) => st.status === 'Booked' || st.status === 'Visited').length,
    0,
  );
  const packed = trip.packingList.filter((i) => i.packed).length;
  const readyPermits = trip.permits.filter((p) => p.status !== 'Pending').length;
  const denom = totalStops + trip.packingList.length + trip.permits.length;
  if (denom === 0) return 0;
  return Math.round(((doneStops + packed + readyPermits) / denom) * 100);
}

export function BookshelfHomeView({
  trips,
  activeTripId,
  theme,
  user,
  authReady,
  signingIn,
  authError,
  cloudSyncStatus,
  cloudSyncError,
  sharedPreview,
  sharedPreviewLoading,
  sharedPreviewError,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onSyncNow,
  onOpenBook,
  onPrintBook,
  onNewTrip,
  onDeleteTrip,
  onResetSample,
  onSetStatus,
  onPublishShareLink,
  onImportSharedBook,
  onDismissSharedPreview,
}: BookshelfHomeViewProps) {
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<{ tripId?: string; message: string; url?: string } | null>(
    null,
  );

  const enriched = trips.map((trip) => ({
    trip,
    status: deriveBookStatus(trip),
  }));

  const activeOrUpcoming = enriched.filter((x) => x.status !== 'completed');
  const completedChapters = enriched.filter((x) => x.status === 'completed');

  const handleShare = async (tripId: string) => {
    if (!user) {
      setShareNotice({
        tripId,
        message: 'Sign in with Google above to sync & generate a shareable cloud link.',
      });
      return;
    }
    setSharingId(tripId);
    setShareNotice(null);
    try {
      const { shareUrl } = await onPublishShareLink(tripId);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      setCopiedId(tripId);
      setShareNotice({
        tripId,
        message: 'Share link copied to clipboard.',
        url: shareUrl,
      });
      window.setTimeout(() => setCopiedId((curr) => (curr === tripId ? null : curr)), 3000);
    } catch (err) {
      setShareNotice({
        tripId,
        message: err instanceof Error ? err.message : 'Could not publish share link.',
      });
    } finally {
      setSharingId(null);
    }
  };

  return (
    <div className="no-print min-h-screen bg-[#FAF7F2] dark:bg-[#141619] text-[#1E2430] dark:text-[#F2EFE9]">
      {/* Clean 3-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 dark:bg-[#141619]/95 backdrop-blur-md border-b border-[#E8E2D8] dark:border-[#2E343E]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#C2593F] text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0">
              TripBook Library
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#525B6B] dark:text-[#B7BCC6]">
            <a
              href="#upcoming-shelf"
              className="hover:text-[#1E2430] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0"
            >
              Upcoming
            </a>
            <a
              href="#completed-shelf"
              className="hover:text-[#1E2430] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0"
            >
              Travelogues
            </a>
            <button
              type="button"
              onClick={() => onOpenBook(activeTripId)}
              className="hover:text-[#1E2430] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Active Book
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} lang="en" size="sm" />
            <button
              type="button"
              onClick={onNewTrip}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Trip Book
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Shared Book Link Import Banner */}
        {(sharedPreviewLoading || sharedPreview || sharedPreviewError) && (
          <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#C2593F]/40 p-5 sm:p-6">
            {sharedPreviewLoading ? (
              <div className="flex items-center gap-2.5 text-sm text-[#525B6B] dark:text-[#B7BCC6]">
                <Loader2 className="w-4 h-4 animate-spin text-[#C2593F]" />
                Loading shared trip book...
              </div>
            ) : sharedPreviewError ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#C2593F]">{sharedPreviewError}</p>
                <button
                  type="button"
                  onClick={onDismissSharedPreview}
                  className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium cursor-pointer self-start"
                >
                  Dismiss
                </button>
              </div>
            ) : sharedPreview ? (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#C2593F]">
                    Shared by {sharedPreview.sharedByName} · {sharedPreview.region}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                    {sharedPreview.title}
                  </h2>
                  <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] font-mono-num">
                    {sharedPreview.bookData.days.length} days · {sharedPreview.bookData.sourcePin.label} →{' '}
                    {sharedPreview.bookData.destinationPin.label}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onDismissSharedPreview}
                    className="px-3.5 py-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium cursor-pointer"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={onImportSharedBook}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2D6A4F] text-white text-xs font-semibold hover:bg-[#23543E] cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Save Copy to My Bookshelf
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        )}

        {/* Editorial Library Intro & Cloud Sync Bar */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-[#E8E2D8] dark:border-[#2E343E]">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-[#7B8290]">
              Editorial Travel Organizer · {trips.length} {trips.length === 1 ? 'Book' : 'Books'} ·{' '}
              {activeOrUpcoming.length} Upcoming · {completedChapters.length} Completed
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1E2430] dark:text-[#F2EFE9]">
              Your Journeys, Bound by Chapter
            </h1>
            <p className="text-sm text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
              Plan upcoming road trips with interactive route pins and AI itineraries, track bookings and
              permits, and preserve completed travelogues ready to print or share.
            </p>
          </div>

          {/* Firebase Account & Cloud Sync Panel */}
          <div className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-4 flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            {user ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Traveler'}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover border border-[#E8E2D8] dark:border-[#2E343E]"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center text-xs font-semibold">
                      {(user.displayName || user.email || 'T')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate max-w-[180px]">
                      {user.displayName || user.email}
                    </div>
                    <div className="text-[11px] text-[#7B8290] flex items-center gap-1">
                      {cloudSyncStatus === 'syncing' ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-[#C2593F]" />
                          <span>Syncing books...</span>
                        </>
                      ) : cloudSyncStatus === 'error' ? (
                        <span className="text-[#C2593F]">Sync issue</span>
                      ) : (
                        <>
                          <Cloud className="w-3 h-3 text-[#2D6A4F] dark:text-[#52B788]" />
                          <span>Cloud synced</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onSyncNow()}
                    disabled={cloudSyncStatus === 'syncing'}
                    className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] whitespace-nowrap cursor-pointer"
                  >
                    Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    title="Sign out"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#C2593F] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <CloudOff className="w-4 h-4 text-[#7B8290] shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                      Saved on this device
                    </div>
                    <div className="text-[11px] text-[#7B8290]">
                      Sign in for multi-device sync &amp; share links
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!authReady || signingIn}
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-semibold hover:bg-[#2F3748] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {signingIn ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" />
                  )}
                  Sign in with Google
                </button>
              </>
            )}
          </div>
        </section>

        {(authError || cloudSyncError || shareNotice) && (
          <div className="rounded-xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#525B6B] dark:text-[#B7BCC6]">
              {shareNotice?.message || authError || cloudSyncError}
            </span>
            {shareNotice?.url && (
              <span className="font-mono-num text-[11px] text-[#2D6A4F] dark:text-[#52B788] truncate max-w-md">
                {shareNotice.url}
              </span>
            )}
          </div>
        )}

        {/* Shelf 1: Active & Upcoming Journeys */}
        <section id="upcoming-shelf" className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                Active &amp; Upcoming Chapters
              </h2>
              <p className="text-xs text-[#7B8290]">
                Open any trip book to refine routes, itineraries, permits, and packing.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6] hover:bg-white dark:hover:bg-[#1C1F24] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Kutch Sample
            </button>
          </div>

          {activeOrUpcoming.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-8 text-center space-y-3">
              <Compass className="w-8 h-8 text-[#C2593F] mx-auto" />
              <div className="font-display text-lg font-semibold">
                No upcoming trip chapters yet
              </div>
              <p className="text-xs text-[#7B8290] max-w-md mx-auto">
                Start a new custom journey with Gemini AI or reopen a completed travelogue chapter.
              </p>
              <button
                type="button"
                onClick={onNewTrip}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Plan Next Trip
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeOrUpcoming.map(({ trip, status }) => {
                const readiness = computeReadiness(trip);
                const countdown = getCountdownText(trip, status);
                return (
                  <article
                    key={trip.id}
                    className="rounded-2xl overflow-hidden bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] flex flex-col"
                  >
                    <div className="relative h-44 bg-[#1E2430] overflow-hidden">
                      <img
                        src={trip.coverImage}
                        alt={trip.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <div className="text-[11px] text-white/80 truncate">
                          {trip.region} · {countdown}
                        </div>
                        <h3 className="font-display text-xl font-semibold truncate mt-0.5">
                          {trip.title}
                        </h3>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="text-xs text-[#7B8290] font-mono-num">
                          {trip.startDate} → {trip.endDate} · {trip.days.length} days ·{' '}
                          {trip.travelerCount} travelers
                        </div>
                        <div className="text-xs text-[#525B6B] dark:text-[#B7BCC6] truncate">
                          {trip.sourcePin.label} → {trip.destinationPin.label}
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] text-[#7B8290] font-mono-num">
                            <span>Trip readiness</span>
                            <span>{readiness}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E8E2D8] dark:bg-[#2E343E] overflow-hidden">
                            <div
                              className="h-full bg-[#C2593F]"
                              style={{ width: `${readiness}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenBook(trip.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Open Book
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleShare(trip.id)}
                            disabled={sharingId === trip.id}
                            title="Copy cloud share link"
                            className="p-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#C2593F] cursor-pointer"
                          >
                            {sharingId === trip.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : copiedId === trip.id ? (
                              <Check className="w-3.5 h-3.5 text-[#2D6A4F]" />
                            ) : (
                              <Share2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetStatus(trip.id, 'completed')}
                            title="Mark trip completed"
                            className="p-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#2D6A4F] cursor-pointer"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                          {trips.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteTrip(trip.id)}
                              title="Delete trip book"
                              className="p-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#C2593F] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Shelf 2: Completed Chapters (Travelogue Archive) */}
        <section id="completed-shelf" className="space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
              Completed Chapters &amp; Travelogues
            </h2>
            <p className="text-xs text-[#7B8290]">
              Finished journeys archived with field journal notes, expenses, and printable PDF layout.
            </p>
          </div>

          {completedChapters.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-6 text-xs text-[#7B8290]">
              Completed trips will appear here once marked finished or after their return date passes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {completedChapters.map(({ trip }) => {
                const totalSpend = trip.expenses.reduce((s, e) => s + e.amount, 0);
                const photoCount = trip.journalEntries.filter((j) => Boolean(j.photoDataUrl)).length;
                return (
                  <article
                    key={trip.id}
                    className="rounded-2xl overflow-hidden bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] flex flex-col"
                  >
                    <div className="relative h-40 bg-[#1E2430] overflow-hidden">
                      <img
                        src={trip.coverImage}
                        alt={trip.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <div className="text-[11px] text-white/80 truncate">
                          Travelogue · {trip.region}
                        </div>
                        <h3 className="font-display text-xl font-semibold truncate mt-0.5">
                          {trip.title}
                        </h3>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5 text-xs text-[#525B6B] dark:text-[#B7BCC6]">
                        <div className="font-mono-num text-[#7B8290]">
                          {trip.startDate} → {trip.endDate} · {trip.days.length} days
                        </div>
                        <div className="font-mono-num">
                          {trip.journalEntries.length} journal notes · {photoCount} photos
                          {trip.budgetTrackingEnabled
                            ? ` · ₹${totalSpend.toLocaleString('en-IN')} spent`
                            : ''}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenBook(trip.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-semibold hover:bg-[#2F3748] cursor-pointer whitespace-nowrap"
                        >
                          Read Travelogue
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPrintBook(trip.id)}
                            title="Print / Save PDF Travelogue"
                            className="p-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#C2593F] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShare(trip.id)}
                            disabled={sharingId === trip.id}
                            title="Copy cloud share link"
                            className="p-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#C2593F] cursor-pointer"
                          >
                            {copiedId === trip.id ? (
                              <Check className="w-3.5 h-3.5 text-[#2D6A4F]" />
                            ) : (
                              <Share2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetStatus(trip.id, 'planning')}
                            title="Move back to upcoming planning"
                            className="px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[11px] font-medium hover:text-[#C2593F] cursor-pointer whitespace-nowrap"
                          >
                            Reopen
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
