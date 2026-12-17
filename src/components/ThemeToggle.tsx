import { Moon, Sun } from 'lucide-react';
import type { Lang } from '../types/trip';
import type { ThemeMode } from '../hooks/useTheme';
import { tr } from '../data/tripData';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  lang: Lang;
  size?: 'sm' | 'md';
}

export function ThemeToggle({ theme, onToggle, lang, size = 'sm' }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  const ariaLabel = isDark
    ? tr(
        lang,
        'Dark mode on. Switch to Light mode',
        'ડાર્ક મોડ ચાલુ છે. લાઇટ મોડમાં બદલો',
        'डार्क मोड चालू है। लाइट मोड में बदलें',
      )
    : tr(
        lang,
        'Light mode on. Switch to Dark mode',
        'લાઇટ મોડ ચાલુ છે. ડાર્ક મોડમાં બદલો',
        'लाइट मोड चालू है। डार्क मोड में बदलें',
      );

  const isMd = size === 'md';

  return (
    <button
      type="button"
      role="switch"
      data-theme-toggle="true"
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-checked={isDark}
      title={ariaLabel}
      className={`relative inline-flex items-center rounded-full shrink-0 whitespace-nowrap cursor-pointer transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557] dark:focus-visible:outline-[#88B4EB] ${
        isMd ? 'w-[62px] h-8 p-[3px]' : 'w-[54px] h-7 p-0.5'
      } ${
        isDark
          ? 'bg-[#2A4D7D] border border-[#3B6296] shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]'
          : 'bg-[#E6DDD0] border border-[#D4C8B4] shadow-[inset_0_1px_2px_rgba(29,26,23,0.1)]'
      }`}
    >
      {/* Subtle track hint icons */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-between ${
          isMd ? 'px-[7px]' : 'px-[6px]'
        }`}
      >
        <Sun
          className={`${isMd ? 'w-3.5 h-3.5' : 'w-3 h-3'} transition-opacity duration-200 ${
            isDark ? 'text-[#F4B972] opacity-80' : 'opacity-0'
          }`}
        />
        <Moon
          className={`${isMd ? 'w-3.5 h-3.5' : 'w-3 h-3'} transition-opacity duration-200 ${
            isDark ? 'opacity-0' : 'text-[#73685B] opacity-70'
          }`}
        />
      </span>

      {/* Classic crisp white iOS sliding knob */}
      <span
        aria-hidden="true"
        className={`relative z-10 inline-flex items-center justify-center rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22),0_2px_5px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
          isMd ? 'w-[26px] h-[26px]' : 'w-6 h-6'
        } ${
          isDark
            ? isMd
              ? 'translate-x-[28px]'
              : 'translate-x-6'
            : 'translate-x-0'
        }`}
      >
        {isDark ? (
          <Moon
            className={`${isMd ? 'w-3.5 h-3.5' : 'w-3 h-3'} text-[#1D3557] fill-[#1D3557]/15`}
          />
        ) : (
          <Sun
            className={`${isMd ? 'w-3.5 h-3.5' : 'w-3 h-3'} text-[#D97706] fill-[#F59E0B]/25`}
          />
        )}
      </span>
    </button>
  );
}
