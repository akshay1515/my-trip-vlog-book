import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Fuel, Navigation } from 'lucide-react';
import { CNG_STATIONS, UI_COPY, buildOpenStreetMapUrl, t, tr } from '../../data/tripData';
import type { InAppNavTarget } from '../../types/navigation';
import type { CngZoneStatus, Lang } from '../../types/trip';

function renderStatusIcon(status: CngZoneStatus) {
  if (status === 'reliable') return <CheckCircle2 className="w-4 h-4 text-[#2E634D] shrink-0" />;
  if (status === 'caution') return <Fuel className="w-4 h-4 text-[#C97D20] shrink-0" />;
  return <AlertTriangle className="w-4 h-4 text-[#C4452B] shrink-0" />;
}

interface CngStationsTabProps {
  lang: Lang;
  onNavigateInApp: (target: InAppNavTarget) => void;
}

export function CngStationsTab({ lang, onNavigateInApp }: CngStationsTabProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      {CNG_STATIONS.map((station) => {
        const statusColor =
          station.reliability === 'reliable'
            ? 'text-[#2E634D] dark:text-[#6EC29E]'
            : station.reliability === 'caution'
              ? 'text-[#9A5810] dark:text-[#F4B972]'
              : 'text-[#A23620] dark:text-[#F07C62]';

        return (
          <div
            key={station.id}
            className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-xs mb-2">
                <span className={`inline-flex items-center gap-1.5 font-semibold ${statusColor}`}>
                  {renderStatusIcon(station.reliability)}
                  {t(UI_COPY.helpers.cngStatusLabels[station.reliability], lang)}
                </span>
                <span className="font-mono-num text-[#847A6D] dark:text-[#9A9083]">
                  {t(station.kmMarker, lang)}
                </span>
              </div>

              <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(station.name, lang)}
              </h3>
              <p className="text-xs text-[#847A6D] dark:text-[#9A9083] mt-0.5">{t(station.corridor, lang)}</p>
              <p className="mt-3 text-sm text-[#3E3832] dark:text-[#D5CCC0] leading-relaxed">
                {t(station.actionTip, lang)}
              </p>
            </div>

            <div className="pt-3 border-t border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-3">
              <span className="text-xs font-mono-num text-[#665E54] dark:text-[#A89E90]">
                {tr(lang, 'Days:', 'દિવસ:', 'दिन:')} {station.dayTags.join(', ')}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateInApp({
                      mode: 'point',
                      destinationQuery: station.mapsQuery,
                      destinationLabel: t(station.name, lang),
                      preferGpsOrigin: true,
                      nonce: Date.now(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{t(UI_COPY.helpers.findPump, lang)}</span>
                </button>
                <a
                  href={buildOpenStreetMapUrl(station.mapsQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-medium text-[#665E54] dark:text-[#A89E90] hover:text-[#1D3557] dark:hover:text-[#88B4EB] hover:underline whitespace-nowrap"
                >
                  {tr(lang, 'External', 'બહાર ખોલો', 'बाहरी मैप')}
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </motion.div>
  );
}
