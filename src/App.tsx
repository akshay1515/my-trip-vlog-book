import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Feather,
  MapPin,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BookHeader } from './components/book/BookHeader';
import { BookingsPermitsChapter } from './components/book/BookingsPermitsChapter';
import { BookshelfHomeView } from './components/book/BookshelfHomeView';
import { BudgetExpensesChapter } from './components/book/BudgetExpensesChapter';
import { CoverOverviewChapter } from './components/book/CoverOverviewChapter';
import { ItineraryChapter } from './components/book/ItineraryChapter';
import { JournalLocalNotesChapter } from './components/book/JournalLocalNotesChapter';
import {
  MapPinPickerChapter,
  type MapFocusTarget,
} from './components/book/MapPinPickerChapter';
import { NewTripModal } from './components/book/NewTripModal';
import { PackingPrepChapter } from './components/book/PackingPrepChapter';
import { PrintableBookView } from './components/book/PrintableBookView';
import { useFirebaseAuth } from './context/FirebaseContext';
import { useOrganizerBook } from './hooks/useOrganizerBook';
import { useTheme } from './hooks/useTheme';
import type { BookChapterId } from './types/organizerBook';
import { GMP_QUOTA_EVENT } from './utils/gmpQuota';

interface ChapterNavItem {
  id: BookChapterId;
  roman: string;
  label: string;
  shortLabel: string;
  icon: typeof BookOpen;
}

