import {
  AlertCircle,
  Check,
  Clock,
  Compass,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AiGeneratedStop,
  AiPlannerResponse,
  TravelerType,
  TripPace,
} from '../../../server/infrastructure/aiPlannerGateway';
import type { BookItineraryStop, OrganizerTripBook, RoutePin } from '../../types/organizerBook';
import { PlaceAutocompleteField, type SelectedPlaceValue } from './PlaceAutocompleteField';

interface AiPlannerChapterProps {
  trip: OrganizerTripBook;
  onAddStopToDay: (dayNumber: number, stop: Omit<BookItineraryStop, 'id'>) => void;
  onReplaceDayWithAiStops: (
    dayNumber: number,
    dayTitle: string,
    stops: Array<Omit<BookItineraryStop, 'id'>>,
  ) => void;
  onPinOnMap: (pin: Omit<RoutePin, 'id'>) => void;
  onNavigateToMapWithFocus: (lat: number, lng: number, label: string) => void;
  onSetSourcePin?: (pin: RoutePin) => void;
  onSetDestinationPin?: (pin: RoutePin) => void;
}

const INTEREST_OPTIONS = [
  'Heritage',
  'Nature',
  'Food',
  'Crafts',
  'Photography',
  'Adventure',
] as const;

const PACE_OPTIONS: TripPace[] = ['Relaxed', 'Balanced', 'Packed'];
const TRAVELER_OPTIONS: TravelerType[] = ['Solo', 'Couple', 'Family', 'Group'];

