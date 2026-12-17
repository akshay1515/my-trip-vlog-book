import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TRIP_DAYS, t, tr } from '../data/tripData';
import { DEFAULT_VEHICLE_PROFILE } from '../data/vehiclePresets';
import type { Lang, LocalizedText, VehicleProfile } from '../types/trip';

export interface FuelCalcState {
  cngPrice: number;
  petrolPrice: number; // Also used as Diesel price (₹/L) or EV charging rate (₹/kWh) when switched
  cngMileage: number;
  petrolMileage: number; // Also used as Diesel km/L or EV km/kWh when switched
  totalKm: number;
  cngSharePct: number;
}

export interface CityPricePreset {
  id: string;
  label: LocalizedText;
  cngPrice: number;
  petrolPrice: number;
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

const STORAGE_KEY = 'kutch_yatra_fuel_calc_v1';
export const DEFAULT_TRIP_KM = TRIP_DAYS.reduce((sum, d) => sum + d.totalKm, 0); // 1,475 km

export const CITY_PRICE_PRESETS: CityPricePreset[] = [
  {
    id: 'ahmedabad',
    label: { en: 'Ahmedabad', gu: 'અમદાવાદ', hi: 'अहमदाबाद' },
    cngPrice: 82.5,
    petrolPrice: 94.6,
  },
  {
    id: 'bhuj',
    label: { en: 'Bhuj / Kutch', gu: 'ભુજ / કચ્છ', hi: 'भुज / कच्छ' },
    cngPrice: 84.5,
    petrolPrice: 95.8,
  },
  {
    id: 'highway',
    label: { en: 'Gujarat Highway Avg', gu: 'ગુજરાત હાઇવે સરેરાશ', hi: 'गुजरात हाईवे औसत' },
    cngPrice: 83.5,
    petrolPrice: 95.2,
  },
];

export const DEFAULT_FUEL_STATE: FuelCalcState = {
  cngPrice: 82.5,
  petrolPrice: 94.6,
  cngMileage: 24.0,
  petrolMileage: 17.5,
  totalKm: DEFAULT_TRIP_KM,
  cngSharePct: 75,
};

const DAY_CNG_PROFILE: Record<number, { baseCngRatio: number; modeLabel: LocalizedText }> = {
  1: { baseCngRatio: 0.95, modeLabel: { en: 'Highway CNG (Halvad & Bhachau)', gu: 'હાઇવે CNG (હળવદ અને ભચાઉ)', hi: 'हाईवे CNG (हलवद और भचाऊ)' } },
  2: { baseCngRatio: 0.72, modeLabel: { en: 'CNG + West Kutch Petrol', gu: 'CNG + પશ્ચિમ કચ્છ પેટ્રોલ', hi: 'CNG + पश्चिम कच्छ पेट्रोल' } },
  3: { baseCngRatio: 0.95, modeLabel: { en: 'Bhuj–Mandvi CNG', gu: 'ભુજ–માંડવી CNG', hi: 'भुज–मांडवी CNG' } },
  4: { baseCngRatio: 0.45, modeLabel: { en: 'Bhuj CNG + White Rann Petrol', gu: 'ભુજ CNG + સફેદ રણ પેટ્રોલ', hi: 'भुज CNG + सफ़ेद रण पेट्रोल' } },
  5: { baseCngRatio: 0.35, modeLabel: { en: 'Desert Petrol → Radhanpur CNG', gu: 'રણ પેટ્રોલ → રાધનપુર CNG', hi: 'रेगिस्तान पेट्रोल → राधनपुर CNG' } },
  6: { baseCngRatio: 0.95, modeLabel: { en: 'Return Highway CNG', gu: 'પરત હાઇવે CNG', hi: 'वापसी हाईवे CNG' } },
};

function defaultLiquidPriceForFuel(fuelType: VehicleProfile['fuelType']): number {
  if (fuelType === 'diesel') return 90.3;
  if (fuelType === 'ev') return 18.0; // ₹/kWh fast DC charger average
  return 94.6;
}

function loadInitialFuelState(): FuelCalcState {
  if (typeof window === 'undefined') return DEFAULT_FUEL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FUEL_STATE;
    const parsed = JSON.parse(raw) as Partial<FuelCalcState>;
    return {
      cngPrice:
        typeof parsed.cngPrice === 'number' && parsed.cngPrice > 0
          ? parsed.cngPrice
          : DEFAULT_FUEL_STATE.cngPrice,
      petrolPrice:
        typeof parsed.petrolPrice === 'number' && parsed.petrolPrice > 0
          ? parsed.petrolPrice
          : DEFAULT_FUEL_STATE.petrolPrice,
      cngMileage:
        typeof parsed.cngMileage === 'number' && parsed.cngMileage >= 10
          ? parsed.cngMileage
          : DEFAULT_FUEL_STATE.cngMileage,
      petrolMileage:
        typeof parsed.petrolMileage === 'number' && parsed.petrolMileage >= 3
          ? parsed.petrolMileage
          : DEFAULT_FUEL_STATE.petrolMileage,
      totalKm:
        typeof parsed.totalKm === 'number' && parsed.totalKm >= 10
          ? parsed.totalKm
          : DEFAULT_FUEL_STATE.totalKm,
      cngSharePct:
        typeof parsed.cngSharePct === 'number' && parsed.cngSharePct >= 0 && parsed.cngSharePct <= 100
          ? parsed.cngSharePct
          : DEFAULT_FUEL_STATE.cngSharePct,
    };
  } catch {
    return DEFAULT_FUEL_STATE;
  }
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function useFuelCalculator(vehicle: VehicleProfile = DEFAULT_VEHICLE_PROFILE) {
  const [state, setState] = useState<FuelCalcState>(loadInitialFuelState);
  const lastVehicleSigRef = useRef<string>(
    `${vehicle.id}:${vehicle.fuelType}:${vehicle.cngMileage}:${vehicle.liquidMileage}`,
  );

  // Sync mileage, fuel mix, and rate defaults whenever the user selects or customizes a different vehicle
  useEffect(() => {
    const sig = `${vehicle.id}:${vehicle.fuelType}:${vehicle.cngMileage}:${vehicle.liquidMileage}`;
    if (sig === lastVehicleSigRef.current) return;
    lastVehicleSigRef.current = sig;

    setState((prev) => ({
      ...prev,
      cngMileage: vehicle.fuelType === 'cng_petrol' ? Math.max(10, vehicle.cngMileage) : prev.cngMileage,
      petrolMileage: Math.max(3, vehicle.liquidMileage),
      petrolPrice:
        vehicle.fuelType === 'ev'
          ? prev.petrolPrice > 40
            ? defaultLiquidPriceForFuel('ev')
            : prev.petrolPrice
          : prev.petrolPrice < 40
            ? defaultLiquidPriceForFuel(vehicle.fuelType)
            : vehicle.fuelType === 'diesel' && Math.abs(prev.petrolPrice - 94.6) < 0.2
              ? 90.3
              : prev.petrolPrice,
      cngSharePct: vehicle.fuelType === 'cng_petrol' ? vehicle.defaultCngSharePct : 0,
    }));
  }, [vehicle]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const updateField = useCallback(<K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => {
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const applyCityPreset = useCallback(
    (preset: CityPricePreset) => {
      setState((prev) => ({
        ...prev,
        cngPrice: preset.cngPrice,
        petrolPrice:
          vehicle.fuelType === 'diesel'
            ? Number((preset.petrolPrice - 4.3).toFixed(1))
            : vehicle.fuelType === 'ev'
              ? 18
              : preset.petrolPrice,
      }));
    },
    [vehicle.fuelType],
  );

  const resetDefaults = useCallback(() => {
    setState({
      cngPrice: DEFAULT_FUEL_STATE.cngPrice,
      petrolPrice: defaultLiquidPriceForFuel(vehicle.fuelType),
      cngMileage: vehicle.fuelType === 'cng_petrol' ? Math.max(10, vehicle.cngMileage) : 24,
      petrolMileage: Math.max(3, vehicle.liquidMileage),
      totalKm: DEFAULT_TRIP_KM,
      cngSharePct: vehicle.fuelType === 'cng_petrol' ? vehicle.defaultCngSharePct : 0,
    });
  }, [vehicle]);

  const calc = useMemo<FuelCalcResults>(() => {
    const isDualFuel = vehicle.fuelType === 'cng_petrol';
    const usableCngKg = Math.max(1, vehicle.usableCngKg || 8.5);
    const tankCap = Math.max(5, vehicle.tankCapacity || 37);

    const safeCngPrice = Math.max(0, state.cngPrice || 0);
    const safePetrolPrice = Math.max(0, state.petrolPrice || 0);
    const safeCngMileage = Math.max(1, state.cngMileage || 1);
    const safePetrolMileage = Math.max(1, state.petrolMileage || 1);
    const safeKm = Math.max(0, state.totalKm || 0);
    const cngRatio = isDualFuel ? Math.min(100, Math.max(0, state.cngSharePct)) / 100 : 0;

    const cngKm = safeKm * cngRatio;
    const petrolKm = safeKm - cngKm;

    const cngKg = cngKm / safeCngMileage;
    const petrolLiters = petrolKm / safePetrolMileage;

    const cngCost = cngKg * safeCngPrice;
    const petrolCost = petrolLiters * safePetrolPrice;
    const totalCost = cngCost + petrolCost;

    const costPerKm = safeKm > 0 ? totalCost / safeKm : 0;
    const cngCostPerKm = safeCngPrice / safeCngMileage;
    const petrolCostPerKm = safePetrolPrice / safePetrolMileage;

    const fullPetrolCost =
      vehicle.fuelType === 'ev'
        ? (safeKm / 17.5) * 94.6
        : (safeKm / safePetrolMileage) * safePetrolPrice;
    const savingsVsPetrol = Math.max(0, fullPetrolCost - totalCost);
    const savingsPct = fullPetrolCost > 0 ? Math.round((savingsVsPetrol / fullPetrolCost) * 100) : 0;

    const cngRefills = cngKg > 0 ? Math.ceil(cngKg / usableCngKg) : 0;
    const petrolTankFraction = petrolLiters / tankCap;

    const rawScaledKms = TRIP_DAYS.map((day) =>
      DEFAULT_TRIP_KM > 0 ? (day.totalKm / DEFAULT_TRIP_KM) * safeKm : safeKm / TRIP_DAYS.length,
    );
    const roundedKms = rawScaledKms.map((v) => Math.round(v));
    const kmDiff = Math.round(safeKm) - roundedKms.reduce((a, b) => a + b, 0);
    if (roundedKms.length > 0) {
      roundedKms[0] = Math.max(0, roundedKms[0] + kmDiff);
    }

    const baseRatios = TRIP_DAYS.map((d) => DAY_CNG_PROFILE[d.dayNumber]?.baseCngRatio ?? 0.75);
    const rawDayRatios = TRIP_DAYS.map((_, idx) => {
      if (!isDualFuel || cngRatio <= 0) return 0;
      if (cngRatio >= 1) return 1;
      const baseWeightedAvg =
        DEFAULT_TRIP_KM > 0
          ? TRIP_DAYS.reduce((sum, d, i) => sum + d.totalKm * baseRatios[i], 0) / DEFAULT_TRIP_KM
          : 0.75;
      const shift = cngRatio - baseWeightedAvg;
      return Math.min(0.98, Math.max(0.05, baseRatios[idx] + shift));
    });

    const rawTotalCngKm = roundedKms.reduce((sum, km, idx) => sum + km * rawDayRatios[idx], 0);
    const primaryFuelLabel: LocalizedText =
      vehicle.fuelType === 'diesel'
        ? { en: 'Diesel', gu: 'ડીઝલ', hi: 'डीज़ल' }
        : vehicle.fuelType === 'ev'
          ? { en: 'EV Charge', gu: 'EV ચાર્જ', hi: 'EV चार्ज' }
          : { en: 'Petrol', gu: 'પેટ્રોલ', hi: 'पेट्रोल' };

    const primaryFuelUnit = vehicle.fuelType === 'ev' ? 'kWh' : 'L';
    const tankLabel =
      vehicle.fuelType === 'ev' ? `${tankCap} kWh battery` : `${tankCap}L tank`;

    const dayBreakdown: DayFuelRow[] = TRIP_DAYS.map((day, idx) => {
      const km = roundedKms[idx];
      let dCngKm = km * rawDayRatios[idx];
      if (isDualFuel && cngRatio > 0 && cngRatio < 1 && rawTotalCngKm > 0) {
        dCngKm = Math.min(km, Math.max(0, (dCngKm / rawTotalCngKm) * cngKm));
      } else {
        dCngKm = km * cngRatio;
      }
      const dPetrolKm = Math.max(0, km - dCngKm);
      const dCngKg = dCngKm / safeCngMileage;
      const dPetrolL = dPetrolKm / safePetrolMileage;
      const dCost = dCngKg * safeCngPrice + dPetrolL * safePetrolPrice;
      const dCngPct = km > 0 ? Math.round((dCngKm / km) * 100) : Math.round(cngRatio * 100);

      const modeLabel: LocalizedText = isDualFuel
        ? DAY_CNG_PROFILE[day.dayNumber]?.modeLabel ?? { en: 'Dual Fuel', gu: 'ડ્યુઅલ ફ્યુઅલ', hi: 'डुअल फ़्यूल' }
        : vehicle.fuelType === 'ev'
          ? { en: 'EV Highway + Stay Charge', gu: 'EV હાઇવે + હોટેલ ચાર્જ', hi: 'EV हाईवे + होटल चार्ज' }
          : {
              en: `${primaryFuelLabel.en} Highway Run`,
              gu: `${primaryFuelLabel.gu} હાઇવે પ્રવાસ`,
              hi: `${primaryFuelLabel.hi ?? primaryFuelLabel.en} हाईवे यात्रा`,
            };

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
      perDayAvgCost: totalCost / TRIP_DAYS.length,
      dayBreakdown,
      dayBreakdownTotalKm: dayBreakdown.reduce((s, r) => s + r.km, 0),
      dayBreakdownTotalCngKg: dayBreakdown.reduce((s, r) => s + r.cngKg, 0),
      dayBreakdownTotalPetrolL: dayBreakdown.reduce((s, r) => s + r.petrolL, 0),
      dayBreakdownTotalCost: dayBreakdown.reduce((s, r) => s + r.cost, 0),
      primaryFuelLabel,
      primaryFuelUnit,
      tankLabel,
      isDualFuel,
    };
  }, [state, vehicle]);

  const buildSummaryText = useCallback(
    (lang: Lang) => {
      const heading = tr(
        lang,
        `Kutch Yatra Fuel Budget — 6-Day Trip (${state.totalKm.toLocaleString('en-IN')} km)`,
        `કચ્છ યાત્રા ફ્યુઅલ બજેટ — ૬-દિવસનો પ્રવાસ (${state.totalKm.toLocaleString('en-IN')} કિમી)`,
        `कच्छ यात्रा ईंधन बजट — 6-दिवसीय यात्रा (${state.totalKm.toLocaleString('en-IN')} किमी)`,
      );
      const totals = tr(
        lang,
        `Estimated Total: ${formatINR(calc.totalCost)} (₹${calc.costPerKm.toFixed(2)}/km · ${formatINR(calc.perAdultCost)} per adult)`,
        `અંદાજિત કુલ ખર્ચ: ${formatINR(calc.totalCost)} (₹${calc.costPerKm.toFixed(2)}/કિમી · પ્રતિ વ્યક્તિ ${formatINR(calc.perAdultCost)})`,
        `अनुमानित कुल खर्च: ${formatINR(calc.totalCost)} (₹${calc.costPerKm.toFixed(2)}/किमी · प्रति वयस्क ${formatINR(calc.perAdultCost)})`,
      );
      const days = calc.dayBreakdown
        .map((row) => `${t(row.dateShort, lang)}: ${row.km} km · ${formatINR(row.cost)}`)
        .join('\n');

      return `${heading}\n${totals}\n\n${days}`;
    },
    [calc, state, vehicle.name],
  );

  return {
    state,
    calc,
    updateField,
    applyCityPreset,
    resetDefaults,
    buildSummaryText,
  };
}