const ALL_CHAPTERS: ChapterNavItem[] = [
  { id: 'cover', roman: 'I', label: 'Overview & Cover', shortLabel: 'Cover', icon: BookOpen },
  {
    id: 'itinerary',
    roman: 'II',
    label: 'Day-by-Day Itinerary',
    shortLabel: 'Itinerary',
    icon: CalendarDays,
  },
  { id: 'map', roman: 'III', label: 'Map & Route', shortLabel: 'Map', icon: MapPin },
  {
    id: 'bookings',
    roman: 'IV',
    label: 'Bookings & Permits',
    shortLabel: 'Bookings',
    icon: Ticket,
  },
  {
    id: 'budget',
    roman: 'V',
    label: 'Budget & Expenses',
    shortLabel: 'Budget',
    icon: Wallet,
  },
  {
    id: 'packing',
    roman: 'VI',
    label: 'Packing & Prep Checklist',
    shortLabel: 'Packing',
    icon: CheckSquare,
  },
  {
    id: 'journal',
    roman: 'VII',
    label: 'Local Food, Crafts & Notes',
    shortLabel: 'Notes',
    icon: Feather,
  },
];

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const auth = useFirebaseAuth();
  const book = useOrganizerBook();
  const { activeTrip } = book;

  const [viewMode, setViewMode] = useState<'bookshelf' | 'book'>('bookshelf');
  const [activeChapter, setActiveChapter] = useState<BookChapterId>('cover');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [newTripOpen, setNewTripOpen] = useState(false);
  const [mapFocusTarget, setMapFocusTarget] = useState<MapFocusTarget | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener(GMP_QUOTA_EVENT, onQuotaExceeded);
    return () => window.removeEventListener(GMP_QUOTA_EVENT, onQuotaExceeded);
  }, []);

  const visibleChapters = useMemo(
    () =>
      ALL_CHAPTERS.filter((ch) =>
        ch.id === 'budget' ? activeTrip.budgetTrackingEnabled : true,
      ),
    [activeTrip.budgetTrackingEnabled],
  );

  // If Budget tracking is turned OFF while user is on Budget chapter, return to Cover
  useEffect(() => {
    if (!activeTrip.budgetTrackingEnabled && activeChapter === 'budget') {
      setActiveChapter('cover');
    }
  }, [activeTrip.budgetTrackingEnabled, activeChapter]);

  const handleFocusOnMap = (lat: number, lng: number, label: string) => {
    setMapFocusTarget({ lat, lng, label, nonce: Date.now() });
    setActiveChapter('map');
    setViewMode('book');
  };

  const openAiPlannerInItinerary = () => {
    setAiDrawerOpen(true);
    setActiveChapter('itinerary');
    setViewMode('book');
  };

  const handleOpenBook = (tripId: string) => {
    book.switchTrip(tripId);
    setViewMode('book');
  };

  const handlePrintFromBookshelf = (tripId: string) => {
    book.switchTrip(tripId);
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#141619] text-[#1E2430] dark:text-[#F2EFE9]">
      {gmpQuotaExceeded && (
        <div className="no-print bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {viewMode === 'bookshelf' ? (
        <BookshelfHomeView
          trips={book.trips}
          activeTripId={activeTrip.id}
          theme={theme}
          user={auth.user}
          authReady={auth.authReady}
          signingIn={auth.signingIn}
          authError={auth.authError}
          cloudSyncStatus={book.cloudSyncStatus}
          cloudSyncError={book.cloudSyncError}
          sharedPreview={book.sharedPreview}
          sharedPreviewLoading={book.sharedPreviewLoading}
          sharedPreviewError={book.sharedPreviewError}
          onToggleTheme={toggleTheme}
          onSignIn={auth.handleSignIn}
          onSignOut={auth.handleSignOut}
          onSyncNow={book.syncAllToCloud}
          onOpenBook={handleOpenBook}
          onPrintBook={handlePrintFromBookshelf}
          onNewTrip={() => setNewTripOpen(true)}
          onDeleteTrip={book.deleteTrip}
          onResetSample={book.resetKutchSample}
          onSetStatus={book.setBookStatus}
          onPublishShareLink={book.publishBookShareLink}
          onImportSharedBook={() => {
            const importedId = book.importSharedBook();
            if (importedId) {
              setActiveChapter('cover');
              setViewMode('book');
            }
          }}
          onDismissSharedPreview={book.dismissSharedPreview}
        />
      ) : (
        <>
          {/* Sticky Editorial Book Header */}
          <BookHeader
            trip={activeTrip}
            trips={book.trips}
            theme={theme}
            signedInUser={auth.user}
            cloudSyncStatus={book.cloudSyncStatus}
            onBackToBookshelf={() => setViewMode('bookshelf')}
            onSignIn={auth.handleSignIn}
            onShareTrip={book.publishBookShareLink}
            onToggleTheme={toggleTheme}
            onSwitchTrip={book.switchTrip}
            onOpenNewTrip={() => setNewTripOpen(true)}
            onDeleteTrip={book.deleteTrip}
            onResetSample={book.resetKutchSample}
            onUpdateFields={book.updateTripFields}
            onPrintBook={() => window.print()}
          />

          {/* Main 2-Column Editorial Book Layout */}
          <div className="no-print max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Desktop Bound-Book Table of Contents Sidebar */}
              <aside className="hidden lg:block lg:col-span-3 sticky top-[120px] space-y-4">
                <div className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-4 shadow-xs space-y-3">
                  <div className="px-2 pt-1 pb-2 border-b border-[#E8E2D8] dark:border-[#2E343E]">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C2593F]">
                      Table of Contents
                    </div>
                    <div className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate mt-0.5">
                      {activeTrip.title}
                    </div>
                  </div>

                  <nav className="space-y-1">
                    {visibleChapters.map((ch) => {
                      const Icon = ch.icon;
                      const active = activeChapter === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setActiveChapter(ch.id)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs transition-all cursor-pointer ${
                            active
                              ? 'bg-[#FAF7F2] dark:bg-[#23272E] text-[#C2593F] dark:text-[#E5836A] font-semibold border border-[#C2593F]/35'
                              : 'text-[#525B6B] dark:text-[#B7BCC6] hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] border border-transparent'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{ch.label}</span>
                          </span>
                          <span className="font-display text-[11px] opacity-65 shrink-0">
                            {ch.roman}
                          </span>
                        </button>
                      );
                    })}
                  </nav>

                  <div className="pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E] px-2 text-[11px] text-[#7B8290] space-y-1">
                    <div className="flex justify-between">
                      <span>Source</span>
                      <span className="font-medium text-[#1E2430] dark:text-[#F2EFE9] truncate max-w-[140px]">
                        {activeTrip.sourcePin.label}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Destination</span>
                      <span className="font-medium text-[#1E2430] dark:text-[#F2EFE9] truncate max-w-[140px]">
                        {activeTrip.destinationPin.label}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Storage</span>
                      <span className="text-[#2D6A4F] dark:text-[#52B788] font-medium">
                        {auth.user
                          ? book.cloudSyncStatus === 'syncing'
                            ? 'Syncing to Cloud'
                            : 'Cloud + Local'
                          : 'Saved locally'}
                      </span>
                    </div>
                  </div>
                </div>
              </aside>

              {/* Active Chapter Canvas */}
              <main key={activeChapter} className="lg:col-span-9 min-w-0 transition-opacity duration-200">
                {activeChapter === 'cover' && (
                  <CoverOverviewChapter
                    trip={activeTrip}
                    onUpdateFields={book.updateTripFields}
                    onNavigateChapter={setActiveChapter}
                    onOpenAiFromCover={openAiPlannerInItinerary}
                  />
                )}

                {activeChapter === 'itinerary' && (
                  <ItineraryChapter
                    trip={activeTrip}
                    aiDrawerOpen={aiDrawerOpen}
                    onToggleAiDrawer={setAiDrawerOpen}
                    onAddDay={book.addDay}
                    onAddStopToDay={book.addStopToDay}
                    onReplaceDayWithAiStops={book.replaceDayWithAiStops}
                    onUpdateStop={book.updateStop}
                    onCycleStopStatus={book.cycleStopStatus}
                    onMoveStop={book.moveStop}
                    onDeleteStop={book.deleteStop}
                    onPinOnMap={book.addIntermediatePin}
                    onFocusStopOnMap={handleFocusOnMap}
                    onSetSourcePin={book.setSourcePin}
                    onSetDestinationPin={book.setDestinationPin}
                  />
                )}

                {activeChapter === 'map' && (
                  <MapPinPickerChapter
                    trip={activeTrip}
                    focusedTarget={mapFocusTarget}
                    onSetSourcePin={book.setSourcePin}
                    onSetDestinationPin={book.setDestinationPin}
                    onAddIntermediatePin={book.addIntermediatePin}
                    onUpdateIntermediatePin={book.updateIntermediatePin}
                    onRemoveIntermediatePin={book.removeIntermediatePin}
                    onOpenAiPlanner={openAiPlannerInItinerary}
                    onNavigateChapter={setActiveChapter}
                  />
                )}

                {activeChapter === 'bookings' && (
                  <BookingsPermitsChapter
                    trip={activeTrip}
                    onAddStay={book.addStay}
                    onUpdateStay={book.updateStay}
                    onToggleStayStatus={book.toggleStayStatus}
                    onDeleteStay={book.deleteStay}
                    onAddTransport={book.addTransport}
                    onUpdateTransport={book.updateTransport}
                    onDeleteTransport={book.deleteTransport}
                    onAddPermit={book.addPermit}
                    onUpdatePermit={book.updatePermit}
                    onCyclePermitStatus={book.cyclePermitStatus}
                    onDeletePermit={book.deletePermit}
                  />
                )}

                {activeChapter === 'budget' && activeTrip.budgetTrackingEnabled && (
                  <BudgetExpensesChapter
                    trip={activeTrip}
                    onSetPlannedBudget={book.setPlannedBudget}
                    onAddExpense={book.addExpense}
                    onDeleteExpense={book.deleteExpense}
                  />
                )}

                {activeChapter === 'packing' && (
                  <PackingPrepChapter
                    trip={activeTrip}
                    onToggleItem={book.togglePackingItem}
                    onAddItem={book.addPackingItem}
                    onAddPackingBatch={book.addPackingItemsBatch}
                    onDeleteItem={book.deletePackingItem}
                  />
                )}

                {activeChapter === 'journal' && (
                  <JournalLocalNotesChapter
                    trip={activeTrip}
                    onAddJournalEntry={book.addJournalEntry}
                    onDeleteJournalEntry={book.deleteJournalEntry}
                    onAddFoodSpot={book.addFoodSpot}
                    onAddFoodSpotsBatch={book.addFoodSpotsBatch}
                    onToggleFoodTried={book.toggleFoodTried}
                    onDeleteFoodSpot={book.deleteFoodSpot}
                    onAddShoppingItem={book.addShoppingItem}
                    onToggleShoppingBought={book.toggleShoppingBought}
                    onDeleteShoppingItem={book.deleteShoppingItem}
                  />
                )}
              </main>
            </div>
          </div>

          {/* Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Mobile Chapter Navigation"
            className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1C1F24]/95 backdrop-blur-md border-t border-[#E8E2D8] dark:border-[#2E343E]"
          >
            <div className="flex items-center justify-around overflow-x-auto px-2 py-2 gap-1">
              {visibleChapters.map((ch) => {
                const Icon = ch.icon;
                const active = activeChapter === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChapter(ch.id)}
                    className={`flex flex-col items-center justify-center min-w-[58px] px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'text-[#C2593F] dark:text-[#E5836A] bg-[#FAF7F2] dark:bg-[#23272E]'
                        : 'text-[#525B6B] dark:text-[#B7BCC6]'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-0.5" />
                    <span className="truncate">{ch.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}

      {/* New Reusable Trip Book Modal */}
      <NewTripModal
        open={newTripOpen}
        onClose={() => setNewTripOpen(false)}
        onCreate={(params) => {
          book.createTrip(params);
          setActiveChapter(params.generatedDays?.length ? 'itinerary' : 'cover');
          setViewMode('book');
        }}
      />

      {/* Print / Save as PDF Multi-Chapter Output */}
      <PrintableBookView trip={activeTrip} />
    </div>
  );
}
