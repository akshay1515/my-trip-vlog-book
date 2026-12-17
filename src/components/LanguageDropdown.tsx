import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { tr } from '../data/tripData';
import type { Lang } from '../types/trip';

interface LanguageDropdownProps {
  lang: Lang;
  onSelectLang: (lang: Lang) => void;
  size?: 'sm' | 'lg';
}

const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: Lang;
  shortLabel: string;
  nativeLabel: string;
  englishLabel: string;
}> = [
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'gu', shortLabel: 'ગુજ', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati' },
  { code: 'hi', shortLabel: 'हिं', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
];

export function LanguageDropdown({
  lang,
  onSelectLang,
  size = 'sm',
}: LanguageDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeOption =
    LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0];

  const isLarge = size === 'lg';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={tr(lang, 'Select language', 'ભાષા પસંદ કરો', 'भाषा चुनें')}
        className={`inline-flex items-center gap-1.5 border border-[#E2D8C7] dark:border-[#3A332B] bg-[#EFEAE0] dark:bg-[#1F1B17] hover:bg-[#E7E0D3] dark:hover:bg-[#2B2520] text-[#1D3557] dark:text-[#F4EFE6] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          isLarge
            ? 'px-3.5 py-2 rounded-xl text-sm border-[#D8CDB9] dark:border-[#3D352E]'
            : 'px-2.5 py-1.5 rounded-lg text-xs h-9'
        }`}
      >
        <Globe
          className={`${isLarge ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-[#5E564C] dark:text-[#B5AA9B] shrink-0`}
          aria-hidden="true"
        />
        <span className="sm:hidden">{activeOption.shortLabel}</span>
        <span className="hidden sm:inline">{activeOption.nativeLabel}</span>
        <ChevronDown
          className={`${isLarge ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-[#5E564C] dark:text-[#B5AA9B] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={tr(lang, 'Select language', 'ભાષા પસંદ કરો', 'भाषा चुनें')}
          className={`absolute right-0 top-full mt-2 rounded-xl bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] shadow-[0_12px_32px_rgba(29,26,23,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] py-1.5 z-50 ${
            isLarge ? 'w-48' : 'w-44'
          }`}
        >
          {LANGUAGE_OPTIONS.map((item) => {
            const isActive = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onSelectLang(item.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left transition-colors cursor-pointer ${
                  isLarge ? 'text-sm' : 'text-xs sm:text-sm'
                } ${
                  isActive
                    ? 'bg-[#EEF3F8] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#88B4EB] font-semibold'
                    : 'text-[#3F3A34] dark:text-[#D5CCC0] hover:bg-[#FAF8F4] dark:hover:bg-[#25201B] hover:text-[#1D3557] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="truncate">{item.nativeLabel}</span>
                  {item.code !== 'en' && (
                    <span className="text-[11px] font-normal text-[#847A6D] dark:text-[#9A9083]">
                      {item.englishLabel}
                    </span>
                  )}
                </span>
                {isActive && (
                  <Check className="w-3.5 h-3.5 text-[#1D3557] dark:text-[#88B4EB] shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
