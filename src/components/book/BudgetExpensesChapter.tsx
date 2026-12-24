import { Plus, Trash2, Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import type {
  BookExpenseItem,
  BudgetCategoryKey,
  OrganizerTripBook,
} from '../../types/organizerBook';

interface BudgetExpensesChapterProps {
  trip: OrganizerTripBook;
  onSetPlannedBudget: (category: BudgetCategoryKey, amount: number) => void;
  onAddExpense: (expense: Omit<BookExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const CATEGORIES: BudgetCategoryKey[] = [
  'Stay',
  'Transport',
  'Permits & Entry',
  'Food',
  'Handicraft Shopping',
];

export function BudgetExpensesChapter({
  trip,
  onSetPlannedBudget,
  onAddExpense,
  onDeleteExpense,
}: BudgetExpensesChapterProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BudgetCategoryKey>('Food');
  const [amount, setAmount] = useState('');
  const [dayNumber, setDayNumber] = useState(1);
  const [paidBy, setPaidBy] = useState('Traveler 1');
  const [note, setNote] = useState('');

  const spentByCat: Record<BudgetCategoryKey, number> = {
    Stay: 0,
    Transport: 0,
    'Permits & Entry': 0,
    Food: 0,
    'Handicraft Shopping': 0,
  };
  for (const exp of trip.expenses) {
    const key = exp.category in spentByCat ? exp.category : 'Handicraft Shopping';
    spentByCat[key] = (spentByCat[key] || 0) + exp.amount;
  }

  const totalPlanned = CATEGORIES.reduce(
    (sum, cat) => sum + (trip.plannedBudgets[cat] || 0),
    0,
  );
  const totalSpent = CATEGORIES.reduce((sum, cat) => sum + spentByCat[cat], 0);
  const perPersonSpent = Math.round(totalSpent / Math.max(1, trip.travelerCount));
  const perPersonPlanned = Math.round(totalPlanned / Math.max(1, trip.travelerCount));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.round(Number(amount));
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return;
    onAddExpense({
      title: title.trim(),
      category,
      amount: num,
      dayNumber,
      paidBy: paidBy.trim() || 'Shared',
      note: note.trim(),
    });
    setTitle('');
    setAmount('');
    setNote('');
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary & Per-Person Split */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C2593F]">
            Chapter V · Optional Smart Budget
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2 mt-0.5">
            <Wallet className="w-5 h-5 text-[#C2593F]" />
            Budget &amp; Expense Breakdown
          </h2>
          <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
            Adjust planned category allocations inline and track actual spend split cleanly across {trip.travelerCount} travelers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E]">
            <div className="text-[11px] uppercase tracking-wider text-[#7B8290]">
              Total Planned
            </div>
            <div className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] font-mono-num mt-1">
              ₹{totalPlanned.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#7B8290] font-mono-num mt-0.5">
              ₹{perPersonPlanned.toLocaleString('en-IN')} / person
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E]">
            <div className="text-[11px] uppercase tracking-wider text-[#7B8290]">
              Total Spent
            </div>
            <div className="font-display text-2xl font-semibold text-[#C2593F] dark:text-[#D97257] font-mono-num mt-1">
              ₹{totalSpent.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#7B8290] font-mono-num mt-0.5">
              {totalPlanned > 0 ? Math.round((totalSpent / totalPlanned) * 100) : 0}% of budget used
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#C2593F]/30">
            <div className="text-[11px] uppercase tracking-wider text-[#C2593F] inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Per-Person Split ({trip.travelerCount})
            </div>
            <div className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] font-mono-num mt-1">
              ₹{perPersonSpent.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#7B8290] mt-0.5">
              Remaining planned: ₹{Math.max(0, totalPlanned - totalSpent).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Category Progress Bars */}
        <div className="space-y-3.5 pt-2">
          {CATEGORIES.map((cat) => {
            const planned = trip.plannedBudgets[cat] || 0;
            const spent = spentByCat[cat] || 0;
            const pct = planned > 0 ? Math.min(100, Math.round((spent / planned) * 100)) : 0;
            const over = planned > 0 && spent > planned;

            return (
              <div key={cat} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1E2430] dark:text-[#F2EFE9]">{cat}</span>
                  <div className="flex items-center gap-2 font-mono-num">
                    <span className={over ? 'text-[#C2593F] font-semibold' : 'text-[#525B6B] dark:text-[#B7BCC6]'}>
                      Spent ₹{spent.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[#7B8290]">/ Plan ₹</span>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={planned}
                      onChange={(e) => onSetPlannedBudget(cat, Number(e.target.value) || 0)}
                      className="w-24 px-2 py-0.5 rounded bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-right font-mono-num text-xs"
                    />
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[#E8E2D8] dark:bg-[#2E343E] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      over ? 'bg-[#C2593F]' : 'bg-[#2D6A4F] dark:bg-[#52B788]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Expense & Ledger */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-xl font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
          Log Expense Entry
        </h3>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
          <input
            type="text"
            required
            placeholder="Item / expense description *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as BudgetCategoryKey)}
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            min={1}
            placeholder="Amount (₹) *"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-mono-num"
          />
          <select
            value={dayNumber}
            onChange={(e) => setDayNumber(Number(e.target.value))}
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          >
            {trip.days.map((d) => (
              <option key={d.dayNumber} value={d.dayNumber}>
                Day {d.dayNumber}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Expense
          </button>

          <input
            type="text"
            placeholder="Paid by (optional)"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          />
          <input
            type="text"
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
          />
        </form>

        <div className="divide-y divide-[#E8E2D8] dark:divide-[#2E343E]">
          {trip.expenses.map((exp) => (
            <div
              key={exp.id}
              className="py-3 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                  {exp.title}
                </div>
                <div className="text-[11px] text-[#7B8290]">
                  {exp.category} · Day {exp.dayNumber} · Paid by {exp.paidBy}
                  {exp.note ? ` · ${exp.note}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono-num font-semibold text-sm text-[#1E2430] dark:text-[#F2EFE9]">
                  ₹{exp.amount.toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteExpense(exp.id)}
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
  );
}