export function AiPlannerChapter({
  trip,
  onAddStopToDay,
  onReplaceDayWithAiStops,
  onPinOnMap,
  onNavigateToMapWithFocus,
  onSetSourcePin,
  onSetDestinationPin,
}: AiPlannerChapterProps) {
  const storageKey = `mykutchtrip_ai_plan_v1_${trip.id}`;

  const [sourceLabel, setSourceLabel] = useState(trip.sourcePin.label);
  const [sourceCoord, setSourceCoord] = useState<{ lat: number; lng: number }>({
    lat: trip.sourcePin.lat,
    lng: trip.sourcePin.lng,
  });
  const [sourceOriginTag, setSourceOriginTag] = useState<string | null>(null);
  const [destinationLabel, setDestinationLabel] = useState(trip.destinationPin.label);
  const [destinationCoord, setDestinationCoord] = useState<{ lat: number; lng: number }>({
    lat: trip.destinationPin.lat,
    lng: trip.destinationPin.lng,
  });
  const [destinationOriginTag, setDestinationOriginTag] = useState<string | null>(null);
  const [durationDays, setDurationDays] = useState<number>(Math.max(trip.days.length, 3));
  const [pace, setPace] = useState<TripPace>('Balanced');
  const [travelerType, setTravelerType] = useState<TravelerType>('Family');
  const [interests, setInterests] = useState<string[]>(['Heritage', 'Nature', 'Food', 'Crafts']);
  const [includeCosts, setIncludeCosts] = useState<boolean>(trip.budgetTrackingEnabled);
  const [customPrompt, setCustomPrompt] = useState('');

  const [loading, setLoading] = useState(false);
  const [regeneratingDay, setRegeneratingDay] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});
  const [pinnedKeys, setPinnedKeys] = useState<Record<string, boolean>>({});

  const [plan, setPlan] = useState<AiPlannerResponse | null>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as AiPlannerResponse) : null;
    } catch {
      return null;
    }
  });

  // Sync automatically when user updates Map Source/Destination pins or switches trips
  useEffect(() => {
    setSourceLabel(trip.sourcePin.label);
    setSourceCoord({ lat: trip.sourcePin.lat, lng: trip.sourcePin.lng });
    setDestinationLabel(trip.destinationPin.label);
    setDestinationCoord({ lat: trip.destinationPin.lat, lng: trip.destinationPin.lng });
  }, [
    trip.id,
    trip.sourcePin.label,
    trip.sourcePin.lat,
    trip.sourcePin.lng,
    trip.destinationPin.label,
    trip.destinationPin.lat,
    trip.destinationPin.lng,
  ]);

  useEffect(() => {
    setIncludeCosts(trip.budgetTrackingEnabled);
  }, [trip.budgetTrackingEnabled]);

  useEffect(() => {
    try {
      if (plan) {
        window.localStorage.setItem(storageKey, JSON.stringify(plan));
      }
    } catch {
      // Ignore quota errors
    }
  }, [plan, storageKey]);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const handleSelectSourcePlace = (place: SelectedPlaceValue) => {
    setSourceLabel(place.label);
    setSourceCoord({ lat: place.lat, lng: place.lng });
    setSourceOriginTag(
      place.source === 'gps' ? 'Current GPS' : place.source === 'google' ? 'Google Maps' : null,
    );
    onSetSourcePin?.({
      id: 'pin-source',
      label: place.label,
      lat: place.lat,
      lng: place.lng,
      address: place.address,
    });
  };

  const handleSelectDestinationPlace = (place: SelectedPlaceValue) => {
    setDestinationLabel(place.label);
    setDestinationCoord({ lat: place.lat, lng: place.lng });
    setDestinationOriginTag(place.source === 'google' ? 'Google Maps' : null);
    onSetDestinationPin?.({
      id: 'pin-destination',
      label: place.label,
      lat: place.lat,
      lng: place.lng,
      address: place.address,
    });
  };

  const generateFullPlan = async () => {
    setLoading(true);
    setErrorMsg(null);
    setAddedKeys({});
    try {
      const res = await fetch('/api/ai-planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: {
            label: sourceLabel,
            lat: sourceCoord.lat,
            lng: sourceCoord.lng,
          },
          destination: {
            label: destinationLabel,
            lat: destinationCoord.lat,
            lng: destinationCoord.lng,
          },
          durationDays,
          pace,
          interests,
          travelerType,
          includeCosts,
          customPrompt: customPrompt.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `Server responded ${res.status}`);
      }
      const data = (await res.json()) as AiPlannerResponse;
      setPlan(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach Gemini AI Planner.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const regenerateSingleDay = async (dayNumber: number) => {
    if (!plan) return;
    setRegeneratingDay(dayNumber);
    setErrorMsg(null);
    const existingStopNames = plan.days
      .find((d) => d.dayNumber === dayNumber)
      ?.stops.map((s) => s.name);

    try {
      const res = await fetch('/api/ai-planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: {
            label: sourceLabel,
            lat: sourceCoord.lat,
            lng: sourceCoord.lng,
          },
          destination: {
            label: destinationLabel,
            lat: destinationCoord.lat,
            lng: destinationCoord.lng,
          },
          durationDays,
          pace,
          interests,
          travelerType,
          includeCosts,
          customPrompt: customPrompt.trim() || undefined,
          dayToRegenerate: dayNumber,
          existingStopNames,
        }),
      });
      if (!res.ok) throw new Error('Unable to regenerate day');
      const data = (await res.json()) as AiPlannerResponse;
      const freshDay = data.days[0];
      if (freshDay) {
        setPlan((prev) =>
          prev
            ? {
                ...prev,
                mode: data.mode,
                days: prev.days.map((d) =>
                  d.dayNumber === dayNumber ? { ...freshDay, dayNumber } : d,
                ),
              }
            : prev,
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not regenerate day right now.',
      );
    } finally {
      setRegeneratingDay(null);
    }
  };

  const handleAddStop = (dayNumber: number, stop: AiGeneratedStop, key: string) => {
    onAddStopToDay(dayNumber, {
      timeSlot: stop.timeSlot || '09:30 AM',
      title: stop.name,
      locationTag: stop.locationTag,
      duration: stop.duration,
      notes: `${stop.description} Tip: ${stop.localTip}`,
      status: 'Planned',
      estimatedCost: includeCosts ? stop.estimatedCostInr : 0,
      lat: stop.lat,
      lng: stop.lng,
    });
    setAddedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const handlePinStop = (stop: AiGeneratedStop, key: string) => {
    onPinOnMap({
      label: stop.name,
      lat: stop.lat,
      lng: stop.lng,
      address: `${stop.locationTag} · Best time: ${stop.bestTime}`,
    });
    setPinnedKeys((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="space-y-6">
      {/* Configuration Card */}
      <section className="rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#C2593F]/35 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C2593F]">
              AI Plan / Suggest Stops
            </div>
            <h3 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9] mt-0.5">
              Smart Route &amp; Day-by-Day Stop Suggestions
            </h3>
            <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-0.5">
              Uses your pinned Source &amp; Destination, trip days, and interests to suggest corridor stops ready to add with one click.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSourceLabel(trip.sourcePin.label);
              setDestinationLabel(trip.destinationPin.label);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6] hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer self-start sm:self-auto shrink-0"
          >
            <Compass className="w-3.5 h-3.5 text-[#C2593F]" />
            Sync Map Pins
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          <PlaceAutocompleteField
            label="Source (Starting Point)"
            placeholder="Search city or use GPS"
            value={sourceLabel}
            enableGps
            lockedCoord={sourceOriginTag ? sourceCoord : null}
            lockedSourceLabel={sourceOriginTag}
            onChangeText={setSourceLabel}
            onSelectPlace={handleSelectSourcePlace}
            inputClassName="w-full px-3.5 py-2 pr-8 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
          />
          <PlaceAutocompleteField
            label="Destination Target"
            placeholder="Search destination place"
            value={destinationLabel}
            lockedCoord={destinationOriginTag ? destinationCoord : null}
            lockedSourceLabel={destinationOriginTag}
            onChangeText={setDestinationLabel}
            onSelectPlace={handleSelectDestinationPlace}
            inputClassName="w-full px-3.5 py-2 pr-8 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
          />
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
              Trip Duration (Days)
            </span>
            <input
              type="number"
              min={1}
              max={12}
              value={durationDays}
              onChange={(e) => setDurationDays(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
              className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm font-mono-num focus:outline-none focus:border-[#C2593F]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
              Travel Pace
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PACE_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPace(p)}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    pace === p
                      ? 'bg-[#1E2430] dark:bg-[#C2593F] text-white border-transparent'
                      : 'bg-[#FAF7F2] dark:bg-[#141619] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
              Traveler Profile
            </span>
            <div className="grid grid-cols-4 gap-2">
              {TRAVELER_OPTIONS.map((tv) => (
                <button
                  key={tv}
                  type="button"
                  onClick={() => setTravelerType(tv)}
                  className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    travelerType === tv
                      ? 'bg-[#1E2430] dark:bg-[#C2593F] text-white border-transparent'
                      : 'bg-[#FAF7F2] dark:bg-[#141619] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                  }`}
                >
                  {tv}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
            Interests &amp; Curated Themes
          </span>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const active = interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C2593F]/12 border-[#C2593F] text-[#C2593F] dark:text-[#E5836A]'
                      : 'bg-[#FAF7F2] dark:bg-[#141619] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
            Custom Requirements Prompt (Optional)
          </span>
          <textarea
            rows={2}
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="e.g. Include pure vegetarian local spots, sunset viewpoints, elder-friendly rests, and artisan villages."
            className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs leading-relaxed focus:outline-none focus:border-[#C2593F]"
          />
        </label>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E]">
          <label className="inline-flex items-center gap-2 text-xs text-[#525B6B] dark:text-[#B7BCC6] cursor-pointer">
            <input
              type="checkbox"
              checked={includeCosts}
              onChange={(e) => setIncludeCosts(e.target.checked)}
              className="w-4 h-4 accent-[#C2593F]"
            />
            <span>Include estimated INR activity costs per stop</span>
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={generateFullPlan}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C2593F] text-white text-sm font-semibold hover:bg-[#A94830] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Drafting Route &amp; Stops...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Structured Itinerary
              </>
            )}
          </button>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl p-4 bg-[#B4782B]/10 border border-[#B4782B]/35 text-xs text-[#1E2430] dark:text-[#F2EFE9] flex items-center justify-between gap-3"
        >
          <span className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#B4782B] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={generateFullPlan}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-semibold hover:border-[#C2593F] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {plan && (
        <div className="space-y-6">
          {/* Route Overview + Suggested Corridor Stops */}
          <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                Suggested Corridor Stops
              </h3>
              <span className="text-[11px] font-mono-num px-2.5 py-1 rounded-md bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-[#2D6A4F] dark:text-[#52B788]">
                Gemini AI Structured Plan
              </span>
            </div>

            <p className="text-sm text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
              {plan.routeOverview}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {plan.suggestedRouteStops.map((stop, idx) => {
                const key = `corridor-${idx}-${stop.name}`;
                return (
                  <div
                    key={key}
                    className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                          {stop.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateToMapWithFocus(stop.lat, stop.lng, stop.name)
                          }
                          className="font-mono-num text-[11px] text-[#C2593F] hover:underline shrink-0 cursor-pointer"
                        >
                          {stop.lat.toFixed(2)}, {stop.lng.toFixed(2)}
                        </button>
                      </div>
                      <div className="text-[11px] text-[#7B8290] flex flex-wrap items-center gap-2">
                        <span>{stop.locationTag}</span>
                        <span>·</span>
                        <span>Best: {stop.bestTime}</span>
                        <span>·</span>
                        <span>{stop.duration}</span>
                        {includeCosts && stop.estimatedCostInr > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-mono-num font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                              ₹{stop.estimatedCostInr.toLocaleString('en-IN')}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
                        {stop.description}
                      </p>
                      <p className="text-[11px] text-[#2D6A4F] dark:text-[#52B788]">
                        Tip: {stop.localTip}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E]">
                      <button
                        type="button"
                        onClick={() => handleAddStop(1, stop, key)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-medium hover:bg-[#A94830] cursor-pointer"
                      >
                        {addedKeys[key] ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Added to Day 1
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            Add to Itinerary
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePinStop(stop, key)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-xs font-medium text-[#1E2430] dark:text-[#F2EFE9] hover:border-[#C2593F] cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#C2593F]" />
                        {pinnedKeys[key] ? 'Pinned' : 'Pin on Map'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Day-by-Day Structured Proposal */}
          <div className="space-y-4">
            {plan.days.map((day) => (
              <section
                key={day.dayNumber}
                className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E2D8] dark:border-[#2E343E]">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C2593F]">
                      Day {day.dayNumber}
                    </div>
                    <h4 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                      {day.title}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={regeneratingDay === day.dayNumber}
                      onClick={() => regenerateSingleDay(day.dayNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
                    >
                      {regeneratingDay === day.dayNumber ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2593F]" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-[#C2593F]" />
                      )}
                      Regenerate Day
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onReplaceDayWithAiStops(
                          day.dayNumber,
                          day.title,
                          day.stops.map((s) => ({
                            timeSlot: s.timeSlot,
                            title: s.name,
                            locationTag: s.locationTag,
                            duration: s.duration,
                            notes: `${s.description} Tip: ${s.localTip}`,
                            status: 'Planned',
                            estimatedCost: includeCosts ? s.estimatedCostInr : 0,
                            lat: s.lat,
                            lng: s.lng,
                          })),
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-medium hover:bg-[#2F3748] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply All to Day {day.dayNumber}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {day.stops.map((stop, idx) => {
                    const key = `d-${day.dayNumber}-s-${idx}-${stop.name}`;
                    return (
                      <div
                        key={key}
                        className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-num font-semibold text-[#C2593F]">
                              {stop.timeSlot}
                            </span>
                            <span className="font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                              {stop.name}
                            </span>
                            <span className="text-[#7B8290]">· {stop.locationTag}</span>
                            <span className="inline-flex items-center gap-1 text-[#7B8290]">
                              <Clock className="w-3 h-3" />
                              {stop.duration}
                            </span>
                            {includeCosts && stop.estimatedCostInr > 0 && (
                              <span className="font-mono-num font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                                · ₹{stop.estimatedCostInr.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6]">
                            {stop.description}
                          </p>
                          <p className="text-[11px] text-[#2D6A4F] dark:text-[#52B788]">
                            Best time: {stop.bestTime} · {stop.localTip}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAddStop(day.dayNumber, stop, key)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-medium hover:bg-[#A94830] cursor-pointer"
                          >
                            {addedKeys[key] ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Added
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                Add to Itinerary
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePinStop(stop, key)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-xs font-medium hover:border-[#C2593F] cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#C2593F]" />
                            {pinnedKeys[key] ? 'Pinned' : 'Pin on Map'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
