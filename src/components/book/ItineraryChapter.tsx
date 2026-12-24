import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronUp,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { geocodePlaceFree } from '../../services/freeNavigationService';
import type {
  BookItineraryStop,
  OrganizerTripBook,
  RoutePin,
  StopStatus,
} from '../../types/organizerBook';
import { AiPlannerChapter } from './AiPlannerChapter';

interface ItineraryChapterProps {
  trip: OrganizerTripBook;
  aiDrawerOpen: boolean;
  onToggleAiDrawer: (open: boolean) => void;
  onAddDay: () => void;
  onAddStopToDay: (dayNumber: number, stop: Omit<BookItineraryStop, 'id'>) => void;
  onReplaceDayWithAiStops: (
    dayNumber: number,
    dayTitle: string,
    stops: Array<Omit<BookItineraryStop, 'id'>>,
  ) => void;
  onUpdateStop: (
    dayNumber: number,
    stopId: string,
    patch: Partial<BookItineraryStop>,
  ) => void;
  onCycleStopStatus: (dayNumber: number, stopId: string) => void;
  onMoveStop: (dayNumber: number, stopId: string, direction: 'up' | 'down') => void;
  onDeleteStop: (dayNumber: number, stopId: string) => void;
  onPinOnMap: (pin: Omit<RoutePin, 'id'>) => void;
  onFocusStopOnMap: (lat: number, lng: number, label: string) => void;
  onSetSourcePin?: (pin: RoutePin) => void;
  onSetDestinationPin?: (pin: RoutePin) => void;
}

const STATUS_STYLES: Record<StopStatus, string> = {
  Planned:
    'bg-[#F3EDE3] dark:bg-[#23272E] text-[#525B6B] dark:text-[#B7BCC6] border-[#E8E2D8] dark:border-[#2E343E]',
  Booked:
    'bg-[#1E2430]/10 dark:bg-[#A4BCE2]/15 text-[#1E2430] dark:text-[#A4BCE2] border-[#1E2430]/25 dark:border-[#A4BCE2]/30',
  Visited:
    'bg-[#2D6A4F]/12 dark:bg-[#52B788]/15 text-[#2D6A4F] dark:text-[#52B788] border-[#2D6A4F]/30',
};

