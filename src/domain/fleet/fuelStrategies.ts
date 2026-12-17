import type { LocalizedText, VehicleFuelType } from '../../types/trip';

export interface FuelStrategy {
  readonly isDualFuel: boolean;
  readonly defaultLiquidPrice: number;
  readonly primaryFuelLabel: LocalizedText;
  readonly primaryFuelUnit: string;
  readonly buildTankLabel: (tankCap: number) => string;
  readonly adjustCityPetrolPrice: (petrolBasePrice: number) => number;
  readonly resolveSyncPetrolPrice: (currentPrice: number) => number;
  readonly computeFullPetrolComparison: (
    safeKm: number,
    safeLiquidMileage: number,
    safeLiquidPrice: number,
  ) => number;
  readonly buildNonDualModeLabel: (primaryLabel: LocalizedText) => LocalizedText;
}

const DEFAULT_PETROL_BENCHMARK_KM_L = 17.5;
const DEFAULT_PETROL_BENCHMARK_PRICE = 94.6;

/** Open/Closed strategy table keyed by VehicleFuelType. */
export const FUEL_STRATEGIES: Record<VehicleFuelType, FuelStrategy> = {
  cng_petrol: {
    isDualFuel: true,
    defaultLiquidPrice: 94.6,
    primaryFuelLabel: { en: 'Petrol', gu: 'પેટ્રોલ', hi: 'पेट्रोल' },
    primaryFuelUnit: 'L',
    buildTankLabel: (cap) => `${cap}L tank`,
    adjustCityPetrolPrice: (base) => base,
    resolveSyncPetrolPrice: (cur) => (cur < 40 ? 94.6 : cur),
    computeFullPetrolComparison: (km, mileage, price) => (km / mileage) * price,
    buildNonDualModeLabel: (label) => ({
      en: `${label.en} Highway Run`,
      gu: `${label.gu} હાઇવે પ્રવાસ`,
      hi: `${label.hi ?? label.en} हाईवे यात्रा`,
    }),
  },
  petrol: {
    isDualFuel: false,
    defaultLiquidPrice: 94.6,
    primaryFuelLabel: { en: 'Petrol', gu: 'પેટ્રોલ', hi: 'पेट्रोल' },
    primaryFuelUnit: 'L',
    buildTankLabel: (cap) => `${cap}L tank`,
    adjustCityPetrolPrice: (base) => base,
    resolveSyncPetrolPrice: (cur) => (cur < 40 ? 94.6 : cur),
    computeFullPetrolComparison: (km, mileage, price) => (km / mileage) * price,
    buildNonDualModeLabel: (label) => ({
      en: `${label.en} Highway Run`,
      gu: `${label.gu} હાઇવે પ્રવાસ`,
      hi: `${label.hi ?? label.en} हाईवे यात्रा`,
    }),
  },
  diesel: {
    isDualFuel: false,
    defaultLiquidPrice: 90.3,
    primaryFuelLabel: { en: 'Diesel', gu: 'ડીઝલ', hi: 'डीज़ल' },
    primaryFuelUnit: 'L',
    buildTankLabel: (cap) => `${cap}L tank`,
    adjustCityPetrolPrice: (base) => Number((base - 4.3).toFixed(1)),
    resolveSyncPetrolPrice: (cur) => (cur < 40 || Math.abs(cur - 94.6) < 0.2 ? 90.3 : cur),
    computeFullPetrolComparison: (km, mileage, price) => (km / mileage) * price,
    buildNonDualModeLabel: (label) => ({
      en: `${label.en} Highway Run`,
      gu: `${label.gu} હાઇવે પ્રવાસ`,
      hi: `${label.hi ?? label.en} हाईवे यात्रा`,
    }),
  },
  ev: {
    isDualFuel: false,
    defaultLiquidPrice: 18.0,
    primaryFuelLabel: { en: 'EV Charge', gu: 'EV ચાર્જ', hi: 'EV चार्ज' },
    primaryFuelUnit: 'kWh',
    buildTankLabel: (cap) => `${cap} kWh battery`,
    adjustCityPetrolPrice: () => 18,
    resolveSyncPetrolPrice: (cur) => (cur > 40 ? 18.0 : cur),
    computeFullPetrolComparison: (km) =>
      (km / DEFAULT_PETROL_BENCHMARK_KM_L) * DEFAULT_PETROL_BENCHMARK_PRICE,
    buildNonDualModeLabel: () => ({
      en: 'EV Highway + Stay Charge',
      gu: 'EV હાઇવે + હોટેલ ચાર્જ',
      hi: 'EV हाईवे + होटल चार्ज',
    }),
  },
};

export function getFuelStrategy(fuelType: VehicleFuelType): FuelStrategy {
  return FUEL_STRATEGIES[fuelType] ?? FUEL_STRATEGIES.petrol;
}
