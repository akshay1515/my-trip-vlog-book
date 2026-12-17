import { useEffect } from 'react';
import { Navigation, X } from 'lucide-react';
import { tr } from '../data/tripData';
import type { InAppNavTarget } from '../types/navigation';
import type { CrossedStopRecord, Lang, TripDay } from '../types/trip';
import { InAppFreeNavigator } from './InAppFreeNavigator';

interface InAppNavigationModalProps {
  lang: Lang;
  target: InAppNavTarget | null;
  onClose: () => void;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  onToggleStopCrossed: (stopId: string) => void;
  onJumpToStopCard: (dayNumber: number, stopId: string) => void;
}

export function InAppNavigationModal({
  lang,
  target,
  onClose,
  tripDays,
  selectedDay,
  onSelectDay,
  crossedStops,
  onToggleStopCrossed,
  onJumpToStopCard,
}: InAppNavigationModalProps) {
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const activeDayNumber = target.dayNumber ?? selectedDay;
  const activeDay = tripDays.find((d) => d.dayNumber === activeDayNumber) ?? tripDays[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={tr(
        lang,
        'In-App OpenStreetMap Navigation',
        'એપમાં મફત મેપ નેવિગેશન',
        'ऐप के अंदर मुफ़्त मैप नेविगेशन',
      )}
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl rounded-2xl bg-[#FAF8F4] dark:bg-[#12100E] border border-[#E4DBCB] dark:border-[#302A24] shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white dark:bg-[#1B1815] px-4 sm:px-6 py-3.5 border-b border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] flex items-center justify-center shrink-0">
              <Navigation className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                {target.mode === 'day'
                  ? tr(
                      lang,
                      `In-App Navigation · Day ${activeDay.dayNumber}`,
                      `એપ નેવિગેશન · દિવસ ${activeDay.dayNumber}`,
                      `इन-ऐप नेविगेशन · दिन ${activeDay.dayNumber}`,
                    )
                  : target.destinationLabel ??
                    tr(lang, 'In-App Navigation', 'એપ નેવિગેશન', 'इन-ऐप नेविगेशन')}
              </h3>
              <p className="text-xs text-[#665E54] dark:text-[#A89E90] truncate">
                {tr(
                  lang,
                  '100% free OpenStreetMap routing, turn-by-turn directions, live GPS & nearby CNG/food stops',
                  '૧૦૦% મફત OpenStreetMap રૂટ, ટર્ન-બાય-ટર્ન દિશાઓ, લાઇવ GPS અને નજીકના CNG/ભોજન સ્થળો',
                  '100% मुफ़्त OpenStreetMap रूट, टर्न-बाय-टर्न दिशाएँ, लाइव GPS और नज़दीकी CNG/भोजन स्थल',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Close navigation', 'નેવિગેશન બંધ કરો', 'नेविगेशन बंद करें')}
            className="p-2 rounded-lg text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#F2ECE1] dark:hover:bg-[#2A241E] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto flex-1">
          <InAppFreeNavigator
            lang={lang}
            tripDays={tripDays}
            selectedDay={activeDayNumber}
            onSelectDay={onSelectDay}
            crossedStops={crossedStops}
            onToggleStopCrossed={onToggleStopCrossed}
            externalTarget={target}
            compactHeight
            onJumpToStopCard={(dNum, sId) => {
              onClose();
              onJumpToStopCard(dNum, sId);
            }}
          />
        </div>
      </div>
    </div>
  );
}
