import {
  ArrowRight,
  Compass,
  MapPin,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { haversineMeters } from '../../domain/shared/geo';
import type { BookChapterId, OrganizerTripBook } from '../../types/organizerBook';

interface CoverOverviewChapterProps {
  trip: OrganizerTripBook;
  onUpdateFields: (
    patch: Partial<
      Pick<
        OrganizerTripBook,
        | 'title'
        | 'subtitle'
        | 'region'
        | 'travelerSummary'
        | 'seasonNote'
        | 'sunriseTime'
        | 'sunsetTime'
        | 'rannUtsavNote'
        | 'budgetTrackingEnabled'
      >
    >,
  ) => void;
  onNavigateChapter: (chapter: BookChapterId) => void;
  onOpenAiFromCover: () => void;
}

export function CoverOverviewChapter({
  trip,
  onUpdateFields,
  onNavigateChapter,
  onOpenAiFromCover,
}: CoverOverviewChapterProps) {
  const totalStops = trip.days.reduce((sum, d) => sum + d.stops.length, 0);
  const visitedCount = trip.days.reduce(
    (sum, d) => sum + d.stops.filter((s) => s.status === 'Visited').length,
    0,
  );
  const bookedCount = trip.days.reduce(
    (sum, d) => sum + d.stops.filter((s) => s.status === 'Booked').length,
    0,
  );
  const packedPct =
    trip.packingList.length > 0
      ? Math.round(
          (trip.packingList.filter((i) => i.packed).length / trip.packingList.length) * 100,
        )
      : 0;

  const waypoints = [trip.sourcePin, ...trip.intermediatePins, trip.destinationPin];
  let approxRouteKm = 0;
  for (let i = 1; i < waypoints.length; i++) {
    approxRouteKm += haversineMeters(waypoints[i - 1], waypoints[i]) / 1000;
  }

  return (
    <div className="space-y-6">
      {/* Magazine Frontispiece Cover */}
      <article className="rounded-2xl overflow-hidden bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-xs">
        <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-[#1E2430]">
          <img
            src={trip.coverImage}
            alt={trip.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/90 via-[#1E2430]/35 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-white">
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5D6C9] mb-2">
              Chapter I · Travel Organizer Edition
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.08]">
              {trip.title}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/85 max-w-2xl">
              {trip.subtitle}
            </p>
          </div>
        </div>

        {/* Cover Details & Quick Stats */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-[#E8E2D8] dark:border-[#2E343E]">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#7B8290]">
                Duration
              </div>
              <div className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] font-mono-num mt-0.5">
                {trip.days.length} Days
              </div>
              <div className="text-xs text-[#7B8290] font-mono-num">
                {trip.startDate} → {trip.endDate}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#7B8290]">
                Route Span
              </div>
              <div className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] font-mono-num mt-0.5">
                {Math.round(approxRouteKm)} km
              </div>
              <div className="text-xs text-[#7B8290]">
                {waypoints.length} pinned coordinates
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#7B8290]">
                Itinerary Stops
              </div>
              <div className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] font-mono-num mt-0.5">
                {totalStops}
              </div>
              <div className="text-xs text-[#7B8290]">
                {bookedCount} booked · {visitedCount} visited
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#7B8290]">
                Packing Readiness
              </div>
              <div className="font-display text-2xl font-semibold text-[#C2593F] dark:text-[#D97257] font-mono-num mt-0.5">
                {packedPct}%
              </div>
              <div className="text-xs text-[#7B8290]">
                {trip.packingList.filter((i) => i.packed).length} of {trip.packingList.length} packed
              </div>
            </div>
          </div>

          {/* Kutch Weather, Rann Utsav & Sunrise/Sunset Quick-Glance Panel */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C2593F]">
                <Sun className="w-4 h-4" />
                Kutch Weather, Rann Utsav &amp; Golden Hour Timings
              </div>
              <div className="flex items-center gap-4 text-xs font-mono-num text-[#1E2430] dark:text-[#F2EFE9]">
                <span className="inline-flex items-center gap-1.5">
                  <Sunrise className="w-3.5 h-3.5 text-[#B4782B]" />
                  Sunrise {trip.sunriseTime}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sunset className="w-3.5 h-3.5 text-[#C2593F]" />
                  Sunset {trip.sunsetTime}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
              {trip.rannUtsavNote}
            </p>
          </div>

          {/* Editable Cover Metadata & Budget Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#7B8290]">
                  Destination Region
                </span>
                <input
                  type="text"
                  value={trip.region}
                  onChange={(e) => onUpdateFields({ region: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm font-medium focus:outline-none focus:border-[#C2593F]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#7B8290]">
                  Book Subtitle / Theme Line
                </span>
                <input
                  type="text"
                  value={trip.subtitle}
                  onChange={(e) => onUpdateFields({ subtitle: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#7B8290] inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#C2593F]" />
                  Traveler Crew Label
                </span>
                <input
                  type="text"
                  value={trip.travelerSummary}
                  onChange={(e) => onUpdateFields({ travelerSummary: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
                />
              </label>
            </div>

            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#7B8290] inline-flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#B4782B]" />
                  Season &amp; Packing Notes
                </span>
                <textarea
                  rows={4}
                  value={trip.seasonNote}
                  onChange={(e) => onUpdateFields({ seasonNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm leading-relaxed focus:outline-none focus:border-[#C2593F]"
                />
              </label>

              {/* Optional Budget Toggle Card */}
              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-[#C2593F]" />
                    Budget &amp; Expense Tracking
                  </div>
                  <div className="text-[11px] text-[#7B8290] mt-0.5">
                    Toggle off to hide the Budget chapter &amp; itinerary cost fields.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={trip.budgetTrackingEnabled}
                  onClick={() =>
                    onUpdateFields({ budgetTrackingEnabled: !trip.budgetTrackingEnabled })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                    trip.budgetTrackingEnabled
                      ? 'bg-[#C2593F] text-white'
                      : 'bg-[#E8E2D8] dark:bg-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                  }`}
                >
                  {trip.budgetTrackingEnabled ? 'Enabled' : 'Hidden'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Quick Chapter Jump Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateChapter('map')}
          className="text-left p-5 rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] hover:border-[#C2593F] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <Compass className="w-5 h-5 text-[#C2593F]" />
            <ArrowRight className="w-4 h-4 text-[#7B8290] group-hover:text-[#C2593F] transition-colors" />
          </div>
          <h3 className="font-display text-lg font-semibold mt-3 text-[#1E2430] dark:text-[#F2EFE9]">
            Pin Source &amp; Destination
          </h3>
          <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
            Drag pins directly on OpenStreetMap, search towns, and measure route legs.
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenAiFromCover}
          className="text-left p-5 rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] hover:border-[#C2593F] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <Sparkles className="w-5 h-5 text-[#C2593F]" />
            <ArrowRight className="w-4 h-4 text-[#7B8290] group-hover:text-[#C2593F] transition-colors" />
          </div>
          <h3 className="font-display text-lg font-semibold mt-3 text-[#1E2430] dark:text-[#F2EFE9]">
            AI Plan &amp; Suggest Stops
          </h3>
          <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
            Generate or refine your day-by-day stops from your pinned Source &amp; Destination.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateChapter('bookings')}
          className="text-left p-5 rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] hover:border-[#C2593F] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <Ticket className="w-5 h-5 text-[#C2593F]" />
            <ArrowRight className="w-4 h-4 text-[#7B8290] group-hover:text-[#C2593F] transition-colors" />
          </div>
          <h3 className="font-display text-lg font-semibold mt-3 text-[#1E2430] dark:text-[#F2EFE9]">
            Bookings &amp; Rann Permits
          </h3>
          <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
            {trip.stays.length} stays, {trip.transports.length} transport &amp; {trip.permits.length} permits stored cleanly.
          </p>
        </button>
      </div>
    </div>
  );
}
