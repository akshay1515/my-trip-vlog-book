import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TRIP_DAYS } from '../data/tripData';
import { DEFAULT_VEHICLE_PROFILE } from '../data/vehiclePresets';
import { getFuelStrategy } from '../domain/fleet/fuelStrategies';
import {
  buildFuelBudgetSummaryText,
  calculateTripFuelBreakdown,
  type DayFuelRow,
  type FuelCalcResults,
  type FuelCalcState,
} from '../domain/fleet/fuelCalculator';
import { readLocalJson, writeLocalJson } from '../infrastructure/storage/localJsonStorage';
import type { Lang, LocalizedText, VehicleProfile } from '../types/trip';

export type { DayFuelRow, FuelCalcResults, FuelCalcState } from '../domain/fleet/fuelCalculator';
export { formatINR } from '../domain/fleet/fuelCalculator';

export interface CityPricePreset {
  id: string;
  label: LocalizedText;
  cngPrice: number;
  petrolPrice: number;
}

const STORAGE_KEY = 'kutch_yatra_fuel_calc_v1';
export const DEFAULT_TRIP_KM = TRIP_DAYS.reduce((sum, d) => sum + d.totalKm, 0); // 1,490 km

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

function loadInitialFuelState(): FuelCalcState {
  const parsed = readLocalJson<Partial<FuelCalcState>>(STORAGE_KEY, {});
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
}

export function useFuelCalculator(vehicle: VehicleProfile = DEFAULT_VEHICLE_PROFILE) {
  const [state, setState] = useState<FuelCalcState>(loadInitialFuelState);
  const lastVehicleSigRef = useRef<string>(
    `${vehicle.id}:${vehicle.fuelType}:${vehicle.cngMileage}:${vehicle.liquidMileage}`,
  );

  // Sync mileage, fuel mix, and rate defaults whenever the active vehicle profile changes
  useEffect(() => {
    const sig = `${vehicle.id}:${vehicle.fuelType}:${vehicle.cngMileage}:${vehicle.liquidMileage}`;
    if (sig === lastVehicleSigRef.current) return;
    lastVehicleSigRef.current = sig;

    const strategy = getFuelStrategy(vehicle.fuelType);
    setState((prev) => ({
      ...prev,
      cngMileage: strategy.isDualFuel ? Math.max(10, vehicle.cngMileage) : prev.cngMileage,
      petrolMileage: Math.max(3, vehicle.liquidMileage),
      petrolPrice: strategy.resolveSyncPetrolPrice(prev.petrolPrice),
      cngSharePct: strategy.isDualFuel ? vehicle.defaultCngSharePct : 0,
    }));
  }, [vehicle]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEY, state);
  }, [state]);

  const updateField = useCallback(<K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => {
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const applyCityPreset = useCallback(
    (preset: CityPricePreset) => {
      const strategy = getFuelStrategy(vehicle.fuelType);
      setState((prev) => ({
        ...prev,
        cngPrice: preset.cngPrice,
        petrolPrice: strategy.adjustCityPetrolPrice(preset.petrolPrice),
      }));
    },
    [vehicle.fuelType],
  );

  const resetDefaults = useCallback(() => {
    const strategy = getFuelStrategy(vehicle.fuelType);
    setState({
      cngPrice: DEFAULT_FUEL_STATE.cngPrice,
      petrolPrice: strategy.defaultLiquidPrice,
      cngMileage: strategy.isDualFuel ? Math.max(10, vehicle.cngMileage) : 24,
      petrolMileage: Math.max(3, vehicle.liquidMileage),
      totalKm: DEFAULT_TRIP_KM,
      cngSharePct: strategy.isDualFuel ? vehicle.defaultCngSharePct : 0,
    });
  }, [vehicle]);

  const calc = useMemo<FuelCalcResults>(
    () => calculateTripFuelBreakdown(state, vehicle, TRIP_DAYS, DEFAULT_TRIP_KM),
    [state, vehicle],
  );

  const buildSummaryText = useCallback(
    (lang: Lang) => buildFuelBudgetSummaryText(calc, state.totalKm, lang),
    [calc, state.totalKm],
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
