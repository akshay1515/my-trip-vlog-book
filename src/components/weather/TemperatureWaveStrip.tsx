import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import {
  resolveVisualWeatherIcon,
  type StopDailyForecast,
  type WeatherIconKind,
} from '../../data/weatherStopsData';
import { tr } from '../../data/tripData';
import {
  computeSmoothPath,
  type AtmospherePhase,
  type AtmosphereTheme,
  type WeatherTempUnit,
} from '../../domain/weather/atmosphereTheme';
import type { Lang } from '../../types/trip';

interface TemperatureWaveStripProps {
  lang: Lang;
  unit: WeatherTempUnit;
  daily: StopDailyForecast[];
  clampedIdx: number;
  atmosphere: AtmospherePhase;
  theme: AtmosphereTheme;
  activeStopId: string;
  plannedDateIso: string;
  selectedDay?: number;
  heroZoneWeatherCode: number;
  heroZoneTemp: number;
  prefersReducedMotion: boolean | null;
  onSelectDayIdx: (idx: number) => void;
  WeatherGlyph: (props: {
    kind: WeatherIconKind;
    className?: string;
    onDark?: boolean;
    animate?: boolean;
    phaseDelay?: number;
    variant?: 'hero' | 'compact';
  }) => React.JSX.Element;
  formatTemp: (celsius: number, unit: WeatherTempUnit) => string;
  formatDayShort: (
    isoDate: string,
    index: number,
    lang: Lang,
  ) => { weekday: string; dateLabel: string };
}

