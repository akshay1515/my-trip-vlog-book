import { CheckCircle2, Navigation } from 'lucide-react';
import { UI_COPY, t, tr } from '../../data/tripData';
import type { InAppNavTarget } from '../../types/navigation';
import type { CrossedStopRecord, Lang, TripDay } from '../../types/trip';

interface ItineraryOverviewTableProps {
  lang: Lang;
  tripDays: TripDay[];
  selectedDay: number;
  crossedStops: Record<string, CrossedStopRecord>;
  onSelectDay: (dayNumber: number) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
}

export function ItineraryOverviewTable({
  lang,
  tripDays,
  selectedDay,
  crossedStops,
  onSelectDay,
  onNavigateInApp,
}: ItineraryOverviewTableProps) {
  return (
    <div className="mb-6 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] overflow-hidden">
      <div className="px-5 py-3 border-b border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-4">
        <h3 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
          {t(UI_COPY.itinerary.overviewTitle, lang)}
        </h3>
        <span className="font-mono-num text-xs text-[#847A6D] dark:text-[#9A9083]">
          {tr(lang, '19–24 Dec 2026 · ~1,490 km', '૧૯–૨૪ ડિસે. ૨૦૨૬ · ~૧,૪૯૦ કિમી', '19–24 दिसं 2026 · ~1,490 किमी')}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-[#EFE8DA] dark:border-[#302A24] text-[11px] font-semibold text-[#847A6D] dark:text-[#9A9083] bg-[#FAF8F4] dark:bg-[#231F1B]">
              <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.dateDay, lang)}</th>
              <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.route, lang)}</th>
              <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.drive, lang)}</th>
              <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.focus, lang)}</th>
              <th className="py-2.5 px-4">{tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')}</th>
              <th className="py-2.5 px-4">{t(UI_COPY.itinerary.overviewCols.stay, lang)}</th>
              <th className="py-2.5 px-4 text-right">{tr(lang, 'Full Route', 'પૂરો રૂટ', 'पूरा रूट')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8DA] dark:divide-[#302A24] text-xs sm:text-[13px]">
            {tripDays.map((day) => {
              const isSelected = day.dayNumber === selectedDay;
              const crossedCount = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
              const allDone = day.stops.length > 0 && crossedCount === day.stops.length;
              const stayColor =
                day.stayStatus === 'confirmed'
                  ? 'text-[#2E634D] dark:text-[#6EC29E]'
                  : day.stayStatus === 'book'
                    ? 'text-[#C4452B] dark:text-[#F07C62]'
                    : 'text-[#1D3557] dark:text-[#88B4EB]';

              return (
                <tr
                  key={day.dayNumber}
                  onClick={() => onSelectDay(day.dayNumber)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#F5EFE4] dark:bg-[#2A241E]'
                      : 'hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]'
                  }`}
                >
                  <td className="py-3 px-4 font-semibold text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap font-mono-num">
                    {t(day.dateShort, lang)}
                  </td>
                  <td className="py-3 px-4 text-[#3E3832] dark:text-[#D5CCC0]">
                    <span>{t(day.routeSummary, lang)}</span>
                    <span className="ml-1.5 font-mono-num text-[#847A6D] dark:text-[#9A9083] whitespace-nowrap">
                      (~{day.totalKm} km)
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-[#5E564C] dark:text-[#B5AA9B] whitespace-nowrap">
                    ~{day.pureDriveHours} hrs
                  </td>
                  <td className="py-3 px-4 font-medium text-[#1D1A17] dark:text-[#F4EFE6] whitespace-nowrap">
                    {t(day.focusLabel, lang)}
                  </td>
                  <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        allDone
                          ? 'text-[#2E634D] dark:text-[#6EC29E]'
                          : crossedCount > 0
                            ? 'text-[#C97D20] dark:text-[#F4B972]'
                            : 'text-[#847A6D] dark:text-[#9A9083]'
                      }`}
                    >
                      {allDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {crossedCount}/{day.stops.length}
                    </span>
                  </td>
                  <td className={`py-3 px-4 font-semibold whitespace-nowrap ${stayColor}`}>
                    {t(day.stayBase, lang)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateInApp({
                          mode: 'day',
                          dayNumber: day.dayNumber,
                          nonce: Date.now(),
                        });
                      }}
                      title={tr(
                        lang,
                        `Navigate all ${day.stops.length} stops of Day ${day.dayNumber} inside the app`,
                        `દિવસ ${day.dayNumber} ના તમામ ${day.stops.length} સ્થળો એપની અંદર નેવિગેટ કરો`,
                        `दिन ${day.dayNumber} के सभी ${day.stops.length} स्थान ऐप के अंदर नेविगेट करें`,
                      )}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] hover:bg-[#1D3557] dark:hover:bg-[#2A4D7D] hover:text-[#FAF8F4] hover:border-[#1D3557] dark:hover:border-[#2A4D7D] text-[#1D3557] dark:text-[#9BC0EE] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{tr(lang, 'Navigate', 'નેવિગેટ', 'नेविगेट')}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
