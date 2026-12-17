import { TRIP_DAYS, t, tr } from '../../data/tripData';
import type { Lang, LocalizedText, TripDay, VehicleProfile } from '../../types/trip';
import { getFuelStrategy } from './fuelStrategies';

export interface FuelCalcState {
  cngPrice: number;
  petrolPrice: number; // Also used as Diesel (₹/L) or EV (₹/kWh)
  cngMileage: number;
  petrolMileage: number; // Also used as Diesel km/L or EV km/kWh
  totalKm: number;
  cngSharePct: number;
}

export interface DayFuelRow {
  dayNumber: number;
  dateShort: LocalizedText;
  title: LocalizedText;
  km: number;
  cngKm: number;
  petrolKm: number;
  cngKg: number;
  petrolL: number;
  cost: number;
  cngPct: number;
  modeLabel: LocalizedText;
}

export interface FuelCalcResults {
  cngKm: number;
  petrolKm: number;
  cngKg: number;
  petrolLiters: number;
  cngCost: number;
  petrolCost: number;
  totalCost: number;
  costPerKm: number;
  cngCostPerKm: number;
  petrolCostPerKm: number;
  fullPetrolCost: number;
  savingsVsPetrol: number;
  savingsPct: number;
  cngRefills: number;
  petrolTankFraction: number;
  perAdultCost: number;
  perDayAvgCost: number;
  dayBreakdown: DayFuelRow[];
  dayBreakdownTotalKm: number;
  dayBreakdownTotalCngKg: number;
  dayBreakdownTotalPetrolL: number;
  dayBreakdownTotalCost: number;
  primaryFuelLabel: LocalizedText;
  primaryFuelUnit: string;
  tankLabel: string;
  isDualFuel: boolean;
}

