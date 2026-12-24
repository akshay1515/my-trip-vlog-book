import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, Check, CheckCircle2, Circle, Compass, Fuel, Map as MapIcon, Navigation, Pause, Play } from 'lucide-react';
import { UI_COPY, t, tr } from '../data/tripData';
import type { LiveGpsState } from '../hooks/useLiveGps';
import type { InAppNavTarget } from '../types/navigation';
import type { CrossedStopRecord, Lang, TripDay, TripMeta } from '../types/trip';
import { InAppFreeNavigator } from './InAppFreeNavigator';
import { OfflineGpsLockBadge, type GpsSnapshot } from './OfflineGpsLockBadge';
import { RouteElevationChart } from './RouteElevationChart';

interface InteractiveRouteMapProps {
  lang: Lang;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  onJumpToItinerary: (dayNumber: number) => void;
  onJumpToStopCard: (dayNumber: number, stopId: string) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  onToggleStopCrossed: (stopId: string) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
  isGpsTracking?: boolean;
  liveGps?: LiveGpsState;
  onToggleLiveGps?: () => void;
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
}

const DAY_PATH_D: Record<number, string> = {
  1: 'M 760 315 Q 665 300 562 288 Q 492 280 422 274 Q 352 282 285 288',
  2: 'M 285 288 L 245 274 L 208 262 L 158 245 Q 110 232 64 222 Q 145 256 208 262 L 238 244 L 285 288',
  3: 'M 285 288 Q 266 318 248 344 Q 230 356 215 365 L 234 378 Q 260 334 285 288',
  4: 'M 285 288 L 306 292 Q 315 205 318 120 Q 272 146 224 174 L 205 158 L 245 190',
  5: 'M 245 190 Q 305 152 375 138 Q 418 142 458 146 Q 492 164 518 186 Q 568 180 618 174',
  6: 'M 618 174 Q 658 194 695 214 Q 718 232 735 252 Q 748 282 760 315',
};

const CNG_HUB_PINS = [
  { id: 'amd', x: 760, y: 315, label: { en: 'Ahmedabad', gu: 'અમદાવાદ', hi: 'अहमदाबाद' } },
  { id: 'hal', x: 562, y: 288, label: { en: 'Halvad CNG', gu: 'હળવદ CNG', hi: 'हलवद CNG' } },
  { id: 'bha', x: 422, y: 274, label: { en: 'Bhachau CNG', gu: 'ભચાઉ CNG', hi: 'भचाऊ CNG' } },
  { id: 'bhuj', x: 285, y: 288, label: { en: 'Bhuj (3N)', gu: 'ભુજ (૩ રાત)', hi: 'भुज (3 रात)' } },
  { id: 'nak', x: 208, y: 262, label: { en: 'Nakhatrana CNG', gu: 'નખત્રાણા CNG', hi: 'नखत्राणा CNG' } },
  { id: 'kod', x: 248, y: 344, label: { en: 'Kodaypul CNG', gu: 'કોડાયપુલ CNG', hi: 'कोड़ायपुल CNG' } },
  { id: 'rad', x: 618, y: 174, label: { en: 'Radhanpur CNG', gu: 'રાધનપુર CNG', hi: 'राधनपुर CNG' } },
];

