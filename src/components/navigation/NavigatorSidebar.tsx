import { CheckCircle2, Circle, Loader2, Navigation } from 'lucide-react';
import type { LatLngPoint } from '../../data/kutchCoordinates';
import { t, tr } from '../../data/tripData';
import {
  formatDistanceMeters,
  type FreeNearbyPlace,
  type FreeRouteResult,
} from '../../services/freeNavigationService';
import type { InAppNavMode } from '../../types/navigation';
import type { CrossedStopRecord, Lang, TripDay, TripStop } from '../../types/trip';
import { renderManeuverIcon, type ResolvedDayStop } from './navigatorLeafletHelpers';

interface NavigatorSidebarProps {
  lang: Lang;
  navMode: InAppNavMode;
  currentDayObj: TripDay;
  dayStopsResolved: ResolvedDayStop[];
  crossedStops: Record<string, CrossedStopRecord>;
  selectedDayStopId: string | null;
  activeDestStopId: string | undefined;
  routeResult: FreeRouteResult | null;
  isRouting: boolean;
  activeStepIdx: number;
  nearbyPlaces: FreeNearbyPlace[];
  nearbyLoading: boolean;
  nearbyError: string | null;
  selectedNearbyPlace: FreeNearbyPlace | null;
  onClearNearby: () => void;
  onSelectNearbyPlace: (place: FreeNearbyPlace) => void;
  onRouteToNearbyPlace: (place: FreeNearbyPlace) => void;
  onToggleStopCrossed: (stopId: string) => void;
  onFocusDayStop: (stopId: string, location?: LatLngPoint) => void;
  onRouteToDayStop: (stop: TripStop, location?: LatLngPoint) => void;
  onJumpToStopCard?: (dayNumber: number, stopId: string) => void;
  onSelectStep: (idx: number) => void;
}

