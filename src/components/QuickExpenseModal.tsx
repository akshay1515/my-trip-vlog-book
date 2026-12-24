import { useEffect, useState, type FormEvent } from 'react';
import {
  BedDouble,
  Check,
  Droplet,
  Fuel,
  IndianRupee,
  Loader2,
  Milestone,
  Ticket,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { AddTripExpenseInput } from '../application/tripStorageTypes';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_MAP,
  EXPENSE_PAYERS,
} from '../domain/expenses/expenseMetadata';
import type {
  ExpenseCategory,
  ExpensePayer,
  Lang,
  TripDay,
  TripStop,
} from '../types/trip';

interface QuickExpenseModalProps {
  lang: Lang;
  isOpen: boolean;
  initialCategory?: ExpenseCategory;
  tripDays: TripDay[];
  activeDayNumber: number;
  activeStop: TripStop | null;
  onClose: () => void;
  onAddExpense: (input: AddTripExpenseInput) => Promise<unknown>;
  onMarkCngRefilled?: (stationName?: string) => void;
}

const CATEGORY_ICONS: Record<ExpenseCategory, typeof Fuel> = {
  cng: Fuel,
  petrol: Droplet,
  toll: Milestone,
  food: Utensils,
  stay: BedDouble,
  tickets: Ticket,
  other: Wallet,
};