export function TemperatureWaveStrip({
  lang,
  unit,
  daily,
  clampedIdx,
  atmosphere,
  theme,
  activeStopId,
  plannedDateIso,
  selectedDay,
  heroZoneWeatherCode,
  heroZoneTemp,
  prefersReducedMotion,
  onSelectDayIdx,
  WeatherGlyph,
  formatTemp,
  formatDayShort,
}: TemperatureWaveStripProps) {
  const waveRef = useRef<HTMLDivElement | null>(null);
  const isWaveInView = useInView(waveRef, { once: true, amount: 0.12 });

  const minAll = Math.min(...daily.map((d) => d.tempMin), 8);
  const maxAll = Math.max(...daily.map((d) => d.tempMax), minAll + 4);
  const padMin = Math.floor(minAll - 1.5);
  const padMax = Math.ceil(maxAll + 1.5);
  const span = Math.max(1, padMax - padMin);

  const chartW = 840;
  const chartH = 98;
  const padL = 44;
  const padR = 44;
  const padT = 22;
  const padB = 20;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const toX = (i: number) =>
    daily.length <= 1 ? padL + innerW / 2 : padL + (i * innerW) / (daily.length - 1);
  const toY = (tempC: number) => padT + ((padMax - tempC) / span) * innerH;

  const highPts = daily.map((d, i) => ({ x: toX(i), y: toY(d.tempMax), val: d.tempMax }));
  const lowPts = daily.map((d, i) => ({ x: toX(i), y: toY(d.tempMin), val: d.tempMin }));
  const highPath = computeSmoothPath(highPts);
  const lowPath = computeSmoothPath(lowPts);
  const areaPath =
    highPts.length >= 2 && lowPts.length >= 2
      ? `${highPath} L ${lowPts[lowPts.length - 1].x.toFixed(1)} ${lowPts[lowPts.length - 1].y.toFixed(1)} ${computeSmoothPath([...lowPts].reverse()).replace(/^M/, 'L')} Z`
      : '';

  return (
    <div className="pt-2 border-t border-white/12">
      <div className="w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="min-w-[540px]">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-20 select-none overflow-visible"
            role="img"
            aria-label={tr(
              lang,
              '7-day temperature wave for selected stop',
              'પસંદ કરેલ સ્થળનો ૭-દિવસનો તાપમાન ગ્રાફ',
              'चुने गए पड़ाव का 7-दिन का तापमान ग्राफ़',
            )}
          >
            <defs>
              <linearGradient id="cockpitSkyArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.accentStroke} stopOpacity="0.28" />
                <stop offset="100%" stopColor={theme.secondaryStroke} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {areaPath && <path d={areaPath} fill="url(#cockpitSkyArea)" />}

            {highPath && (
              <path
                d={highPath}
                fill="none"
                stroke={theme.accentStroke}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}

            {lowPath && (
              <path
                d={lowPath}
                fill="none"
                stroke={theme.secondaryStroke}
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeLinecap="round"
                opacity="0.75"
              />
            )}

            {daily.map((d, i) => {
              const hp = highPts[i];
              const lp = lowPts[i];
              const isActive = i === clampedIdx;
              return (
                <g
                  key={d.date}
                  onClick={() => onSelectDayIdx(i)}
                  className="cursor-pointer"
                >
                  <rect x={hp.x - 36} y={0} width={72} height={chartH} fill="transparent" />
                  {isActive && (
                    <line
                      x1={hp.x}
                      x2={hp.x}
                      y1={hp.y}
                      y2={chartH}
                      stroke="rgba(255,255,255,0.45)"
                      strokeWidth="1.2"
                    />
                  )}
                  <circle
                    cx={hp.x}
                    cy={hp.y}
                    r={isActive ? 5 : 3}
                    fill={isActive ? '#FFFFFF' : theme.accentStroke}
                    stroke={isActive ? theme.accentStroke : 'rgba(255,255,255,0.8)'}
                    strokeWidth={isActive ? 2.5 : 1.5}
                  />
                  <text
                    x={hp.x}
                    y={hp.y - 9}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight={isActive ? '700' : '600'}
                    fill="#FFFFFF"
                    className="font-mono-num"
                  >
                    {formatTemp(d.tempMax, unit)}
                  </text>
                  <circle
                    cx={lp.x}
                    cy={lp.y}
                    r={isActive ? 3.5 : 2.2}
                    fill={theme.secondaryStroke}
                    opacity={isActive ? 1 : 0.75}
                  />
                </g>
              );
            })}
          </svg>

          {/* Clean 7-Day Forecast Row Aligned Below Curve */}
          <div ref={waveRef} className="grid grid-cols-7 gap-1 px-2 pt-1 text-center">
            {daily.map((d, i) => {
              const { weekday } = formatDayShort(d.date, i, lang);
              const dayVisualIcon = resolveVisualWeatherIcon(
                i === 0 ? heroZoneWeatherCode : d.weatherCode,
                i === 0 ? heroZoneTemp : d.tempMax,
                i === 0 ? atmosphere : 'day',
              );
              const isActive = i === clampedIdx;
              const isPlanned = d.date === plannedDateIso;
              return (
                <motion.button
                  key={`${activeStopId}-${selectedDay ?? 'route'}-${d.date}`}
                  type="button"
                  data-weather-day-btn={d.date}
                  onClick={() => onSelectDayIdx(i)}
                  aria-pressed={isActive}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : isWaveInView
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: 8 }
                  }
                  transition={{
                    duration: 0.24,
                    delay: Math.min(i * 0.03, 0.18),
                    ease: [0.16, 1, 0.36, 1],
                  }}
                  className={`py-2 px-1 rounded-lg transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                    isActive ? 'bg-white/15 ring-1 ring-white/25' : 'hover:bg-white/8'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium truncate max-w-full ${
                      isPlanned ? 'text-amber-200 font-semibold' : 'text-white/90'
                    }`}
                  >
                    {weekday}
                  </span>
                  <div className="flex items-center gap-1">
                    <WeatherGlyph
                      kind={dayVisualIcon}
                      className="w-3.5 h-3.5"
                      onDark
                      animate
                      phaseDelay={i * 0.25}
                    />
                    <span className="font-mono-num tabular-nums text-[10.5px] text-white/75">
                      {formatTemp(d.tempMin, unit)}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
