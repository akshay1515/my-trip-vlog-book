import { FormEvent, useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { INITIAL_CHECKLIST, UI_COPY, t, tr } from '../data/tripData';
import type { ChecklistCategory, ChecklistItem, Lang } from '../types/trip';

interface PackingChecklistSectionProps {
  lang: Lang;
  checkedIds: Record<string, boolean>;
  customItems: ChecklistItem[];
  onToggleChecked: (itemId: string) => void;
  onAddCustomItem: (item: ChecklistItem) => void;
  onRemoveCustomItem: (itemId: string) => void;
  onClearAllChecked: () => void;
}

const CATEGORIES: ChecklistCategory[] = ['toddler', 'car_cng', 'elders', 'clothes_temple'];

export function PackingChecklistSection({
  lang,
  checkedIds,
  customItems,
  onToggleChecked,
  onAddCustomItem,
  onRemoveCustomItem,
  onClearAllChecked,
}: PackingChecklistSectionProps) {
  const [activeCat, setActiveCat] = useState<ChecklistCategory>('toddler');
  const [newItemText, setNewItemText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const allItems = useMemo(() => [...customItems, ...INITIAL_CHECKLIST], [customItems]);
  const visibleItems = useMemo(
    () => allItems.filter((item) => item.category === activeCat),
    [allItems, activeCat],
  );

  const totalCount = allItems.length;
  const packedCount = useMemo(
    () => allItems.filter((item) => checkedIds[item.id]).length,
    [allItems, checkedIds],
  );
  const progressPct = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAddCustomItem({
      id: `custom-${Date.now()}`,
      category: activeCat,
      label: { en: trimmed, gu: trimmed, hi: trimmed },
      isCustom: true,
    });
    setNewItemText('');
  };

  return (
    <section id="checklist" className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#F5F0E6]/60 dark:bg-[#161412]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '09. Packing Readiness', '૦૯. પેકિંગ તૈયારી', '09. पैकिंग तैयारी')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {t(UI_COPY.checklist.heading, lang)}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {t(UI_COPY.checklist.subheading, lang)}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="font-mono-num text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
              {packedCount} / {totalCount} {t(UI_COPY.checklist.packedLabel, lang)} ({progressPct}%)
            </div>
            <div className="w-52 h-2 rounded-full bg-[#E4DBCB] dark:bg-[#302A24] overflow-hidden">
              <div
                className="h-full bg-[#2E634D] dark:bg-[#6EC29E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl border border-[#E4DBCB] dark:border-[#302A24] overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const catItems = allItems.filter((i) => i.category === cat);
              const catPacked = catItems.filter((i) => checkedIds[i.id]).length;
              const isSelected = activeCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                      : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  {t(UI_COPY.checklist.categories[cat], lang)}{' '}
                  <span className="font-mono-num text-[11px] text-[#847A6D] dark:text-[#9A9083] ml-1">
                    {catPacked}/{catItems.length}
                  </span>
                </button>
              );
            })}
          </div>

          {packedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  window.setTimeout(() => setConfirmClear(false), 3500);
                  return;
                }
                onClearAllChecked();
                setConfirmClear(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#C4452B] dark:hover:text-[#F07C62] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {confirmClear
                  ? tr(lang, 'Click again to clear', 'ફરી ક્લિક કરી ખાતરી કરો', 'हटाने के लिए फिर क्लिक करें')
                  : t(UI_COPY.checklist.resetBtn, lang)}
              </span>
            </button>
          )}
        </div>

        {/* Checklist Card */}
        <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6">
          {/* Add Custom Item Form */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pb-5 mb-5 border-b border-[#EFE8DA] dark:border-[#302A24]">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder={t(UI_COPY.checklist.addPlaceholder, lang)}
              className="flex-1 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-4 py-2.5 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#9A9083] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
            <button
              type="submit"
              disabled={!newItemText.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t(UI_COPY.checklist.addBtn, lang)}</span>
            </button>
          </form>

          {/* Items List */}
          <ul className="divide-y divide-[#EFE8DA] dark:divide-[#302A24]">
            {visibleItems.map((item) => {
              const isChecked = !!checkedIds[item.id];
              return (
                <li
                  key={item.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChecked(item.id)}
                    className="flex items-start gap-3.5 text-left flex-1 cursor-pointer group"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#2E634D] border-[#2E634D] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#C8BEAC] dark:border-[#4A4137] group-hover:border-[#1D3557] dark:group-hover:border-[#88B4EB]'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <span
                      className={`text-sm sm:text-[15px] leading-relaxed transition-colors ${
                        isChecked ? 'line-through text-[#847A6D] dark:text-[#786F64]' : 'text-[#1D1A17] dark:text-[#F4EFE6]'
                      }`}
                    >
                      {t(item.label, lang)}
                    </span>
                  </button>

                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomItem(item.id)}
                      aria-label={tr(lang, 'Remove item', 'વસ્તુ દૂર કરો', 'आइटम हटाएँ')}
                      className="p-1.5 rounded-md text-[#847A6D] dark:text-[#9A9083] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:bg-[#FBECE8] dark:hover:bg-[#2E1814] transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
