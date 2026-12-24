import { tr } from '../../data/tripData';
import type { TripExpenseSummary } from '../../application/hooks/useExpenses';
import type { ExpenseCategory, ExpensePayer, Lang, TripExpenseItem } from '../../types/trip';

export interface ExpenseCategoryMeta {
  id: ExpenseCategory;
  label: { en: string; gu: string; hi: string };
  defaultTitle: { en: string; gu: string; hi: string };
  quickAmounts: number[];
  accentHex: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  {
    id: 'cng',
    label: { en: 'CNG Refill', gu: 'CNG ફુલ', hi: 'CNG रीफिल' },
    defaultTitle: { en: 'CNG Station Refill', gu: 'CNG સ્ટેશન રિફિલ', hi: 'CNG स्टेशन रीफिल' },
    quickAmounts: [450, 650, 800, 950],
    accentHex: '#2E634D',
  },
  {
    id: 'toll',
    label: { en: 'FASTag Toll', gu: 'FASTag ટોલ', hi: 'FASTag टोल' },
    defaultTitle: { en: 'Highway FASTag Toll', gu: 'હાઇવે FASTag ટોલ', hi: 'हाईवे FASTag टोल' },
    quickAmounts: [65, 95, 130, 185],
    accentHex: '#1D3557',
  },
  {
    id: 'food',
    label: { en: 'Food & Chai', gu: 'ભોજન અને ચા', hi: 'खाना व चाय' },
    defaultTitle: { en: 'Family Meal & Tea', gu: 'પરિવાર ભોજન અને ચા', hi: 'परिवार भोजन व चाय' },
    quickAmounts: [150, 350, 650, 1200],
    accentHex: '#C97D20',
  },
  {
    id: 'petrol',
    label: { en: 'Petrol', gu: 'પેટ્રોલ', hi: 'पेट्रोल' },
    defaultTitle: { en: 'Petrol Top-Up', gu: 'પેટ્રોલ ટોપ-અપ', hi: 'पेट्रोल टॉप-अप' },
    quickAmounts: [500, 1000, 1500, 2000],
    accentHex: '#C4452B',
  },
  {
    id: 'stay',
    label: { en: 'Hotel / Stay', gu: 'હોટેલ / રોકાણ', hi: 'होटल / ठहराव' },
    defaultTitle: { en: 'Stay & Room Charge', gu: 'હોટેલ / ટેન્ટ બિલ', hi: 'होटल / टेंट बिल' },
    quickAmounts: [1500, 3000, 4500, 6000],
    accentHex: '#6B4E71',
  },
  {
    id: 'tickets',
    label: { en: 'Tickets & Parking', gu: 'ટિકિટ અને પાર્કિંગ', hi: 'टिकट व पार्किंग' },
    defaultTitle: { en: 'Entry Ticket / Parking', gu: 'પ્રવેશ ટિકિટ / પાર્કિંગ', hi: 'प्रवेश टिकट / पार्किंग' },
    quickAmounts: [50, 150, 300, 500],
    accentHex: '#2C6E7F',
  },
  {
    id: 'other',
    label: { en: 'Other', gu: 'અન્ય ખર્ચ', hi: 'अन्य खर्च' },
    defaultTitle: { en: 'Misc Road Expense', gu: 'અન્ય મુસાફરી ખર્ચ', hi: 'अन्य यात्रा खर्च' },
    quickAmounts: [100, 200, 500, 1000],
    accentHex: '#5E564C',
  },
];

export const EXPENSE_CATEGORY_MAP: Record<ExpenseCategory, ExpenseCategoryMeta> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.id, c]),
) as Record<ExpenseCategory, ExpenseCategoryMeta>;

export const EXPENSE_PAYERS: Array<{
  id: ExpensePayer;
  label: { en: string; gu: string; hi: string };
}> = [
  { id: 'me', label: { en: 'Son-in-law', gu: 'જમાઈ', hi: 'दामाद' } },
  { id: 'wife', label: { en: 'Wife', gu: 'પત્ની', hi: 'पत्नी' } },
  { id: 'fil', label: { en: 'Papa (FIL)', gu: 'પપ્પા', hi: 'पापाजी' } },
  { id: 'mil', label: { en: 'Mummy (MIL)', gu: 'મમ્મી', hi: 'मम्मीजी' } },
  { id: 'shared', label: { en: 'Shared Pool', gu: 'સંયુક્ત', hi: 'साझा' } },
];

export function getExpenseCategoryLabel(category: ExpenseCategory, lang: Lang): string {
  const meta = EXPENSE_CATEGORY_MAP[category] ?? EXPENSE_CATEGORY_MAP.other;
  return tr(lang, meta.label.en, meta.label.gu, meta.label.hi);
}

export function getExpensePayerLabel(payer: ExpensePayer, lang: Lang): string {
  const found = EXPENSE_PAYERS.find((p) => p.id === payer) ?? EXPENSE_PAYERS[0];
  return tr(lang, found.label.en, found.label.gu, found.label.hi);
}

export function buildExpenseWhatsAppSummary(
  lang: Lang,
  expenses: TripExpenseItem[],
  summary: TripExpenseSummary,
): string {
  const header = tr(
    lang,
    '*Kutch Yatra — Family Expense & Toll Summary*',
    '*કચ્છ યાત્રા — પરિવાર ખર્ચ અને ટોલ હિસાબ*',
    '*कच्छ यात्रा — पारिवारिक खर्च व टोल हिसाब*',
  );
  const totalLine = tr(
    lang,
    `Total Spent: ₹${summary.totalSpend.toLocaleString('en-IN')} (${expenses.length} entries)`,
    `કુલ ખર્ચ: ₹${summary.totalSpend.toLocaleString('en-IN')} (${expenses.length} નોંધો)`,
    `कुल खर्च: ₹${summary.totalSpend.toLocaleString('en-IN')} (${expenses.length} प्रविष्टियाँ)`,
  );
  const cats = [
    `${getExpenseCategoryLabel('cng', lang)}: ₹${Math.round(summary.byCategory.cng).toLocaleString('en-IN')}`,
    `${getExpenseCategoryLabel('petrol', lang)}: ₹${Math.round(summary.byCategory.petrol).toLocaleString('en-IN')}`,
    `${getExpenseCategoryLabel('toll', lang)}: ₹${Math.round(summary.byCategory.toll).toLocaleString('en-IN')}`,
    `${getExpenseCategoryLabel('food', lang)}: ₹${Math.round(summary.byCategory.food).toLocaleString('en-IN')}`,
    `${getExpenseCategoryLabel('stay', lang)}: ₹${Math.round(summary.byCategory.stay).toLocaleString('en-IN')}`,
    `${getExpenseCategoryLabel('tickets', lang)}: ₹${Math.round(summary.byCategory.tickets).toLocaleString('en-IN')}`,
  ].join('\n• ');

  const payers = EXPENSE_PAYERS.filter((p) => summary.byPayer[p.id] > 0)
    .map((p) => `${getExpensePayerLabel(p.id, lang)}: ₹${Math.round(summary.byPayer[p.id]).toLocaleString('en-IN')}`)
    .join(' | ');

  return [
    header,
    totalLine,
    `\n• ${cats}`,
    payers ? `\n${tr(lang, 'Paid by:', 'ચૂકવણી:', 'भुगतान:')}: ${payers}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
