import { AlertCircle, Check, CheckSquare, Loader2, Plus, Sparkles, Square, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { OrganizerTripBook, PackingGroupName } from '../../types/organizerBook';

interface AiPackingSuggestionItem {
  group: PackingGroupName;
  label: string;
  note: string;
}

interface PackingPrepChapterProps {
  trip: OrganizerTripBook;
  onToggleItem: (itemId: string) => void;
  onAddItem: (group: PackingGroupName, label: string, note?: string) => void;
  onAddPackingBatch?: (
    items: Array<{ group: PackingGroupName; label: string; note?: string }>,
  ) => void;
  onDeleteItem: (itemId: string) => void;
}

const GROUPS: Array<{ key: PackingGroupName; subtitle: string }> = [
  { key: 'Clothing', subtitle: 'Layers & terrain footwear' },
  { key: 'Documents & Permits', subtitle: 'Entry permits & physical photo IDs' },
  { key: 'Camera & Tech', subtitle: 'Powerbanks, batteries & offline maps' },
  { key: 'Health & Essentials', subtitle: 'Sun protection, hydration & first aid' },
];

export function PackingPrepChapter({
  trip,
  onToggleItem,
  onAddItem,
  onAddPackingBatch,
  onDeleteItem,
}: PackingPrepChapterProps) {
  const [group, setGroup] = useState<PackingGroupName>('Clothing');
  const [label, setLabel] = useState('');
  const [note, setNote] = useState('');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<AiPackingSuggestionItem[]>([]);

  const totalCount = trip.packingList.length;
  const packedCount = trip.packingList.filter((i) => i.packed).length;
  const pct = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  const existingLabels = new Set(trip.packingList.map((i) => i.label.trim().toLowerCase()));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    onAddItem(group, label, note);
    setLabel('');
    setNote('');
  };

  const fetchAiPacking = async () => {
    setAiLoading(true);
    setAiError(null);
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
          mode: 'packing',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        packingSuggestions?: AiPackingSuggestionItem[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate smart packing suggestions.');
      }
      setAiSuggestions(Array.isArray(data.packingSuggestions) ? data.packingSuggestions : []);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to generate smart packing suggestions.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const addAllNewSuggestions = () => {
    const fresh = aiSuggestions.filter(
      (s) => !existingLabels.has(s.label.trim().toLowerCase()),
    );
    if (fresh.length === 0) return;
    if (onAddPackingBatch) {
      onAddPackingBatch(fresh);
    } else {
      fresh.forEach((item) => onAddItem(item.group, item.label, item.note));
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C2593F]">
              Chapter VI · Packing &amp; Prep
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] mt-0.5">
              Categorized Packing Checklist
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => void fetchAiPacking()}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E2430] dark:bg-[#2B3342] text-white text-xs font-semibold hover:bg-[#2F3748] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#E3A752]" />
              )}
              {aiLoading ? 'Tailoring gear...' : 'AI Suggest Packing'}
            </button>

            <div className="text-right">
              <div className="font-display text-2xl font-semibold text-[#C2593F] font-mono-num">
                {pct}%
              </div>
              <div className="text-[11px] text-[#7B8290] font-mono-num">
                {packedCount} / {totalCount} items packed
              </div>
            </div>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="h-2.5 rounded-full bg-[#E8E2D8] dark:bg-[#2E343E] overflow-hidden">
          <div
            className="h-full bg-[#2D6A4F] dark:bg-[#52B788] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {aiError && (
          <div className="p-3.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#C2593F]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#C2593F]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{aiError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchAiPacking()}
              className="px-3 py-1.5 rounded-lg bg-[#C2593F] text-white font-semibold cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {aiSuggestions.length > 0 && (
          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C2593F]" />
                  AI Gear &amp; Climate Suggestions for {trip.region}
                </div>
                <p className="text-[11px] text-[#7B8290]">
                  Tailored to {trip.startDate} → {trip.endDate} and {trip.travelerCount} travelers
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={addAllNewSuggestions}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2D6A4F] text-white text-xs font-semibold hover:bg-[#23543E] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add All New
                </button>
                <button
                  type="button"
                  onClick={() => setAiSuggestions([])}
                  title="Close suggestions"
                  className="p-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-[#7B8290] hover:text-[#1E2430] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {aiSuggestions.map((s, idx) => {
                const alreadyAdded = existingLabels.has(s.label.trim().toLowerCase());
                return (
                  <div
                    key={`${s.label}-${idx}`}
                    className="p-3 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#C2593F] font-medium">{s.group}</div>
                      <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                        {s.label}
                      </div>
                      {s.note && (
                        <div className="text-[11px] text-[#7B8290] mt-0.5">{s.note}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => onAddItem(s.group, s.label, s.note)}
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
                          Add
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Add Custom Packing Item */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value as PackingGroupName)}
            className="sm:col-span-3 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          >
            {GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.key}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Add item to pack *"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          />
          <input
            type="text"
            placeholder="Optional reminder note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </form>
      </section>

      {/* Grouped Checklists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {GROUPS.map((grp) => {
          const items = trip.packingList.filter((i) => i.group === grp.key);
          const grpDone = items.filter((i) => i.packed).length;
          return (
            <section
              key={grp.key}
              className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 space-y-3"
            >
              <div className="flex items-start justify-between pb-2 border-b border-[#E8E2D8] dark:border-[#2E343E]">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                    {grp.key}
                  </h3>
                  <p className="text-[11px] text-[#7B8290]">{grp.subtitle}</p>
                </div>
                <span className="font-mono-num text-xs text-[#7B8290]">
                  {grpDone}/{items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-[#7B8290] py-2">No items in this category yet.</p>
              ) : (
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E]"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleItem(item.id)}
                        className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {item.packed ? (
                          <CheckSquare className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-[#7B8290] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-medium ${
                              item.packed
                                ? 'line-through text-[#7B8290]'
                                : 'text-[#1E2430] dark:text-[#F2EFE9]'
                            }`}
                          >
                            {item.label}
                          </div>
                          {item.note && (
                            <div className="text-[11px] text-[#7B8290] mt-0.5">
                              {item.note}
                            </div>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1 text-[#7B8290] hover:text-[#C2593F] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
