import {
  AlertCircle,
  BookPlus,
  Check,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AiPlannerResponse,
  TripPace,
} from '../../../server/infrastructure/aiPlannerGateway';
import type { NewTripSeedPayload } from '../../data/kutchOrganizerSeed';
import { geocodePlaceFree } from '../../services/freeNavigationService';
import { PlaceAutocompleteField, type SelectedPlaceValue } from './PlaceAutocompleteField';

interface NewTripModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (params: NewTripSeedPayload) => void;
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

function computeDaysBetween(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 3;
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(Math.max(diff, 1), 12);
}

export function NewTripModal({ open, onClose, onCreate }: NewTripModalProps) {
  const [title, setTitle] = useState('');
  const [region, setRegion] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [sourceCoord, setSourceCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [sourceOriginTag, setSourceOriginTag] = useState<string | null>(null);
  const [destinationLabel, setDestinationLabel] = useState('');
  const [destinationCoord, setDestinationCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [destinationOriginTag, setDestinationOriginTag] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('2027-01-14');
  const [endDate, setEndDate] = useState('2027-01-17');
  const [travelerCount, setTravelerCount] = useState(2);
  const [budgetTrackingEnabled, setBudgetTrackingEnabled] = useState(true);

  const [customPrompt, setCustomPrompt] = useState('');
  const [pace, setPace] = useState<TripPace>('Balanced');
  const [interests, setInterests] = useState<string[]>(['Heritage', 'Nature', 'Food']);

  const [aiLoading, setAiLoading] = useState(false);
  const [regeneratingDay, setRegeneratingDay] = useState<number | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<AiPlannerResponse | null>(null);
  const [activePreviewDay, setActivePreviewDay] = useState<number>(1);
  const [selectedStopIndices, setSelectedStopIndices] = useState<Record<number, boolean>>({});

  const durationDays = useMemo(
    () => computeDaysBetween(startDate, endDate),
    [startDate, endDate],
  );

  if (!open) return null;

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const resetForm = () => {
    setTitle('');
    setRegion('');
    setSourceLabel('');
    setSourceCoord(null);
    setSourceOriginTag(null);
    setDestinationLabel('');
    setDestinationCoord(null);
    setDestinationOriginTag(null);
    setCustomPrompt('');
    setAiPreview(null);
    setAiError(null);
    setActivePreviewDay(1);
    setSelectedStopIndices({});
  };

  const handleSelectSource = (place: SelectedPlaceValue) => {
    setSourceLabel(place.label);
    setSourceCoord({ lat: place.lat, lng: place.lng });
    setSourceOriginTag(
      place.source === 'gps'
        ? 'Current GPS'
        : place.source === 'google'
          ? 'Google Maps'
          : 'Location',
    );
  };

  const handleSelectDestination = (place: SelectedPlaceValue) => {
    setDestinationLabel(place.label);
    setDestinationCoord({ lat: place.lat, lng: place.lng });
    setDestinationOriginTag(place.source === 'google' ? 'Google Maps' : 'Location');
  };

  const canGenerateWithAi = Boolean(
    customPrompt.trim() || destinationLabel.trim() || region.trim() || title.trim(),
  );

  const buildPlannerRequestBody = async (extra?: {
    dayToRegenerate?: number;
    existingStopNames?: string[];
  }) => {
    const effectiveSource = sourceLabel.trim() || region.trim() || title.trim();
    const effectiveDest = destinationLabel.trim() || region.trim() || title.trim();
    const [srcGeo, dstGeo] = await Promise.all([
      sourceCoord
        ? Promise.resolve(sourceCoord)
        : effectiveSource
          ? geocodePlaceFree(effectiveSource).catch(() => null)
          : Promise.resolve(null),
      destinationCoord
        ? Promise.resolve(destinationCoord)
        : effectiveDest
          ? geocodePlaceFree(effectiveDest).catch(() => null)
          : Promise.resolve(null),
    ]);

    return {
      source: {
        label: effectiveSource,
        lat: srcGeo?.lat,
        lng: srcGeo?.lng,
      },
      destination: {
        label: effectiveDest,
        lat: dstGeo?.lat,
        lng: dstGeo?.lng,
      },
      durationDays,
      pace,
      interests,
      travelerType:
        travelerCount === 1
          ? 'Solo'
          : travelerCount === 2
            ? 'Couple'
            : 'Family',
      includeCosts: budgetTrackingEnabled,
      customPrompt: customPrompt.trim() || undefined,
      dayToRegenerate: extra?.dayToRegenerate,
      existingStopNames: extra?.existingStopNames,
    };
  };

  const runAiPreview = async (): Promise<AiPlannerResponse | null> => {
    if (!canGenerateWithAi) {
      setAiError('Enter a Destination, Region, Title, or Custom Prompt to generate an itinerary.');
      return null;
    }

    setAiLoading(true);
    setAiError(null);
    try {
      const requestBody = await buildPlannerRequestBody();
      const res = await fetch('/api/ai-planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const payload = (await res.json().catch(() => ({}))) as Partial<AiPlannerResponse> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error || `Server responded ${res.status}`);
      }

      const data = payload as AiPlannerResponse;
      setAiPreview(data);
      setActivePreviewDay(data.days[0]?.dayNumber ?? 1);
      if (!title.trim() && data.suggestedTitle) {
        setTitle(data.suggestedTitle);
      }
      if (!region.trim() && data.suggestedRegion) {
        setRegion(data.suggestedRegion);
      }

      const allSelected: Record<number, boolean> = {};
      data.suggestedRouteStops.forEach((_, idx) => {
        allSelected[idx] = true;
      });
      setSelectedStopIndices(allSelected);
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini Trip Planner.';
      setAiError(msg);
      return null;
    } finally {
      setAiLoading(false);
    }
  };

  const handleRegeneratePreviewDay = async (dayNumber: number) => {
    if (!aiPreview) return;
    setRegeneratingDay(dayNumber);
    setAiError(null);
    const existingStopNames = aiPreview.days
      .find((d) => d.dayNumber === dayNumber)
      ?.stops.map((s) => s.name);

    try {
      const requestBody = await buildPlannerRequestBody({
        dayToRegenerate: dayNumber,
        existingStopNames,
      });
      const res = await fetch('/api/ai-planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      const payload = (await res.json().catch(() => ({}))) as Partial<AiPlannerResponse> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error || `Could not regenerate Day ${dayNumber}.`);
      }

      const freshDay = payload.days?.[0];
      if (freshDay) {
        setAiPreview((prev) =>
          prev
            ? {
                ...prev,
                days: prev.days.map((d) =>
                  d.dayNumber === dayNumber ? { ...freshDay, dayNumber } : d,
                ),
              }
            : prev,
        );
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : `Could not regenerate Day ${dayNumber}.`);
    } finally {
      setRegeneratingDay(null);
    }
  };

  const handleRemovePreviewStop = (dayNumber: number, stopIndex: number) => {
    setAiPreview((prev) =>
      prev
        ? {
            ...prev,
            days: prev.days.map((d) =>
              d.dayNumber === dayNumber
                ? { ...d, stops: d.stops.filter((_, idx) => idx !== stopIndex) }
                : d,
            ),
          }
        : prev,
    );
  };

  const finalizeBookCreation = (planData: AiPlannerResponse | null) => {
    const resolvedTitle =
      title.trim() ||
      planData?.suggestedTitle?.trim() ||
      `${destinationLabel.trim() || region.trim() || 'New'} Trip Book`;
    const resolvedRegion =
      region.trim() ||
      planData?.suggestedRegion?.trim() ||
      destinationLabel.trim() ||
      sourceLabel.trim() ||
      'Custom Destination';

    if (!planData) {
      onCreate({
        title: resolvedTitle,
        region: resolvedRegion,
        startDate,
        endDate,
        travelerCount,
        sourceLabel: sourceLabel.trim() || undefined,
        destinationLabel: destinationLabel.trim() || undefined,
        sourceCoord: sourceCoord ?? undefined,
        destinationCoord: destinationCoord ?? undefined,
        budgetTrackingEnabled,
        customPrompt: customPrompt.trim() || undefined,
      });
      resetForm();
      onClose();
      return;
    }

    const pickedPins = planData.suggestedRouteStops
      .filter((_, idx) => selectedStopIndices[idx] !== false)
      .map((s) => ({
        label: s.name,
        lat: s.lat,
        lng: s.lng,
        address: `${s.locationTag} · Best time: ${s.bestTime}`,
      }));

    const generatedDays = planData.days.map((d) => ({
      dayNumber: d.dayNumber,
      dateLabel: `Day ${d.dayNumber}`,
      title: d.title,
      summary:
        d.daySummary ||
        `${d.stops.length} stops curated for a ${pace.toLowerCase()} pace.`,
      stops: d.stops.map((s, sIdx) => ({
        id: `stop-${Date.now()}-${d.dayNumber}-${sIdx}`,
        timeSlot: s.timeSlot || '09:30 AM',
        title: s.name,
        locationTag: s.locationTag,
        duration: s.duration,
        notes: `${s.description} Tip: ${s.localTip}`,
        status: 'Planned' as const,
        estimatedCost: budgetTrackingEnabled ? s.estimatedCostInr : 0,
        lat: s.lat,
        lng: s.lng,
      })),
    }));

    onCreate({
      title: resolvedTitle,
      region: resolvedRegion,
      startDate,
      endDate,
      travelerCount,
      sourceLabel: sourceLabel.trim() || resolvedRegion,
      destinationLabel: destinationLabel.trim() || resolvedRegion,
      budgetTrackingEnabled,
      customPrompt: customPrompt.trim() || undefined,
      subtitle: planData.routeOverview,
      sourceCoord: sourceCoord ?? planData.sourceCoord,
      destinationCoord: destinationCoord ?? planData.destinationCoord,
      intermediatePins: pickedPins,
      generatedDays,
    });
    resetForm();
    onClose();
  };

  const handleSubmitWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canGenerateWithAi) {
      setAiError('Enter a Destination, Region, Title, or Custom Prompt first.');
      return;
    }

    if (aiPreview) {
      finalizeBookCreation(aiPreview);
      return;
    }

    const generated = await runAiPreview();
    if (generated) {
      finalizeBookCreation(generated);
    }
  };

  const currentPreviewDay =
    aiPreview?.days.find((d) => d.dayNumber === activePreviewDay) ?? aiPreview?.days[0];

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2430]/55 backdrop-blur-xs">
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E2D8] dark:border-[#2E343E] shrink-0">
          <div className="flex items-center gap-2.5">
            <BookPlus className="w-5 h-5 text-[#C2593F]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                Start a New Trip Organizer Book
              </h2>
              <p className="text-[11px] text-[#7B8290]">
                Pick your route or describe your trip in your own words — Gemini generates a structured day-by-day itinerary directly inside this dialog.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#7B8290] hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmitWithAi} className="overflow-y-auto p-6 space-y-5">
          {/* Basic Trip Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
                Trip Book Title
              </span>
              <input
                type="text"
                placeholder="Auto-filled from prompt or e.g. Udaipur Escape"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
                Region / State / Country
              </span>
              <input
                type="text"
                placeholder="Auto-filled from prompt or e.g. Rajasthan, India"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PlaceAutocompleteField
              label="Source (Starting Point)"
              placeholder="e.g. Ahmedabad or use GPS"
              value={sourceLabel}
              enableGps
              lockedCoord={sourceCoord}
              lockedSourceLabel={sourceOriginTag}
              onChangeText={(text) => {
                setSourceLabel(text);
                setSourceCoord(null);
                setSourceOriginTag(null);
              }}
              onSelectPlace={handleSelectSource}
            />
            <PlaceAutocompleteField
              label="Destination Target"
              placeholder="e.g. City Palace, Udaipur"
              value={destinationLabel}
              lockedCoord={destinationCoord}
              lockedSourceLabel={destinationOriginTag}
              onChangeText={(text) => {
                setDestinationLabel(text);
                setDestinationCoord(null);
                setDestinationOriginTag(null);
              }}
              onSelectPlace={handleSelectDestination}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
                Start Date
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num focus:outline-none focus:border-[#C2593F]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
                End Date
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num focus:outline-none focus:border-[#C2593F]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
                Travelers
              </span>
              <input
                type="number"
                min={1}
                max={30}
                value={travelerCount}
                onChange={(e) => setTravelerCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num focus:outline-none focus:border-[#C2593F]"
              />
            </label>
          </div>

          {/* Gemini Structured JSON Itinerary & Route Generator */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#C2593F]/35 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C2593F]">
                <Sparkles className="w-4 h-4" />
                Gemini Structured Day-by-Day Itinerary Planner
              </div>
              <span className="font-mono-num text-[11px] text-[#7B8290]">
                {durationDays} {durationDays === 1 ? 'day' : 'days'} detected
              </span>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
                Custom Prompt Requirements
              </span>
              <textarea
                rows={3}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Describe your custom requirements: e.g. '4-day heritage and pure-veg culinary trip from Ahmedabad to Udaipur, elder-friendly walking pace, sunset boat rides, craft workshops, no night highway driving.'"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs leading-relaxed focus:outline-none focus:border-[#C2593F]"
              />
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {PACE_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPace(p)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                      pace === p
                        ? 'bg-[#1E2430] dark:bg-[#C2593F] text-white border-transparent'
                        : 'bg-white dark:bg-[#1C1F24] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {INTEREST_OPTIONS.map((item) => {
                  const active = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleInterest(item)}
                      className={`px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                        active
                          ? 'bg-[#C2593F]/12 border-[#C2593F] text-[#C2593F] dark:text-[#E5836A] font-medium'
                          : 'bg-white dark:bg-[#1C1F24] border-[#E8E2D8] dark:border-[#2E343E] text-[#7B8290]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={aiLoading || !canGenerateWithAi}
                onClick={runAiPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-semibold hover:bg-[#2F3748] disabled:opacity-55 cursor-pointer"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generating Structured Itinerary...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#F5D6C9]" />
                    {aiPreview ? 'Regenerate Entire Plan' : 'Preview Gemini Day-by-Day Plan'}
                  </>
                )}
              </button>
            </div>

            {aiError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#B4782B]/12 border border-[#B4782B]/35 text-xs text-[#1E2430] dark:text-[#F2EFE9] flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#B4782B] shrink-0" />
                  <span>{aiError}</span>
                </span>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={runAiPreview}
                  className="px-2.5 py-1 rounded bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[11px] font-semibold hover:border-[#C2593F] cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Inline Structured JSON Itinerary + Route Stops Preview */}
            {aiPreview && (
              <div className="pt-3 border-t border-[#E8E2D8] dark:border-[#2E343E] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                    Structured Itinerary Ready ({aiPreview.days.length} days)
                  </span>
                  <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[#2D6A4F] dark:text-[#52B788]">
                    Gemini Structured JSON
                  </span>
                </div>

                <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
                  {aiPreview.routeOverview}
                </p>

                {/* Suggested Route Stops to Pin on Map */}
                {aiPreview.suggestedRouteStops.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8290]">
                      Corridor Map Pins ({aiPreview.suggestedRouteStops.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {aiPreview.suggestedRouteStops.map((stop, idx) => {
                        const checked = selectedStopIndices[idx] !== false;
                        return (
                          <button
                            key={`${stop.name}-${idx}`}
                            type="button"
                            onClick={() =>
                              setSelectedStopIndices((prev) => ({
                                ...prev,
                                [idx]: !checked,
                              }))
                            }
                            className={`text-left p-2.5 rounded-lg border text-xs flex items-start gap-2 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-white dark:bg-[#1C1F24] border-[#C2593F]/45'
                                : 'bg-transparent border-[#E8E2D8] dark:border-[#2E343E] opacity-60'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 ${
                                checked
                                  ? 'bg-[#C2593F] text-white'
                                  : 'border border-[#7B8290]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                                {stop.name}
                              </div>
                              <div className="text-[11px] text-[#7B8290] truncate inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-[#C2593F]" />
                                {stop.locationTag} · {stop.bestTime}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Interactive Day-by-Day Structured Preview */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {aiPreview.days.map((d) => {
                        const active = currentPreviewDay?.dayNumber === d.dayNumber;
                        return (
                          <button
                            key={d.dayNumber}
                            type="button"
                            onClick={() => setActivePreviewDay(d.dayNumber)}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                              active
                                ? 'bg-[#C2593F] text-white border-transparent'
                                : 'bg-white dark:bg-[#1C1F24] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                            }`}
                          >
                            Day {d.dayNumber}
                          </button>
                        );
                      })}
                    </div>

                    {currentPreviewDay && (
                      <button
                        type="button"
                        disabled={regeneratingDay === currentPreviewDay.dayNumber}
                        onClick={() => handleRegeneratePreviewDay(currentPreviewDay.dayNumber)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[11px] font-medium hover:border-[#C2593F] disabled:opacity-60 cursor-pointer"
                      >
                        {regeneratingDay === currentPreviewDay.dayNumber ? (
                          <Loader2 className="w-3 h-3 animate-spin text-[#C2593F]" />
                        ) : (
                          <RefreshCw className="w-3 h-3 text-[#C2593F]" />
                        )}
                        Regenerate Day {currentPreviewDay.dayNumber}
                      </button>
                    )}
                  </div>

                  {currentPreviewDay && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] space-y-2.5">
                      <div>
                        <div className="font-display text-sm font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                          Day {currentPreviewDay.dayNumber}: {currentPreviewDay.title}
                        </div>
                        {currentPreviewDay.daySummary && (
                          <p className="text-[11px] text-[#7B8290] mt-0.5">
                            {currentPreviewDay.daySummary}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {currentPreviewDay.stops.map((stop, sIdx) => (
                          <div
                            key={`${currentPreviewDay.dayNumber}-${sIdx}-${stop.name}`}
                            className="p-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex items-start justify-between gap-2"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs">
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
                                {budgetTrackingEnabled && stop.estimatedCostInr > 0 && (
                                  <span className="font-mono-num font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                                    · ₹{stop.estimatedCostInr.toLocaleString('en-IN')}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
                                {stop.description}
                              </p>
                              <p className="text-[11px] text-[#2D6A4F] dark:text-[#52B788]">
                                Tip: {stop.localTip}
                              </p>
                            </div>
                            <button
                              type="button"
                              title="Remove stop from preview"
                              onClick={() =>
                                handleRemovePreviewStop(currentPreviewDay.dayNumber, sIdx)
                              }
                              className="p-1 rounded text-[#7B8290] hover:text-[#C2593F] cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                Enable Budget &amp; Expense Tracking
              </div>
              <div className="text-[11px] text-[#7B8290]">
                Turn off if you prefer a purely visual route &amp; itinerary book.
              </div>
            </div>
            <input
              type="checkbox"
              checked={budgetTrackingEnabled}
              onChange={(e) => setBudgetTrackingEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#C2593F]"
            />
          </label>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E8E2D8] dark:border-[#2E343E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6] hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={(!title.trim() && !region.trim() && !destinationLabel.trim()) || aiLoading}
              onClick={() => finalizeBookCreation(null)}
              className="px-4 py-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-xs font-medium text-[#1E2430] dark:text-[#F2EFE9] hover:border-[#C2593F] disabled:opacity-50 cursor-pointer"
            >
              Create Blank Book
            </button>
            <button
              type="submit"
              disabled={aiLoading || !canGenerateWithAi}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] disabled:opacity-60 cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating...
                </>
              ) : aiPreview ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Create Book with AI Plan
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate with Gemini &amp; Create Book
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
