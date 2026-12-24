import { useMemo, useState } from 'react';
import { Check, Copy, Plus, Receipt, Trash2 } from 'lucide-react';
import { tr } from '../../data/tripData';
import type { TripExpenseSummary } from '../../application/hooks/useExpenses';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYERS,
  buildExpenseWhatsAppSummary,
  getExpenseCategoryLabel,
  getExpensePayerLabel,
} from '../../domain/expenses/expenseMetadata';
import type { ExpenseCategory, Lang, TripExpenseItem } from '../../types/trip';

interface ExpenseLedgerTabProps {
  lang: Lang;
  expenses: TripExpenseItem[];
  summary: TripExpenseSummary;
  estimatedFuelCost: number;
  onOpenQuickExpense: (defaultCategory?: ExpenseCategory) => void;
  onDeleteExpense: (id: string) => void;
}

export function ExpenseLedgerTab({
  lang,
  expenses,
  summary,
  estimatedFuelCost,
  onOpenQuickExpense,
  onDeleteExpense,
}: ExpenseLedgerTabProps) {
  const [filterCategory, setFilterCategory] = useState<'all' | ExpenseCategory>('all');
  const [filterDay, setFilterDay] = useState<'all' | number>('all');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) return false;
      if (filterDay !== 'all' && item.dayNumber !== filterDay) return false;
      return true;
    });
  }, [expenses, filterCategory, filterDay]);

  const filteredTotal = useMemo(
    () => Math.round(filteredExpenses.reduce((sum, item) => sum + item.amount, 0)),
    [filteredExpenses],
  );

  const fuelDelta = summary.fuelSpend - Math.round(estimatedFuelCost);

  const handleCopyWhatsApp = async () => {
    const text = buildExpenseWhatsAppSummary(lang, expenses, summary);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      // Ignore clipboard failures on locked contexts
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Action Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFE8DA] dark:border-[#302A24]">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                'Actual Trip Expense & FASTag Toll Ledger',
                'વાસ્તવિક પ્રવાસ ખર્ચ અને ટોલ હિસાબ',
                'वास्तविक यात्रा खर्च व टोल बही',
              )}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Synced live across family phones with offline queuing for desert stretches.',
                'બધા પરિવારના ફોનમાં લાઇવ સિંક — રણ વિસ્તારમાં ઓફલાઇન પણ નોંધી શકાય છે.',
                'सभी पारिवारिक फ़ोन में लाइव सिंक — रेगिस्तानी मार्ग में ऑफ़लाइन भी सहेजें।',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyWhatsApp()}
              disabled={expenses.length === 0}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#EFEAE0] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {copiedSummary ? <Check className="w-4 h-4 text-[#2E634D]" /> : <Copy className="w-4 h-4" />}
              <span>
                {copiedSummary
                  ? tr(lang, 'Copied!', 'કોપી થયું!', 'कॉपी हो गया!')
                  : tr(lang, 'Copy WhatsApp Recap', 'WhatsApp હિસાબ કોપી', 'WhatsApp सारांश कॉपी')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenQuickExpense('cng')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C4452B] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#AA3720] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{tr(lang, 'Log Expense', 'ખર્ચ ઉમેરો', 'खर्च जोड़ें')}</span>
            </button>
          </div>
        </div>

        {/* 4-Metric Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
            <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
              {tr(lang, 'Total Trip Spend', 'કુલ પ્રવાસ ખર્ચ', 'कुल यात्रा खर्च')}
            </p>
            <p className="mt-1 font-mono-num tabular-nums text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              ₹{summary.totalSpend.toLocaleString('en-IN')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#847A6D] dark:text-[#9A9083] font-mono-num tabular-nums">
              {expenses.length} {tr(lang, 'entries', 'નોંધો', 'प्रविष्टियाँ')}
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
            <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
              {tr(lang, 'Actual Fuel (CNG + Petrol)', 'વાસ્તવિક ફ્યુઅલ', 'वास्तविक ईंधन')}
            </p>
            <p className="mt-1 font-mono-num tabular-nums text-2xl font-semibold text-[#2E634D] dark:text-[#6EC29E]">
              ₹{summary.fuelSpend.toLocaleString('en-IN')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#665E54] dark:text-[#A89E90] font-mono-num tabular-nums">
              {tr(lang, 'Est.', 'અંદાજ', 'अनुमान')} ₹{Math.round(estimatedFuelCost).toLocaleString('en-IN')}
              {summary.fuelSpend > 0 && (
                <>
                  {' '}
                  ({fuelDelta >= 0 ? '+' : ''}₹{fuelDelta.toLocaleString('en-IN')})
                </>
              )}
              {summary.totalCngKg > 0 ? ` · ${summary.totalCngKg} kg` : ''}
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
            <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
              {tr(lang, 'FASTag Highway Tolls', 'FASTag ટોલ ખર્ચ', 'FASTag टोल खर्च')}
            </p>
            <p className="mt-1 font-mono-num tabular-nums text-2xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
              ₹{summary.tollSpend.toLocaleString('en-IN')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#847A6D] dark:text-[#9A9083]">
              {tr(lang, 'NH-27 & Kutch highways', 'NH-27 અને કચ્છ હાઇવે', 'NH-27 व कच्छ हाईवे')}
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-3.5">
            <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
              {tr(lang, 'Food, Stays & Tickets', 'ભોજન, રોકાણ અને ટિકિટ', 'भोजन, ठहराव व टिकट')}
            </p>
            <p className="mt-1 font-mono-num tabular-nums text-2xl font-semibold text-[#C4452B] dark:text-[#F07C62]">
              ₹{(summary.foodSpend + summary.staySpend + summary.ticketsAndOtherSpend).toLocaleString('en-IN')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#847A6D] dark:text-[#9A9083] font-mono-num tabular-nums">
              {tr(lang, 'Food', 'જમવાનું', 'खाना')} ₹{summary.foodSpend.toLocaleString('en-IN')} ·{' '}
              {tr(lang, 'Stay', 'રોકાણ', 'ठहराव')} ₹{summary.staySpend.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Payer Split Breakdown */}
        {summary.totalSpend > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs text-[#5E564C] dark:text-[#B5AA9B]">
            <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(lang, 'Paid by family:', 'કોણે ચૂકવ્યું:', 'किसने भुगतान किया:')}
            </span>
            {EXPENSE_PAYERS.filter((p) => summary.byPayer[p.id] > 0).map((p) => (
              <span key={p.id} className="font-mono-num tabular-nums">
                {getExpensePayerLabel(p.id, lang)}: ₹{Math.round(summary.byPayer[p.id]).toLocaleString('en-IN')}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Filters + Entries List */}
      <div className="rounded-2xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl border border-[#E4DBCB] dark:border-[#302A24]">
            <button
              type="button"
              onClick={() => setFilterCategory('all')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filterCategory === 'all'
                  ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                  : 'text-[#5E564C] dark:text-[#B5AA9B]'
              }`}
            >
              {tr(lang, 'All', 'બધા', 'सभी')}
            </button>
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCategory(cat.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterCategory === cat.id
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B]'
                }`}
              >
                {tr(lang, cat.label.en, cat.label.gu, cat.label.hi)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label={tr(lang, 'Filter by day', 'દિવસ મુજબ જુઓ', 'दिन के अनुसार फ़िल्टर')}
              value={filterDay}
              onChange={(e) =>
                setFilterDay(e.target.value === 'all' ? 'all' : Number.parseInt(e.target.value, 10))
              }
              className="min-h-[42px] rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-1.5 text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]"
            >
              <option value="all">{tr(lang, 'All 6 Days', 'બધા ૬ દિવસ', 'सभी 6 दिन')}</option>
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  Day {d} (₹{Math.round(summary.byDay[d] ?? 0).toLocaleString('en-IN')})
                </option>
              ))}
            </select>

            <span className="font-mono-num tabular-nums text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap">
              ₹{filteredTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DFD2BA] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] p-8 text-center space-y-3">
            <Receipt className="w-7 h-7 mx-auto text-[#847A6D]" />
            <p className="text-sm font-medium text-[#3F3A34] dark:text-[#D5CCC0]">
              {tr(
                lang,
                'No expenses logged for this filter yet.',
                'અહીં હજુ કોઈ ખર્ચ નોંધાયેલ નથી.',
                'इस फ़िल्टर के लिए अभी कोई खर्च दर्ज नहीं है।',
              )}
            </p>
            <button
              type="button"
              onClick={() => onOpenQuickExpense(filterCategory === 'all' ? 'cng' : filterCategory)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tr(lang, 'Log First Entry', 'પ્રથમ ખર્ચ નોંધો', 'पहला खर्च जोड़ें')}</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#EFE8DA] dark:divide-[#302A24]">
            {filteredExpenses.map((item) => {
              const dateLabel = (() => {
                try {
                  return new Date(item.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                } catch {
                  return '';
                }
              })();
              return (
                <li
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#665E54] dark:text-[#A89E90] flex flex-wrap items-center gap-x-2">
                      <span className="font-medium text-[#1D3557] dark:text-[#88B4EB]">
                        {getExpenseCategoryLabel(item.category, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">Day {item.dayNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getExpensePayerLabel(item.paidBy, lang)}</span>
                      {typeof item.cngKg === 'number' && item.cngKg > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{item.cngKg} kg</span>
                        </>
                      )}
                      {dateLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{dateLabel}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-num tabular-nums text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      ₹{item.amount.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(item.id)}
                      aria-label={tr(lang, 'Delete expense', 'ખર્ચ કાઢી નાખો', 'खर्च हटाएँ')}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#847A6D] hover:text-[#C4452B] hover:bg-[#FBECE8] dark:hover:bg-[#2E1814] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