export function ItineraryChapter({
  trip,
  aiDrawerOpen,
  onToggleAiDrawer,
  onAddDay,
  onAddStopToDay,
  onReplaceDayWithAiStops,
  onUpdateStop,
  onCycleStopStatus,
  onMoveStop,
  onDeleteStop,
  onPinOnMap,
  onFocusStopOnMap,
  onSetSourcePin,
  onSetDestinationPin,
}: ItineraryChapterProps) {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTimeSlot, setNewTimeSlot] = useState('10:00 AM');
  const [newTitle, setNewTitle] = useState('');
  const [newLocationTag, setNewLocationTag] = useState('');
  const [newDuration, setNewDuration] = useState('1.5 hrs');
  const [newNotes, setNewNotes] = useState('');
  const [newCost, setNewCost] = useState(0);

  const activeDay =
    trip.days.find((d) => d.dayNumber === selectedDay) ?? trip.days[0];

  const handleFocusMap = async (stop: BookItineraryStop) => {
    if (typeof stop.lat === 'number' && typeof stop.lng === 'number') {
      onFocusStopOnMap(stop.lat, stop.lng, stop.title);
      return;
    }
    const resolved = await geocodePlaceFree(
      `${stop.title} ${stop.locationTag} ${trip.region}`,
    );
    if (resolved) {
      onFocusStopOnMap(resolved.lat, resolved.lng, stop.title);
    } else {
      onFocusStopOnMap(trip.destinationPin.lat, trip.destinationPin.lng, stop.title);
    }
  };

  const handleCreateStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDay || !newTitle.trim()) return;
    onAddStopToDay(activeDay.dayNumber, {
      timeSlot: newTimeSlot.trim() || '09:30 AM',
      title: newTitle.trim(),
      locationTag: newLocationTag.trim() || trip.region,
      duration: newDuration.trim() || '1.5 hrs',
      notes: newNotes.trim(),
      status: 'Planned',
      estimatedCost: trip.budgetTrackingEnabled ? Math.max(0, Number(newCost) || 0) : 0,
    });
    setNewTitle('');
    setNewLocationTag('');
    setNewNotes('');
    setNewCost(0);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Main Chapter Card */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C2593F]">
              Chapter II · Day-by-Day Builder
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] mt-0.5">
              Day-by-Day Itinerary
            </h2>
            <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
              Click any stop location to fly the map to that pin, reorder stops, or launch the AI Stop Planner.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleAiDrawer(!aiDrawerOpen)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                aiDrawerOpen
                  ? 'bg-[#1E2430] dark:bg-[#2B3342] text-white border-transparent'
                  : 'bg-[#FAF7F2] dark:bg-[#141619] text-[#C2593F] border-[#C2593F]/40 hover:bg-[#C2593F]/10'
              }`}
            >
              {aiDrawerOpen ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Hide AI Planner
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Plan / Suggest Stops
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onAddDay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C2593F]" />
              Add Day
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Stop
            </button>
          </div>
        </div>

        {/* Integrated AI Plan / Suggest Stops Drawer */}
        {aiDrawerOpen && (
          <div className="pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E]">
            <AiPlannerChapter
              trip={trip}
              onAddStopToDay={onAddStopToDay}
              onReplaceDayWithAiStops={onReplaceDayWithAiStops}
              onPinOnMap={onPinOnMap}
              onNavigateToMapWithFocus={onFocusStopOnMap}
              onSetSourcePin={onSetSourcePin}
              onSetDestinationPin={onSetDestinationPin}
            />
          </div>
        )}

        {/* Day Switcher */}
        <div className="flex flex-wrap gap-2 pb-1 border-b border-[#E8E2D8] dark:border-[#2E343E]">
          {trip.days.map((day) => {
            const active = activeDay?.dayNumber === day.dayNumber;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => setSelectedDay(day.dayNumber)}
                className={`px-3.5 py-2 rounded-t-xl text-xs font-medium transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'border-[#C2593F] text-[#C2593F] dark:text-[#E5836A] bg-[#FAF7F2] dark:bg-[#141619]'
                    : 'border-transparent text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#1E2430]'
                }`}
              >
                <span className="font-mono-num font-semibold">Day {day.dayNumber}</span>
                <span className="ml-1.5 text-[11px] opacity-75">({day.stops.length})</span>
              </button>
            );
          })}
        </div>

        {activeDay && (
          <div className="space-y-4">
            <div>
              <div className="text-[11px] font-mono-num text-[#7B8290]">
                {activeDay.dateLabel}
              </div>
              <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                {activeDay.title}
              </h3>
              {activeDay.summary && (
                <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
                  {activeDay.summary}
                </p>
              )}
            </div>

            {showAddForm && (
              <form
                onSubmit={handleCreateStop}
                className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#C2593F]/40 space-y-3"
              >
                <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                  Add Stop to Day {activeDay.dayNumber}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={newTimeSlot}
                    onChange={(e) => setNewTimeSlot(e.target.value)}
                    placeholder="Time e.g. 09:30 AM"
                    className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
                  />
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Stop title *"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
                  />
                  <input
                    type="text"
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    placeholder="Duration e.g. 2 hrs"
                    className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newLocationTag}
                    onChange={(e) => setNewLocationTag(e.target.value)}
                    placeholder="Location / Area tag"
                    className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
                  />
                  <input
                    type="text"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Notes or booking tip"
                    className={`${
                      trip.budgetTrackingEnabled ? 'sm:col-span-1' : 'sm:col-span-2'
                    } px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs`}
                  />
                  {trip.budgetTrackingEnabled && (
                    <input
                      type="number"
                      min={0}
                      value={newCost}
                      onChange={(e) => setNewCost(Number(e.target.value) || 0)}
                      placeholder="Est. Cost (INR)"
                      className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
                    />
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer"
                  >
                    Save Stop
                  </button>
                </div>
              </form>
            )}

            {activeDay.stops.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-dashed border-[#E8E2D8] dark:border-[#2E343E] text-center space-y-2">
                <p className="text-sm font-medium text-[#1E2430] dark:text-[#F2EFE9]">
                  No activities scheduled for Day {activeDay.dayNumber} yet.
                </p>
                <p className="text-xs text-[#7B8290]">
                  Add a stop above or click &ldquo;AI Plan / Suggest Stops&rdquo; to build this day automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeDay.stops.map((stop, idx) => {
                  const isEditing = editingId === stop.id;
                  return (
                    <div
                      key={stop.id}
                      className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                            <input
                              type="text"
                              value={stop.timeSlot}
                              onChange={(e) =>
                                onUpdateStop(activeDay.dayNumber, stop.id, {
                                  timeSlot: e.target.value,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
                            />
                            <input
                              type="text"
                              value={stop.title}
                              onChange={(e) =>
                                onUpdateStop(activeDay.dayNumber, stop.id, {
                                  title: e.target.value,
                                })
                              }
                              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-semibold"
                            />
                            <input
                              type="text"
                              value={stop.duration}
                              onChange={(e) =>
                                onUpdateStop(activeDay.dayNumber, stop.id, {
                                  duration: e.target.value,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              value={stop.locationTag}
                              onChange={(e) =>
                                onUpdateStop(activeDay.dayNumber, stop.id, {
                                  locationTag: e.target.value,
                                })
                              }
                              placeholder="Location tag"
                              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
                            />
                            <input
                              type="text"
                              value={stop.notes}
                              onChange={(e) =>
                                onUpdateStop(activeDay.dayNumber, stop.id, {
                                  notes: e.target.value,
                                })
                              }
                              placeholder="Notes"
                              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
                            />
                          </div>
                          {trip.budgetTrackingEnabled && (
                            <label className="inline-flex items-center gap-2 text-xs">
                              <span>Estimated Cost (₹):</span>
                              <input
                                type="number"
                                min={0}
                                value={stop.estimatedCost}
                                onChange={(e) =>
                                  onUpdateStop(activeDay.dayNumber, stop.id, {
                                    estimatedCost: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-28 px-2.5 py-1 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
                              />
                            </label>
                          )}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1 rounded-lg bg-[#1E2430] text-white text-xs font-medium cursor-pointer"
                            >
                              Done Editing
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono-num text-xs font-semibold text-[#C2593F]">
                                {stop.timeSlot}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleFocusMap(stop)}
                                className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9] hover:text-[#C2593F] text-left cursor-pointer"
                                title="Click to focus this stop on Map & Route"
                              >
                                {stop.title}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFocusMap(stop)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#C2593F] hover:underline cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" />
                                {stop.locationTag}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#7B8290]">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {stop.duration}
                              </span>
                              {trip.budgetTrackingEnabled && stop.estimatedCost > 0 && (
                                <span className="font-mono-num font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                                  · Est. ₹{stop.estimatedCost.toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>

                            {stop.notes && (
                              <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
                                {stop.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onCycleStopStatus(activeDay.dayNumber, stop.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${STATUS_STYLES[stop.status]}`}
                              title="Click to cycle Planned → Booked → Visited"
                            >
                              {stop.status === 'Visited' && <CheckCircle2 className="w-3 h-3" />}
                              {stop.status}
                            </button>

                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMoveStop(activeDay.dayNumber, stop.id, 'up')}
                              className="p-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] disabled:opacity-30 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeDay.stops.length - 1}
                              onClick={() => onMoveStop(activeDay.dayNumber, stop.id, 'down')}
                              className="p-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] disabled:opacity-30 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(stop.id)}
                              className="p-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] cursor-pointer"
                              title="Edit stop"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteStop(activeDay.dayNumber, stop.id)}
                              className="p-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                              title="Delete stop"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
