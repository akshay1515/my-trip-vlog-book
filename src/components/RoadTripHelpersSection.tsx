import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Calculator, Coffee, Fuel, Repeat } from 'lucide-react';
import { useBreakTimer } from '../application/hooks/useBreakTimer';
import { TRIP_DAYS, UI_COPY, t, tr } from '../data/tripData';
import {
  computeDriverRotationStats,
  computeDrivingLegs,
} from '../domain/itinerary/driverStats';
import type { CityPricePreset, FuelCalcResults, FuelCalcState } from '../hooks/useFuelCalculator';
import type { InAppNavTarget } from '../types/navigation';
import type {
  CustomBreakCategory,
  CustomBreakPreset,
  CustomRoadTripActivity,
  DriverId,
  Lang,
  RoadTripActivityMode,
  VehicleProfile,
} from '../types/trip';
import { FuelCalculatorCard } from './FuelCalculatorCard';
import { BreakTimerAndGamesTab } from './helpers/BreakTimerAndGamesTab';
import { CngStationsTab } from './helpers/CngStationsTab';
import { DriverRotationTab } from './helpers/DriverRotationTab';

export type HelperTab = 'calculator' | 'cng' | 'drivers' | 'toddler';

interface RoadTripHelpersSectionProps {
  lang: Lang;
  activeVehicle: VehicleProfile;
  driverByStop: Record<string, DriverId>;
  onToggleDriver: (stopId: string) => void;
  onResetDrivers: () => void;
  fuelState: FuelCalcState;
  fuelCalc: FuelCalcResults;
  onUpdateFuelField: <K extends keyof FuelCalcState>(key: K, value: FuelCalcState[K]) => void;
  onApplyCityPreset: (preset: CityPricePreset) => void;
  onResetFuelDefaults: () => void;
  onBuildFuelSummaryText: (lang: Lang) => string;
  requestedTab?: { tab: HelperTab; nonce: number } | null;
  onNavigateInApp: (target: InAppNavTarget) => void;
  customBreaks: CustomBreakPreset[];
  onAddCustomBreak: (input: {
    label: string;
    minutes: number;
    category: CustomBreakCategory;
  }) => CustomBreakPreset;
  onRemoveCustomBreak: (id: string) => void;
  customActivities: CustomRoadTripActivity[];
  onAddCustomActivity: (input: {
    mode: RoadTripActivityMode;
    title: string;
    durationMinutes: number;
    description: string;
    bestForDay: string;
  }) => CustomRoadTripActivity;
  onRemoveCustomActivity: (id: string) => void;
}

export function RoadTripHelpersSection({
  lang,
  activeVehicle,
  driverByStop,
  onToggleDriver,
  onResetDrivers,
  fuelState,
  fuelCalc,
  onUpdateFuelField,
  onApplyCityPreset,
  onResetFuelDefaults,
  onBuildFuelSummaryText,
  requestedTab,
  onNavigateInApp,
  customBreaks,
  onAddCustomBreak,
  onRemoveCustomBreak,
  customActivities,
  onAddCustomActivity,
  onRemoveCustomActivity,
}: RoadTripHelpersSectionProps) {
  const [activeTab, setActiveTab] = useState<HelperTab>('calculator');
  const breakTimer = useBreakTimer(45);

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab.tab);
    }
  }, [requestedTab]);

  const drivingLegs = useMemo(
    () => computeDrivingLegs(TRIP_DAYS, driverByStop),
    [driverByStop],
  );
  const driverStats = useMemo(
    () => computeDriverRotationStats(TRIP_DAYS, drivingLegs),
    [drivingLegs],
  );

  return (
    <section
      id="helpers"
      className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] transition-colors"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-6">
          <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
            {tr(lang, '08. Road-Trip Command', '૦૮. રોડ-ટ્રિપ સુવિધાઓ', '08. रोड-ट्रिप कमांड')}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
            {t(UI_COPY.helpers.heading, lang)}
          </h2>
          <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
            {t(UI_COPY.helpers.subheading, lang)}
          </p>
        </div>

        {/* Clean 4-Tab Segmented Switcher */}
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl border border-[#E4DBCB] dark:border-[#302A24] mb-6">
          {(
            [
              {
                id: 'calculator',
                icon: Calculator,
                label: { en: 'Fuel Cost & Mileage', gu: 'ફ્યુઅલ ખર્ચ અને માઇલેજ', hi: 'ईंधन खर्च और माइलेज' },
              },
              { id: 'cng', icon: Fuel, label: UI_COPY.helpers.tabs.cng },
              { id: 'drivers', icon: Repeat, label: UI_COPY.helpers.tabs.drivers },
              { id: 'toddler', icon: Coffee, label: UI_COPY.helpers.tabs.toddler },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(tab.label, lang)}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'calculator' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <FuelCalculatorCard
              lang={lang}
              vehicle={activeVehicle}
              state={fuelState}
              calc={fuelCalc}
              onUpdateField={onUpdateFuelField}
              onApplyCityPreset={onApplyCityPreset}
              onResetDefaults={onResetFuelDefaults}
              onBuildSummaryText={onBuildFuelSummaryText}
            />
          </motion.div>
        )}

        {activeTab === 'cng' && (
          <CngStationsTab lang={lang} onNavigateInApp={onNavigateInApp} />
        )}

        {activeTab === 'drivers' && (
          <DriverRotationTab
            lang={lang}
            drivingLegs={drivingLegs}
            driverStats={driverStats}
            onToggleDriver={onToggleDriver}
            onResetDrivers={onResetDrivers}
          />
        )}

        {activeTab === 'toddler' && (
          <BreakTimerAndGamesTab
            lang={lang}
            timer={breakTimer}
            customBreaks={customBreaks}
            onAddCustomBreak={onAddCustomBreak}
            onRemoveCustomBreak={onRemoveCustomBreak}
            customActivities={customActivities}
            onAddCustomActivity={onAddCustomActivity}
            onRemoveCustomActivity={onRemoveCustomActivity}
          />
        )}
      </div>
    </section>
  );
}