export function NavigatorSidebar({
  lang,
  navMode,
  currentDayObj,
  dayStopsResolved,
  crossedStops,
  selectedDayStopId,
  activeDestStopId,
  routeResult,
  isRouting,
  activeStepIdx,
  nearbyPlaces,
  nearbyLoading,
  nearbyError,
  selectedNearbyPlace,
  onClearNearby,
  onSelectNearbyPlace,
  onRouteToNearbyPlace,
  onToggleStopCrossed,
  onFocusDayStop,
  onRouteToDayStop,
  onJumpToStopCard,
  onSelectStep,
}: NavigatorSidebarProps) {
  return (
    <div className="lg:col-span-4 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 flex flex-col max-h-[540px]">
      {nearbyPlaces.length > 0 || nearbyLoading || nearbyError ? (
        <div className="flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EFE8DA] dark:border-[#2C2620]">
            <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(lang, 'Nearby on OpenStreetMap', 'નજીકના સ્થળો', 'नज़दीकी स्थान')}
              {nearbyPlaces.length > 0 ? ` (${nearbyPlaces.length})` : ''}
            </h4>
            <button
              type="button"
              onClick={onClearNearby}
              className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] hover:underline cursor-pointer"
            >
              {tr(lang, 'Back to Route', 'પાછા જાઓ', 'वापस जाएँ')}
            </button>
          </div>

          {nearbyError ? (
            <div className="py-6 text-xs text-[#665E54] dark:text-[#A89E90] text-center">{nearbyError}</div>
          ) : nearbyLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{tr(lang, 'Searching nearby...', 'શોધી રહ્યું છે...', 'खोज रहे हैं...')}</span>
            </div>
          ) : (
            <div className="mt-2.5 space-y-2 overflow-y-auto pr-1 flex-1">
              {nearbyPlaces.map((place, idx) => (
                <div
                  key={place.id}
                  onClick={() => onSelectNearbyPlace(place)}
                  className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    selectedNearbyPlace?.id === place.id
                      ? 'border-[#C4452B] dark:border-[#F07C62] bg-[#FDF6F3] dark:bg-[#2E1814]'
                      : 'border-[#EFE8DA] dark:border-[#2C2620] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                        {idx + 1}. {place.name}
                      </div>
                      <div className="text-[11px] text-[#665E54] dark:text-[#A89E90] truncate mt-0.5">
                        {place.address}
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] font-semibold text-[#2E634D] dark:text-[#6EC29E] shrink-0">
                      {formatDistanceMeters(place.distanceMeters)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {place.extraTag ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#F2ECE1] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B]">
                        {place.extraTag}
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRouteToNearbyPlace(place);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-[11px] font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{tr(lang, 'Route Here', 'અહીં જાઓ', 'यहाँ जाएँ')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : navMode === 'day' ? (
        <div className="flex flex-col h-full min-h-0">
          <div className="pb-2.5 border-b border-[#EFE8DA] dark:border-[#2C2620]">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {t(currentDayObj.dateShort, lang)} ·{' '}
                {tr(lang, 'Circuit Stops', 'દિવસના સ્થળો', 'दिन के पड़ाव')}
              </h4>
              {routeResult && (
                <span className="font-mono-num text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                  {routeResult.distanceText} · {routeResult.durationText}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#665E54] dark:text-[#A89E90] mt-0.5">
              {t(currentDayObj.title, lang)}
            </p>
          </div>

          <div className="mt-2.5 space-y-1.5 overflow-y-auto pr-1 flex-1">
            {currentDayObj.stops.map((stop, idx) => {
              const isCrossed = Boolean(crossedStops[stop.id]);
              const isFocused = selectedDayStopId === stop.id;
              const resolvedItem = dayStopsResolved.find((r) => r.stop.id === stop.id);
              const leg = routeResult?.legs[idx];
              return (
                <div
                  key={stop.id}
                  className={`p-2.5 rounded-xl border transition-colors ${
                    isFocused
                      ? 'border-[#C4452B] dark:border-[#F07C62] bg-[#FDF6F3] dark:bg-[#2E1814]'
                      : 'border-[#EFE8DA] dark:border-[#2C2620] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleStopCrossed(stop.id)}
                      className="mt-0.5 shrink-0 cursor-pointer"
                      aria-label={tr(lang, 'Toggle crossed', 'પૂર્ણ બદલો', 'स्थिति बदलें')}
                    >
                      {isCrossed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#BDB3A1] dark:text-[#6F665B] hover:text-[#2E634D] dark:hover:text-[#6EC29E]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onFocusDayStop(stop.id, resolvedItem?.location)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div
                        className={`text-xs font-semibold truncate ${
                          isCrossed ? 'text-[#2E634D] dark:text-[#6EC29E]' : 'text-[#1D1A17] dark:text-[#F4EFE6]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                      </div>
                      <div className="text-[11px] text-[#665E54] dark:text-[#A89E90] font-mono-num mt-0.5 truncate">
                        {stop.time} · {t(stop.durationLabel, lang)}
                        {leg ? ` → ${leg.distanceText} (${leg.durationText})` : ''}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRouteToDayStop(stop, resolvedItem?.location)}
                      title={tr(lang, 'Turn-by-turn here', 'અહીં નેવિગેટ કરો', 'यहाँ नेविगेट करें')}
                      className="p-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] hover:bg-[#162944] dark:hover:bg-[#345C92] shrink-0 cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full min-h-0">
          <div className="pb-2.5 border-b border-[#EFE8DA] dark:border-[#2C2620]">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-base font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
                {tr(lang, 'Turn-by-Turn Steps', 'ટર્ન-બાય-ટર્ન દિશાઓ', 'टर्न-बाय-टर्न निर्देश')}
              </h4>
              {routeResult && (
                <span className="font-mono-num text-xs font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                  {routeResult.distanceText} · {routeResult.durationText}
                </span>
              )}
            </div>
            {activeDestStopId && (
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onToggleStopCrossed(activeDestStopId)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                    crossedStops[activeDestStopId]
                      ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#2E634D] dark:border-[#29493B] text-[#2E634D] dark:text-[#8CD4B5]'
                      : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#D8CDB9] dark:border-[#3A332B] text-[#1D1A17] dark:text-[#F4EFE6]'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {crossedStops[activeDestStopId]
                      ? tr(lang, 'Stop Crossed', 'સ્થળ પૂર્ણ', 'पड़ाव पूर्ण')
                      : tr(lang, 'Mark Stop Crossed', 'સ્થળ પૂર્ણ માર્ક કરો', 'पड़ाव पूर्ण चिह्नित करें')}
                  </span>
                </button>
                {onJumpToStopCard && (
                  <button
                    type="button"
                    onClick={() => onJumpToStopCard(currentDayObj.dayNumber, activeDestStopId)}
                    className="text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
                  >
                    {tr(lang, 'Open Stop Card', 'કાર્ડ જુઓ', 'पड़ाव कार्ड खोलें')}
                  </button>
                )}
              </div>
            )}
          </div>

          {isRouting && !routeResult ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#665E54] dark:text-[#A89E90]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{tr(lang, 'Fetching OSRM road route...', 'રૂટ લાવી રહ્યું છે...', 'OSRM रोड रूट लोड हो रहा है...')}</span>
            </div>
          ) : routeResult && routeResult.steps.length > 0 ? (
            <div className="mt-2.5 space-y-1.5 overflow-y-auto pr-1 flex-1">
              {routeResult.steps.map((step, idx) => {
                const isCurrent = idx === activeStepIdx;
                return (
                  <button
                    key={`${step.legIndex}-${step.index}`}
                    type="button"
                    onClick={() => onSelectStep(idx)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-start gap-2.5 cursor-pointer ${
                      isCurrent
                        ? 'border-[#C4452B] dark:border-[#F07C62] bg-[#FDF6F3] dark:bg-[#2E1814]'
                        : 'border-[#EFE8DA] dark:border-[#2C2620] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B]'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                        isCurrent
                          ? 'bg-[#C4452B] text-[#FAF8F4]'
                          : 'bg-[#F2ECE1] dark:bg-[#231F1B] text-[#1D3557] dark:text-[#9BC0EE]'
                      }`}
                    >
                      {renderManeuverIcon(step.maneuver)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                        {step.instructions}
                      </div>
                      <div className="text-[11px] text-[#665E54] dark:text-[#A89E90] font-mono-num mt-0.5">
                        {step.distanceText} · {step.durationText}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#665E54] dark:text-[#A89E90]">
              {tr(
                lang,
                'Pick a destination and tap Get Route for free turn-by-turn directions.',
                'દિશાઓ જોવા માટે ગંતવ્ય પસંદ કરીને રૂટ શોધો દબાવો.',
                'टर्न-बाय-टर्न निर्देश पाने के लिए गंतव्य चुनें और रूट देखें दबाएँ।',
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
