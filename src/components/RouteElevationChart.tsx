import { useEffect, useId, useMemo, useState } from 'react';
import { Mountain, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { t, tr } from '../data/tripData';
import type { CrossedStopRecord, Lang, TripDay } from '../types/trip';
import {
  buildInstantElevationProfile,
  resolveLiveElevationProfile,
  type DayElevationProfile,
  type ElevationWaypoint,
} from '../utils/elevationProfile';

interface RouteElevationChartProps {
  lang: Lang;
  day: TripDay;
  activeStopId?: string | null;
  crossedStops: Record<string, CrossedStopRecord>;
  onSelectStopIndex: (stopIndex: number, stopId: string) => void;
}

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ElevationWaypoint }>;
  lang: Lang;
  crossedStops: Record<string, CrossedStopRecord>;
}

function ElevationTooltip({ active, payload, lang, crossedStops }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const isCrossed = pt.stopId ? Boolean(crossedStops[pt.stopId]) : false;

  return (
    <div className="rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] bg-white/95 dark:bg-[#1B1815]/95 backdrop-blur-xs px-3 py-2.5 shadow-lg text-xs max-w-[230px]">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-mono-num text-[10px] font-semibold text-[#847A6D] dark:text-[#9A9083]">
          {pt.kmFromStart.toFixed(1)} km · {pt.time}
        </span>
        {isCrossed && (
          <span className="text-[10px] font-semibold text-[#2E634D] dark:text-[#6EC29E]">
            ✓ {tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')}
          </span>
        )}
      </div>

      <p className="font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug mb-1.5">
        {pt.label}
      </p>

      <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#EFE8DA] dark:border-[#302A24] font-mono-num">
        <span className="font-bold text-[#1D3557] dark:text-[#88B4EB]">
          {pt.elevationMeters} m ASL
        </span>
        {pt.deltaFromPrevMeters !== 0 && (
          <span
            className={`font-semibold ${
              pt.deltaFromPrevMeters > 0
                ? 'text-[#C4452B] dark:text-[#F07C62]'
                : 'text-[#2E634D] dark:text-[#6EC29E]'
            }`}
          >
            {pt.deltaFromPrevMeters > 0 ? `+${pt.deltaFromPrevMeters}` : pt.deltaFromPrevMeters} m
            {Math.abs(pt.gradePercent) >= 0.3 ? ` (${pt.gradePercent > 0 ? '+' : ''}${pt.gradePercent}%)` : ''}
          </span>
        )}
      </div>
    </div>
  );
}

export function RouteElevationChart({
  lang,
  day,
  activeStopId,
  crossedStops,
  onSelectStopIndex,
}: RouteElevationChartProps) {
  const gradientId = useId().replace(/:/g, '');
  const isDark = useIsDarkMode();

  const [profile, setProfile] = useState<DayElevationProfile>(() =>
    buildInstantElevationProfile(day, lang),
  );

  useEffect(() => {
    const instant = buildInstantElevationProfile(day, lang);
    setProfile(instant);

    const signal = { cancelled: false };
    void resolveLiveElevationProfile(day, lang, signal).then((resolved) => {
      if (!signal.cancelled) {
        setProfile(resolved);
      }
    });

    return () => {
      signal.cancelled = true;
    };
  }, [day, lang]);

  const activePoint = useMemo(() => {
    if (!activeStopId) return null;
    return profile.points.find((p) => p.stopId === activeStopId) ?? null;
  }, [profile.points, activeStopId]);

  const stopVertices = useMemo(
    () => profile.points.filter((p) => p.isStopVertex),
    [profile.points],
  );

  const yDomain = useMemo<[number, number]>(() => {
    if (profile.points.length === 0) return [0, 100];
    const minVal = Math.max(0, Math.floor((profile.minElevationMeters - 15) / 10) * 10);
    const maxVal = Math.ceil((profile.peakElevationMeters + 35) / 20) * 20;
    return [minVal, Math.max(minVal + 40, maxVal)];
  }, [profile.minElevationMeters, profile.peakElevationMeters, profile.points.length]);

  const strokeColor = isDark ? '#F07C62' : '#C4452B';
  const gridColor = isDark ? '#302A24' : '#EAE2D3';
  const tickColor = isDark ? '#9A9083' : '#7D7265';
  const refLineColor = isDark ? '#88B4EB' : '#1D3557';

  if (day.stops.length === 0 || profile.points.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="route-elevation-chart"
      className="mt-6 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 sm:p-5 space-y-4"
    >
      {/* Header & Elevation Gain Summary Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#EFE8DA] dark:border-[#302A24]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Mountain className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" />
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                `Day ${day.dayNumber} Elevation & Highway Climb Profile`,
                `દિવસ ${day.dayNumber} ઊંચાઈ અને હાઇવે ચઢાણ પ્રોફાઇલ`,
                `दिन ${day.dayNumber} ऊँचाई व हाईवे चढ़ाई प्रोफ़ाइल`,
              )}
            </h3>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F2ECE1] dark:bg-[#25201B] text-[#5E564C] dark:text-[#B5AA9B]">
              {profile.source === 'satellite_dem'
                ? tr(lang, 'DEM Terrain Survey', 'DEM ભૂપૃષ્ઠ ડેટા', 'DEM भू-ऊँचाई डेटा')
                : profile.source === 'kutch_survey'
                  ? tr(lang, 'Offline Corridor Survey', 'ઓફલાઇન હાઇવે સર્વે', 'ऑफ़लाइन कॉरिडोर सर्वे')
                  : tr(lang, 'Route Terrain Estimate', 'અંદાજિત ઊંચાઈ', 'अनुमानित ऊँचाई')}
            </span>
          </div>
          <p className="text-xs text-[#665E54] dark:text-[#A89E90]">
            {tr(
              lang,
              'Click any stop marker on the altitude curve to sync the map pin and preview climbs along the route.',
              'નકશા પર સ્થળ ફોકસ કરવા અને ચઢાણ જોવા ગ્રાફના કોઈપણ બિંદુ પર ક્લિક કરો.',
              'मानचित्र पर पड़ाव केंद्रित करने और चढ़ाई देखने के लिए ग्राफ़ के किसी भी बिंदु पर क्लिक करें।',
            )}
          </p>
        </div>

        {/* Clean Unboxed KPI Metrics */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs shrink-0">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#C4452B] dark:text-[#F07C62]" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#847A6D] dark:text-[#9A9083]">
                {tr(lang, 'Climb Gain', 'કુલ ચઢાણ', 'कुल चढ़ाई')}
              </div>
              <div className="font-mono-num font-bold text-sm text-[#C4452B] dark:text-[#F07C62]">
                +{profile.totalGainMeters} m
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#847A6D] dark:text-[#9A9083]">
                {tr(lang, 'Descent', 'ઉતાર', 'उतार')}
              </div>
              <div className="font-mono-num font-bold text-sm text-[#2E634D] dark:text-[#6EC29E]">
                −{profile.totalLossMeters} m
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#847A6D] dark:text-[#9A9083]">
              {tr(lang, 'Peak Altitude', 'સૌથી ઊંચું શિખર', 'अधिकतम ऊँचाई')}
            </div>
            <div className="font-mono-num font-bold text-sm text-[#1D3557] dark:text-[#88B4EB]">
              {profile.peakElevationMeters} m{' '}
              <span className="font-sans font-medium text-[11px] text-[#665E54] dark:text-[#A89E90]">
                ({profile.peakLabel})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Recharts AreaChart */}
      <div className="w-full h-[220px] sm:h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={profile.points}
            margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
            onClick={(state) => {
              const idx = typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : -1;
              const clicked = idx >= 0 ? profile.points[idx] : undefined;
              if (clicked && clicked.stopIndex !== null && clicked.stopId) {
                onSelectStopIndex(clicked.stopIndex, clicked.stopId);
              }
            }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={isDark ? 0.42 : 0.32} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />

            <XAxis
              dataKey="kmFromStart"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(val: number) => `${Math.round(val)} km`}
              tick={{ fontSize: 11, fill: tickColor }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />

            <YAxis
              domain={yDomain}
              tickFormatter={(val: number) => `${val} m`}
              width={48}
              tick={{ fontSize: 11, fill: tickColor }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              content={<ElevationTooltip lang={lang} crossedStops={crossedStops} />}
              cursor={{ stroke: refLineColor, strokeDasharray: '4 4', strokeWidth: 1.5 }}
            />

            {activePoint && (
              <ReferenceLine
                x={activePoint.kmFromStart}
                stroke={refLineColor}
                strokeDasharray="4 3"
                strokeWidth={1.75}
              />
            )}

            <Area
              type="monotone"
              dataKey="elevationMeters"
              stroke={strokeColor}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              activeDot={{
                r: 6,
                fill: strokeColor,
                stroke: isDark ? '#1B1815' : '#FFFFFF',
                strokeWidth: 2,
              }}
              isAnimationActive={true}
              animationDuration={650}
            />

            {stopVertices.map((pt) => {
              const isActive = pt.stopId === activeStopId;
              const isCrossed = pt.stopId ? Boolean(crossedStops[pt.stopId]) : false;
              const dotFill = isActive
                ? strokeColor
                : isCrossed
                  ? isDark
                    ? '#6EC29E'
                    : '#2E634D'
                  : isDark
                    ? '#88B4EB'
                    : '#1D3557';

              return (
                <ReferenceDot
                  key={pt.id}
                  x={pt.kmFromStart}
                  y={pt.elevationMeters}
                  r={isActive ? 6 : 4.2}
                  fill={dotFill}
                  stroke={isDark ? '#1B1815' : '#FFFFFF'}
                  strokeWidth={2}
                  ifOverflow="extendDomain"
                  onClick={() => {
                    if (pt.stopIndex !== null && pt.stopId) {
                      onSelectStopIndex(pt.stopIndex, pt.stopId);
                    }
                  }}
                />
              );
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Stop Altitude Chips for Quick Leg Inspection */}
      <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-0.5">
        {stopVertices.map((pt) => {
          const isActive = pt.stopId === activeStopId;
          const isCrossed = pt.stopId ? Boolean(crossedStops[pt.stopId]) : false;
          const stopNum = pt.stopIndex !== null ? pt.stopIndex + 1 : 0;

          return (
            <button
              key={pt.id}
              type="button"
              onClick={() => {
                if (pt.stopIndex !== null && pt.stopId) {
                  onSelectStopIndex(pt.stopIndex, pt.stopId);
                }
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#C4452B]/12 dark:bg-[#F07C62]/15 border-[#C4452B]/50 dark:border-[#F07C62]/50 text-[#1D1A17] dark:text-[#F4EFE6]'
                  : isCrossed
                    ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#2E634D]/35 dark:border-[#29493B] text-[#204938] dark:text-[#8CD4B5]'
                    : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] text-[#4E463D] dark:text-[#C5BBB0] hover:border-[#1D3557]/40'
              }`}
            >
              <span className="font-mono-num font-bold opacity-75">
                {String(stopNum).padStart(2, '0')}
              </span>
              <span className="max-w-[130px] truncate">{t(day.stops[stopNum - 1]?.title ?? { en: pt.label, gu: pt.label }, lang)}</span>
              <span className="font-mono-num font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                {pt.elevationMeters}m
              </span>
              {pt.deltaFromPrevMeters >= 20 && (
                <span className="font-mono-num text-[10px] font-semibold text-[#C4452B] dark:text-[#F07C62]">
                  ▲+{pt.deltaFromPrevMeters}m
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