export function QuickExpenseModal({
  lang,
  isOpen,
  initialCategory = 'cng',
  tripDays,
  activeDayNumber,
  activeStop,
  onClose,
  onAddExpense,
  onMarkCngRefilled,
}: QuickExpenseModalProps) {
  const [category, setCategory] = useState<ExpenseCategory>(initialCategory);
  const [amountStr, setAmountStr] = useState('');
  const [title, setTitle] = useState('');
  const [dayNumber, setDayNumber] = useState<number>(activeDayNumber);
  const [paidBy, setPaidBy] = useState<ExpensePayer>('me');
  const [cngKgStr, setCngKgStr] = useState('');
  const [alsoMarkCngFull, setAlsoMarkCngFull] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCategory(initialCategory);
    setDayNumber(activeDayNumber);
    setAmountStr('');
    setTitle('');
    setCngKgStr('');
    setAlsoMarkCngFull(true);
    setError(null);
  }, [isOpen, initialCategory, activeDayNumber]);

  if (!isOpen) return null;

  const activeCategoryMeta = EXPENSE_CATEGORY_MAP[category];
  const stopTitle = activeStop ? t(activeStop.title, lang) : '';
  const defaultPlaceholder = stopTitle
    ? `${tr(lang, activeCategoryMeta.defaultTitle.en, activeCategoryMeta.defaultTitle.gu, activeCategoryMeta.defaultTitle.hi)} (${stopTitle})`
    : tr(
        lang,
        activeCategoryMeta.defaultTitle.en,
        activeCategoryMeta.defaultTitle.gu,
        activeCategoryMeta.defaultTitle.hi,
      );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number.parseFloat(amountStr);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 500000) {
      setError(
        tr(
          lang,
          'Please enter a valid rupee amount.',
          'કૃપા કરીને માન્ય રકમ (₹) દાખલ કરો.',
          'कृपया मान्य राशि (₹) दर्ज करें।',
        ),
      );
      return;
    }

    const finalTitle = title.trim() || defaultPlaceholder;
    const parsedKg = cngKgStr.trim() ? Number.parseFloat(cngKgStr) : undefined;

    setSaving(true);
    setError(null);
    try {
      await onAddExpense({
        category,
        amount: parsedAmount,
        title: finalTitle,
        dayNumber,
        paidBy,
        ...(stopTitle ? { stopLabel: stopTitle } : {}),
        ...(category === 'cng' && parsedKg !== undefined && Number.isFinite(parsedKg) && parsedKg > 0
          ? { cngKg: parsedKg }
          : {}),
      });

      if (category === 'cng' && alsoMarkCngFull && onMarkCngRefilled) {
        onMarkCngRefilled(finalTitle);
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr(lang, 'Could not save expense.', 'ખર્ચ સેવ થઈ શક્યો નહીં.', 'खर्च सहेजा नहीं जा सका।'),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={tr(lang, 'Log Trip Expense', 'પ્રવાસ ખર્ચ નોંધો', 'यात्रा खर्च दर्ज करें')}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B1815] border border-[#DFD2BA] dark:border-[#352F28] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#D8CDB9] dark:bg-[#3A332B] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="px-5 pt-4 pb-3 border-b border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-[#C4452B] dark:text-[#F07C62]">
              {tr(
                lang,
                'Fast Road Expense Logger · Syncs Across Phones',
                'ઝડપી ખર્ચ નોંધ · બધા ફોનમાં સિંક',
                'त्वरित खर्च लॉग · सभी फ़ोन में सिंक',
              )}
            </p>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(lang, 'Add Fuel, Toll or Stop Spend', 'CNG, ટોલ કે અન્ય ખર્ચ ઉમેરો', 'ईंधन, टोल या अन्य खर्च जोड़ें')}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#F2ECE1] dark:hover:bg-[#2A241E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* 1-Tap Category Chips */}
          <div>
            <span className="block text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-2">
              {tr(lang, 'Category', 'પ્રકાર', 'श्रेणी')}
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.id];
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] dark:border-[#2A4D7D] text-[#FAF8F4]'
                        : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] text-[#3F3A34] dark:text-[#D5CCC0] hover:border-[#1D3557]/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tr(lang, cat.label.en, cat.label.gu, cat.label.hi)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Amount Input + Quick Presets */}
          <div>
            <label
              htmlFor="quick-expense-amount"
              className="block text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1.5"
            >
              {tr(lang, 'Amount (₹)', 'રકમ (₹)', 'राशि (₹)')}
            </label>
            <div className="relative flex items-center">
              <IndianRupee className="w-5 h-5 text-[#1D3557] dark:text-[#88B4EB] absolute left-3.5 pointer-events-none" />
              <input
                id="quick-expense-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="1"
                max="500000"
                required
                autoFocus
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0"
                className="w-full min-h-[52px] rounded-xl border border-[#DFD2BA] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] pl-10 pr-4 py-2 font-mono-num text-2xl font-bold text-[#1D1A17] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activeCategoryMeta.quickAmounts.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountStr(String(preset))}
                  className="min-h-[38px] px-3 py-1 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] font-mono-num text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] dark:hover:bg-[#2D2722] cursor-pointer"
                >
                  ₹{preset.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          {/* Note / Station / Toll Name */}
          <div>
            <label
              htmlFor="quick-expense-title"
              className="block text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1.5"
            >
              {tr(lang, 'Where / Note (optional)', 'સ્થળ / વિગત (વૈકલ્પિક)', 'कहाँ / विवरण (वैकल्पिक)')}
            </label>
            <input
              id="quick-expense-title"
              type="text"
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={defaultPlaceholder}
              className="w-full min-h-[44px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3.5 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
            />
          </div>

          {/* Optional CNG kg + Tank Full Sync */}
          {category === 'cng' && (
            <div className="rounded-xl border border-[#CBE0D4] dark:border-[#2F5A46] bg-[#EEF5F1] dark:bg-[#162921] p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#2E634D] dark:text-[#8CD4B5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoMarkCngFull}
                    onChange={(e) => setAlsoMarkCngFull(e.target.checked)}
                    className="w-4 h-4 accent-[#2E634D]"
                  />
                  <span>
                    {tr(
                      lang,
                      'Also reset Live CNG Gauge (Tank Full)',
                      'સાથે લાઇવ CNG રેન્જ ફુલ કરો',
                      'साथ में लाइव CNG रेंज रीसेट करें',
                    )}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="quick-expense-kg"
                    className="text-xs text-[#2E634D] dark:text-[#8CD4B5] whitespace-nowrap"
                  >
                    {tr(lang, 'CNG kg:', 'CNG કિ.ગ્રા.:', 'CNG किग्रा:')}
                  </label>
                  <input
                    id="quick-expense-kg"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    max="60"
                    value={cngKgStr}
                    onChange={(e) => setCngKgStr(e.target.value)}
                    placeholder="8.5"
                    className="w-20 min-h-[38px] rounded-lg border border-[#9EC5B2] dark:border-[#2F5A46] bg-white dark:bg-[#1B1815] px-2.5 py-1 font-mono-num text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Day & Paid By */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="quick-expense-day"
                className="block text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1.5"
              >
                {tr(lang, 'Trip Day', 'પ્રવાસ દિવસ', 'यात्रा दिन')}
              </label>
              <select
                id="quick-expense-day"
                value={dayNumber}
                onChange={(e) => setDayNumber(Number.parseInt(e.target.value, 10))}
                className="w-full min-h-[44px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]"
              >
                {tripDays.map((d) => (
                  <option key={d.dayNumber} value={d.dayNumber}>
                    Day {d.dayNumber} — {t(d.dateShort, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quick-expense-payer"
                className="block text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B] mb-1.5"
              >
                {tr(lang, 'Paid By', 'ચૂકવણી કરનાર', 'किसने भुगतान किया')}
              </label>
              <select
                id="quick-expense-payer"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value as ExpensePayer)}
                className="w-full min-h-[44px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]"
              >
                {EXPENSE_PAYERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {tr(lang, p.label.en, p.label.gu, p.label.hi)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-3.5 py-2.5 text-xs text-[#A23620] dark:text-[#F39B87]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#C4452B] text-[#FAF8F4] text-sm font-semibold hover:bg-[#AA3720] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{tr(lang, 'Saving…', 'સેવ થાય છે…', 'सहेजा जा रहा है…')}</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{tr(lang, 'Save Expense', 'ખર્ચ સેવ કરો', 'खर्च सहेजें')}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
