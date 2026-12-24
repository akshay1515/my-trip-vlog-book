import { useEffect, useState } from 'react';
import { Satellite, WifiOff } from 'lucide-react';
import { tr } from '../data/tripData';
import type { LatLngPoint } from '../types/navigation';
import type { Lang } from '../types/trip';

export type SatelliteLockTier =
  | 'strong'
  | 'good'
  | 'fair'
  | 'weak'
  | 'acquiring'
  | 'standby'
  | 'denied';

export interface GpsSnapshot {
  isTracking: boolean;
  coords: LatLngPoint | null;
  accuracyMeters: number | null;
  error: string | null;
}

export function resolveSatelliteLockTier(gps: GpsSnapshot): {
  tier: SatelliteLockTier;
  bars: number;
} {
  if (gps.error && /denied|નકારાઈ|अस्वीकृत/i.test(gps.error)) {
    return { tier: 'denied', bars: 0 };
  }
  if (gps.isTracking && !gps.coords) {
    return { tier: 'acquiring', bars: 1 };
  }
  if (!gps.isTracking && !gps.coords) {
    return { tier: 'standby', bars: 0 };
  }

  const acc = gps.accuracyMeters;
  if (acc === null) {
    return { tier: 'good', bars: 3 };
  }
  if (acc <= 25) return { tier: 'strong', bars: 4 };
  if (acc <= 65) return { tier: 'good', bars: 3 };
  if (acc <= 150) return { tier: 'fair', bars: 2 };
  return { tier: 'weak', bars: 1 };
}

export function useNetworkOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

interface OfflineGpsLockBadgeProps {
  lang: Lang;
  gps: GpsSnapshot;
  onToggleGps?: () => void;
  compact?: boolean;
}

