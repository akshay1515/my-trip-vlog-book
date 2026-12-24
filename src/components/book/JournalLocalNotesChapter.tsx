import {
  AlertCircle,
  BookOpenText,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  BookFoodSpot,
  BookJournalEntry,
  BookShoppingItem,
  OrganizerTripBook,
} from '../../types/organizerBook';
import { compressImageFile } from '../../utils/mediaCompression';

interface AiFoodSuggestionItem {
  name: string;
  town: string;
  mustTryDish: string;
  notes: string;
}

interface JournalLocalNotesChapterProps {
  trip: OrganizerTripBook;
  onAddJournalEntry: (entry: Omit<BookJournalEntry, 'id'>) => void;
  onDeleteJournalEntry: (id: string) => void;
  onAddFoodSpot: (spot: Omit<BookFoodSpot, 'id'>) => void;
  onAddFoodSpotsBatch?: (spots: Array<Omit<BookFoodSpot, 'id'>>) => void;
  onToggleFoodTried: (id: string) => void;
  onDeleteFoodSpot: (id: string) => void;
  onAddShoppingItem: (item: Omit<BookShoppingItem, 'id'>) => void;
  onToggleShoppingBought: (id: string) => void;
  onDeleteShoppingItem: (id: string) => void;
}

export function JournalLocalNotesChapter({
  trip,
  onAddJournalEntry,
  onDeleteJournalEntry,
  onAddFoodSpot,
  onAddFoodSpotsBatch,
  onToggleFoodTried,
  onDeleteFoodSpot,
  onAddShoppingItem,
  onToggleShoppingBought,
  onDeleteShoppingItem,
}: JournalLocalNotesChapterProps) {
  const [jDay, setJDay] = useState(1);
  const [jHeadline, setJHeadline] = useState('');
  const [jReflection, setJReflection] = useState('');
  const [jPhotoCaption, setJPhotoCaption] = useState('');
  const [jPhotoDataUrl, setJPhotoDataUrl] = useState<string | undefined>(undefined);
  const [jPhotoSizeKb, setJPhotoSizeKb] = useState<number | undefined>(undefined);
  const [jPhotoOriginalKb, setJPhotoOriginalKb] = useState<number | undefined>(undefined);
  const [jPhotoCompressing, setJPhotoCompressing] = useState(false);
  const [jPhotoError, setJPhotoError] = useState<string | null>(null);

  const [foodName, setFoodName] = useState('');
  const [foodTown, setFoodTown] = useState('');
  const [foodDish, setFoodDish] = useState('');

  const [aiFoodLoading, setAiFoodLoading] = useState(false);
  const [aiFoodError, setAiFoodError] = useState<string | null>(null);
  const [aiFoodSuggestions, setAiFoodSuggestions] = useState<AiFoodSuggestionItem[]>([]);

  const [shopName, setShopName] = useState('');
  const [shopMarket, setShopMarket] = useState('');
  const [shopFor, setShopFor] = useState('');

  const existingFoodNames = new Set(trip.foodSpots.map((f) => f.name.trim().toLowerCase()));

  const handlePhotoUpload = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setJPhotoCompressing(true);
    setJPhotoError(null);
    try {
      const result = await compressImageFile(file, { maxDimension: 960, quality: 0.72 });
      setJPhotoDataUrl(result.dataUrl);
      setJPhotoSizeKb(result.sizeKb);
      setJPhotoOriginalKb(result.originalSizeKb);
    } catch (err) {
      setJPhotoError(err instanceof Error ? err.message : 'Unable to process photo.');
      setJPhotoDataUrl(undefined);
      setJPhotoSizeKb(undefined);
      setJPhotoOriginalKb(undefined);
    } finally {
      setJPhotoCompressing(false);
      ev.target.value = '';
    }
  };

  const submitJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jHeadline.trim() || !jReflection.trim()) return;
    onAddJournalEntry({
      dayNumber: jDay,
      dateLabel: `Day ${jDay}`,
      headline: jHeadline.trim(),
      reflection: jReflection.trim(),
      photoCaption: jPhotoCaption.trim() || undefined,
      photoDataUrl: jPhotoDataUrl,
      photoSizeKb: jPhotoSizeKb,
    });
    setJHeadline('');
    setJReflection('');
    setJPhotoCaption('');
    setJPhotoDataUrl(undefined);
    setJPhotoSizeKb(undefined);
    setJPhotoOriginalKb(undefined);
    setJPhotoError(null);
  };

  const submitFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim() || !foodDish.trim()) return;
    onAddFoodSpot({
      name: foodName.trim(),
      town: foodTown.trim() || trip.region,
      mustTryDish: foodDish.trim(),
      tried: false,
      notes: '',
    });
    setFoodName('');
    setFoodTown('');
    setFoodDish('');
  };

  const fetchAiFoodSuggestions = async () => {
    setAiFoodLoading(true);
    setAiFoodError(null);
    try {
      const stopTitles = trip.days
        .flatMap((d) => d.stops.map((s) => s.title))
        .filter(Boolean)
        .slice(0, 14);
      const res = await fetch('/api/ai-planner/essentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          region: trip.region,
          destination: trip.destinationPin.label,
          startDate: trip.startDate,
          endDate: trip.endDate,
          travelerCount: trip.travelerCount,
          stopTitles,
          mode: 'food',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        foodSuggestions?: AiFoodSuggestionItem[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate local food recommendations.');
      }
      setAiFoodSuggestions(Array.isArray(data.foodSuggestions) ? data.foodSuggestions : []);
    } catch (err) {
      setAiFoodError(
        err instanceof Error ? err.message : 'Unable to fetch local food recommendations.',
      );
    } finally {
      setAiFoodLoading(false);
    }
  };

  const addAllNewFoodSuggestions = () => {
    const fresh = aiFoodSuggestions
      .filter((s) => !existingFoodNames.has(s.name.trim().toLowerCase()))
      .map((s) => ({
        name: s.name.trim(),
        town: s.town.trim() || trip.region,
        mustTryDish: s.mustTryDish.trim(),
        tried: false,
        notes: s.notes.trim(),
      }));
    if (fresh.length === 0) return;
    if (onAddFoodSpotsBatch) {
      onAddFoodSpotsBatch(fresh);
    } else {
      fresh.forEach((spot) => onAddFoodSpot(spot));
    }
  };

  const submitShopping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    onAddShoppingItem({
      item: shopName.trim(),
      villageOrMarket: shopMarket.trim() || trip.region,
      forWhom: shopFor.trim() || 'Keepsake',
      bought: false,
    });
    setShopName('');
    setShopMarket('');
    setShopFor('');
  };

  return (
    <div className="space-y-6">
      {/* Daily Memories Journal + Photo Memory Placeholders */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C2593F]">
            Chapter VII · Local Food, Crafts &amp; Journal
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2 mt-0.5">
            <BookOpenText className="w-5 h-5 text-[#C2593F]" />
            Daily Travelogue Memories &amp; Photo Snapshots
          </h2>
        </div>

        <form
          onSubmit={submitJournal}
          className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={jDay}
              onChange={(e) => setJDay(Number(e.target.value))}
              className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            >
              {trip.days.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Day {d.dayNumber}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Memory headline (e.g. Salt Flats Moonrise) *"
              value={jHeadline}
              onChange={(e) => setJHeadline(e.target.value)}
              className="sm:col-span-3 px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            />
          </div>
          <textarea
            rows={3}
            required
            placeholder="Write a reflection, craft workshop encounter, or sunset moment..."
            value={jReflection}
            onChange={(e) => setJReflection(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs leading-relaxed"
          />

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <input
              type="text"
              placeholder="Photo caption (optional)"
              value={jPhotoCaption}
              onChange={(e) => setJPhotoCaption(e.target.value)}
              className="sm:col-span-6 px-3 py-2 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            />
            <label className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] bg-white dark:bg-[#1C1F24] text-xs font-medium cursor-pointer hover:border-[#C2593F]">
              {jPhotoCompressing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2593F]" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5 text-[#C2593F]" />
              )}
              <span>
                {jPhotoCompressing
                  ? 'Compressing...'
                  : jPhotoDataUrl
                    ? `Photo (${jPhotoSizeKb ?? '?'} KB)`
                    : 'Attach Photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoUpload(e)}
                className="sr-only"
              />
            </label>
            <button
              type="submit"
              disabled={jPhotoCompressing}
              className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Memory
            </button>
          </div>

          {jPhotoDataUrl && jPhotoSizeKb && (
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#2D6A4F] dark:text-[#52B788] font-mono-num">
              <span>
                Compressed to ~{jPhotoSizeKb} KB
                {jPhotoOriginalKb ? ` (from ${jPhotoOriginalKb} KB)` : ''} · Ready for cloud sync
              </span>
              <button
                type="button"
                onClick={() => {
                  setJPhotoDataUrl(undefined);
                  setJPhotoSizeKb(undefined);
                  setJPhotoOriginalKb(undefined);
                }}
                className="text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
              >
                Remove photo
              </button>
            </div>
          )}

          {jPhotoError && (
            <div className="text-xs text-[#C2593F] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{jPhotoError}</span>
            </div>
          )}
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trip.journalEntries.map((entry) => (
            <article
              key={entry.id}
              className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono-num text-[11px] font-semibold text-[#C2593F]">
                    {entry.dateLabel}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                    {entry.headline}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteJournalEntry(entry.id)}
                  className="p-1 text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {entry.photoDataUrl ? (
                <div className="space-y-1">
                  <div className="rounded-lg overflow-hidden border border-[#E8E2D8] dark:border-[#2E343E] aspect-[16/9]">
                    <img
                      src={entry.photoDataUrl}
                      alt={entry.photoCaption || entry.headline}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {(entry.photoCaption || entry.photoSizeKb) && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#7B8290]">
                      <span className="truncate">{entry.photoCaption || 'Travelogue snapshot'}</span>
                      {entry.photoSizeKb && (
                        <span className="font-mono-num shrink-0">{entry.photoSizeKb} KB</span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#D8CFC0] dark:border-[#2E343E] bg-white/70 dark:bg-[#1C1F24]/60 p-4 flex items-center gap-3 text-xs text-[#7B8290]">
                  <Camera className="w-4 h-4 text-[#C2593F] shrink-0" />
                  <span>{entry.photoCaption || 'Photo frame placeholder — add a snapshot on the road'}</span>
                </div>
              )}

              <p className="text-xs sm:text-sm text-[#525B6B] dark:text-[#B7BCC6] leading-relaxed">
                {entry.reflection}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Must-Try Local Dishes + Craft Souvenir Shopping Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2">
              <Utensils className="w-4.5 h-4.5 text-[#C2593F]" />
              Must-Try Regional Dishes &amp; Kitchens
            </h3>
            <button
              type="button"
              onClick={() => void fetchAiFoodSuggestions()}
              disabled={aiFoodLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-semibold hover:bg-[#2F3748] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {aiFoodLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#E3A752]" />
              )}
              {aiFoodLoading ? 'Finding dishes...' : 'AI Suggest Local Food'}
            </button>
          </div>

          {aiFoodError && (
            <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#C2593F]/40 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#C2593F]">{aiFoodError}</span>
              <button
                type="button"
                onClick={() => void fetchAiFoodSuggestions()}
                className="px-2.5 py-1 rounded bg-[#C2593F] text-white font-semibold cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {aiFoodSuggestions.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C2593F]" />
                  AI Culinary Picks · {trip.region}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={addAllNewFoodSuggestions}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2D6A4F] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiFoodSuggestions([])}
                    className="p-1 text-[#7B8290] hover:text-[#1E2430] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {aiFoodSuggestions.map((spot, idx) => {
                  const alreadyAdded = existingFoodNames.has(spot.name.trim().toLowerCase());
                  return (
                    <div
                      key={`${spot.name}-${idx}`}
                      className="p-2.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                          {spot.name} · <span className="text-[#7B8290] font-normal">{spot.town}</span>
                        </div>
                        <div className="text-xs text-[#C2593F] font-medium">{spot.mustTryDish}</div>
                        {spot.notes && (
                          <div className="text-[11px] text-[#7B8290] mt-0.5">{spot.notes}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() =>
                          onAddFoodSpot({
                            name: spot.name.trim(),
                            town: spot.town.trim() || trip.region,
                            mustTryDish: spot.mustTryDish.trim(),
                            tried: false,
                            notes: spot.notes.trim(),
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                          alreadyAdded
                            ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] dark:text-[#52B788] border border-[#2D6A4F]/30 cursor-default'
                            : 'bg-[#C2593F] text-white hover:bg-[#A94830]'
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <Check className="w-3 h-3" />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            Add Spot
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={submitFood} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Kitchen / Stall *"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="Town / Bazaar"
                value={foodTown}
                onChange={(e) => setFoodTown(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
            </div>
            <div className="flex gap-2">
              <input
                required
                placeholder="Dish (e.g. Kutchi Dabeli, Gujarati Thali) *"
                value={foodDish}
                onChange={(e) => setFoodDish(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {trip.foodSpots.map((spot) => (
              <div
                key={spot.id}
                className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                    {spot.name} · <span className="text-[#7B8290] font-normal">{spot.town}</span>
                  </div>
                  <div className="text-xs text-[#C2593F]">{spot.mustTryDish}</div>
                  {spot.notes && (
                    <div className="text-[11px] text-[#7B8290] truncate">{spot.notes}</div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFoodTried(spot.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                      spot.tried
                        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] dark:text-[#52B788] border-[#2D6A4F]/30'
                        : 'bg-white dark:bg-[#1C1F24] text-[#525B6B] border-[#E8E2D8] dark:border-[#2E343E]'
                    }`}
                  >
                    {spot.tried && <Check className="w-3 h-3" />}
                    {spot.tried ? 'Tasted' : 'Mark Tasted'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFoodSpot(spot.id)}
                    className="p-1 text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2">
            <ShoppingBag className="w-4.5 h-4.5 text-[#C2593F]" />
            Souvenirs &amp; Handicraft Shopping (Ajrakh, Rogan, Embroidery)
          </h3>

          <form onSubmit={submitShopping} className="space-y-2">
            <input
              required
              placeholder="Souvenir / Craft item *"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            />
            <div className="flex gap-2">
              <input
                placeholder="Craft Village / Market"
                value={shopMarket}
                onChange={(e) => setShopMarket(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <input
                placeholder="For whom"
                value={shopFor}
                onChange={(e) => setShopFor(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {trip.shoppingList.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div
                    className={`text-xs font-semibold truncate ${
                      item.bought
                        ? 'line-through text-[#7B8290]'
                        : 'text-[#1E2430] dark:text-[#F2EFE9]'
                    }`}
                  >
                    {item.item}
                  </div>
                  <div className="text-[11px] text-[#7B8290]">
                    {item.villageOrMarket} · For {item.forWhom}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleShoppingBought(item.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                      item.bought
                        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] dark:text-[#52B788] border-[#2D6A4F]/30'
                        : 'bg-white dark:bg-[#1C1F24] text-[#525B6B] border-[#E8E2D8] dark:border-[#2E343E]'
                    }`}
                  >
                    {item.bought && <Check className="w-3 h-3" />}
                    {item.bought ? 'Bought' : 'Pending'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteShoppingItem(item.id)}
                    className="p-1 text-[#7B8290] hover:text-[#C2593F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
