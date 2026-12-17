import {
  Compass,
  Crosshair,
  Footprints,
  Layers,
  LocateFixed,
  Navigation,
  Route,
} from 'lucide-react';
import { tr } from '../../data/tripData';
import type { FreeTravelMode } from '../../services/freeNavigationService';
import type { InAppNavMode } from '../../types/navigation';
import type { Lang, TripDay } from '../../types/trip';
import type { FreeMapLayerStyle } from './navigatorLeafletHelpers';

interface NavigatorToolbarProps {
  lang: Lang;
  navMode: InAppNavMode;
  travelMode: FreeTravelMode;
  mapLayerStyle: FreeMapLayerStyle;
  isTrackingGps: boolean;
  followCar: boolean;
  currentDayObj: TripDay;
  onChangeNavMode: (mode: InAppNavMode) => void;
  onChangeTravelMode: (mode: FreeTravelMode) => void;
  onChangeMapLayerStyle: (style: FreeMapLayerStyle) => void;
  onToggleGpsTracking: () => void;
  onToggleFollowCar: () => void;
}

export function NavigatorToolbar({
  lang,
  navMode,
  travelMode,
  mapLayerStyle,
  isTrackingGps,
  followCar,
  currentDayObj,
  onChangeNavMode,
  onChangeTravelMode,
  onChangeMapLayerStyle,
  onToggleGpsTracking,
  onToggleFollowCar,
}: NavigatorToolbarProps) {
  return (
    <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeNavMode('day')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            navMode === 'day'
              ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
              : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] border border-[#E4DBCB] dark:border-[#302A24] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
          }`}
        >
          <Route className="w-3.5 h-3.5" />
          <span>
            {tr(
              lang,
              `Day ${currentDayObj.dayNumber} Circuit (${currentDayObj.stops.length} stops)`,
              `દિવસ ${currentDayObj.dayNumber} પૂરો રૂટ (${currentDayObj.stops.length} સ્થળ)`,
              `दिन ${currentDayObj.dayNumber} पूरा रूट (${currentDayObj.stops.length} पड़ाव)`,
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChangeNavMode('point')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            navMode === 'point'
              ? 'bg-[#C4452B] text-[#FAF8F4]'
              : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] border border-[#E4DBCB] dark:border-[#302A24] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>{tr(lang, 'Turn-by-Turn GPS', 'ટર્ન-બાય-ટર્ન GPS', 'टर्न-बाय-टर्न GPS')}</span>
        </button>

        {navMode === 'point' && (
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
            <button
              type="button"
              onClick={() => onChangeTravelMode('DRIVING')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                travelMode === 'DRIVING'
                  ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#9BC0EE] shadow-2xs'
                  : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
              }`}
            >
              <Compass className="w-3 h-3" />
              <span>{tr(lang, 'Drive', 'કાર', 'ड्राइव')}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTravelMode('WALKING')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                travelMode === 'WALKING'
                  ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#9BC0EE] shadow-2xs'
                  : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
              }`}
            >
              <Footprints className="w-3 h-3" />
              <span>{tr(lang, 'Walk', 'ચાલવું', 'पैदल')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Right Controls: Free Layer Switcher + Live GPS */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
          <Layers className="w-3.5 h-3.5 text-[#665E54] dark:text-[#A89E90] ml-2 mr-1" />
          {(
            [
              ['street', tr(lang, 'Street', 'મેપ', 'मैप')],
              ['satellite', tr(lang, 'Satellite', 'સેટેલાઇટ', 'सैटेलाइट')],
              ['terrain', tr(lang, 'Terrain', 'ટેરેન', 'टेरेन')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeMapLayerStyle(key)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                mapLayerStyle === key
                  ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#9BC0EE] shadow-2xs'
                  : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleGpsTracking}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isTrackingGps
              ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#2E634D] dark:border-[#29493B] text-[#2E634D] dark:text-[#8CD4B5]'
              : 'bg-white dark:bg-[#231F1B] border-[#D8CDB9] dark:border-[#3A332B] text-[#1D3557] dark:text-[#9BC0EE] hover:bg-[#FAF8F4] dark:hover:bg-[#2C2722]'
          }`}
        >
          <LocateFixed className={`w-3.5 h-3.5 ${isTrackingGps ? 'animate-pulse' : ''}`} />
          <span>
            {isTrackingGps
              ? tr(lang, 'Live GPS On', 'લાઇવ GPS ચાલુ', 'लाइव GPS चालू')
              : tr(lang, 'Start Live GPS', 'લાઇવ GPS ચાલુ કરો', 'लाइव GPS शुरू करें')}
          </span>
        </button>

        {isTrackingGps && (
          <button
            type="button"
            onClick={onToggleFollowCar}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              followCar
                ? 'bg-[#1D3557] dark:bg-[#2A4D7D] border-[#1D3557] dark:border-[#2A4D7D] text-[#FAF8F4]'
                : 'bg-white dark:bg-[#231F1B] border-[#D8CDB9] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B]'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            <span>{tr(lang, 'Follow Car', 'કાર ફોલો', 'कार फ़ॉलो')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
