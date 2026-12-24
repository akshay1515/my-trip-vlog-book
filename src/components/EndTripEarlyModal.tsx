import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, EyeOff, Flag, RotateCcw, X } from 'lucide-react';
import { tr } from '../data/tripData';
import type { CrossedStopRecord, JourneyStatus, Lang, TripDay } from '../types/trip';

export type EndEarlyTrimMode = 'all_unvisited' | 'after_day' | 'current_day' | 'none';

interface EndTripEarlyModalProps {
  lang: Lang;
  isOpen: boolean;
  tripDays: TripDay[];
  selectedDay: number;
  crossedStops: Record<string, CrossedStopRecord>;
  totalHiddenCount: number;
  journeyStatus: JourneyStatus;
  initialTrimMode?: EndEarlyTrimMode;
  onClose: () => void;
  onConfirmEndEarly: (options: {
    trimMode: EndEarlyTrimMode;
    activeDayNumber: number;
    markFinished: boolean;
  }) => void;
  onRestoreAllHidden: () => void;
}

export function EndTripEarlyModal({
  lang,
  isOpen,
  tripDays,
  selectedDay,
  crossedStops,
  totalHiddenCount,
  journeyStatus,
  initialTrimMode = 'all_unvisited',
  onClose,
  onConfirmEndEarly,
  onRestoreAllHidden,
}: EndTripEarlyModalProps) {
  const [trimMode, setTrimMode] = useState<EndEarlyTrimMode>(initialTrimMode);
  const [markFinished, setMarkFinished] = useState<boolean>(!journeyStatus.isFinished);

  useEffect(() => {
    if (!isOpen) return;
    setTrimMode(initialTrimMode);
    setMarkFinished(!journeyStatus.isFinished);
  }, [isOpen, initialTrimMode, journeyStatus.isFinished]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const counts = useMemo(() => {
    let totalVisible = 0;
    let totalCrossed = 0;
    let allUnvisited = 0;
    let afterDayUnvisited = 0;
    let currentDayUnvisited = 0;

    for (const day of tripDays) {
      totalVisible += day.stops.length;
      for (const stop of day.stops) {
        if (crossedStops[stop.id]) {
          totalCrossed += 1;
        } else {
          allUnvisited += 1;
          if (day.dayNumber > selectedDay) {
            afterDayUnvisited += 1;
          }
          if (day.dayNumber === selectedDay) {
            currentDayUnvisited += 1;
          }
        }
      }
    }

    return {
      totalVisible,
      totalCrossed,
      allUnvisited,
      afterDayUnvisited,
      currentDayUnvisited,
    };
  }, [tripDays, crossedStops, selectedDay]);

  if (!isOpen) return null;

  const selectedRemoveCount =
    trimMode === 'all_unvisited'
      ? counts.allUnvisited
      : trimMode === 'after_day'
        ? counts.afterDayUnvisited
        : trimMode === 'current_day'
          ? counts.currentDayUnvisited
          : 0;

  const options: Array<{
    id: EndEarlyTrimMode;
    title: string;
    detail: string;
    count: number;
    disabled?: boolean;
  }> = [
    {
      id: 'all_unvisited',
      title: tr(
        lang,
        'Remove all unvisited places across trip',
        'પ્રવાસના બાકી રહેલા બધા સ્થળો હટાવો',
        'पूरी यात्रा के सभी बिना देखे स्थान हटाएँ',
      ),
      detail: tr(
        lang,
        'Keeps only the places you visited/crossed so your summary & Memory Book stay accurate.',
        'માત્ર મુલાકાત લીધેલા સ્થળો જ રહેશે જેથી પ્રવાસ સારાંશ અને મેમરી બુક ચોક્કસ રહે.',
        'केवल वही स्थान रहेंगे जहाँ आप गए थे, ताकि सारांश और मेमोरी बुक सटीक रहें।',
      ),
      count: counts.allUnvisited,
    },
    ...(selectedDay < 6
      ? [
          {
            id: 'after_day' as const,
            title: tr(
              lang,
              `End after Day ${selectedDay} (remove Day ${selectedDay + 1}–6 unvisited)`,
              `દિવસ ${selectedDay} પછી પ્રવાસ પૂર્ણ કરો (દિવસ ${selectedDay + 1}–૬ ના સ્થળો હટાવો)`,
              `दिन ${selectedDay} के बाद यात्रा समाप्त करें (दिन ${selectedDay + 1}–6 के बिना देखे स्थान हटाएँ)`,
            ),
            detail: tr(
              lang,
              `Keeps Days 1–${selectedDay} intact and clears remaining unvisited places from Day ${selectedDay + 1} onward.`,
              `દિવસ ૧–${selectedDay} જેમ છે તેમ રાખી દિવસ ${selectedDay + 1} થી આગળના બાકી સ્થળો દૂર કરશે.`,
              `दिन 1–${selectedDay} को सुरक्षित रखकर दिन ${selectedDay + 1} से आगे के शेष स्थान हटा देगा।`,
            ),
            count: counts.afterDayUnvisited,
          },
        ]
      : []),
    {
      id: 'current_day',
      title: tr(
        lang,
        `Remove unvisited places on Day ${selectedDay} only`,
        `માત્ર દિવસ ${selectedDay} ના બાકી સ્થળો હટાવો`,
        `केवल दिन ${selectedDay} के बिना देखे स्थान हटाएँ`,
      ),
      detail: tr(
        lang,
        `Skips remaining uncrossed places in Day ${selectedDay} while keeping other days planned.`,
        `અન્ય દિવસો યથાવત રાખીને માત્ર દિવસ ${selectedDay} ના બાકી સ્થળો હટાવશે.`,
        `अन्य दिन यथावत रखते हुए केवल दिन ${selectedDay} के बाकी स्थान हटाएगा।`,
      ),
      count: counts.currentDayUnvisited,
    },
    {
      id: 'none',
      title: tr(
        lang,
        'Keep all itinerary stops (finish trip only)',
        'બધા સ્થળો રાખો (માત્ર પ્રવાસ પૂર્ણ માર્ક કરો)',
        'सभी स्थान रखें (केवल यात्रा पूर्ण मार्क करें)',
      ),
      detail: tr(
        lang,
        'Do not hide any places; simply close out the journey status.',
        'કોઈ પણ સ્થળ હટાવ્યા વગર માત્ર પ્રવાસ પૂર્ણ માર્ક કરશે.',
        'कोई स्थान न हटाएँ; बस यात्रा को समाप्त चिह्नित करें।',
      ),
      count: 0,
    },
  ];

  const handleConfirm = () => {
    onConfirmEndEarly({
      trimMode,
      activeDayNumber: selectedDay,
      markFinished,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-trip-early-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-[#FAF8F4] dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="px-5 py-4 border-b border-[#E4DBCB] dark:border-[#302A24] flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] inline-flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'Itinerary Cleanup & Early Wrap-Up',
                  'પ્રવાસ વહેલો પૂર્ણ અને બાકી સ્થળો દૂર કરો',
                  'यात्रा जल्दी समाप्त करें और शेष स्थान हटाएँ',
                )}
              </span>
            </p>
            <h2
              id="end-trip-early-title"
              className="mt-1 font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]"
            >
              {tr(
                lang,
                'End Trip Early or Remove Unvisited Places',
                'પ્રવાસ વહેલો પૂર્ણ કરો અથવા ન જોયેલા સ્થળો હટાવો',
                'यात्रा जल्दी खत्म करें या बिना देखे स्थान हटाएँ',
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#665E54] dark:text-[#A89E90] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Summary Counters */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[#CBE0D4] dark:border-[#29493B] bg-[#EEF5F1] dark:bg-[#162921] px-3 py-2.5">
              <div className="font-mono-num text-lg font-semibold text-[#2E634D] dark:text-[#8CD4B5]">
                {counts.totalCrossed}
              </div>
              <div className="text-[11px] font-medium text-[#234E3C] dark:text-[#8CD4B5]">
                {tr(lang, 'Visited', 'મુલાકાત લીધી', 'देखे गए')}
              </div>
            </div>
            <div className="rounded-xl border border-[#ECD5AC] dark:border-[#4D3B1D] bg-[#FDF5E7] dark:bg-[#2B2112] px-3 py-2.5">
              <div className="font-mono-num text-lg font-semibold text-[#8F5310] dark:text-[#F4B972]">
                {counts.allUnvisited}
              </div>
              <div className="text-[11px] font-medium text-[#7D470C] dark:text-[#F4C983]">
                {tr(lang, 'Unvisited', 'બાકી રહેલા', 'शेष स्थान')}
              </div>
            </div>
            <div className="rounded-xl border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] px-3 py-2.5">
              <div className="font-mono-num text-lg font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {totalHiddenCount}
              </div>
              <div className="text-[11px] font-medium text-[#5E564C] dark:text-[#B5AA9B]">
                {tr(lang, 'Skipped / Removed', 'હટાવેલા', 'हटाए गए')}
              </div>
            </div>
          </div>

          {/* Selection Options */}
          <div className="space-y-2.5">
            {options.map((opt) => {
              const selected = trimMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTrimMode(opt.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    selected
                      ? 'border-[#1D3557] dark:border-[#88B4EB] bg-white dark:bg-[#231F1B] ring-1 ring-[#1D3557] dark:ring-[#88B4EB]'
                      : 'border-[#E4DBCB] dark:border-[#302A24] bg-white/75 dark:bg-[#1E1A16] hover:border-[#CBBFA8] dark:hover:border-[#4A4137]'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {opt.title}
                    </div>
                    <p className="text-xs text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                      {opt.detail}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-mono-num text-xs font-semibold px-2 py-0.5 rounded-md ${
                      selected
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white'
                        : 'bg-[#F2ECE1] dark:bg-[#2A241E] text-[#5E564C] dark:text-[#B5AA9B]'
                    }`}
                  >
                    {opt.id === 'none'
                      ? '0'
                      : tr(lang, `-${opt.count}`, `-${opt.count}`, `-${opt.count}`)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Optional Mark Finished Checkbox */}
          <label className="flex items-start gap-2.5 rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#231F1B] px-3.5 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={markFinished}
              onChange={(e) => setMarkFinished(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#2E634D] cursor-pointer"
            />
            <span className="text-xs text-[#1D1A17] dark:text-[#F4EFE6] leading-relaxed">
              <strong className="font-semibold">
                {tr(
                  lang,
                  'Mark trip as finished & open Post-Trip Wrap-Up',
                  'પ્રવાસ પૂર્ણ માર્ક કરો અને રિવ્યુ સારાંશ ખોલો',
                  'यात्रा समाप्त मार्क करें और पोस्ट-ट्रिप सारांश खोलें',
                )}
              </strong>
              <span className="block text-[#665E54] dark:text-[#A89E90] mt-0.5">
                {tr(
                  lang,
                  'You can still restore any removed place or reopen the trip later — nothing is permanently lost.',
                  'તમે પાછળથી કોઈપણ હટાવેલું સ્થળ ફરી લાવી શકો છો — કંઈ પણ કાયમ માટે જતું નથી.',
                  'आप बाद में भी कोई भी हटाया गया स्थान वापस ला सकते हैं — कुछ भी हमेशा के लिए नहीं मिटता।',
                )}
              </span>
            </span>
          </label>

          {/* Restore Skipped Helper if any hidden stops exist */}
          {totalHiddenCount > 0 && (
            <div className="rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-[#F2ECE1]/70 dark:bg-[#231F1B] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#5E564C] dark:text-[#B5AA9B]">
                {tr(
                  lang,
                  `${totalHiddenCount} previously removed places can be restored anytime.`,
                  `અગાઉ હટાવેલા ${totalHiddenCount} સ્થળો ગમે ત્યારે ફરી ઉમેરી શકાય છે.`,
                  `पहले हटाए गए ${totalHiddenCount} स्थान कभी भी वापस जोड़े जा सकते हैं।`,
                )}
              </span>
              <button
                type="button"
                onClick={onRestoreAllHidden}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-[#1B1815] border border-[#D8CDB9] dark:border-[#3A332B] text-[#1D3557] dark:text-[#88B4EB] font-semibold hover:bg-[#FAF8F4] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {tr(lang, `Restore All (${totalHiddenCount})`, `બધા ફરી લાવો (${totalHiddenCount})`, `सभी वापस लाएँ (${totalHiddenCount})`)}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#171411] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] text-xs sm:text-sm font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] cursor-pointer"
          >
            {tr(lang, 'Cancel', 'રદ કરો', 'रद्द करें')}
          </button>
          <button
            type="button"
            disabled={selectedRemoveCount === 0 && !markFinished}
            onClick={handleConfirm}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C4452B] hover:bg-[#AA3720] disabled:opacity-45 text-[#FAF8F4] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {selectedRemoveCount > 0 ? <EyeOff className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>
              {selectedRemoveCount > 0 && markFinished
                ? tr(
                    lang,
                    `Remove ${selectedRemoveCount} Unvisited & Finish Trip`,
                    `${selectedRemoveCount} બાકી સ્થળો હટાવી પ્રવાસ પૂર્ણ કરો`,
                    `${selectedRemoveCount} शेष स्थान हटाकर यात्रा समाप्त करें`,
                  )
                : selectedRemoveCount > 0
                  ? tr(
                      lang,
                      `Remove ${selectedRemoveCount} Unvisited Places`,
                      `${selectedRemoveCount} બાકી સ્થળો હટાવો`,
                      `${selectedRemoveCount} शेष स्थान हटाएँ`,
                    )
                  : tr(
                      lang,
                      'Finish Trip Now',
                      'હવે પ્રવાસ પૂર્ણ કરો',
                      'अभी यात्रा समाप्त करें',
                    )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