export function InteractiveRouteMap({
  lang,
  tripDays,
  selectedDay,
  onSelectDay,
  onJumpToItinerary,
  onJumpToStopCard,
  crossedStops,
  onToggleStopCrossed,
  onNavigateInApp,
  isGpsTracking = false,
  liveGps,
  onToggleLiveGps,
  tripMeta,
  isKutchTrip = true,
}: InteractiveRouteMapProps) {
  const [mapViewMode, setMapViewMode] = useState<'osm' | 'atlas'>('osm');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const [navGpsSnapshot, setNavGpsSnapshot] = useState<GpsSnapshot | null>(null);
  const [focusedStopReq, setFocusedStopReq] = useState<{ stopId: string; nonce: number } | null>(null);

  const mergedGpsSnapshot = useMemo<GpsSnapshot>(() => {
    if (navGpsSnapshot && (navGpsSnapshot.isTracking || navGpsSnapshot.coords)) {
      return navGpsSnapshot;
    }
    if (liveGps) {
      return {
        isTracking: liveGps.isTracking,
        coords: liveGps.coords,
        accuracyMeters: liveGps.accuracyMeters,
        error: liveGps.error,
      };
    }
    return {
      isTracking: isGpsTracking,
      coords: null,
      accuracyMeters: null,
      error: null,
    };
  }, [navGpsSnapshot, liveGps, isGpsTracking]);

  const effectiveGpsActive = mergedGpsSnapshot.isTracking;

  const currentDayObj = useMemo(
    () => tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0],
    [tripDays, selectedDay],
  );

  const genericPinCoords = useMemo(() => {
    const count = Math.max(1, currentDayObj.stops.length);
    return currentDayObj.stops.map((_, idx) => {
      const ratio = count === 1 ? 0.5 : idx / (count - 1);
      const x = Math.round(105 + ratio * 630);
      const y = Math.round(215 + Math.sin(ratio * Math.PI * 2) * 72);
      return { x, y };
    });
  }, [currentDayObj.stops]);

  useEffect(() => {
    setActiveStopIdx(0);
  }, [selectedDay]);

  useEffect(() => {
    if (activeStopIdx >= currentDayObj.stops.length) {
      setActiveStopIdx(Math.max(0, currentDayObj.stops.length - 1));
    }
  }, [activeStopIdx, currentDayObj.stops.length]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      if (activeStopIdx < currentDayObj.stops.length - 1) {
        setActiveStopIdx(activeStopIdx + 1);
      } else {
        const nextDay = selectedDay < tripDays.length ? selectedDay + 1 : 1;
        setActiveStopIdx(0);
        onSelectDay(nextDay);
      }
    }, 1700);

    return () => window.clearTimeout(timer);
  }, [isPlaying, activeStopIdx, currentDayObj.stops.length, selectedDay, tripDays.length, onSelectDay]);

  const activeStop = currentDayObj.stops[activeStopIdx] ?? currentDayObj.stops[0] ?? null;
  const activeStopCrossed = activeStop ? Boolean(crossedStops[activeStop.id]) : false;
  const dayCrossedCount = currentDayObj.stops.filter((s) => Boolean(crossedStops[s.id])).length;
  const activePinCoord = isKutchTrip
    ? activeStop?.mapCoord ?? { x: 420, y: 215 }
    : genericPinCoords[activeStopIdx] ?? { x: 420, y: 215 };

  return (
    <section id="route" className="py-12 lg:py-16 border-t border-[#E4DBCB] dark:border-[#302A24] transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '02. Route Atlas', '૦૨. પ્રવાસ નકશો', '02. रूट एटलस')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {isKutchTrip
                ? t(UI_COPY.map.heading, lang)
                : tr(
                    lang,
                    `${tripMeta?.destination || 'Trip'} Route & Live GPS`,
                    `${tripMeta?.destination || 'પ્રવાસ'} રૂટ અને લાઇવ GPS`,
                    `${tripMeta?.destination || 'यात्रा'} रूट व लाइव GPS`,
                  )}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {isKutchTrip
                ? t(UI_COPY.map.subheading, lang)
                : tr(
                    lang,
                    `Turn-by-turn OpenStreetMap routing & day corridor view across ${tripDays.length} days.`,
                    `${tripDays.length} દિવસ માટે OpenStreetMap રૂટિંગ અને કોરિડોર વ્યૂ.`,
                    `${tripDays.length} दिनों के लिए OpenStreetMap रूटिंग और कॉरिडोर दृश्य।`,
                  )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <OfflineGpsLockBadge
              lang={lang}
              gps={mergedGpsSnapshot}
              onToggleGps={onToggleLiveGps}
            />

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMapViewMode('osm');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mapViewMode === 'osm'
                    ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {tr(lang, 'Live Map & GPS', 'લાઇવ મેપ અને GPS', 'लाइव मैप व GPS')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('atlas')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mapViewMode === 'atlas'
                    ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>
                  {tr(lang, 'Illustrated Atlas', 'ચિત્રાત્મક નકશો', 'सचित्र एटलस')}
                </span>
              </button>
            </div>

            {mapViewMode === 'atlas' && (
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg bg-[#C4452B] text-[#FAF8F4] hover:bg-[#AA3720] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4452B]"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{t(isPlaying ? UI_COPY.map.pauseBtn : UI_COPY.map.playBtn, lang)}</span>
              </button>
            )}
          </div>
        </div>

        {/* Segmented Day Filter Bar */}
        <div className="flex items-center gap-1.5 p-1.5 bg-[#F2ECE1] dark:bg-[#231F1B] rounded-xl overflow-x-auto mb-6 border border-[#E4DBCB] dark:border-[#302A24]">
          {tripDays.map((day) => {
            const isActive = day.dayNumber === selectedDay;
            const crossedInDay = day.stops.filter((s) => Boolean(crossedStops[s.id])).length;
            const allCrossed = day.stops.length > 0 && crossedInDay === day.stops.length;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  onSelectDay(day.dayNumber);
                }}
                className={`flex-1 min-w-[120px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D3557] flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                }`}
              >
                <span>{t(day.dateShort, lang)}</span>
                {crossedInDay > 0 && (
                  <span
                    className={`font-mono-num text-[10px] font-semibold ${
                      allCrossed ? 'text-[#2E634D] dark:text-[#6EC29E]' : 'text-[#847A6D] dark:text-[#9A9083]'
                    }`}
                  >
                    ({crossedInDay}/{day.stops.length})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {mapViewMode === 'osm' ? (
          <InAppFreeNavigator
            lang={lang}
            tripDays={tripDays}
            selectedDay={selectedDay}
            onSelectDay={onSelectDay}
            crossedStops={crossedStops}
            onToggleStopCrossed={onToggleStopCrossed}
            onJumpToStopCard={onJumpToStopCard}
            sharedLiveGps={liveGps ? {
              isTracking: liveGps.isTracking,
              coords: liveGps.coords,
              accuracyMeters: liveGps.accuracyMeters,
              error: liveGps.error,
            } : undefined}
            onGpsSnapshotChange={setNavGpsSnapshot}
            focusedStopRequest={focusedStopReq}
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive SVG Heritage Map */}
          <div className="lg:col-span-8 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 sm:p-5 flex flex-col justify-between overflow-hidden">
            <div className="relative w-full aspect-[840/430] bg-[#F7F3EA] dark:bg-[#EAE2D1] rounded-xl overflow-hidden border border-[#EAE2D3] dark:border-[#3A332B]">
              <div className="absolute top-2.5 right-2.5 z-10">
                <OfflineGpsLockBadge
                  lang={lang}
                  gps={mergedGpsSnapshot}
                  onToggleGps={onToggleLiveGps}
                  compact
                />
              </div>
              {isKutchTrip ? (
                <svg
                  viewBox="0 0 840 430"
                  className="w-full h-full select-none"
                  role="img"
                  aria-label={tr(
                    lang,
                    'Interactive Kutch 6-day road trip map',
                    'ઇન્ટરેક્ટિવ કચ્છ ૬-દિવસનો પ્રવાસ નકશો',
                    'इंटरैक्टिव कच्छ 6-दिवसीय रोड ट्रिप मैप',
                  )}
                >
                  <defs>
                    <pattern id="saltPattern" width="14" height="14" patternUnits="userSpaceOnUse">
                      <circle cx="3" cy="3" r="0.9" fill="#CBD5E1" fillOpacity="0.65" />
                      <circle cx="10" cy="9" r="0.7" fill="#94A3B8" fillOpacity="0.4" />
                    </pattern>
                    <linearGradient id="seaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#DDEAF2" />
                      <stop offset="100%" stopColor="#C9DEEC" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M 0 215 Q 65 255 110 315 Q 190 390 295 395 Q 395 388 475 342 Q 525 352 575 430 L 0 430 Z"
                    fill="url(#seaGrad)"
                  />
                  <text x="112" y="388" fontSize="11" fill="#4B728F" fontStyle="italic" fontFamily="Fraunces, serif">
                    {tr(lang, 'Arabian Sea · Gulf of Kutch', 'અરબી સમુદ્ર · કચ્છનો અખાત', 'अरब सागर · कच्छ की खाड़ी')}
                  </text>

                  <path
                    d="M 105 162 Q 165 86 295 82 Q 430 78 525 118 Q 560 155 495 190 Q 410 198 340 196 Q 225 202 155 196 Z"
                    fill="#FFFFFF"
                    stroke="#DED6C6"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M 105 162 Q 165 86 295 82 Q 430 78 525 118 Q 560 155 495 190 Q 410 198 340 196 Q 225 202 155 196 Z"
                    fill="url(#saltPattern)"
                  />
                  <text x="242" y="102" fontSize="11" fill="#78716C" letterSpacing="1.6" fontWeight="500">
                    {tr(lang, 'GREAT RANN OF KUTCH', 'કચ્છનું મોટું સફેદ રણ', 'कच्छ का बड़ा सफ़ेद रण')}
                  </text>

                  <ellipse cx="458" cy="146" rx="34" ry="20" fill="#EFE7D6" stroke="#D5C8B0" strokeWidth="1.2" />
                  <text x="458" y="176" textAnchor="middle" fontSize="9.5" fill="#665E54" fontWeight="600">
                    {tr(lang, 'Khadir Bet', 'ખદીર બેટ', 'खदीर बेट')}
                  </text>

                  <ellipse cx="595" cy="242" rx="68" ry="22" fill="#FFFFFF" fillOpacity="0.82" stroke="#E4DBCB" strokeWidth="1" />
                  <text x="595" y="245" textAnchor="middle" fontSize="9" fill="#847A6D">
                    {tr(lang, 'Little Rann', 'નાનું રણ', 'छोटा रण')}
                  </text>

                  {Object.entries(DAY_PATH_D).map(([dayNumStr, d]) => {
                    const dayNum = Number(dayNumStr);
                    const isActive = dayNum === selectedDay;
                    return (
                      <g key={dayNum}>
                        <path
                          d={d}
                          fill="none"
                          stroke={isActive ? '#C4452B' : '#BDB3A1'}
                          strokeWidth={isActive ? 4 : 2.2}
                          strokeDasharray={isActive ? undefined : '5 5'}
                          strokeLinecap="round"
                          opacity={isActive ? 1 : 0.72}
                        />
                        {isActive && (
                          <motion.path
                            key={`active-path-${selectedDay}`}
                            d={d}
                            fill="none"
                            stroke="#1D3557"
                            strokeWidth="2"
                            strokeDasharray="6 6"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 1.1, ease: 'easeOut' }}
                          />
                        )}
                      </g>
                    );
                  })}

                  <text x="380" y="124" textAnchor="middle" fontSize="9.5" fill="#C4452B" fontWeight="600">
                    {tr(lang, 'Road to Heaven (30 km)', 'રોડ ટુ હેવન (૩૦ કિમી)', 'रोड टू हेवन (30 किमी)')}
                  </text>

                  {CNG_HUB_PINS.map((hub) => (
                    <g key={hub.id} transform={`translate(${hub.x}, ${hub.y})`}>
                      <circle r="7" fill="#EAF2EE" stroke="#2E634D" strokeWidth="1.6" />
                      <circle r="2.6" fill="#2E634D" />
                      <text y="19" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#2E634D">
                        {t(hub.label, lang)}
                      </text>
                    </g>
                  ))}

                  <text x="64" y="209" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1D1A17">
                    {tr(lang, 'Koteshwar', 'કોટેશ્વર', 'कोटेश्वर')}
                  </text>
                  <text x="152" y="232" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#C4452B">
                    {tr(lang, 'Mata no Madh', 'માતાનો મઢ', 'माता का मढ़')}
                  </text>
                  <text x="224" y="395" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1D3557">
                    {tr(lang, 'Mandvi Beach', 'માંડવી બીચ', 'मांडवी बीच')}
                  </text>
                  <text x="318" y="109" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1D1A17">
                    {tr(lang, 'Kalo Dungar', 'કાળો ડુંગર', 'कालो डूंगर')}
                  </text>
                  <text x="195" y="148" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1D3557">
                    {tr(lang, 'Dhordo Rann', 'ધોરડો રણ', 'धोरडो रण')}
                  </text>
                  <text x="458" y="131" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1D3557">
                    {tr(lang, 'Dholavira', 'ધોળાવીરા', 'धोलावीरा')}
                  </text>
                  <text x="520" y="203" textAnchor="middle" fontSize="9" fontWeight="600" fill="#665E54">
                    {tr(lang, 'Rapar', 'રાપર', 'रापर')}
                  </text>
                  <text x="706" y="204" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#C4452B">
                    {tr(lang, 'Modhera', 'મોઢેરા', 'मोढेरा')}
                  </text>
                  <text x="762" y="254" textAnchor="middle" fontSize="9" fontWeight="600" fill="#665E54">
                    {tr(lang, 'Mehsana', 'મહેસાણા', 'मेहसाणा')}
                  </text>

                  {currentDayObj.stops.map((stop, idx) => {
                    const isCurrent = idx === activeStopIdx;
                    const isCrossed = Boolean(crossedStops[stop.id]);
                    const fillColor = isCrossed ? '#2E634D' : isCurrent ? '#C4452B' : '#FFFFFF';
                    const strokeColor = isCurrent || isCrossed ? '#FAF8F4' : '#1D3557';
                    const textColor = isCrossed || isCurrent ? '#FFFFFF' : '#1D3557';

                    return (
                      <g
                        key={stop.id}
                        transform={`translate(${stop.mapCoord.x}, ${stop.mapCoord.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveStopIdx(idx);
                        }}
                      >
                        <circle
                          r={isCurrent ? 11.5 : 7.5}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={isCurrent ? 2.5 : 2}
                        />
                        <text
                          y="3.3"
                          textAnchor="middle"
                          fontSize={isCrossed ? '9.5' : '8.5'}
                          fontWeight="700"
                          fill={textColor}
                        >
                          {isCrossed ? '✓' : idx + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <svg
                  viewBox="0 0 840 430"
                  className="w-full h-full select-none"
                  role="img"
                  aria-label={`${tripMeta?.destination || 'Trip'} corridor route atlas`}
                >
                  <defs>
                    <pattern id="atlasTopoGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E2D8C7" strokeWidth="0.8" />
                    </pattern>
                  </defs>
                  <rect width="840" height="430" fill="url(#atlasTopoGrid)" />
                  <ellipse cx="420" cy="215" rx="355" ry="155" fill="#FFFFFF" fillOpacity="0.55" stroke="#DED4C2" strokeDasharray="4 4" />
                  <text x="36" y="42" fontSize="12" fontWeight="700" fill="#1D3557" letterSpacing="1.2">
                    {(tripMeta?.origin || 'HOME').toUpperCase()} → {(tripMeta?.destination || 'DESTINATION').toUpperCase()}
                  </text>
                  <text x="36" y="60" fontSize="10.5" fill="#665E54">
                    Day {currentDayObj.dayNumber} · {t(currentDayObj.title, lang)} · {t(currentDayObj.stayBase, lang)}
                  </text>

                  {genericPinCoords.length >= 2 && (
                    <motion.path
                      key={`generic-path-${currentDayObj.dayNumber}-${genericPinCoords.length}`}
                      d={genericPinCoords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ')}
                      fill="none"
                      stroke="#C4452B"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                    />
                  )}

                  {currentDayObj.stops.map((stop, idx) => {
                    const pt = genericPinCoords[idx] ?? { x: 420, y: 215 };
                    const isCurrent = idx === activeStopIdx;
                    const isCrossed = Boolean(crossedStops[stop.id]);
                    const fillColor = isCrossed ? '#2E634D' : isCurrent ? '#C4452B' : '#FFFFFF';
                    const strokeColor = isCurrent || isCrossed ? '#FAF8F4' : '#1D3557';
                    const textColor = isCrossed || isCurrent ? '#FFFFFF' : '#1D3557';
                    const stopTitle = t(stop.title, lang);
                    const labelAbove = idx % 2 === 0;

                    return (
                      <g
                        key={stop.id}
                        transform={`translate(${pt.x}, ${pt.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveStopIdx(idx);
                        }}
                      >
                        <circle
                          r={isCurrent ? 13 : 9}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={isCurrent ? 2.5 : 2}
                        />
                        <text
                          y="3.5"
                          textAnchor="middle"
                          fontSize={isCrossed ? '10' : '9'}
                          fontWeight="700"
                          fill={textColor}
                        >
                          {isCrossed ? '✓' : idx + 1}
                        </text>
                        <text
                          y={labelAbove ? -22 : 28}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#1D1A17"
                        >
                          {stopTitle.length > 22 ? `${stopTitle.slice(0, 20)}…` : stopTitle}
                        </text>
                        <text
                          y={labelAbove ? -10 : 40}
                          textAnchor="middle"
                          fontSize="8.5"
                          fill="#665E54"
                        >
                          {stop.time}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* Animated Route Beacon synced to activeStop */}
              {activeStop && (
                <motion.div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10"
                  animate={{
                    left: `${(activePinCoord.x / 840) * 100}%`,
                    top: `${(activePinCoord.y / 430) * 100}%`,
                  }}
                  transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                >
                  <span className="relative flex h-9 w-9 items-center justify-center">
                    {(effectiveGpsActive || isPlaying) && (
                      <>
                        <span
                          aria-hidden="true"
                          className="gps-radar-halo pointer-events-none absolute inset-0.5 rounded-full bg-[#C4452B]/25 blur-[2px]"
                        />
                        <span
                          aria-hidden="true"
                          className="gps-radar-ping pointer-events-none absolute inset-0 rounded-full border-[1.5px] border-[#C4452B]/65 bg-[#C4452B]/18"
                        />
                        <span
                          aria-hidden="true"
                          className="gps-radar-ping-delayed pointer-events-none absolute inset-0 rounded-full border-[1.5px] border-[#C4452B]/55 bg-[#C4452B]/10"
                        />
                        <span
                          aria-hidden="true"
                          className="gps-radar-ping-tertiary pointer-events-none absolute inset-0 rounded-full border border-[#C4452B]/40"
                        />
                      </>
                    )}
                    <span className="relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#C4452B] text-[#FAF8F4] ring-2 ring-white shadow-md">
                      <Navigation className="w-3.5 h-3.5" />
                    </span>
                  </span>
                </motion.div>
              )}
            </div>

            {/* Clean Unboxed Legend Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#665E54] dark:text-[#A89E90]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-[#C4452B] inline-block" />
                  {t(UI_COPY.map.legendActive, lang)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-[#A89E8E] dark:border-[#7E7466] inline-block" />
                  {t(UI_COPY.map.legendShortest, lang)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Fuel className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" />
                  {t(UI_COPY.map.legendCng, lang)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#2E634D] dark:text-[#6EC29E] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {tr(lang, 'Crossed Place', 'પૂર્ણ થયેલ સ્થળ', 'पूर्ण किया स्थान')}
                </span>
              </div>
              <span className="font-mono-num text-[#1D3557] dark:text-[#88B4EB] font-medium">
                {dayCrossedCount}/{currentDayObj.stops.length}{' '}
                {tr(lang, 'crossed', 'પૂર્ણ', 'पूर्ण')} · {currentDayObj.totalKm} km
              </span>
            </div>
          </div>

          {/* Synchronized Active Stop Briefing Card */}
          <div className="lg:col-span-4 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs text-[#847A6D] dark:text-[#9A9083] flex items-center gap-2 mb-2">
                <span className="font-mono-num font-medium text-[#C4452B] dark:text-[#F07C62]">
                  {t(currentDayObj.dateShort, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{currentDayObj.totalKm} km</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-[#2E634D] dark:text-[#6EC29E] font-semibold">
                  {dayCrossedCount}/{currentDayObj.stops.length}{' '}
                  {tr(lang, 'crossed', 'પૂર્ણ', 'पूर्ण')}
                </span>
              </div>

              <h3 className="font-display text-xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                {t(currentDayObj.title, lang)}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5E564C] dark:text-[#B5AA9B]">
                {t(currentDayObj.routeSummary, lang)}
              </p>

              {/* Clickable Stop List inside Map Panel */}
              <div className="mt-5 pt-4 border-t border-[#E4DBCB] dark:border-[#302A24] space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                {currentDayObj.stops.length === 0 ? (
                  <p className="text-xs text-[#847A6D] dark:text-[#9A9083] py-3">
                    {tr(
                      lang,
                      'All stops for this day were skipped or removed. You can restore them anytime from the Day Timetable.',
                      'આ દિવસના બધા સ્થળો દૂર કરવામાં આવ્યા છે. તમે ટાઇમટેબલમાંથી ફરી ઉમેરી શકો છો.',
                      'इस दिन के सभी पड़ाव हटा दिए गए हैं। आप समय-सारणी से कभी भी वापस ला सकते हैं।',
                    )}
                  </p>
                ) : (
                  currentDayObj.stops.map((stop, idx) => {
                    const isCurrent = idx === activeStopIdx;
                    const isCrossed = Boolean(crossedStops[stop.id]);
                    return (
                      <div
                        key={stop.id}
                        className={`w-full px-2.5 py-2 rounded-lg transition-colors flex items-start gap-2 ${
                          isCurrent
                            ? 'bg-[#F2ECE1] dark:bg-[#2A241E] text-[#1D1A17] dark:text-[#F4EFE6]'
                            : 'hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleStopCrossed(stop.id)}
                          aria-label={
                            isCrossed
                              ? tr(
                                  lang,
                                  `Unmark ${t(stop.title, lang)} as crossed`,
                                  `${t(stop.title, lang)} પૂર્ણ હટાવો`,
                                  `${t(stop.title, lang)} को पूर्ण से हटाएँ`,
                                )
                              : tr(
                                  lang,
                                  `Mark ${t(stop.title, lang)} as crossed`,
                                  `${t(stop.title, lang)} પૂર્ણ માર્ક કરો`,
                                  `${t(stop.title, lang)} को पूर्ण मार्क करें`,
                                )
                          }
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          {isCrossed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#2E634D] dark:text-[#6EC29E]" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#BDB3A1] dark:text-[#6D6357] hover:text-[#2E634D] dark:hover:text-[#6EC29E]" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setActiveStopIdx(idx);
                          }}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div
                            className={`text-xs font-semibold truncate ${
                              isCrossed ? 'text-[#2E634D] dark:text-[#6EC29E]' : ''
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')}. {t(stop.title, lang)}
                          </div>
                          <div className="text-[11px] text-[#847A6D] dark:text-[#9A9083] font-mono-num mt-0.5 truncate">
                            {stop.time} · {t(stop.durationLabel, lang)}
                          </div>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active Stop Quick Actions */}
            <div className="mt-6 pt-4 border-t border-[#E4DBCB] dark:border-[#302A24] flex flex-col gap-2.5">
              {activeStop && (
                <button
                  type="button"
                  onClick={() => onToggleStopCrossed(activeStop.id)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeStopCrossed
                      ? 'bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] border border-[#2E634D]/40 dark:border-[#29493B] hover:bg-[#E2EFE8] dark:hover:bg-[#1D352B]'
                      : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#1D1A17] dark:text-[#F4EFE6] border border-[#E4DBCB] dark:border-[#3A332B] hover:border-[#2E634D] dark:hover:border-[#6EC29E] hover:text-[#2E634D] dark:hover:text-[#6EC29E]'
                  }`}
                >
                  {activeStopCrossed ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                  <span>
                    {activeStopCrossed
                      ? tr(lang, 'Crossed! (Tap to Undo)', 'પૂર્ણ થયું! (અનડૂ કરો)', 'पूर्ण हुआ! (वापस करें)')
                      : tr(lang, 'Mark This Place Crossed', 'આ સ્થળ પૂર્ણ માર્ક કરો', 'इस स्थान को पूर्ण मार्क करें')}
                  </span>
                </button>
              )}

              {currentDayObj.stops.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateInApp({
                      mode: 'day',
                      dayNumber: currentDayObj.dayNumber,
                      nonce: Date.now(),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E634D] dark:bg-[#285A45] text-[#FAF8F4] text-xs font-semibold hover:bg-[#24503E] dark:hover:bg-[#326D54] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      lang,
                      `Navigate Full Day ${currentDayObj.dayNumber} In-App (${currentDayObj.stops.length} stops)`,
                      `દિવસ ${currentDayObj.dayNumber} નો પૂરો રૂટ એપમાં જુઓ (${currentDayObj.stops.length} સ્થળ)`,
                      `दिन ${currentDayObj.dayNumber} का पूरा रूट ऐप में नेविगेट करें (${currentDayObj.stops.length} पड़ाव)`,
                    )}
                  </span>
                </button>
              )}
              {activeStop && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateInApp({
                      mode: 'point',
                      dayNumber: currentDayObj.dayNumber,
                      destinationQuery: activeStop.mapsQuery,
                      destinationLabel: t(activeStop.title, lang),
                      preferGpsOrigin: true,
                      stopId: activeStop.id,
                      nonce: Date.now(),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>
                    {t(UI_COPY.itinerary.mapsCta, lang)}: {t(activeStop.title, lang).slice(0, 24)}
                    {t(activeStop.title, lang).length > 24 ? '…' : ''}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onJumpToItinerary(selectedDay)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t(UI_COPY.map.jumpToDay, lang)}</span>
                <ArrowDownRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
        )}

        <RouteElevationChart
          lang={lang}
          day={currentDayObj}
          activeStopId={activeStop?.id}
          crossedStops={crossedStops}
          onSelectStopIndex={(stopIndex, stopId) => {
            setIsPlaying(false);
            setActiveStopIdx(stopIndex);
            setFocusedStopReq({ stopId, nonce: Date.now() });
          }}
        />
      </div>
    </section>
  );
}