export function OfflineGpsLockBadge({
  lang,
  gps,
  onToggleGps,
  compact = false,
}: OfflineGpsLockBadgeProps) {
  const isOnline = useNetworkOnlineStatus();
  const { tier, bars } = resolveSatelliteLockTier(gps);

  const lockLabel = (() => {
    switch (tier) {
      case 'strong':
        return tr(lang, 'Strong Satellite Lock', 'મજબૂત સેટેલાઇટ લોક', 'मज़बूत सैटेलाइट लॉक');
      case 'good':
        return tr(lang, 'Good Satellite Lock', 'સારું સેટેલાઇટ લોક', 'अच्छा सैटेलाइट लॉक');
      case 'fair':
        return tr(lang, 'Fair GPS Fix', 'મધ્યમ GPS સિગ્નલ', 'मध्यम GPS सिग्नल');
      case 'weak':
        return tr(lang, 'Weak GPS Fix', 'નબળું GPS સિગ્નલ', 'कमज़ोर GPS सिग्नल');
      case 'acquiring':
        return tr(lang, 'Acquiring Satellites…', 'સેટેલાઇટ શોધે છે…', 'सैटेलाइट खोज रहा है…');
      case 'denied':
        return tr(lang, 'GPS Permission Off', 'GPS પરવાનગી બંધ', 'GPS अनुमति बंद');
      case 'standby':
      default:
        return tr(lang, 'Offline GNSS Ready', 'ઓફલાઇન GPS તૈયાર', 'ऑफ़लाइन GPS तैयार');
    }
  })();

  const toneClasses = (() => {
    switch (tier) {
      case 'strong':
      case 'good':
        return 'bg-[#EEF5F1] dark:bg-[#162921] border-[#2E634D]/40 dark:border-[#29493B] text-[#204938] dark:text-[#8CD4B5]';
      case 'fair':
      case 'acquiring':
        return 'bg-[#FDF6EA] dark:bg-[#251D11] border-[#E8CFA6] dark:border-[#523D1E] text-[#7D470C] dark:text-[#F4B972]';
      case 'weak':
      case 'denied':
        return 'bg-[#FDF3EF] dark:bg-[#291713] border-[#E8B7A9] dark:border-[#5B2E26] text-[#8F2F1B] dark:text-[#F07C62]';
      case 'standby':
      default:
        return 'bg-white dark:bg-[#1B1815] border-[#D8CDB9] dark:border-[#3A332B] text-[#4E463D] dark:text-[#C5BBB0] hover:border-[#1D3557]/40 dark:hover:border-[#88B4EB]/40';
    }
  })();

  const activeBarColor = (() => {
    switch (tier) {
      case 'strong':
      case 'good':
        return 'bg-[#2E634D] dark:bg-[#6EC29E]';
      case 'fair':
      case 'acquiring':
        return 'bg-[#C97D20] dark:bg-[#F4B972]';
      case 'weak':
      case 'denied':
        return 'bg-[#C4452B] dark:bg-[#F07C62]';
      default:
        return 'bg-[#847A6D] dark:bg-[#9A9083]';
    }
  })();

  const accuracyText =
    gps.coords && gps.accuracyMeters !== null ? `±${gps.accuracyMeters}m` : null;

  const content = (
    <span className="inline-flex items-center gap-2 min-w-0">
      <span className="relative inline-flex items-center justify-center shrink-0">
        <Satellite
          className={`w-3.5 h-3.5 ${tier === 'acquiring' ? 'animate-pulse' : ''}`}
          aria-hidden="true"
        />
      </span>

      {/* 4-bar GNSS satellite lock strength meter */}
      <span
        className="inline-flex items-end gap-[2px] h-3.5 shrink-0"
        aria-label={`${bars} of 4 satellite bars`}
      >
        {[1, 2, 3, 4].map((level) => {
          const isLit = level <= bars;
          const heightClass =
            level === 1
              ? 'h-1.5'
              : level === 2
                ? 'h-2'
                : level === 3
                  ? 'h-2.5'
                  : 'h-3.5';
          return (
            <span
              key={level}
              className={`w-[3px] rounded-[1px] transition-colors ${heightClass} ${
                isLit
                  ? `${activeBarColor} ${tier === 'acquiring' ? 'animate-pulse' : ''}`
                  : 'bg-current/20'
              }`}
            />
          );
        })}
      </span>

      <span className="flex flex-col text-left leading-tight min-w-0">
        <span className="text-[11px] font-semibold truncate flex items-center gap-1.5">
          <span>{lockLabel}</span>
          {accuracyText && (
            <span className="font-mono-num text-[10px] opacity-85">{accuracyText}</span>
          )}
        </span>
        {!compact && (
          <span className="text-[10px] opacity-80 inline-flex items-center gap-1 truncate">
            {!isOnline && <WifiOff className="w-2.5 h-2.5 shrink-0" />}
            <span>
              {!isOnline
                ? tr(
                    lang,
                    'No Internet · Satellite Position Only',
                    'ઇન્ટરનેટ વગર · માત્ર સેટેલાઇટ GPS',
                    'बिना इंटरनेट · केवल सैटेलाइट स्थिति',
                  )
                : gps.isTracking
                  ? tr(
                      lang,
                      'Works Offline · Direct GNSS Lock',
                      'ઇન્ટરનેટ વગર પણ ચાલુ · GNSS લોક',
                      'बिना नेटवर्क भी सक्रिय · GNSS लॉक',
                    )
                  : tr(
                      lang,
                      'Works Without Internet · Tap to Lock',
                      'ઇન્ટરનેટ વગર ચાલે છે · લોક કરવા ટૅપ કરો',
                      'बिना इंटरनेट काम करता है · लॉक करें',
                    )}
            </span>
          </span>
        )}
      </span>
    </span>
  );

  if (onToggleGps) {
    return (
      <button
        type="button"
        onClick={onToggleGps}
        data-testid="offline-gps-status-badge"
        data-lock-tier={tier}
        data-online={isOnline ? 'true' : 'false'}
        aria-pressed={gps.isTracking}
        title={tr(
          lang,
          'Device GNSS satellites work even with zero mobile data or Wi-Fi. Tap to toggle live satellite lock.',
          'મોબાઇલ ડેટા કે વાઇ-ફાઇ વગર પણ ડિવાઇસ GNSS સેટેલાઇટ કામ કરે છે. ચાલુ/બંધ કરવા ટૅપ કરો.',
          'मोबाइल डेटा या वाई-फ़ाई के बिना भी डिवाइस GNSS सैटेलाइट काम करते हैं। चालू/बंद करने के लिए टैप करें।',
        )}
        className={`inline-flex items-center gap-2 rounded-xl border transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
        } ${toneClasses}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      data-testid="offline-gps-status-badge"
      data-lock-tier={tier}
      data-online={isOnline ? 'true' : 'false'}
      className={`inline-flex items-center gap-2 rounded-xl border ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      } ${toneClasses}`}
    >
      {content}
    </div>
  );
}
