import { useState } from 'react';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppLogoProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-11 h-11',
};

export function AppLogo({ size = 'md', className = '' }: AppLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      data-app-logo="true"
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 rounded-[10px] bg-white p-[1px] ring-1 ring-[#D8CDB9] dark:ring-[#3E372F] shadow-[0_1px_4px_rgba(29,26,23,0.12)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.45)] overflow-hidden transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none group-hover:scale-[1.05] ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/app-logo.jpg"
          alt=""
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain rounded-[9px] select-none"
        />
      ) : (
        <span className="w-full h-full rounded-[9px] bg-[#1D3557] text-[#FAF8F4] font-display text-xs font-semibold flex items-center justify-center">
          KY
        </span>
      )}
    </span>
  );
}
