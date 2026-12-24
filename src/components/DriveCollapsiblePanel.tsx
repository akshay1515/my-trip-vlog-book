import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Lang } from '../types/trip';
import { tr } from '../data/tripData';

interface DriveCollapsiblePanelProps {
  panelId: string;
  lang: Lang;
  title: string;
  summary: string;
  icon: ReactNode;
  badgeText?: string;
  badgeTone?: 'neutral' | 'sage' | 'amber' | 'terracotta';
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

const BADGE_CLASSES: Record<NonNullable<DriveCollapsiblePanelProps['badgeTone']>, string> = {
  neutral:
    'bg-[#F2ECE1] dark:bg-[#26211C] text-[#5E564C] dark:text-[#C5BBB0] border-[#E4DBCB] dark:border-[#3A332B]',
  sage: 'bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] border-[#CBE0D4] dark:border-[#29493B]',
  amber:
    'bg-[#FDF5E7] dark:bg-[#2B2112] text-[#9A5810] dark:text-[#F4C983] border-[#ECD5AC] dark:border-[#4D3B1D]',
  terracotta:
    'bg-[#FDF3EF] dark:bg-[#2E1814] text-[#8F2F1B] dark:text-[#F39B87] border-[#E8B7A9] dark:border-[#532B24]',
};

export function DriveCollapsiblePanel({
  panelId,
  lang,
  title,
  summary,
  icon,
  badgeText,
  badgeTone = 'neutral',
  isOpen,
  onToggle,
  children,
}: DriveCollapsiblePanelProps) {
  return (
    <div
      id={`drive-panel-${panelId}`}
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20"
    >
      <div className="rounded-2xl border border-[#DFD2BA] dark:border-[#302A24] bg-white dark:bg-[#1B1815] overflow-hidden shadow-[0_4px_16px_rgba(29,26,23,0.03)] dark:shadow-none">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="w-full min-h-[60px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F4] dark:hover:bg-[#221E1A] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F4EFE6] dark:bg-[#26211B] text-[#1D3557] dark:text-[#88B4EB] shrink-0">
              {icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                  {title}
                </h3>
                {badgeText && (
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono-num font-semibold ${BADGE_CLASSES[badgeTone]}`}
                  >
                    {badgeText}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#665E54] dark:text-[#A89E90] truncate">
                {summary}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] shrink-0">
            <span className="hidden sm:inline">
              {isOpen
                ? tr(lang, 'Collapse', 'બંધ કરો', 'समेटें')
                : tr(lang, 'Expand', 'ખોલો', 'खोलें')}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {isOpen && (
          <div className="border-t border-[#E4DBCB] dark:border-[#302A24]">{children}</div>
        )}
      </div>
    </div>
  );
}
