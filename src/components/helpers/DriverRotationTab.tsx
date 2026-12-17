import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Repeat, RotateCcw } from 'lucide-react';
import { UI_COPY, t, tr } from '../../data/tripData';
import {
  FIL_MAX_PCT,
  type DriverRotationStats,
  type DrivingLegItem,
} from '../../domain/itinerary/driverStats';
import type { Lang } from '../../types/trip';
import { CaricatureAvatar } from '../Caricatures';

interface DriverRotationTabProps {
  lang: Lang;
  drivingLegs: DrivingLegItem[];
  driverStats: DriverRotationStats;
  onToggleDriver: (stopId: string) => void;
  onResetDrivers: () => void;
}

export function DriverRotationTab({
  lang,
  drivingLegs,
  driverStats,
  onToggleDriver,
  onResetDrivers,
}: DriverRotationTabProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      {/* Driver Balance Summary Card */}
      <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h3 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
            {t(UI_COPY.helpers.driverBalanceTitle, lang)}
          </h3>
          <button
            type="button"
            onClick={onResetDrivers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t(UI_COPY.helpers.resetDrivers, lang)}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center mb-5">
          <div className="flex items-center gap-4">
            <CaricatureAvatar role="me" size={64} animate variant="sticker" showCornerBadge tilt={-3} />
            <div>
              <p className="text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {t(UI_COPY.itinerary.me, lang)}
              </p>
              <p className="font-mono-num text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {driverStats.meHours}h{' '}
                <span className="text-xs font-normal text-[#847A6D] dark:text-[#9A9083]">
                  ({driverStats.mePct}% · {driverStats.meLegs} {tr(lang, 'legs', 'ભાગ', 'लेग')})
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <CaricatureAvatar role="fil" size={64} animate variant="sticker" showCornerBadge tilt={3} />
            <div>
              <p className="text-sm font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                {t(UI_COPY.itinerary.fil, lang)}
              </p>
              <p className="font-mono-num text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {driverStats.filHours}h{' '}
                <span className="text-xs font-normal text-[#847A6D] dark:text-[#9A9083]">
                  ({driverStats.filPct}% · {driverStats.filLegs} {tr(lang, 'legs', 'ભાગ', 'लेग')})
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Clean Balance Progress Bar with 25% FIL Max Cap Marker */}
        <div className="space-y-2">
          <div className="relative">
            <div className="w-full h-3.5 rounded-full bg-[#EAF2EE] dark:bg-[#231F1B] overflow-hidden flex">
              <div
                className="h-full bg-[#1D3557] dark:bg-[#4E7EC0] transition-all duration-300"
                style={{ width: `${driverStats.mePct}%` }}
              />
              <div
                className={`h-full transition-all duration-300 ${
                  driverStats.isOverallOverCap ? 'bg-[#C4452B] dark:bg-[#E06348]' : 'bg-[#2E634D] dark:bg-[#4BA07B]'
                }`}
                style={{ width: `${driverStats.filPct}%` }}
              />
            </div>
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[#1D1A17]/80 dark:bg-[#F4EFE6]/80 pointer-events-none"
              style={{ left: '75%' }}
              title={tr(lang, '25% FIL Driving Cap', 'પપ્પાની ૨૫% ડ્રાઇવિંગ મર્યાદા', 'पापा की 25% ड्राइविंग सीमा')}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#665E54] dark:text-[#A89E90] font-mono-num">
            <span>
              {t(UI_COPY.itinerary.me, lang)}: {driverStats.mePct}%
            </span>
            <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(lang, 'FIL Cap: <25% throughout', 'પપ્પાની મર્યાદા: સતત <૨૫%', 'पापा की सीमा: हर दिन <25%')}
            </span>
            <span
              className={
                driverStats.isOverallOverCap
                  ? 'font-semibold text-[#C4452B] dark:text-[#F07C62]'
                  : 'font-semibold text-[#2E634D] dark:text-[#6EC29E]'
              }
            >
              {t(UI_COPY.itinerary.fil, lang)}: {driverStats.filPct}%
            </span>
          </div>
        </div>

        {/* Live <25% FIL Cap Guardrail Banner */}
        <div
          className={`mt-4 rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            driverStats.isAllDaysCompliant
              ? 'bg-[#F3F8F5] dark:bg-[#162921] border-[#B8D8C6] dark:border-[#29493B] text-[#234E3C] dark:text-[#8CD4B5]'
              : 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24] text-[#8F2F1B] dark:text-[#F39B87]'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2.5">
            {driverStats.isAllDaysCompliant ? (
              <CheckCircle2 className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E] shrink-0 mt-0.5 sm:mt-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62] shrink-0 mt-0.5 sm:mt-0" />
            )}
            <p className="leading-relaxed">
              {driverStats.isAllDaysCompliant ? (
                lang === 'gu' ? (
                  <>
                    <strong>પપ્પાની મર્યાદા જળવાઈ છે:</strong> કુલ{' '}
                    <span className="font-mono-num font-semibold">{driverStats.filPct}%</span>{' '}
                    ({driverStats.filHours} કલાક) અને{' '}
                    <strong>તમામ ૬ દિવસમાં ૨૫% થી ઓછું ડ્રાઇવિંગ</strong>.
                  </>
                ) : lang === 'hi' ? (
                  <>
                    <strong>पापा की सीमा सुरक्षित है:</strong> कुल{' '}
                    <span className="font-mono-num font-semibold">{driverStats.filPct}%</span>{' '}
                    ({driverStats.filHours} घंटे) और{' '}
                    <strong>सभी 6 दिनों में 25% से कम ड्राइविंग</strong> (बफ़र:{' '}
                    <span className="font-mono-num">{driverStats.remainingFilMinBeforeCap} मिनट</span>)।
                  </>
                ) : (
                  <>
                    <strong>FIL Target Met:</strong> Papa drives{' '}
                    <span className="font-mono-num font-semibold">{driverStats.filPct}%</span>{' '}
                    ({driverStats.filHours}h) overall and stays{' '}
                    <strong>strictly below 25% on every single day</strong> (buffer:{' '}
                    <span className="font-mono-num">{driverStats.remainingFilMinBeforeCap}m</span>{' '}
                    below cap).
                  </>
                )
              ) : lang === 'gu' ? (
                <>
                  <strong>પપ્પાનો ૨૫% સમય વધી ગયો છે:</strong>{' '}
                  {driverStats.isOverallOverCap
                    ? `કુલ હિસ્સો ${driverStats.filPct}% થયો છે (<૨૫% રાખો). `
                    : ''}
                  {driverStats.overCapDays.length > 0
                    ? `દિવસ ${driverStats.overCapDays.join(', ')} માં ૨૫% થી વધુ છે. `
                    : ''}
                  કોઈ ભાગ ફરી તમારી પાસે લો અથવા મૂળ &lt;૨૫% વહેંચણી પાછી લાવો.
                </>
              ) : lang === 'hi' ? (
                <>
                  <strong>पापा की 25% सीमा पार हो गई है:</strong>{' '}
                  {driverStats.isOverallOverCap
                    ? `कुल हिस्सा ${driverStats.filPct}% हो गया है (<25% रखें)। `
                    : ''}
                  {driverStats.overCapDays.length > 0
                    ? `दिन ${driverStats.overCapDays.join(', ')} में 25% से अधिक है। `
                    : ''}
                  कोई लेग वापस अपने पास लें या सुझाया गया &lt;25% विभाजन रीसेट करें।
                </>
              ) : (
                <>
                  <strong>25% FIL Cap Exceeded:</strong>{' '}
                  {driverStats.isOverallOverCap
                    ? `Overall FIL share is ${driverStats.filPct}% (target <25%). `
                    : ''}
                  {driverStats.overCapDays.length > 0
                    ? `Day${driverStats.overCapDays.length > 1 ? 's' : ''} ${driverStats.overCapDays.join(', ')} crossed 25%.`
                    : ''}{' '}
                  Swap a leg back to You or restore the recommended &lt;25% split.
                </>
              )}
            </p>
          </div>

          {!driverStats.isAllDaysCompliant && (
            <button
              type="button"
              onClick={onResetDrivers}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4452B] text-white font-semibold hover:bg-[#A63821] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {tr(lang, 'Restore <25% Split', '<૨૫% વહેંચણી પાછી લાવો', '<25% विभाजन रीसेट करें')}
              </span>
            </button>
          )}
        </div>

        {/* Per-Day FIL Share Verification Strip (Days 1–6) */}
        <div className="mt-4 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24]">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Per-Day FIL Driving Share (Target: <25% each day)',
                'દરરોજ પપ્પાનો ડ્રાઇવિંગ હિસ્સો (લક્ષ્ય: દરરોજ <૨૫%)',
                'प्रतिदिन पापा की ड्राइविंग हिस्सेदारी (लक्ष्य: हर दिन <25%)',
              )}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {driverStats.perDay.map((dayStat) => (
              <div
                key={dayStat.dayNumber}
                className={`rounded-xl border px-3 py-2 text-xs transition-colors ${
                  dayStat.isOverCap
                    ? 'bg-[#FDF3EF] dark:bg-[#2E1814] border-[#E8B7A9] dark:border-[#532B24]'
                    : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(lang, `Day ${dayStat.dayNumber}`, `દિવસ ${dayStat.dayNumber}`, `दिन ${dayStat.dayNumber}`)}
                  </span>
                  <span
                    className={`font-mono-num font-semibold ${
                      dayStat.isOverCap ? 'text-[#C4452B] dark:text-[#F07C62]' : 'text-[#2E634D] dark:text-[#6EC29E]'
                    }`}
                  >
                    {dayStat.filPct}%
                  </span>
                </div>
                <div className="mt-1.5 w-full h-1.5 rounded-full bg-[#E8E1D3] dark:bg-[#352E28] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      dayStat.isOverCap ? 'bg-[#C4452B] dark:bg-[#E06348]' : 'bg-[#2E634D] dark:bg-[#4BA07B]'
                    }`}
                    style={{ width: `${Math.min(dayStat.filPct, 100)}%` }}
                  />
                </div>
                <div className="mt-1 font-mono-num text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                  {tr(
                    lang,
                    `FIL ${dayStat.filMin}m / ${dayStat.totalMin}m`,
                    `પપ્પા ${dayStat.filMin}મિ / ${dayStat.totalMin}મિ`,
                    `पापा ${dayStat.filMin}मि / ${dayStat.totalMin}मि`,
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Leg-by-Leg Swap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {drivingLegs.map((leg) => {
          const isMe = leg.driver === 'me';
          const dayBucket = driverStats.perDay.find((d) => d.dayNumber === leg.dayNumber);
          const wouldExceedOverall =
            isMe && ((driverStats.filMin + leg.minutes) / driverStats.totalMin) * 100 >= FIL_MAX_PCT;
          const wouldExceedDay =
            isMe &&
            dayBucket != null &&
            ((dayBucket.filMin + leg.minutes) / Math.max(dayBucket.totalMin, 1)) * 100 >= FIL_MAX_PCT;
          const wouldExceedCap = wouldExceedOverall || wouldExceedDay;

          return (
            <button
              key={leg.stopId}
              type="button"
              onClick={() => onToggleDriver(leg.stopId)}
              className={`w-full text-left bg-white dark:bg-[#1B1815] rounded-xl border p-4 transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                !isMe && dayBucket?.isOverCap
                  ? 'border-[#E8B7A9] dark:border-[#6A352C] hover:border-[#C4452B] dark:hover:border-[#F07C62]'
                  : 'border-[#E4DBCB] dark:border-[#302A24] hover:border-[#1D3557]/50 dark:hover:border-[#88B4EB]/50'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs text-[#847A6D] dark:text-[#9A9083] font-mono-num flex flex-wrap items-center gap-x-1.5">
                  <span>
                    {t(leg.dateShort, lang)} · {leg.time} · ~{leg.minutes}m
                  </span>
                  {wouldExceedCap && (
                    <span className="text-[11px] font-sans font-medium text-[#9A5810] dark:text-[#F4B972]">
                      · {tr(lang, 'Swap pushes FIL ≥25%', 'બદલવાથી પપ્પા ≥૨૫%', 'बदलने पर पापा ≥25%')}
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate mt-0.5">
                  {t(leg.title, lang)}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  isMe
                    ? 'bg-[#EAEFF5] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#9BC0EE]'
                    : dayBucket?.isOverCap
                      ? 'bg-[#FDF3EF] dark:bg-[#2E1814] text-[#C4452B] dark:text-[#F07C62]'
                      : 'bg-[#EAF2EE] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5]'
                }`}
              >
                <CaricatureAvatar role={leg.driver} size={24} animate={false} />
                <span>{isMe ? t(UI_COPY.itinerary.me, lang) : t(UI_COPY.itinerary.fil, lang)}</span>
                <Repeat className="w-3 h-3" />
              </span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
