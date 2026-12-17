import type { ReactNode } from 'react';
import { Building2, Fuel, HeartPulse, Utensils } from 'lucide-react';
import { tr } from '../../data/tripData';
import type { NearbyPitStopCategory } from '../../types/navigation';
import type { Lang } from '../../types/trip';

interface NearbyPitStopBarProps {
  lang: Lang;
  title: string;
  activeCategory: NearbyPitStopCategory | null;
  onSelectCategory: (cat: NearbyPitStopCategory) => void;
  rightSlot?: ReactNode;
  wrapperClassName?: string;
}

export function NearbyPitStopBar({
  lang,
  title,
  activeCategory,
  onSelectCategory,
  rightSlot,
  wrapperClassName = '',
}: NearbyPitStopBarProps) {
  const categories = [
    ['gas_station', Fuel, tr(lang, 'CNG & Fuel', 'CNG / પેટ્રોલ', 'CNG और ईंधन')],
    ['restaurant', Utensils, tr(lang, 'Food & Chai', 'ભોજન અને ચા', 'भोजन व चाय')],
    ['medical', HeartPulse, tr(lang, 'Medical', 'હોસ્પિટલ / દવા', 'अस्पताल / दवा')],
    ['atm', Building2, tr(lang, 'ATM & Stay', 'ATM અને રોકાણ', 'ATM और होटल')],
  ] as const;

  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${wrapperClassName}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-[#665E54] dark:text-[#A89E90] mr-1">
          {title}
        </span>
        {categories.map(([cat, Icon, label]) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2E634D] border-[#2E634D] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] text-[#3E3832] dark:text-[#D5CCC0] hover:border-[#2E634D] dark:hover:border-[#6EC29E]'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      {rightSlot}
    </div>
  );
}