export const DAY_CNG_PROFILE: Record<number, { baseCngRatio: number; modeLabel: LocalizedText }> = {
  1: { baseCngRatio: 0.95, modeLabel: { en: 'Highway CNG (Halvad & Bhachau)', gu: 'હાઇવે CNG (હળવદ અને ભચાઉ)', hi: 'हाईवे CNG (हलवद और भचाऊ)' } },
  2: { baseCngRatio: 0.72, modeLabel: { en: 'CNG + West Kutch Petrol', gu: 'CNG + પશ્ચિમ કચ્છ પેટ્રોલ', hi: 'CNG + पश्चिम कच्छ पेट्रोल' } },
  3: { baseCngRatio: 0.95, modeLabel: { en: 'Bhuj–Mandvi CNG', gu: 'ભુજ–માંડવી CNG', hi: 'भुज–मांडवी CNG' } },
  4: { baseCngRatio: 0.45, modeLabel: { en: 'Bhuj CNG + White Rann Petrol', gu: 'ભુજ CNG + સફેદ રણ પેટ્રોલ', hi: 'भुज CNG + सफ़ेद रण पेट्रोल' } },
  5: { baseCngRatio: 0.35, modeLabel: { en: 'Desert Petrol → Radhanpur CNG', gu: 'રણ પેટ્રોલ → રાધનપુર CNG', hi: 'रेगिस्तान पेट्रोल → राधनपुर CNG' } },
  6: { baseCngRatio: 0.95, modeLabel: { en: 'Return Highway CNG', gu: 'પરત હાઇવે CNG', hi: 'वापसी हाईवे CNG' } },
};

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function calculateTripFuelBreakdown(
  state: FuelCalcState,
  vehicle: VehicleProfile,
  tripDays: ReadonlyArray<TripDay> = TRIP_DAYS,
  defaultTripKm = TRIP_DAYS.reduce((sum, d) => sum + d.totalKm, 0),
): FuelCalcResults {
  const strategy = getFuelStrategy(vehicle.fuelType);
  const { isDualFuel, primaryFuelLabel, primaryFuelUnit } = strategy;

  const usableCngKg = Math.max(1, vehicle.usableCngKg || 8.5);
  const tankCap = Math.max(5, vehicle.tankCapacity || 37);

  const safeCngPrice = Math.max(0, state.cngPrice || 0);
  const safeLiquidPrice = Math.max(0, state.petrolPrice || 0);
  const safeCngMileage = Math.max(1, state.cngMileage || 1);
  const safeLiquidMileage = Math.max(1, state.petrolMileage || 1);
  const safeKm = Math.max(0, state.totalKm || 0);
  const cngRatio = isDualFuel ? Math.min(100, Math.max(0, state.cngSharePct)) / 100 : 0;

  const cngKm = safeKm * cngRatio;
  const petrolKm = safeKm - cngKm;

  const cngKg = cngKm / safeCngMileage;
  const petrolLiters = petrolKm / safeLiquidMileage;

  const cngCost = cngKg * safeCngPrice;
  const petrolCost = petrolLiters * safeLiquidPrice;
  const totalCost = cngCost + petrolCost;

  const costPerKm = safeKm > 0 ? totalCost / safeKm : 0;
  const cngCostPerKm = safeCngPrice / safeCngMileage;
  const petrolCostPerKm = safeLiquidPrice / safeLiquidMileage;

  const fullPetrolCost = strategy.computeFullPetrolComparison(
    safeKm,
    safeLiquidMileage,
    safeLiquidPrice,
  );
  const savingsVsPetrol = Math.max(0, fullPetrolCost - totalCost);
  const savingsPct = fullPetrolCost > 0 ? Math.round((savingsVsPetrol / fullPetrolCost) * 100) : 0;

  const cngRefills = cngKg > 0 ? Math.ceil(cngKg / usableCngKg) : 0;
  const petrolTankFraction = petrolLiters / tankCap;

  const rawScaledKms = tripDays.map((day) =>
    defaultTripKm > 0 ? (day.totalKm / defaultTripKm) * safeKm : safeKm / tripDays.length,
  );
  const roundedKms = rawScaledKms.map((v) => Math.round(v));
  const kmDiff = Math.round(safeKm) - roundedKms.reduce((a, b) => a + b, 0);
  if (roundedKms.length > 0) {
    roundedKms[0] = Math.max(0, roundedKms[0] + kmDiff);
  }

  const baseRatios = tripDays.map((d) => DAY_CNG_PROFILE[d.dayNumber]?.baseCngRatio ?? 0.75);
  const baseWeightedAvg =
    defaultTripKm > 0
      ? tripDays.reduce((sum, d, i) => sum + d.totalKm * baseRatios[i], 0) / defaultTripKm
      : 0.75;

  const rawDayRatios = tripDays.map((_, idx) => {
    if (!isDualFuel || cngRatio <= 0) return 0;
    if (cngRatio >= 1) return 1;
    return Math.min(0.98, Math.max(0.05, baseRatios[idx] + (cngRatio - baseWeightedAvg)));
  });

  const rawTotalCngKm = roundedKms.reduce((sum, km, idx) => sum + km * rawDayRatios[idx], 0);
  const fallbackModeLabel = strategy.buildNonDualModeLabel(primaryFuelLabel);

  const dayBreakdown: DayFuelRow[] = tripDays.map((day, idx) => {
    const km = roundedKms[idx];
    let dCngKm = km * rawDayRatios[idx];
    if (isDualFuel && cngRatio > 0 && cngRatio < 1 && rawTotalCngKm > 0) {
      dCngKm = Math.min(km, Math.max(0, (dCngKm / rawTotalCngKm) * cngKm));
    } else {
      dCngKm = km * cngRatio;
    }
    const dPetrolKm = Math.max(0, km - dCngKm);
    const dCngKg = dCngKm / safeCngMileage;
    const dPetrolL = dPetrolKm / safeLiquidMileage;
    const dCost = dCngKg * safeCngPrice + dPetrolL * safeLiquidPrice;
    const dCngPct = km > 0 ? Math.round((dCngKm / km) * 100) : Math.round(cngRatio * 100);

    const modeLabel: LocalizedText = isDualFuel
      ? DAY_CNG_PROFILE[day.dayNumber]?.modeLabel ?? {
          en: 'Dual Fuel',
          gu: 'ડ્યુઅલ ફ્યુઅલ',
          hi: 'डुअल फ़्यूल',
        }
      : fallbackModeLabel;

    return {
      dayNumber: day.dayNumber,
      dateShort: day.dateShort,
      title: day.title,
      km,
      cngKm: dCngKm,
      petrolKm: dPetrolKm,
      cngKg: dCngKg,
      petrolL: dPetrolL,
      cost: dCost,
      cngPct: dCngPct,
      modeLabel,
    };
  });

  return {
    cngKm,
    petrolKm,
    cngKg,
    petrolLiters,
    cngCost,
    petrolCost,
    totalCost,
    costPerKm,
    cngCostPerKm,
    petrolCostPerKm,
    fullPetrolCost,
    savingsVsPetrol,
    savingsPct,
    cngRefills,
    petrolTankFraction,
    perAdultCost: totalCost / 4,
    perDayAvgCost: totalCost / tripDays.length,
    dayBreakdown,
    dayBreakdownTotalKm: dayBreakdown.reduce((s, r) => s + r.km, 0),
    dayBreakdownTotalCngKg: dayBreakdown.reduce((s, r) => s + r.cngKg, 0),
    dayBreakdownTotalPetrolL: dayBreakdown.reduce((s, r) => s + r.petrolL, 0),
    dayBreakdownTotalCost: dayBreakdown.reduce((s, r) => s + r.cost, 0),
    primaryFuelLabel,
    primaryFuelUnit,
    tankLabel: strategy.buildTankLabel(tankCap),
    isDualFuel,
  };
}

export function buildFuelBudgetSummaryText(
  calc: FuelCalcResults,
  totalKm: number,
  lang: Lang,
): string {
  const heading = tr(
    lang,
    `Kutch Yatra Fuel Budget — 6-Day Trip (${totalKm.toLocaleString('en-IN')} km)`,
    `કચ્છ યાત્રા ફ્યુઅલ બજેટ — ૬-દિવસનો પ્રવાસ (${totalKm.toLocaleString('en-IN')} કિમી)`,
    `कच्छ यात्रा ईंधन बजट — 6-दिवसीय यात्रा (${totalKm.toLocaleString('en-IN')} किमी)`,
  );
  const totals = tr(
    lang,
    `Estimated Total: ${formatINR(calc.totalCost)} (₹${calc.costPerKm.toFixed(2)}/km · ${formatINR(calc.perAdultCost)} per adult)`,
    `અંદાજિત કુલ ખર્ચ: ${formatINR(calc.totalCost)} (₹${calc.costPerKm.toFixed(2)}/કિમી · પ્રતિ વયસ્ક (4) ${formatINR(calc.perAdultCost)})`,
    `अनुमानित कुल खर्च: ${formatINR(calc.totalCost)} (₹${calc.costPerKm.toFixed(2)}/किमी · प्रति वयस्क ${formatINR(calc.perAdultCost)})`,
  );
  const days = calc.dayBreakdown
    .map((row) => `${t(row.dateShort, lang)}: ${row.km} km · ${formatINR(row.cost)}`)
    .join('\n');

  return `${heading}\n${totals}\n\n${days}`;
}
