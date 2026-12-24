import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Calculator, Fuel, RotateCcw, TrendingDown, X } from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { Lang, VehicleProfile } from '../types/trip';
import {
  DEFAULT_TRIP_KM,
  formatINR,
  type FuelCalcResults,
  type FuelCalcState,
} from '../hooks/useFuelCalculator';

interface FuelCalculatorWidgetProps {
  lang: Lang;
  vehicle: VehicleProfile;
  isOpen: boolean;
  onToggleOpen: (next: boolean) => void;
  state: FuelCalcState;
  calc: FuelCalcResults;
  onUpdateField: <K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => void;
  onResetDefaults: () => void;
  onOpenFullBreakdown: () => void;
}

export function FuelCalculatorWidget({
  lang,
  vehicle,
  isOpen,
  onToggleOpen,
  state,
  calc,
  onUpdateField,
  onResetDefaults,
  onOpenFullBreakdown,
}: FuelCalculatorWidgetProps) {
  const [cngDraft, setCngDraft] = useState(String(state.cngPrice));
  const [petrolDraft, setPetrolDraft] = useState(String(state.petrolPrice));
  const [kmDraft, setKmDraft] = useState(String(state.totalKm));

  useEffect(() => {
    setCngDraft((prev) => (Number.parseFloat(prev) === state.cngPrice ? prev : String(state.cngPrice)));
  }, [state.cngPrice]);

  useEffect(() => {
    setPetrolDraft((prev) =>
      Number.parseFloat(prev) === state.petrolPrice ? prev : String(state.petrolPrice),
    );
  }, [state.petrolPrice]);

  useEffect(() => {
    setKmDraft((prev) => (Number.parseInt(prev, 10) === state.totalKm ? prev : String(state.totalKm)));
  }, [state.totalKm]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onToggleOpen]);

  return (
    <>
      {/* Compact Floating Trigger Button (bottom-right, sits above mobile tab bar) */}
      <div className="fixed bottom-[4.5rem] right-4 md:bottom-6 md:right-6 z-40">
        <button
          type="button"
          onClick={() => onToggleOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls="punch-fuel-widget-panel"
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] shadow-md dark:shadow-[0_6px_20px_rgba(0,0,0,0.45)] hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557]"
        >
          <Calculator className="w-4 h-4 text-[#E9B972] shrink-0" />
          <span className="text-xs sm:text-sm font-medium">
            {tr(lang, 'Trip Fuel', 'ફ્યુઅલ ખર્ચ', 'ईंधन खर्च')}
          </span>
          <span aria-hidden="true" className="text-[#FAF8F4]/40">
            ·
          </span>
          <span className="font-mono-num tabular-nums text-xs sm:text-sm font-semibold text-[#F6D59D]">
            {formatINR(calc.totalCost)}
          </span>
        </button>
      </div>

      {/* Interactive Slide-Up Widget Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => onToggleOpen(false)}
              className="fixed inset-0 z-40 bg-[#1D1A17]/30 dark:bg-black/55 backdrop-blur-[1px]"
              aria-hidden="true"
            />

            <motion.aside
              id="punch-fuel-widget-panel"
              role="dialog"
              aria-label={tr(
                lang,
                'Trip Fuel Cost & Mileage Calculator',
                'પ્રવાસ ફ્યુઅલ ખર્ચ કેલ્ક્યુલેટર',
                'यात्रा ईंधन खर्च और माइलेज कैलकुलेटर',
              )}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-[7.75rem] right-4 md:bottom-20 md:right-6 z-50 w-[calc(100vw-2rem)] max-w-md max-h-[calc(100vh-10rem)] overflow-y-auto bg-white dark:bg-[#1B1815] rounded-2xl border border-[#D8CDB9] dark:border-[#3A332B] shadow-2xl"
            >
              {/* Widget Header */}
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#1B1815]/95 backdrop-blur-xs px-5 py-4 border-b border-[#EFE8DA] dark:border-[#302A24] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-[#2E634D] dark:text-[#6EC29E]">
                    {tr(lang, '6-Day Kutch Loop', '૬-દિવસનો પ્રવાસ', '6-दिवसीय कच्छ यात्रा')}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(lang, 'Fuel Cost & Mileage Widget', 'ફ્યુઅલ ખર્ચ અને માઇલેજ વિજેટ', 'ईंधन खर्च और माइलेज विजेट')}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onResetDefaults}
                    title={tr(lang, 'Reset defaults', 'રીસેટ કરો', 'रीसेट करें')}
                    className="w-8 h-8 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] flex items-center justify-center text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleOpen(false)}
                    aria-label={tr(lang, 'Close calculator', 'કેલ્ક્યુલેટર બંધ કરો', 'कैलकुलेटर बंद करें')}
                    className="w-8 h-8 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] flex items-center justify-center text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Widget Body */}
              <div className="p-5 space-y-4">
                {/* Live Total Readout */}
                <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#EAE2D3] dark:border-[#302A24] p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#847A6D] dark:text-[#9A9083]">
                        {tr(lang, 'Estimated 6-Day Fuel Spend', 'અંદાજિત ૬-દિવસનો કુલ ખર્ચ', 'अनुमानित 6-दिवसीय कुल ईंधन खर्च')}
                      </p>
                      <p className="mt-0.5 font-mono-num tabular-nums text-3xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                        {formatINR(calc.totalCost)}
                      </p>
                    </div>
                    <div className="text-right font-mono-num tabular-nums">
                      <p className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">₹{calc.costPerKm.toFixed(2)} / km</p>
                      <p className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                        {formatINR(calc.perAdultCost)} / {tr(lang, 'adult', 'વ્યક્તિ', 'वयस्क')}
                      </p>
                    </div>
                  </div>

                  {/* Mini Fuel Split */}
                  <div className={`mt-3 pt-3 border-t border-[#EAE2D3] dark:border-[#302A24] grid ${calc.isDualFuel ? 'grid-cols-2' : 'grid-cols-1'} gap-3 text-xs`}>
                    {calc.isDualFuel && (
                      <div>
                        <span className="text-[#2E634D] dark:text-[#6EC29E] font-semibold inline-flex items-center gap-1">
                          <Fuel className="w-3 h-3" />
                          CNG ({calc.cngKg.toFixed(1)} kg)
                        </span>
                        <p className="font-mono-num tabular-nums font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mt-0.5">
                          {formatINR(calc.cngCost)} · ~{calc.cngRefills}{' '}
                          {tr(lang, 'fills', 'રિફિલ', 'रिफ़िल')}
                        </p>
                      </div>
                    )}
                    <div>
                      <span className="text-[#9A5810] dark:text-[#F4B972] font-semibold inline-flex items-center gap-1">
                        <Fuel className="w-3 h-3" />
                        {t(calc.primaryFuelLabel, lang)} ({calc.petrolLiters.toFixed(1)} {calc.primaryFuelUnit})
                      </span>
                      <p className="font-mono-num tabular-nums font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mt-0.5">
                        {formatINR(calc.petrolCost)} · {Math.round(calc.petrolTankFraction * 100)}%{' '}
                        {calc.tankLabel}
                      </p>
                    </div>
                  </div>

                  {calc.savingsVsPetrol > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#EAE2D3] dark:border-[#302A24] flex items-center gap-2 text-xs text-[#2E634D] dark:text-[#6EC29E] font-medium">
                      <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {tr(
                          lang,
                          `Saves ${formatINR(calc.savingsVsPetrol)} (${calc.savingsPct}%) vs Petrol-only`,
                          `માત્ર પેટ્રોલ સામે ${formatINR(calc.savingsVsPetrol)} (${calc.savingsPct}%) બચત`,
                          `सिर्फ़ पेट्रोल की तुलना में ${formatINR(calc.savingsVsPetrol)} (${calc.savingsPct}%) की बचत`,
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Price Inputs */}
                <div className={`grid ${calc.isDualFuel ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
                  {calc.isDualFuel && (
                    <div>
                      <label
                        htmlFor="widget-cng-price"
                        className="block text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] mb-1"
                      >
                        {tr(lang, 'CNG Price (₹/kg)', 'CNG ભાવ (₹/kg)', 'CNG दाम (₹/किग्रा)')}
                      </label>
                      <input
                        id="widget-cng-price"
                        type="number"
                        inputMode="decimal"
                        min={1}
                        max={250}
                        step={0.5}
                        value={cngDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setCngDraft(raw);
                          const num = Number.parseFloat(raw);
                          if (Number.isFinite(num) && num >= 0) onUpdateField('cngPrice', num);
                        }}
                        onBlur={() => {
                          const num = Number.parseFloat(cngDraft);
                          const valid = Number.isFinite(num) && num > 0 ? num : state.cngPrice;
                          setCngDraft(String(valid));
                          onUpdateField('cngPrice', valid);
                        }}
                        className="w-full rounded-lg border border-[#CBE0D4] dark:border-[#29493B] bg-[#F4F8F5] dark:bg-[#162921] px-3 py-2 font-mono-num tabular-nums text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#2E634D] dark:focus:border-[#6EC29E]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="widget-petrol-price"
                      className="block text-xs font-semibold text-[#9A5810] dark:text-[#F4B972] mb-1"
                    >
                      {tr(
                        lang,
                        `${calc.primaryFuelLabel.en} Price (₹/${calc.primaryFuelUnit})`,
                        `${calc.primaryFuelLabel.gu} ભાવ (₹/${calc.primaryFuelUnit})`,
                        `${t(calc.primaryFuelLabel, 'hi')} दाम (₹/${calc.primaryFuelUnit})`,
                      )}
                    </label>
                    <input
                      id="widget-petrol-price"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={250}
                      step={0.5}
                      value={petrolDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setPetrolDraft(raw);
                        const num = Number.parseFloat(raw);
                        if (Number.isFinite(num) && num >= 0) onUpdateField('petrolPrice', num);
                      }}
                      onBlur={() => {
                        const num = Number.parseFloat(petrolDraft);
                        const valid = Number.isFinite(num) && num > 0 ? num : state.petrolPrice;
                        setPetrolDraft(String(valid));
                        onUpdateField('petrolPrice', valid);
                      }}
                      className="w-full rounded-lg border border-[#E5D3B3] dark:border-[#4D3B1D] bg-[#FDF8EE] dark:bg-[#2B2112] px-3 py-2 font-mono-num tabular-nums text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C97D20] dark:focus:border-[#F4B972]"
                    />
                  </div>
                </div>

                {/* Trip Distance Input */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="widget-trip-km" className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {tr(lang, 'Trip Distance (km)', 'પ્રવાસ અંતર (કિમી)', 'यात्रा दूरी (किमी)')}
                    </label>
                    {state.totalKm !== DEFAULT_TRIP_KM && (
                      <button
                        type="button"
                        onClick={() => onUpdateField('totalKm', DEFAULT_TRIP_KM)}
                        className="text-[11px] font-semibold text-[#C4452B] dark:text-[#F07C62] hover:underline cursor-pointer"
                      >
                        {tr(
                          lang,
                          `Reset ${DEFAULT_TRIP_KM.toLocaleString('en-IN')} km`,
                          `${DEFAULT_TRIP_KM.toLocaleString('en-IN')} કિમી લાવો`,
                          `${DEFAULT_TRIP_KM.toLocaleString('en-IN')} किमी रीसेट करें`,
                        )}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="widget-trip-km"
                      type="number"
                      inputMode="numeric"
                      min={10}
                      max={10000}
                      step={25}
                      value={kmDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setKmDraft(raw);
                        const num = Number.parseInt(raw, 10);
                        if (Number.isFinite(num) && num >= 0) onUpdateField('totalKm', num);
                      }}
                      onBlur={() => {
                        const num = Number.parseInt(kmDraft, 10);
                        const valid = Number.isFinite(num) && num >= 10 ? num : DEFAULT_TRIP_KM;
                        setKmDraft(String(valid));
                        onUpdateField('totalKm', valid);
                      }}
                      className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 font-mono-num tabular-nums text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateField('totalKm', state.totalKm + 100)}
                      className="px-2.5 py-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] bg-white dark:bg-[#231F1B] text-xs font-mono-num font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#2C2721] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      +100 km
                    </button>
                  </div>
                </div>

                {/* Compact Mileage & Fuel Split Sliders */}
                <div className="space-y-3 pt-2 border-t border-[#EFE8DA] dark:border-[#302A24]">
                  {calc.isDualFuel && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="widget-cng-mileage" className="font-medium text-[#5E564C] dark:text-[#B5AA9B]">
                          {tr(lang, 'CNG Mileage', 'CNG માઇલેજ', 'CNG माइलेज')}
                        </label>
                        <span className="font-mono-num tabular-nums font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                          {state.cngMileage.toFixed(1)} km/kg
                        </span>
                      </div>
                      <input
                        id="widget-cng-mileage"
                        type="range"
                        min={15}
                        max={30}
                        step={0.5}
                        value={state.cngMileage}
                        onChange={(e) => onUpdateField('cngMileage', Number.parseFloat(e.target.value))}
                        className="w-full accent-[#2E634D] dark:accent-[#6EC29E] cursor-pointer"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="widget-petrol-mileage" className="font-medium text-[#5E564C] dark:text-[#B5AA9B]">
                        {tr(
                          lang,
                          `${calc.primaryFuelLabel.en} Mileage`,
                          `${calc.primaryFuelLabel.gu} માઇલેજ`,
                          `${t(calc.primaryFuelLabel, 'hi')} माइलेज`,
                        )}
                      </label>
                      <span className="font-mono-num tabular-nums font-semibold text-[#9A5810] dark:text-[#F4B972]">
                        {state.petrolMileage.toFixed(1)} km/{calc.primaryFuelUnit}
                      </span>
                    </div>
                    <input
                      id="widget-petrol-mileage"
                      type="range"
                      min={vehicle.fuelType === 'ev' ? 4 : 9}
                      max={vehicle.fuelType === 'ev' ? 12 : 25}
                      step={0.5}
                      value={state.petrolMileage}
                      onChange={(e) => onUpdateField('petrolMileage', Number.parseFloat(e.target.value))}
                      className="w-full accent-[#C97D20] dark:accent-[#F4B972] cursor-pointer"
                    />
                  </div>

                  {calc.isDualFuel && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="widget-cng-mix" className="font-medium text-[#5E564C] dark:text-[#B5AA9B]">
                          {tr(lang, 'CNG / Petrol Mix', 'CNG / પેટ્રોલ હિસ્સો', 'CNG / पेट्रोल अनुपात')}
                        </label>
                        <span className="font-mono-num tabular-nums font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                          {state.cngSharePct}% CNG · {100 - state.cngSharePct}% {tr(lang, 'Petrol', 'પેટ્રોલ', 'पेट्रोल')}
                        </span>
                      </div>
                      <input
                        id="widget-cng-mix"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={state.cngSharePct}
                        onChange={(e) => onUpdateField('cngSharePct', Number.parseInt(e.target.value, 10))}
                        className="w-full accent-[#1D3557] dark:accent-[#88B4EB] cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {/* Jump to Full 6-Day Breakdown */}
                <button
                  type="button"
                  onClick={() => {
                    onToggleOpen(false);
                    onOpenFullBreakdown();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
                >
                  <span>
                    {tr(
                      lang,
                      'Open Full 6-Day Fuel Breakdown',
                      'સંપૂર્ણ ૬-દિવસનો ફ્યુઅલ હિસાબ જુઓ',
                      'पूरा 6-दिवसीय ईंधन विवरण देखें',
                    )}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
