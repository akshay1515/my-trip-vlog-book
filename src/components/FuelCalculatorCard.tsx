import { useEffect, useState } from 'react';
import { Calculator, Check, Copy, Fuel, RotateCcw, TrendingDown } from 'lucide-react';
import { t, tr } from '../data/tripData';
import type { Lang, VehicleProfile } from '../types/trip';
import {
  CITY_PRICE_PRESETS,
  DEFAULT_TRIP_KM,
  formatINR,
  type CityPricePreset,
  type FuelCalcResults,
  type FuelCalcState,
} from '../hooks/useFuelCalculator';

interface FuelCalculatorCardProps {
  lang: Lang;
  vehicle: VehicleProfile;
  state: FuelCalcState;
  calc: FuelCalcResults;
  onUpdateField: <K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => void;
  onApplyCityPreset: (preset: CityPricePreset) => void;
  onResetDefaults: () => void;
  onBuildSummaryText: (lang: Lang) => string;
}

export function FuelCalculatorCard({
  lang,
  vehicle,
  state,
  calc,
  onUpdateField,
  onApplyCityPreset,
  onResetDefaults,
  onBuildSummaryText,
}: FuelCalculatorCardProps) {
  const [cngPriceDraft, setCngPriceDraft] = useState(String(state.cngPrice));
  const [petrolPriceDraft, setPetrolPriceDraft] = useState(String(state.petrolPrice));
  const [distanceDraft, setDistanceDraft] = useState(String(state.totalKm));
  const [copiedBudget, setCopiedBudget] = useState(false);

  // Sync draft inputs whenever external state changes (e.g. preset clicked or floating widget edited)
  useEffect(() => {
    setCngPriceDraft((prev) => (Number.parseFloat(prev) === state.cngPrice ? prev : String(state.cngPrice)));
  }, [state.cngPrice]);

  useEffect(() => {
    setPetrolPriceDraft((prev) =>
      Number.parseFloat(prev) === state.petrolPrice ? prev : String(state.petrolPrice),
    );
  }, [state.petrolPrice]);

  useEffect(() => {
    setDistanceDraft((prev) => (Number.parseInt(prev, 10) === state.totalKm ? prev : String(state.totalKm)));
  }, [state.totalKm]);

  const handleCopyBudget = async () => {
    const text = onBuildSummaryText(lang);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback silent
    }
    setCopiedBudget(true);
    window.setTimeout(() => setCopiedBudget(false), 2400);
  };

  return (
    <div id="fuel-calculator" className="space-y-6 scroll-mt-24">
      {/* Main Interactive Split: Inputs Left, Live Expenditure Summary Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Price, Mileage & Trip Distance Controls */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Header Row */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFE8DA] dark:border-[#302A24]">
              <div>
                <p className="text-xs font-medium text-[#2E634D] dark:text-[#6EC29E]">
                  {tr(lang, '6-Day Kutch Circuit', '૬-દિવસનો કચ્છ રૂટ', '6-दिवसीय कच्छ रूट')} · {calc.isDualFuel
                    ? `~${vehicle.usableCngKg} kg CNG + ${vehicle.tankCapacity}L`
                    : calc.tankLabel}
                </p>
                <h3 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {tr(
                    lang,
                    'Fuel Cost & Mileage Calculator',
                    'ફ્યુઅલ ખર્ચ અને માઇલેજ કેલ્ક્યુલેટર',
                    'ईंधन खर्च और माइलेज कैलकुलेटर',
                  )}
                </h3>
              </div>

              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4DBCB] dark:border-[#302A24] text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr(lang, 'Reset', 'રીસેટ', 'रीसेट')}</span>
              </button>
            </div>

            {/* Gujarat City Rate Quick Fill */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5E564C] dark:text-[#B5AA9B]">
                {tr(lang, 'Quick Gujarat Fuel Rates:', 'ગુજરાતના અંદાજિત ભાવ:', 'गुजरात के अनुमानित ईंधन दाम:')}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {CITY_PRICE_PRESETS.map((preset) => {
                  const isActive =
                    Math.abs(state.cngPrice - preset.cngPrice) < 0.05 &&
                    Math.abs(state.petrolPrice - preset.petrolPrice) < 0.05;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyCityPreset(preset)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                          : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {t(preset.label, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1. Current Local Fuel Prices */}
            <div className={`grid grid-cols-1 ${calc.isDualFuel ? 'sm:grid-cols-2' : ''} gap-4`}>
              {calc.isDualFuel && (
                <div className="rounded-xl bg-[#F4F8F5] dark:bg-[#162921] border border-transparent dark:border-[#29493B] p-4">
                  <label
                    htmlFor="calc-cng-price"
                    className="flex items-center justify-between text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E] mb-2"
                  >
                    <span>{tr(lang, 'Current CNG Price', 'હાલનો CNG ભાવ', 'वर्तमान CNG दाम')}</span>
                    <span className="font-mono-num tabular-nums text-[11px]">₹ / kg</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-base font-semibold text-[#2E634D] dark:text-[#6EC29E]">₹</span>
                    <input
                      id="calc-cng-price"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={250}
                      step={0.5}
                      value={cngPriceDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setCngPriceDraft(raw);
                        const num = Number.parseFloat(raw);
                        if (Number.isFinite(num) && num >= 0) {
                          onUpdateField('cngPrice', num);
                        }
                      }}
                      onBlur={() => {
                        const num = Number.parseFloat(cngPriceDraft);
                        const valid = Number.isFinite(num) && num > 0 ? num : state.cngPrice;
                        setCngPriceDraft(String(valid));
                        onUpdateField('cngPrice', valid);
                      }}
                      className="w-full rounded-lg border border-[#CBE0D4] dark:border-[#29493B] bg-white dark:bg-[#1B1815] px-3 py-2 font-mono-num tabular-nums text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#2E634D] dark:focus:border-[#6EC29E]"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#4B5A53] dark:text-[#8CD4B5] font-mono-num tabular-nums">
                    ₹{calc.cngCostPerKm.toFixed(2)} / km {tr(lang, 'on CNG', 'CNG પર', 'CNG पर')}
                  </p>
                </div>
              )}

              <div className="rounded-xl bg-[#FDF8EE] dark:bg-[#2B2112] border border-transparent dark:border-[#4D3B1D] p-4">
                <label
                  htmlFor="calc-petrol-price"
                  className="flex items-center justify-between text-xs font-semibold text-[#9A5810] dark:text-[#F4B972] mb-2"
                >
                  <span>
                    {tr(
                      lang,
                      `Current ${calc.primaryFuelLabel.en} Price`,
                      `હાલનો ${calc.primaryFuelLabel.gu} ભાવ`,
                      `वर्तमान ${t(calc.primaryFuelLabel, 'hi')} दाम`,
                    )}
                  </span>
                  <span className="font-mono-num tabular-nums text-[11px]">₹ / {calc.primaryFuelUnit}</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-base font-semibold text-[#9A5810] dark:text-[#F4B972]">₹</span>
                  <input
                    id="calc-petrol-price"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={250}
                    step={0.5}
                    value={petrolPriceDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setPetrolPriceDraft(raw);
                      const num = Number.parseFloat(raw);
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateField('petrolPrice', num);
                      }
                    }}
                    onBlur={() => {
                      const num = Number.parseFloat(petrolPriceDraft);
                      const valid = Number.isFinite(num) && num > 0 ? num : state.petrolPrice;
                      setPetrolPriceDraft(String(valid));
                      onUpdateField('petrolPrice', valid);
                    }}
                    className="w-full rounded-lg border border-[#E5D3B3] dark:border-[#4D3B1D] bg-white dark:bg-[#1B1815] px-3 py-2 font-mono-num tabular-nums text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C97D20] dark:focus:border-[#F4B972]"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#6E5634] dark:text-[#F4C983] font-mono-num tabular-nums">
                  ₹{calc.petrolCostPerKm.toFixed(2)} / km{' '}
                  {tr(
                    lang,
                    `on ${calc.primaryFuelLabel.en}`,
                    `${calc.primaryFuelLabel.gu} પર`,
                    `${t(calc.primaryFuelLabel, 'hi')} पर`,
                  )}
                </p>
              </div>
            </div>

            {/* 2. Trip Distance Control */}
            <div className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label htmlFor="calc-total-km" className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] block">
                    {tr(lang, 'Total 6-Day Trip Distance (km)', 'કુલ ૬-દિવસનું પ્રવાસ અંતર (કિમી)', 'कुल 6-दिवसीय यात्रा दूरी (किमी)')}
                  </label>
                  <span className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                    {tr(
                      lang,
                      'Pre-filled from your 6-day Ahmedabad–Kutch loop — edit or add local detour km',
                      'તમારા ૬-દિવસના અમદાવાદ–કચ્છ રૂટ મુજબ — ફેરફાર અથવા સ્થાનિક અંતર ઉમેરો',
                      'आपके 6-दिवसीय अहमदाबाद–कच्छ रूट के अनुसार — बदलाव करें या अतिरिक्त किमी जोड़ें',
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="calc-total-km"
                    type="number"
                    inputMode="numeric"
                    min={10}
                    max={10000}
                    step={25}
                    value={distanceDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDistanceDraft(raw);
                      const num = Number.parseInt(raw, 10);
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateField('totalKm', num);
                      }
                    }}
                    onBlur={() => {
                      const num = Number.parseInt(distanceDraft, 10);
                      const valid = Number.isFinite(num) && num >= 10 ? num : DEFAULT_TRIP_KM;
                      setDistanceDraft(String(valid));
                      onUpdateField('totalKm', valid);
                    }}
                    className="w-28 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-1.5 font-mono-num tabular-nums text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB] text-right focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                  <span className="text-xs font-mono-num text-[#847A6D] dark:text-[#9A9083]">km</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    km: DEFAULT_TRIP_KM,
                    label: tr(
                      lang,
                      `${DEFAULT_TRIP_KM.toLocaleString('en-IN')} km (Planned Loop)`,
                      `${DEFAULT_TRIP_KM.toLocaleString('en-IN')} કિમી (રૂટ)`,
                      `${DEFAULT_TRIP_KM.toLocaleString('en-IN')} किमी (नियोजित रूट)`,
                    ),
                  },
                  { km: 1600, label: '+110 km (1,600 km)' },
                  { km: 1750, label: '+260 km (1,750 km)' },
                ].map((opt) => (
                  <button
                    key={opt.km}
                    type="button"
                    onClick={() => onUpdateField('totalKm', opt.km)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium font-mono-num transition-colors whitespace-nowrap cursor-pointer ${
                      state.totalKm === opt.km
                        ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                        : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Real-World Vehicle Mileage Sliders */}
            <div className={`grid grid-cols-1 ${calc.isDualFuel ? 'sm:grid-cols-2' : ''} gap-4 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24]`}>
              {calc.isDualFuel && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="calc-cng-mileage" className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                      {tr(lang, 'CNG Mileage', 'CNG માઇલેજ', 'CNG माइलेज')}
                    </label>
                    <span className="font-mono-num tabular-nums font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                      {state.cngMileage.toFixed(1)} km/kg
                    </span>
                  </div>
                  <input
                    id="calc-cng-mileage"
                    type="range"
                    min={15}
                    max={30}
                    step={0.5}
                    value={state.cngMileage}
                    onChange={(e) => onUpdateField('cngMileage', Number.parseFloat(e.target.value))}
                    className="w-full accent-[#2E634D] dark:accent-[#6EC29E] cursor-pointer"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {[
                      { val: 22, label: tr(lang, 'Full AC (22)', 'AC લોડ (22)', 'फुल AC (22)') },
                      { val: 24, label: tr(lang, 'Highway (24)', 'હાઇવે (24)', 'हाईवे (24)') },
                      { val: 27, label: tr(lang, 'ARAI (27)', 'કંપની માન્ય (27)', 'कंपनी मान्य (27)') },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => onUpdateField('cngMileage', preset.val)}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          Math.abs(state.cngMileage - preset.val) < 0.1
                            ? 'bg-[#2E634D] text-white'
                            : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="calc-petrol-mileage" className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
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
                  id="calc-petrol-mileage"
                  type="range"
                  min={vehicle.fuelType === 'ev' ? 4 : 9}
                  max={vehicle.fuelType === 'ev' ? 12 : 25}
                  step={0.5}
                  value={state.petrolMileage}
                  onChange={(e) => onUpdateField('petrolMileage', Number.parseFloat(e.target.value))}
                  className="w-full accent-[#C97D20] dark:accent-[#F4B972] cursor-pointer"
                />
                {vehicle.fuelType !== 'ev' && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {[
                      { val: 15.5, label: tr(lang, 'Loaded (15.5)', 'લોડ (15.5)', 'लोड (15.5)') },
                      { val: 17.5, label: tr(lang, 'Highway (17.5)', 'હાઇવે (17.5)', 'हाईवे (17.5)') },
                      { val: 20, label: tr(lang, 'Eco (20)', 'ઇકો (20)', 'इको (20)') },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => onUpdateField('petrolMileage', preset.val)}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          Math.abs(state.petrolMileage - preset.val) < 0.1
                            ? 'bg-[#C97D20] text-white'
                            : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 4. CNG vs Petrol Driving Mix Slider (Dual-Fuel Only) */}
            {calc.isDualFuel && (
              <div className="pt-4 border-t border-[#EFE8DA] dark:border-[#302A24]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="calc-cng-share" className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {tr(lang, 'CNG vs Petrol Driving Mix', 'CNG અને પેટ્રોલ ડ્રાઇવિંગ હિસ્સો', 'CNG बनाम पेट्रोल ड्राइविंग अनुपात')}
                  </label>
                  <span className="font-mono-num tabular-nums text-[#5E564C] dark:text-[#B5AA9B]">
                    <strong className="text-[#2E634D] dark:text-[#6EC29E]">{state.cngSharePct}% CNG</strong> ·{' '}
                    <strong className="text-[#9A5810] dark:text-[#F4B972]">
                      {100 - state.cngSharePct}% {tr(lang, 'Petrol', 'પેટ્રોલ', 'पेट्रोल')}
                    </strong>
                  </span>
                </div>
                <input
                  id="calc-cng-share"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={state.cngSharePct}
                  onChange={(e) => onUpdateField('cngSharePct', Number.parseInt(e.target.value, 10))}
                  className="w-full accent-[#1D3557] dark:accent-[#88B4EB] cursor-pointer"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {[
                    { pct: 75, label: tr(lang, 'Kutch Realistic (75% CNG)', 'કચ્છ માટે શ્રેષ્ઠ (75% CNG)', 'कच्छ के लिए उपयुक्त (75% CNG)') },
                    { pct: 85, label: tr(lang, 'Max CNG (85%)', 'વધુ CNG (85%)', 'अधिक CNG (85%)') },
                    { pct: 100, label: tr(lang, '100% CNG', '૧૦૦% CNG', '100% CNG') },
                    { pct: 0, label: tr(lang, 'Petrol Only', 'માત્ર પેટ્રોલ', 'केवल पेट्रोल') },
                  ].map((opt) => (
                    <button
                      key={opt.pct}
                      type="button"
                      onClick={() => onUpdateField('cngSharePct', opt.pct)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        state.cngSharePct === opt.pct
                          ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-white'
                          : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Expenditure Summary & Savings */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-medium text-[#847A6D] dark:text-[#9A9083]">
                  {tr(
                    lang,
                    `Estimated 6-Day Fuel Total (${state.totalKm.toLocaleString('en-IN')} km)`,
                    `અંદાજિત ૬-દિવસનો કુલ ફ્યુઅલ ખર્ચ (${state.totalKm.toLocaleString('en-IN')} કિમી)`,
                    `अनुमानित 6-दिवसीय कुल ईंधन खर्च (${state.totalKm.toLocaleString('en-IN')} किमी)`,
                  )}
                </p>
                <p className="mt-1 font-mono-num tabular-nums text-4xl font-semibold tracking-tight text-[#1D3557] dark:text-[#88B4EB]">
                  {formatINR(calc.totalCost)}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#EAF2EE] dark:bg-[#162921] text-[#2E634D] dark:text-[#6EC29E] flex items-center justify-center shrink-0">
                <Fuel className="w-5 h-5" />
              </div>
            </div>

            {/* Key Unboxed Tabular Metrics */}
            <dl className="grid grid-cols-3 gap-3 py-4 border-y border-[#EFE8DA] dark:border-[#302A24]">
              <div>
                <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                  {tr(lang, 'Cost / km', 'પ્રતિ કિમી', 'खर्च / किमी')}
                </dt>
                <dd className="mt-0.5 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  ₹{calc.costPerKm.toFixed(2)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                  {tr(lang, 'Avg / Day', 'દૈનિક સરેરાશ', 'औसत / दिन')}
                </dt>
                <dd className="mt-0.5 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {formatINR(calc.perDayAvgCost)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#847A6D] dark:text-[#9A9083]">
                  {tr(lang, 'Per Adult (4)', 'પ્રતિ વયસ્ક (4)', 'प्रति वयस्क (4)')}
                </dt>
                <dd className="mt-0.5 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                  {formatINR(calc.perAdultCost)}
                </dd>
              </div>
            </dl>

            {/* Dual-Fuel Split Bar & Subtotals */}
            <div className="mt-5 space-y-4">
              <div className="w-full h-2.5 rounded-full bg-[#EFE8DA] dark:bg-[#302A24] overflow-hidden flex">
                <div
                  className="h-full bg-[#2E634D] dark:bg-[#6EC29E] transition-all duration-200"
                  style={{ width: `${state.cngSharePct}%` }}
                />
                <div
                  className="h-full bg-[#C97D20] dark:bg-[#F4B972] transition-all duration-200"
                  style={{ width: `${100 - state.cngSharePct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 divide-x divide-[#EFE8DA] dark:divide-[#302A24]">
                <div className="pr-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                    <Fuel className="w-3.5 h-3.5 shrink-0" />
                    <span>CNG · {Math.round(calc.cngKm)} km</span>
                  </div>
                  <p className="mt-1 font-mono-num tabular-nums text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {formatINR(calc.cngCost)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5E564C] dark:text-[#B5AA9B] font-mono-num tabular-nums">
                    {calc.cngKg.toFixed(1)} kg · ~{calc.cngRefills}{' '}
                    {tr(lang, calc.cngRefills === 1 ? 'refill' : 'refills', 'રિફિલ', 'रिफ़िल')}
                  </p>
                </div>

                <div className="pl-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9A5810] dark:text-[#F4B972]">
                    <Fuel className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {t(calc.primaryFuelLabel, lang)} · {Math.round(calc.petrolKm)} km
                    </span>
                  </div>
                  <p className="mt-1 font-mono-num tabular-nums text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                    {formatINR(calc.petrolCost)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5E564C] dark:text-[#B5AA9B] font-mono-num tabular-nums">
                    {calc.petrolLiters.toFixed(1)} {calc.primaryFuelUnit} ·{' '}
                    {Math.round(calc.petrolTankFraction * 100)}% {calc.tankLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Savings Callout + Copy Budget Action */}
          <div className="space-y-3 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24]">
            <div className="rounded-xl bg-[#EEF5F1] dark:bg-[#162921] border border-transparent dark:border-[#29493B] p-4 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#2E634D] text-white flex items-center justify-center shrink-0">
                {calc.savingsVsPetrol > 0 ? (
                  <TrendingDown className="w-4 h-4" />
                ) : (
                  <Calculator className="w-4 h-4" />
                )}
              </div>
              <div className="text-xs leading-relaxed">
                {calc.savingsVsPetrol > 0 ? (
                  <>
                    <p className="font-semibold text-[#2E634D] dark:text-[#8CD4B5]">
                      {tr(
                        lang,
                        `Save ${formatINR(calc.savingsVsPetrol)} (${calc.savingsPct}%) vs Petrol-only`,
                        `માત્ર પેટ્રોલ સામે ${formatINR(calc.savingsVsPetrol)} (${calc.savingsPct}%) બચત`,
                        `सिर्फ़ पेट्रोल की तुलना में ${formatINR(calc.savingsVsPetrol)} (${calc.savingsPct}%) की बचत`,
                      )}
                    </p>
                    <p className="text-[#4B5A53] dark:text-[#B5AA9B] mt-0.5">
                      {tr(
                        lang,
                        `Petrol-only estimate: ${formatINR(calc.fullPetrolCost)}. One full ${vehicle.tankCapacity}L tank easily covers White Rann & Dholavira.`,
                        `માત્ર પેટ્રોલ ખર્ચ: ${formatINR(calc.fullPetrolCost)}. એક ફૂલ ${vehicle.tankCapacity}L ટેન્ક સફેદ રણ અને ધોળાવીરા માટે પૂરતી છે.`,
                        `केवल पेट्रोल अनुमान: ${formatINR(calc.fullPetrolCost)}। एक फुल ${vehicle.tankCapacity}L टैंक सफ़ेद रण और धोलावीरा आसानी से कवर कर लेता है।`,
                      )}
                    </p>
                  </>
                ) : (
                  <p className="text-[#2E634D] dark:text-[#8CD4B5] font-medium">
                    {tr(
                      lang,
                      'Increase the CNG driving mix above 0% to see dual-fuel savings.',
                      'ડ્યુઅલ-ફ્યુઅલ બચત જોવા CNG હિસ્સો ૦% થી વધારો.',
                      'डुअल-फ़्यूल बचत देखने के लिए CNG अनुपात 0% से बढ़ाएँ।',
                    )}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyBudget}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedBudget ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {copiedBudget
                  ? tr(lang, 'Fuel Budget Copied for WhatsApp!', 'ફ્યુઅલ બજેટ કોપી થઈ ગયું!', 'व्हाट्सऐप के लिए ईंधन बजट कॉपी हो गया!')
                  : tr(lang, 'Copy 6-Day Fuel Budget', '૬-દિવસનું ફ્યુઅલ બજેટ કોપી કરો', '6-दिवसीय ईंधन बजट कॉपी करें')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Day-by-Day Estimated Fuel Cost Table */}
      <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFE8DA] dark:border-[#302A24] flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
            {tr(
              lang,
              'Day-by-Day Fuel Expenditure (19–24 Dec)',
              'દિવસ મુજબ ફ્યુઅલ ખર્ચ (૧૯–૨૪ ડિસે.)',
              'दिन के अनुसार ईंधन खर्च (19–24 दिसंबर)',
            )}
          </h4>
          <span className="font-mono-num tabular-nums text-xs text-[#847A6D] dark:text-[#9A9083]">
            {calc.isDualFuel
              ? `~${vehicle.usableCngKg} kg CNG · ${calc.tankLabel}`
              : calc.tankLabel}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="border-b border-[#EFE8DA] dark:border-[#302A24] text-[11px] font-semibold text-[#847A6D] dark:text-[#9A9083] bg-[#FAF8F4] dark:bg-[#231F1B]">
                <th className="py-2.5 px-4">{tr(lang, 'Day', 'દિવસ', 'दिन')}</th>
                <th className="py-2.5 px-4">{tr(lang, 'Corridor Fuel Plan', 'ફ્યુઅલ પ્લાન', 'रूट ईंधन योजना')}</th>
                <th className="py-2.5 px-4 text-right">{tr(lang, 'Distance', 'અંતર', 'दूरी')}</th>
                <th className="py-2.5 px-4 text-right">{tr(lang, 'Est. CNG', 'અંદાજિત CNG', 'अनुमानित CNG')}</th>
                <th className="py-2.5 px-4 text-right">
                  {tr(lang, 'Est. Petrol', 'અંદાજિત પેટ્રોલ', 'अनुमानित पेट्रोल')}
                </th>
                <th className="py-2.5 px-4 text-right">{tr(lang, 'Est. Cost', 'અંદાજિત ખર્ચ', 'अनुमानित खर्च')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DA] dark:divide-[#302A24] text-xs">
              {calc.dayBreakdown.map((row) => (
                <tr key={row.dayNumber} className="hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]">
                  <td className="py-3 px-4 font-mono-num tabular-nums font-semibold text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap">
                    {t(row.dateShort, lang)}
                  </td>
                  <td className="py-3 px-4 text-[#3E3832] dark:text-[#D5CCC0]">
                    <span className="font-medium text-[#1D1A17] dark:text-[#F4EFE6]">{t(row.modeLabel, lang)}</span>
                    <span className="ml-1.5 text-[11px] text-[#847A6D] dark:text-[#9A9083] font-mono-num tabular-nums">
                      · {row.cngPct}% CNG
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#5E564C] dark:text-[#B5AA9B] whitespace-nowrap">
                    {row.km} km
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#2E634D] dark:text-[#6EC29E] whitespace-nowrap">
                    {row.cngKg > 0.05 ? `${row.cngKg.toFixed(1)} kg` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#9A5810] dark:text-[#F4B972] whitespace-nowrap">
                    {row.petrolL > 0.05 ? `${row.petrolL.toFixed(1)} L` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num tabular-nums font-semibold text-[#1D1A17] dark:text-[#F4EFE6] whitespace-nowrap">
                    {formatINR(row.cost)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#E4DBCB] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                <td className="py-3 px-4 font-display" colSpan={2}>
                  {tr(lang, '6-Day Trip Total', '૬-દિવસનો કુલ સરવાળો', '6-दिवसीय कुल योग')}
                </td>
                <td className="py-3 px-4 text-right font-mono-num tabular-nums whitespace-nowrap">
                  {calc.dayBreakdownTotalKm.toLocaleString('en-IN')} km
                </td>
                <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#2E634D] dark:text-[#6EC29E] whitespace-nowrap">
                  {calc.dayBreakdownTotalCngKg > 0.05 ? `${calc.dayBreakdownTotalCngKg.toFixed(1)} kg` : '—'}
                </td>
                <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#9A5810] dark:text-[#F4B972] whitespace-nowrap">
                  {calc.dayBreakdownTotalPetrolL > 0.05 ? `${calc.dayBreakdownTotalPetrolL.toFixed(1)} L` : '—'}
                </td>
                <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#1D3557] dark:text-[#88B4EB] whitespace-nowrap">
                  {formatINR(calc.dayBreakdownTotalCost)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
