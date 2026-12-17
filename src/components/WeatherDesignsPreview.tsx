import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react';
import {
  ArrowUpRight,
  Droplets,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import {
  WEATHER_ROUTE_STOPS,
  buildWeatherAdvisory,
  describeWmoCode,
  formatWindDirection,
  resolveVisualWeatherIcon,
  type RouteWeatherResponse,
  type StopWeatherSnapshot,
  type WeatherIconKind,
} from '../data/weatherStopsData';
import { t, tr } from '../data/tripData';
import type { Lang } from '../types/trip';
import { getLunarPhaseQuick } from '../utils/celestialPlanner';
import {
  CelestialPlannerPanel,
  type CelestialFocusRequest,
} from './CelestialPlannerPanel';
import { MoonPhaseSvg } from './MoonPhaseSvg';
import { WeatherDayHeroSkeleton } from './WeatherDaySkeletons';

export type WeatherTempUnit = 'C' | 'F';
export type AtmospherePhase = 'dawn' | 'day' | 'evening' | 'night';

interface WeatherDesignSharedProps {
  lang: Lang;
  data: RouteWeatherResponse;
  unit: WeatherTempUnit;
  tzMode: 'place' | 'user';
  activeTimeZone: string;
  activeTzLabel: string;
  userTzLabel: string;
  onToggleTzMode: () => void;
  selectedDay?: number;
  activeStopId: string;
  onSelectStop: (stopId: string) => void;
  onJumpToDay: (dayNumber: number) => void;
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

function getTimeInZone(timeZone: string): {
  minutes: number;
  hour: number;
  dateIso: string;
  timeLabel: string;
} {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const month = parts.find((p) => p.type === 'month')?.value ?? '12';
    const day = parts.find((p) => p.type === 'day')?.value ?? '16';
    const rawH = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const rawM = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const safeH = Number.isFinite(rawH) ? rawH % 24 : 12;
    const safeM = Number.isFinite(rawM) ? rawM % 60 : 0;
    return {
      minutes: safeH * 60 + safeM,
      hour: safeH,
      dateIso: `${year}-${month}-${day}`,
      timeLabel: `${String(safeH).padStart(2, '0')}:${String(safeM).padStart(2, '0')}`,
    };
  } catch {
    return {
      minutes: 12 * 60,
      hour: 12,
      dateIso: '2026-12-16',
      timeLabel: '12:00',
    };
  }
}

function parseHHMMToMinutes(hhmm: string | undefined, fallbackMinutes: number): number {
  if (!hhmm) return fallbackMinutes;
  const match = /^(\d{1,2}):(\d{2})/.exec(hhmm.trim());
  if (!match) return fallbackMinutes;
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallbackMinutes;
  return h * 60 + m;
}

function resolveLiveAtmosphere(
  snap: StopWeatherSnapshot,
  nowMinutes: number,
): AtmospherePhase {
  const today = snap.daily[0];
  const sunriseMins = parseHHMMToMinutes(today?.sunrise, 6 * 60 + 55);
  const sunsetMins = parseHHMMToMinutes(today?.sunset, 18 * 60 + 10);

  if (nowMinutes >= sunriseMins - 60 && nowMinutes <= sunriseMins + 70) {
    return 'dawn';
  }
  if (nowMinutes > sunriseMins + 70 && nowMinutes < sunsetMins - 55) {
    return 'day';
  }
  if (nowMinutes >= sunsetMins - 55 && nowMinutes <= sunsetMins + 60) {
    return 'evening';
  }
  return 'night';
}

function resolveZoneSnapshot(
  snap: StopWeatherSnapshot,
  tzMode: 'place' | 'user',
  zoneTime: { minutes: number; hour: number; dateIso: string },
): {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;
} {
  if (tzMode === 'place') {
    return {
      temperature: snap.current.temperature,
      apparentTemperature: snap.current.apparentTemperature,
      weatherCode: snap.current.weatherCode,
      windSpeed: snap.current.windSpeed,
    };
  }

  const hhStr = `${String(zoneTime.hour).padStart(2, '0')}:00`;
  const hourly = snap.hourly;
  if (hourly && hourly.length > 0) {
    const exactMatch =
      hourly.find((h) => h.time === `${zoneTime.dateIso}T${hhStr}`) ??
      hourly.find((h) => h.time.endsWith(`T${hhStr}`));
    if (exactMatch) {
      return {
        temperature: exactMatch.temperature,
        apparentTemperature: exactMatch.apparentTemperature,
        weatherCode: exactMatch.weatherCode,
        windSpeed: exactMatch.windSpeed,
      };
    }
  }

  const today = snap.daily[0];
  if (today) {
    const hourFloat = zoneTime.minutes / 60;
    const wave = 0.5 - 0.5 * Math.cos(((hourFloat - 5.5) / 24) * Math.PI * 2);
    const estTemp = today.tempMin + (today.tempMax - today.tempMin) * Math.max(0, Math.min(1, wave));
    return {
      temperature: estTemp,
      apparentTemperature: estTemp - (snap.current.temperature - snap.current.apparentTemperature),
      weatherCode: snap.current.weatherCode,
      windSpeed: snap.current.windSpeed,
    };
  }

  return {
    temperature: snap.current.temperature,
    apparentTemperature: snap.current.apparentTemperature,
    weatherCode: snap.current.weatherCode,
    windSpeed: snap.current.windSpeed,
  };
}

interface AtmosphereTheme {
  skyGradient: string;
  glowColor: string;
  glowPosition: string;
  shimmerGradient: string;
  particlePrimary: string;
  particleSecondary: string;
  ridgeBack: string;
  ridgeFront: string;
  accentStroke: string;
  secondaryStroke: string;
  switchCapsuleClass: string;
  switchActiveTrackClass: string;
  switchIdleTrackClass: string;
}

const ATMOSPHERE_PHASES: AtmospherePhase[] = ['dawn', 'day', 'evening', 'night'];

const ATMOSPHERE_THEMES: Record<AtmospherePhase, AtmosphereTheme> = {
  dawn: {
    skyGradient:
      'linear-gradient(180deg, #281B3E 0%, #7A3D4D 32%, #D97E38 66%, #36170E 100%)',
    glowColor: 'rgba(253, 210, 102, 0.50)',
    glowPosition: '74% 56%',
    shimmerGradient:
      'radial-gradient(ellipse 78% 46% at 68% 54%, rgba(254, 240, 138, 0.30) 0%, rgba(251, 146, 60, 0.18) 46%, transparent 76%)',
    particlePrimary: '#FEF08A',
    particleSecondary: '#FDBA74',
    ridgeBack: '#5C2712',
    ridgeFront: '#281109',
    accentStroke: '#FDE047',
    secondaryStroke: '#FED7AA',
    switchCapsuleClass: 'bg-[#36170E]/55 hover:bg-[#36170E]/75 border-amber-200/35',
    switchActiveTrackClass: 'bg-amber-400/85 shadow-[0_0_10px_rgba(251,191,36,0.40)]',
    switchIdleTrackClass: 'bg-amber-100/25',
  },
  day: {
    skyGradient:
      'linear-gradient(180deg, #9A5508 0%, #C26D0B 34%, #D95E0E 68%, #592007 100%)',
    glowColor: 'rgba(253, 224, 71, 0.52)',
    glowPosition: '82% 20%',
    shimmerGradient:
      'radial-gradient(ellipse 82% 48% at 70% 24%, rgba(254, 240, 138, 0.34) 0%, rgba(251, 146, 60, 0.24) 46%, transparent 78%)',
    particlePrimary: '#FEF08A',
    particleSecondary: '#FDBA74',
    ridgeBack: '#7C2D12',
    ridgeFront: '#3B1506',
    accentStroke: '#FEF08A',
    secondaryStroke: '#FED7AA',
    switchCapsuleClass: 'bg-[#431807]/55 hover:bg-[#431807]/75 border-amber-200/40',
    switchActiveTrackClass: 'bg-amber-400/90 shadow-[0_0_10px_rgba(251,191,36,0.45)]',
    switchIdleTrackClass: 'bg-amber-100/25',
  },
  evening: {
    skyGradient:
      'linear-gradient(180deg, #1F1638 0%, #7D2A42 32%, #D4581F 66%, #221014 100%)',
    glowColor: 'rgba(251, 146, 60, 0.50)',
    glowPosition: '24% 58%',
    shimmerGradient:
      'radial-gradient(ellipse 76% 46% at 28% 58%, rgba(251, 191, 36, 0.28) 0%, rgba(234, 88, 12, 0.18) 48%, transparent 78%)',
    particlePrimary: '#FDBA74',
    particleSecondary: '#FDE68A',
    ridgeBack: '#4F1D14',
    ridgeFront: '#1F0C09',
    accentStroke: '#FDBA74',
    secondaryStroke: '#FED7AA',
    switchCapsuleClass: 'bg-[#24100C]/55 hover:bg-[#24100C]/75 border-orange-200/35',
    switchActiveTrackClass: 'bg-orange-400/85 shadow-[0_0_10px_rgba(251,146,60,0.42)]',
    switchIdleTrackClass: 'bg-orange-100/22',
  },
  night: {
    skyGradient:
      'linear-gradient(180deg, #060B18 0%, #0E1B3A 42%, #172B52 72%, #070E1E 100%)',
    glowColor: 'rgba(191, 219, 254, 0.25)',
    glowPosition: '80% 22%',
    shimmerGradient:
      'radial-gradient(ellipse 78% 42% at 74% 24%, rgba(191, 219, 254, 0.16) 0%, rgba(129, 140, 248, 0.09) 48%, transparent 78%)',
    particlePrimary: '#E0F2FE',
    particleSecondary: '#C7D2FE',
    ridgeBack: '#0F1F3E',
    ridgeFront: '#050A16',
    accentStroke: '#93C5FD',
    secondaryStroke: '#C7D2FE',
    switchCapsuleClass: 'bg-[#060B18]/60 hover:bg-[#060B18]/80 border-blue-200/28',
    switchActiveTrackClass: 'bg-blue-400/80 shadow-[0_0_10px_rgba(96,165,250,0.38)]',
    switchIdleTrackClass: 'bg-blue-100/22',
  },
};

function computeSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

const STAR_COORDS = [
  { x: 4, y: 8, r: 0.17, color: '#FFFFFF' },
  { x: 8, y: 21, r: 0.14, color: '#E0F2FE' },
  { x: 11, y: 11, r: 0.23, color: '#FFFFFF' },
  { x: 14, y: 34, r: 0.15, color: '#FEF3C7' },
  { x: 17, y: 17, r: 0.19, color: '#E0F2FE' },
  { x: 20, y: 6, r: 0.15, color: '#FFFFFF' },
  { x: 23, y: 27, r: 0.16, color: '#FFFFFF' },
  { x: 26, y: 14, r: 0.24, color: '#FEF3C7' },
  { x: 29, y: 39, r: 0.14, color: '#E0F2FE' },
  { x: 33, y: 9, r: 0.21, color: '#FFFFFF' },
  { x: 36, y: 22, r: 0.15, color: '#E0F2FE' },
  { x: 39, y: 31, r: 0.18, color: '#FFFFFF' },
  { x: 42, y: 7, r: 0.14, color: '#FEF3C7' },
  { x: 45, y: 19, r: 0.22, color: '#FFFFFF' },
  { x: 48, y: 36, r: 0.16, color: '#E0F2FE' },
  { x: 51, y: 12, r: 0.15, color: '#FFFFFF' },
  { x: 54, y: 26, r: 0.19, color: '#FEF3C7' },
  { x: 57, y: 8, r: 0.23, color: '#FFFFFF' },
  { x: 60, y: 16, r: 0.14, color: '#E0F2FE' },
  { x: 63, y: 32, r: 0.17, color: '#FFFFFF' },
  { x: 66, y: 11, r: 0.15, color: '#FEF3C7' },
  { x: 69, y: 21, r: 0.25, color: '#FFFFFF' },
  { x: 72, y: 6, r: 0.16, color: '#E0F2FE' },
  { x: 75, y: 29, r: 0.18, color: '#FFFFFF' },
  { x: 78, y: 14, r: 0.14, color: '#FEF3C7' },
  { x: 81, y: 38, r: 0.15, color: '#FFFFFF' },
  { x: 84, y: 9, r: 0.22, color: '#E0F2FE' },
  { x: 87, y: 23, r: 0.17, color: '#FFFFFF' },
  { x: 90, y: 15, r: 0.21, color: '#FEF3C7' },
  { x: 93, y: 30, r: 0.16, color: '#FFFFFF' },
  { x: 96, y: 11, r: 0.18, color: '#E0F2FE' },
  { x: 16, y: 42, r: 0.13, color: '#FFFFFF' },
  { x: 31, y: 44, r: 0.14, color: '#E0F2FE' },
  { x: 52, y: 41, r: 0.14, color: '#FFFFFF' },
  { x: 71, y: 43, r: 0.13, color: '#FEF3C7' },
  { x: 88, y: 40, r: 0.15, color: '#E0F2FE' },
  { x: 7, y: 38, r: 0.14, color: '#FFFFFF' },
  { x: 95, y: 24, r: 0.15, color: '#FFFFFF' },
] as const;

const SPARKLE_STARS = [
  { x: 19, y: 12, size: 0.95, color: '#F8FAFC', delay: 0.2, duration: 4.2 },
  { x: 41, y: 24, size: 0.8, color: '#FEF3C7', delay: 1.4, duration: 4.8 },
  { x: 61, y: 9, size: 1.05, color: '#E0F2FE', delay: 0.8, duration: 3.9 },
  { x: 77, y: 19, size: 0.9, color: '#F8FAFC', delay: 2.1, duration: 4.5 },
  { x: 89, y: 8, size: 0.85, color: '#FEF3C7', delay: 1.1, duration: 5.1 },
  { x: 28, y: 30, size: 0.75, color: '#E0F2FE', delay: 2.6, duration: 4.4 },
] as const;

type SkyMode = 'auto' | AtmospherePhase;
const SKY_MODE_ORDER: SkyMode[] = ['auto', 'dawn', 'day', 'evening', 'night'];
const PARTICLES_STORAGE_KEY = 'kutch_weather_particles_v1';

function readInitialParticlesEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem(PARTICLES_STORAGE_KEY);
    return saved === '0' ? false : true;
  } catch {
    return true;
  }
}

const SKY_DRIFT_PARTICLES = [
  { left: '12%', top: '26%', size: 2.0, dx: 24, dy: -14, duration: 13.5, delay: 0 },
  { left: '26%', top: '62%', size: 2.5, dx: 28, dy: -16, duration: 15.5, delay: 1.4 },
  { left: '44%', top: '22%', size: 2.0, dx: 18, dy: 12, duration: 14.5, delay: 2.6 },
  { left: '58%', top: '54%', size: 2.5, dx: -22, dy: -14, duration: 14.0, delay: 1.1 },
  { left: '72%', top: '30%', size: 2.0, dx: -18, dy: -12, duration: 13.0, delay: 2.2 },
  { left: '84%', top: '64%', size: 2.5, dx: -24, dy: -15, duration: 15.5, delay: 0.7 },
  { left: '36%', top: '76%', size: 2.0, dx: 22, dy: -14, duration: 16.5, delay: 1.9 },
  { left: '91%', top: '42%', size: 1.8, dx: -16, dy: -11, duration: 14.2, delay: 3.1 },
] as const;

const NIGHT_FLOATING_STAR_PARTICLES = [
  { left: '7%', top: '18%', size: 8, dx: 18, dy: -16, duration: 11.5, delay: 0.2, color: '#E0F2FE', kind: 'star' as const },
  { left: '15%', top: '52%', size: 6, dx: 22, dy: -14, duration: 13.0, delay: 1.4, color: '#FDE68A', kind: 'orb' as const },
  { left: '23%', top: '28%', size: 9, dx: -16, dy: -18, duration: 12.2, delay: 0.7, color: '#FFFFFF', kind: 'star' as const },
  { left: '34%', top: '44%', size: 5, dx: 14, dy: -12, duration: 10.8, delay: 2.1, color: '#BAE6FD', kind: 'orb' as const },
  { left: '42%', top: '16%', size: 8, dx: 20, dy: -15, duration: 12.8, delay: 1.0, color: '#FEF3C7', kind: 'star' as const },
  { left: '53%', top: '38%', size: 6, dx: -18, dy: -16, duration: 11.8, delay: 2.5, color: '#E0F2FE', kind: 'orb' as const },
  { left: '61%', top: '22%', size: 10, dx: -14, dy: -14, duration: 13.4, delay: 0.4, color: '#FFFFFF', kind: 'star' as const },
  { left: '69%', top: '56%', size: 6, dx: 16, dy: -18, duration: 12.0, delay: 1.8, color: '#FDE68A', kind: 'orb' as const },
  { left: '76%', top: '30%', size: 8, dx: -20, dy: -12, duration: 11.2, delay: 0.9, color: '#E0F2FE', kind: 'star' as const },
  { left: '84%', top: '15%', size: 7, dx: -12, dy: -16, duration: 12.6, delay: 2.3, color: '#FEF3C7', kind: 'star' as const },
  { left: '92%', top: '48%', size: 5, dx: -16, dy: -14, duration: 10.6, delay: 1.5, color: '#C7D2FE', kind: 'orb' as const },
  { left: '19%', top: '70%', size: 6, dx: 20, dy: -16, duration: 13.6, delay: 2.8, color: '#E0F2FE', kind: 'star' as const },
  { left: '48%', top: '66%', size: 5, dx: -14, dy: -15, duration: 12.4, delay: 0.6, color: '#F8FAFC', kind: 'orb' as const },
  { left: '88%', top: '68%', size: 8, dx: -18, dy: -17, duration: 13.2, delay: 1.2, color: '#FDE68A', kind: 'star' as const },
] as const;

const HERO_EMBLEM_DRIFT_PARTICLES = [
  { left: '8%', top: '18%', size: 2.4, dx: 10, dy: -12, duration: 6.4, delay: 0.1, peak: 0.78 },
  { left: '82%', top: '16%', size: 2.0, dx: -9, dy: -11, duration: 7.1, delay: 1.2, peak: 0.7 },
  { left: '90%', top: '72%', size: 2.2, dx: -11, dy: 8, duration: 6.8, delay: 0.7, peak: 0.74 },
  { left: '14%', top: '80%', size: 1.8, dx: 11, dy: -8, duration: 7.5, delay: 1.9, peak: 0.64 },
  { left: '50%', top: '4%', size: 1.8, dx: 7, dy: -10, duration: 6.2, delay: 2.4, peak: 0.68 },
] as const;

const BADGE_STARDUST_PARTICLES = [
  { left: '6%', top: '22%', size: 2.2, dx: 12, dy: -8, duration: 5.6, delay: 0.2, color: '#FDE68A', peak: 0.85 },
  { left: '16%', top: '78%', size: 2.0, dx: 14, dy: -10, duration: 6.2, delay: 1.1, color: '#E0E7FF', peak: 0.72 },
  { left: '38%', top: '14%', size: 1.8, dx: 16, dy: 6, duration: 6.8, delay: 2.0, color: '#FDE68A', peak: 0.65 },
  { left: '66%', top: '82%', size: 2.0, dx: -12, dy: -9, duration: 6.0, delay: 0.8, color: '#E0E7FF', peak: 0.7 },
  { left: '86%', top: '22%', size: 2.4, dx: 10, dy: -7, duration: 5.4, delay: 1.6, color: '#FDE68A', peak: 0.82 },
  { left: '94%', top: '70%', size: 1.8, dx: -9, dy: -8, duration: 6.6, delay: 2.6, color: '#C7D2FE', peak: 0.64 },
] as const;

const HALO_ORBIT_PARTICLES = [
  { left: '-3%', top: '16%', size: 2.4, dx: 10, dy: -12, duration: 7.2, delay: 0.1, color: '#FDE68A', peak: 0.8 },
  { left: '22%', top: '-20%', size: 2.0, dx: 14, dy: -7, duration: 8.0, delay: 1.5, color: '#E0E7FF', peak: 0.68 },
  { left: '78%', top: '112%', size: 2.2, dx: -11, dy: -8, duration: 7.6, delay: 0.7, color: '#FDE68A', peak: 0.72 },
  { left: '102%', top: '34%', size: 2.2, dx: 10, dy: -10, duration: 6.8, delay: 2.1, color: '#C7D2FE', peak: 0.74 },
  { left: '52%', top: '-18%', size: 1.8, dx: -9, dy: -6, duration: 7.4, delay: 2.9, color: '#FDE68A', peak: 0.65 },
] as const;

export function WeatherDesignCockpit({
  lang,
  data,
  unit,
  tzMode,
  activeTimeZone,
  activeTzLabel,
  userTzLabel,
  onToggleTzMode,
  selectedDay,
  activeStopId,
  onSelectStop,
  onJumpToDay,
  WeatherGlyph,
  formatTemp,
  formatDayShort,
}: WeatherDesignSharedProps) {
  const prefersReducedMotion = useReducedMotion();
  const userRightLabel =
    userTzLabel === 'IST' ? tr(lang, 'Local', 'સ્થાનિક', 'लोकल') : userTzLabel;
  const [zoneTime, setZoneTime] = useState(() => getTimeInZone(activeTimeZone));
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [isSwitchingDay, setIsSwitchingDay] = useState(false);
  const [cockpitTab, setCockpitTab] = useState<'forecast' | 'celestial'>('forecast');
  const [skyMode, setSkyMode] = useState<SkyMode>('auto');
  const [particlesEnabled, setParticlesEnabled] = useState<boolean>(() =>
    readInitialParticlesEnabled(),
  );
  const [celestialFocusRequest, setCelestialFocusRequest] =
    useState<CelestialFocusRequest | null>(null);
  const waveRef = useRef<HTMLDivElement | null>(null);
  const daySwitchTimerRef = useRef<number | null>(null);
  const prevStopIdRef = useRef<string>(activeStopId);
  const isWaveInView = useInView(waveRef, { once: true, amount: 0.12 });

  const toggleParticles = () => {
    setParticlesEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PARTICLES_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage write restriction
      }
      return next;
    });
  };

  const cycleSkyMode = () => {
    setSkyMode((prev) => {
      const idx = SKY_MODE_ORDER.indexOf(prev);
      return SKY_MODE_ORDER[(idx + 1) % SKY_MODE_ORDER.length];
    });
  };

  const triggerDaySwitchTransition = () => {
    if (prefersReducedMotion) return;
    if (daySwitchTimerRef.current !== null) {
      window.clearTimeout(daySwitchTimerRef.current);
    }
    setIsSwitchingDay(true);
    daySwitchTimerRef.current = window.setTimeout(() => {
      setIsSwitchingDay(false);
      daySwitchTimerRef.current = null;
    }, 340);
  };

  useEffect(() => {
    return () => {
      if (daySwitchTimerRef.current !== null) {
        window.clearTimeout(daySwitchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (prevStopIdRef.current !== activeStopId) {
      prevStopIdRef.current = activeStopId;
      triggerDaySwitchTransition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStopId]);

  useEffect(() => {
    setZoneTime(getTimeInZone(activeTimeZone));
    const id = window.setInterval(() => {
      setZoneTime(getTimeInZone(activeTimeZone));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [activeTimeZone]);

  const activeMeta =
    WEATHER_ROUTE_STOPS.find((s) => s.id === activeStopId) ?? WEATHER_ROUTE_STOPS[1];
  const activeSnap = data.stops[activeMeta.id] ?? data.stops.bhuj;
  if (!activeSnap) return null;

  const daily = activeSnap.daily.slice(0, 7);
  const clampedIdx = Math.min(selectedDayIdx, Math.max(0, daily.length - 1));
  const focusedDay = daily[clampedIdx] ?? daily[0];
  const liveAtmosphere = resolveLiveAtmosphere(activeSnap, zoneTime.minutes);
  const atmosphere: AtmospherePhase =
    skyMode !== 'auto'
      ? skyMode
      : cockpitTab === 'celestial'
        ? 'night'
        : clampedIdx > 0
          ? 'day'
          : liveAtmosphere;
  const theme = ATMOSPHERE_THEMES[atmosphere];

  const heroZoneSnap = resolveZoneSnapshot(activeSnap, tzMode, zoneTime);
  const heroTemp =
    clampedIdx === 0
      ? heroZoneSnap.temperature
      : focusedDay?.tempMax ?? heroZoneSnap.temperature;
  const heroCode =
    clampedIdx === 0
      ? heroZoneSnap.weatherCode
      : focusedDay?.weatherCode ?? heroZoneSnap.weatherCode;
  const focusedWmo = describeWmoCode(heroCode, atmosphere !== 'night');
  const heroVisualIcon = resolveVisualWeatherIcon(
    heroCode,
    heroTemp,
    clampedIdx === 0 ? atmosphere : 'day',
  );
  const whiteRannDay4Moon = getLunarPhaseQuick('2026-12-22', activeTimeZone);

  // Full-width 7-day curve geometry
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

  const heroSubLabel =
    clampedIdx === 0
      ? tzMode === 'place'
        ? tr(lang, 'Live now', 'હાલનું તાપમાન', 'अभी का तापमान')
        : `${zoneTime.timeLabel} ${activeTzLabel}`
      : tr(lang, 'Day high', 'દિવસનું મહત્તમ', 'दिन का अधिकतम');

  return (
    <div
      data-weather-atmosphere={atmosphere}
      className={`relative overflow-hidden text-white ${
        atmosphere === 'night' ? 'bg-[#070E1E]' : 'bg-[#3B1506]'
      }`}
    >
      {/* Four Mounted Atmospheric Sky Layers for Smooth 1.4s Dawn / Day / Dusk / Night Crossfading */}
      {ATMOSPHERE_PHASES.map((phase) => {
        const pTheme = ATMOSPHERE_THEMES[phase];
        const isCurrent = atmosphere === phase;
        return (
          <motion.div
            key={phase}
            aria-hidden="true"
            initial={false}
            animate={{ opacity: isCurrent ? 1 : 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at ${pTheme.glowPosition}, ${pTheme.glowColor} 0%, transparent 55%), ${pTheme.skyGradient}`,
            }}
          />
        );
      })}

      {/* Independent Smooth Dawn & Dusk Horizon Bloom Crossfade Layers */}
      <motion.div
        data-weather-horizon-glow={atmosphere === 'dawn' ? 'dawn' : 'idle'}
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: atmosphere === 'dawn' ? 0.96 : 0,
          y: atmosphere === 'dawn' ? -6 : 16,
          scale: atmosphere === 'dawn' ? 1.04 : 0.96,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-x-0 bottom-8 h-52 will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 74% 86%, rgba(254, 215, 170, 0.42) 0%, rgba(251, 146, 60, 0.26) 42%, transparent 78%)',
        }}
      />

      <motion.div
        data-weather-horizon-glow={atmosphere === 'evening' ? 'evening' : 'idle'}
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: atmosphere === 'evening' ? 0.96 : 0,
          y: atmosphere === 'evening' ? 4 : 18,
          scale: atmosphere === 'evening' ? 1.04 : 0.96,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-x-0 bottom-8 h-52 will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 26% 86%, rgba(251, 146, 60, 0.44) 0%, rgba(225, 29, 72, 0.20) 46%, transparent 78%)',
        }}
      />

      {/* Atmospheric Floating Halo, Shimmer & Phase-Transition Sweep across Sky Shifts */}
      {!prefersReducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            animate={{
              scale: [0.96, 1.07, 0.96],
              opacity: [0.45, 0.82, 0.45],
              x: [-6, 8, -6],
              y: [4, -7, 4],
            }}
            transition={{
              duration: 9.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute -inset-6 will-change-transform"
            style={{
              background: `radial-gradient(circle at ${theme.glowPosition}, ${theme.glowColor} 0%, transparent 52%)`,
            }}
          />

          <motion.div
            aria-hidden="true"
            animate={{
              x: ['-3%', '4%', '-3%'],
              y: ['-2%', '2%', '-2%'],
              opacity: [0.35, 0.62, 0.35],
              scale: [1, 1.04, 1],
            }}
            transition={{
              duration: 14,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute -inset-8 will-change-transform"
            style={{ background: theme.shimmerGradient }}
          />

          <AnimatePresence mode="sync">
            <motion.div
              key={`shimmer-shift-${atmosphere}`}
              aria-hidden="true"
              initial={{ opacity: 0, x: '-22%' }}
              animate={{ opacity: [0, 0.28, 0], x: '22%' }}
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 -inset-x-12"
              style={{
                background:
                  atmosphere === 'dawn' || atmosphere === 'evening'
                    ? 'linear-gradient(108deg, transparent 15%, rgba(253, 224, 71, 0.18) 50%, transparent 85%)'
                    : 'linear-gradient(108deg, transparent 20%, rgba(255,255,255,0.12) 50%, transparent 80%)',
              }}
            />
          </AnimatePresence>
        </>
      )}

      {/* Smooth Toggleable Atmospheric Particle Drift + Night Floating Star Particles */}
      <AnimatePresence>
        {particlesEnabled && !prefersReducedMotion && (
          <motion.div
            key="weather-sky-particles"
            data-weather-particles-layer="true"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {SKY_DRIFT_PARTICLES.map((pt, idx) => {
              const fill = idx % 2 === 0 ? theme.particlePrimary : theme.particleSecondary;
              const driftX = atmosphere === 'night' ? pt.dx * 0.52 : pt.dx;
              const driftY = atmosphere === 'dawn' ? pt.dy * 1.15 : pt.dy;
              const peakOpacity =
                atmosphere === 'night' ? 0.48 : atmosphere === 'evening' ? 0.38 : 0.3;
              return (
                <motion.span
                  key={idx}
                  className="absolute rounded-full will-change-transform"
                  style={{
                    left: pt.left,
                    top: pt.top,
                    width: pt.size,
                    height: pt.size,
                    backgroundColor: fill,
                    boxShadow: `0 0 6px ${fill}`,
                  }}
                  animate={{
                    x: [0, driftX * 0.55, driftX, driftX * 0.4, 0],
                    y: [0, driftY * 0.65, driftY, driftY * 0.35, 0],
                    scale: [0.8, 1.25, 0.95, 1.1, 0.8],
                    opacity: [0.06, peakOpacity, peakOpacity * 0.75, 0.14, 0.06],
                  }}
                  transition={{
                    duration: pt.duration,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: pt.delay,
                  }}
                />
              );
            })}

            {/* Dedicated Floating Star Particles for Night & Twilight Sky */}
            <motion.div
              data-weather-night-star-particles="true"
              initial={false}
              animate={{
                opacity:
                  atmosphere === 'night'
                    ? 1
                    : atmosphere === 'evening' || atmosphere === 'dawn'
                      ? 0.42
                      : 0,
              }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {NIGHT_FLOATING_STAR_PARTICLES.map((sp, idx) => (
                <motion.span
                  key={`night-float-star-${idx}`}
                  className="absolute flex items-center justify-center will-change-transform"
                  style={{
                    left: sp.left,
                    top: sp.top,
                    width: sp.size,
                    height: sp.size,
                  }}
                  animate={{
                    x: [0, sp.dx * 0.5, sp.dx, sp.dx * 0.35, 0],
                    y: [0, sp.dy * 0.55, sp.dy, sp.dy * 0.3, 0],
                    rotate: sp.kind === 'star' ? [0, 32, 0, -24, 0] : 0,
                    scale: [0.75, 1.28, 0.92, 1.15, 0.75],
                    opacity: [0.18, 0.92, 0.58, 0.85, 0.18],
                  }}
                  transition={{
                    duration: sp.duration,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: sp.delay,
                  }}
                >
                  {sp.kind === 'star' ? (
                    <svg
                      viewBox="0 0 16 16"
                      className="w-full h-full"
                      style={{ filter: `drop-shadow(0 0 4px ${sp.color})` }}
                    >
                      <path
                        d="M8 0 Q8 8 16 8 Q8 8 8 16 Q8 8 0 8 Q8 8 8 0 Z"
                        fill={sp.color}
                      />
                    </svg>
                  ) : (
                    <span
                      className="block w-1/2 h-1/2 rounded-full"
                      style={{
                        backgroundColor: sp.color,
                        boxShadow: `0 0 7px ${sp.color}`,
                      }}
                    />
                  )}
                </motion.span>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rich Starry Night & Twilight Sky Background (Cross-Fades smoothly across Dawn / Dusk / Night) */}
      <motion.svg
        data-weather-starfield="true"
        aria-hidden="true"
        viewBox="0 0 100 52"
        preserveAspectRatio="none"
        initial={false}
        animate={{
          opacity:
            atmosphere === 'night'
              ? 0.96
              : atmosphere === 'evening'
                ? 0.48
                : atmosphere === 'dawn'
                  ? 0.42
                  : 0,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.0, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-64 sm:h-72"
      >
        {STAR_COORDS.map((st, idx) =>
          prefersReducedMotion ? (
            <circle
              key={`star-${idx}`}
              cx={st.x}
              cy={st.y}
              r={st.r}
              fill={st.color}
              opacity={0.85}
            />
          ) : (
            <motion.circle
              key={`star-${idx}`}
              cx={st.x}
              cy={st.y}
              r={st.r}
              fill={st.color}
              animate={{ opacity: [0.28, 0.98, 0.32] }}
              transition={{
                duration: 2.8 + (idx % 5) * 0.65,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: (idx * 0.21) % 3.2,
              }}
            />
          ),
        )}

        {SPARKLE_STARS.map((sp, idx) => {
          const d = `M ${sp.x} ${sp.y - sp.size} Q ${sp.x} ${sp.y} ${sp.x + sp.size} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y + sp.size} Q ${sp.x} ${sp.y} ${sp.x - sp.size} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y - sp.size} Z`;
          return prefersReducedMotion ? (
            <path key={`sparkle-${idx}`} d={d} fill={sp.color} opacity={0.9} />
          ) : (
            <motion.g
              key={`sparkle-${idx}`}
              style={{ transformOrigin: `${sp.x}px ${sp.y}px` }}
              animate={{ opacity: [0.45, 1, 0.45], scale: [0.82, 1.18, 0.82] }}
              transition={{
                duration: sp.duration,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: sp.delay,
              }}
            >
              <circle cx={sp.x} cy={sp.y} r={sp.size * 0.9} fill={sp.color} opacity={0.18} />
              <path d={d} fill={sp.color} />
            </motion.g>
          );
        })}

        {/* Quiet Night Shooting-Star Streak */}
        {!prefersReducedMotion && atmosphere === 'night' && (
          <motion.line
            x1="72"
            y1="6"
            x2="82"
            y2="12"
            stroke="#E0F2FE"
            strokeWidth="0.24"
            strokeLinecap="round"
            initial={{ opacity: 0, x: -6, y: -3 }}
            animate={{
              opacity: [0, 0.85, 0],
              x: [-6, 12],
              y: [-3, 7],
            }}
            transition={{
              duration: 1.15,
              repeat: Infinity,
              repeatDelay: 7.5,
              ease: 'easeOut',
            }}
          />
        )}
      </motion.svg>

      {/* Layered Kutch Desert & Coastal Ridge Silhouette at Bottom */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-48 sm:h-56 opacity-90"
      >
        <motion.path
          d="M0,130 C180,95 340,148 540,115 C740,82 940,136 1200,98 L1200,220 L0,220 Z"
          initial={false}
          animate={{ fill: theme.ridgeBack }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
          }
          opacity="0.62"
        />
        <motion.path
          d="M0,160 C230,130 420,178 680,142 C900,112 1060,158 1200,138 L1200,220 L0,220 Z"
          initial={false}
          animate={{ fill: theme.ridgeFront }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
          }
          opacity="0.88"
        />
      </svg>

      {/* Subtle legibility gradient at very top & bottom */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
          atmosphere === 'night'
            ? 'from-black/20 via-transparent to-black/35'
            : 'from-[#2A1003]/28 via-black/10 to-[#1F0B02]/42'
        }`}
      />

      {/* FOREGROUND UNIFIED CONTENT */}
      <div className="relative z-10 px-5 sm:px-8 pt-5 pb-4 space-y-5">
        {/* Clean Single Top Row: Stop Title + View Switch + iOS Timezone Switch */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/75">
              <span className="font-mono-num">
                {tr(
                  lang,
                  `Day ${activeMeta.dayNumber}`,
                  `દિવસ ${activeMeta.dayNumber}`,
                  `दिन ${activeMeta.dayNumber}`,
                )}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onJumpToDay(activeMeta.dayNumber)}
                className="inline-flex items-center gap-1 font-medium text-white/85 hover:text-amber-200 transition-colors cursor-pointer"
              >
                <span>{tr(lang, 'Timetable', 'સમયસારણી', 'टाइमटेबल')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <h3 className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {t(activeMeta.name, lang)}
            </h3>
          </div>

          {/* Compact Top-Right Controls: Mode Switch + Sky Phase Cycler + Smooth Particles Toggle + iOS Timezone Switch */}
          <div className="inline-flex flex-wrap items-center gap-2 self-start md:self-auto">
            <div
              role="group"
              aria-label={tr(lang, 'Weather view mode', 'હવામાન વ્યૂ મોડ', 'मौसम व्यू मोड')}
              className="inline-flex items-center p-0.5 rounded-lg bg-black/25 border border-white/15 text-[11px] font-medium"
            >
              <button
                type="button"
                onClick={() => setCockpitTab('forecast')}
                aria-pressed={cockpitTab === 'forecast'}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cockpitTab === 'forecast'
                    ? 'bg-white text-[#0B1220] font-semibold shadow-2xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {tr(lang, 'Forecast', 'હવામાન', 'पूर्वानुमान')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCelestialFocusRequest(null);
                  setCockpitTab('celestial');
                }}
                aria-pressed={cockpitTab === 'celestial'}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cockpitTab === 'celestial'
                    ? 'bg-white text-[#0B1220] font-semibold shadow-2xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {tr(lang, 'Sunset & Moon', 'સૂર્યાસ્ત અને ચંદ્ર', 'सूर्यास्त व चाँद')}
              </button>
            </div>

            <button
              type="button"
              data-weather-sky-toggle="true"
              onClick={cycleSkyMode}
              title={tr(
                lang,
                'Preview Dawn, Day, Dusk & Night sky transitions',
                'સવાર, દિવસ, સાંજ અને રાત્રિના આકાશના રંગ બદલો',
                'भोर, दिन, संध्या और रात के आकाश का रंग बदलें',
              )}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 hover:bg-black/40 border border-white/18 text-[11px] font-medium text-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {atmosphere === 'dawn' ? (
                <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              ) : atmosphere === 'day' ? (
                <Sun className="w-3.5 h-3.5 text-yellow-300 shrink-0" aria-hidden="true" />
              ) : atmosphere === 'evening' ? (
                <Sunset className="w-3.5 h-3.5 text-orange-300 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-sky-200 shrink-0" aria-hidden="true" />
              )}
              <span>
                {skyMode === 'auto'
                  ? tr(lang, 'Sky: Auto', 'આકાશ: ઓટો', 'आकाश: ऑटो')
                  : skyMode === 'dawn'
                    ? tr(lang, 'Dawn', 'પ્રભાત', 'भोर')
                    : skyMode === 'day'
                      ? tr(lang, 'Day', 'દિવસ', 'दिन')
                      : skyMode === 'evening'
                        ? tr(lang, 'Dusk', 'સંધ્યા', 'संध्या')
                        : tr(lang, 'Night', 'રાત્રિ', 'रात')}
              </span>
            </button>

            <button
              type="button"
              data-weather-particles-toggle="true"
              onClick={toggleParticles}
              aria-pressed={particlesEnabled}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                particlesEnabled
                  ? 'bg-white/15 border-amber-200/45 text-white shadow-[0_0_12px_rgba(253,230,138,0.18)]'
                  : 'bg-black/25 border-white/15 text-white/60 hover:text-white/90'
              }`}
            >
              <Sparkles
                className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                  particlesEnabled ? 'text-amber-200' : 'text-white/45'
                }`}
                aria-hidden="true"
              />
              <span>{tr(lang, 'Particles', 'કણો', 'कण')}</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={tzMode === 'user'}
              aria-label={tr(
                lang,
                `Switch timezone between Place (IST) and Your Time (${userTzLabel})`,
                `સ્થળ (IST) અને તમારો સમય (${userTzLabel}) વચ્ચે સમય ઝોન બદલો`,
                `स्थान (IST) और आपका समय (${userTzLabel}) के बीच समय क्षेत्र बदलें`,
              )}
              onClick={onToggleTzMode}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full backdrop-blur-md border shadow-sm transition-colors duration-500 cursor-pointer select-none ${theme.switchCapsuleClass}`}
            >
              <span
                className={`text-[10px] font-mono-num font-semibold leading-none transition-colors ${
                  tzMode === 'place' ? 'text-white' : 'text-white/65'
                }`}
              >
                IST
              </span>
              <span
                aria-hidden="true"
                className={`relative inline-flex items-center w-7 h-4 rounded-full p-[2px] transition-all duration-300 ${
                  tzMode === 'user' ? theme.switchActiveTrackClass : theme.switchIdleTrackClass
                }`}
              >
                <motion.span
                  initial={false}
                  animate={{ x: tzMode === 'user' ? 12 : 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 }
                  }
                  className="block w-3 h-3 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                />
              </span>
              <span
                className={`text-[10px] font-mono-num font-semibold leading-none transition-colors ${
                  tzMode === 'user' ? 'text-white' : 'text-white/65'
                }`}
              >
                {userRightLabel}
              </span>
            </button>
          </div>
        </div>

        {cockpitTab === 'celestial' ? (
          <CelestialPlannerPanel
            lang={lang}
            activeStopId={activeStopId}
            selectedDay={selectedDay}
            activeTimeZone={activeTimeZone}
            activeTzLabel={activeTzLabel}
            focusRequest={celestialFocusRequest}
            onSelectStop={onSelectStop}
            onJumpToDay={onJumpToDay}
          />
        ) : (
          <>
        {/* CALM, SPACIOUS HERO STAGE WITH SMOOTH DAY-SWITCH FADE & SKELETON LOADER */}
        <AnimatePresence mode="wait">
          {isSwitchingDay ? (
            <motion.div
              key="weather-day-skeleton"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, transition: { duration: 0.12, ease: 'easeOut' } }
              }
              transition={{ duration: 0.12, ease: 'easeOut' }}
            >
              <WeatherDayHeroSkeleton />
            </motion.div>
          ) : (
            <motion.div
              key={`${activeMeta.id}-${focusedDay?.date ?? 'cur'}-${atmosphere}-${tzMode}`}
              data-weather-day-active={focusedDay?.date ?? 'cur'}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, y: -3, transition: { duration: 0.1, ease: 'easeOut' } }
              }
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center py-1"
            >
            {/* Left 5 Cols: Floating Luminous Halo Emblem + Single Clean Temperature Cluster */}
            <div className="lg:col-span-5 flex items-center gap-5 sm:gap-6">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
                {prefersReducedMotion ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 rounded-full blur-xl opacity-65"
                    style={{ background: theme.glowColor }}
                  />
                ) : (
                  <>
                    {/* Outer breathing floating luminous halo */}
                    <motion.span
                      aria-hidden="true"
                      animate={{
                        scale: [0.92, 1.24, 0.92],
                        opacity: [0.38, 0.78, 0.38],
                        x: [-2, 2.5, -2],
                        y: [2, -3.5, 2],
                      }}
                      transition={{
                        duration: 5.8,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="pointer-events-none absolute -inset-2 rounded-full blur-xl will-change-transform"
                      style={{ background: theme.glowColor }}
                    />

                    {/* Soft floating concentric halo ring */}
                    <motion.span
                      aria-hidden="true"
                      animate={{
                        scale: [0.94, 1.16, 0.94],
                        opacity: [0.16, 0.44, 0.16],
                        y: [1.5, -2.5, 1.5],
                      }}
                      transition={{
                        duration: 6.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="pointer-events-none absolute inset-0 rounded-full border will-change-transform"
                      style={{ borderColor: theme.accentStroke }}
                    />

                    {/* Subtle orbital particle drift around hero emblem */}
                    <AnimatePresence>
                      {particlesEnabled && (
                        <motion.span
                          key="hero-emblem-particles"
                          aria-hidden="true"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          className="pointer-events-none absolute -inset-2"
                        >
                          {HERO_EMBLEM_DRIFT_PARTICLES.map((pt, idx) => {
                            const color =
                              idx % 2 === 0 ? theme.particlePrimary : theme.particleSecondary;
                            return (
                              <motion.span
                                key={idx}
                                className="absolute rounded-full will-change-transform"
                                style={{
                                  left: pt.left,
                                  top: pt.top,
                                  width: pt.size,
                                  height: pt.size,
                                  backgroundColor: color,
                                  boxShadow: `0 0 5px ${color}`,
                                }}
                                animate={{
                                  x: [0, pt.dx, -pt.dx * 0.35, 0],
                                  y: [0, pt.dy, pt.dy * 0.4, 0],
                                  scale: [0.75, 1.25, 0.85, 0.75],
                                  opacity: [0, pt.peak, pt.peak * 0.55, 0],
                                }}
                                transition={{
                                  duration: pt.duration,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: pt.delay,
                                }}
                              />
                            );
                          })}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </>
                )}

                <WeatherGlyph
                  kind={heroVisualIcon}
                  variant="hero"
                  className="relative w-16 h-16 sm:w-20 sm:h-20"
                  onDark
                  animate
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-num tabular-nums text-5xl sm:text-[54px] font-semibold tracking-tight leading-none text-white">
                    {formatTemp(heroTemp, unit)}
                  </span>
                  <span className="text-xs font-medium text-white/70">
                    {heroSubLabel}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm text-white/90">
                  <span className="font-medium">{t(focusedWmo.label, lang)}</span>
                  {focusedDay && (
                    <>
                      <span className="text-white/35" aria-hidden="true">·</span>
                      <span className="font-mono-num tabular-nums text-white/80">
                        H {formatTemp(focusedDay.tempMax, unit)} / L {formatTemp(focusedDay.tempMin, unit)}
                      </span>
                    </>
                  )}
                </div>

                {focusedDay && (
                  <div className="mt-1 text-xs text-white/65">
                    {formatDayShort(focusedDay.date, clampedIdx, lang).weekday} ·{' '}
                    <span className="font-mono-num">
                      {formatDayShort(focusedDay.date, clampedIdx, lang).dateLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right 7 Cols: 3 Essential Metrics + Advisory & Quiet Moon Link */}
            <div className="lg:col-span-7 space-y-4">
              <dl className="grid grid-cols-3 gap-4 pb-4 border-b border-white/12">
                <div>
                  <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'Feels Like', 'અનુભવ', 'महसूस')}</span>
                  </dt>
                  <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                    {formatTemp(
                      clampedIdx === 0
                        ? heroZoneSnap.apparentTemperature
                        : activeSnap.current.apparentTemperature,
                      unit,
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'Humidity', 'ભેજ', 'नमी')}</span>
                  </dt>
                  <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                    {Math.round(activeSnap.current.humidity)}%
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] text-white/65 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'Wind', 'પવન', 'हवा')}</span>
                  </dt>
                  <dd className="mt-1 font-mono-num tabular-nums text-base sm:text-lg font-semibold text-white">
                    {Math.round(
                      clampedIdx === 0
                        ? heroZoneSnap.windSpeed
                        : focusedDay?.windSpeedMax ?? heroZoneSnap.windSpeed,
                    )}{' '}
                    km/h <span className="text-xs font-normal text-white/75">{formatWindDirection(activeSnap.current.windDirection, lang)}</span>
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed">
                  {buildWeatherAdvisory(activeSnap, lang)}
                </p>

                {/* Single Dedicated Day 4 · White Rann Stargazing Moonphase Badge */}
                <div className="relative inline-block">
                  {!prefersReducedMotion && (
                    <>
                      {/* Wide outer floating two-tone lunar halo */}
                      <motion.span
                        aria-hidden="true"
                        animate={{
                          opacity: [0.3, 0.72, 0.3],
                          scale: [0.95, 1.11, 0.95],
                          x: [-4, 4, -4],
                          y: [2.5, -4, 2.5],
                        }}
                        transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none -inset-x-6 -inset-y-3.5 absolute rounded-full blur-xl will-change-transform"
                        style={{
                          background:
                            'radial-gradient(ellipse at 20% 50%, rgba(253, 230, 138, 0.36), rgba(165, 180, 252, 0.22) 56%, transparent 100%)',
                        }}
                      />

                      {/* Ethereal floating outer halo ring */}
                      <motion.span
                        aria-hidden="true"
                        animate={{
                          scale: [0.98, 1.065, 0.98],
                          opacity: [0.14, 0.45, 0.14],
                          y: [1.5, -2.5, 1.5],
                        }}
                        transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none -inset-1.5 absolute rounded-full border border-amber-200/25 will-change-transform"
                      />

                      {/* Luminous orbital stardust drifting smoothly around halo */}
                      <AnimatePresence>
                        {particlesEnabled && (
                          <motion.span
                            key="badge-orbit-particles"
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="pointer-events-none absolute inset-0"
                          >
                            {HALO_ORBIT_PARTICLES.map((pt, idx) => (
                              <motion.span
                                key={idx}
                                className="absolute rounded-full will-change-transform"
                                style={{
                                  left: pt.left,
                                  top: pt.top,
                                  width: pt.size,
                                  height: pt.size,
                                  backgroundColor: pt.color,
                                  boxShadow: `0 0 6px ${pt.color}`,
                                }}
                                animate={{
                                  x: [0, pt.dx * 0.65, pt.dx, -pt.dx * 0.35, 0],
                                  y: [0, pt.dy * 0.55, pt.dy, pt.dy * 0.4, 0],
                                  scale: [0.75, 1.28, 0.95, 1.1, 0.75],
                                  opacity: [0.05, pt.peak, pt.peak * 0.7, 0.15, 0.05],
                                }}
                                transition={{
                                  duration: pt.duration,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: pt.delay,
                                }}
                              />
                            ))}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </>
                  )}

                  <motion.button
                    type="button"
                    onClick={() => {
                      onSelectStop('dhordo');
                      setCelestialFocusRequest({
                        dayNumber: 4,
                        viewpointId: 'dhordo',
                        dateMode: 'trip',
                        nonce: Date.now(),
                      });
                      setCockpitTab('celestial');
                    }}
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            y: [0, -3.2, -1.0, -2.6, 0],
                            x: [0, 1.1, 0, -1.1, 0],
                          }
                    }
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { duration: 7.2, repeat: Infinity, ease: 'easeInOut' }
                    }
                    className="relative inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.09] backdrop-blur-xs border border-indigo-200/35 hover:bg-white/[0.15] hover:border-amber-200/60 text-left transition-colors cursor-pointer group will-change-transform shadow-[0_0_20px_rgba(253,230,138,0.12)]"
                  >
                    {!prefersReducedMotion && (
                      <>
                        {/* Smooth inner floating ambient lunar halo */}
                        <motion.span
                          aria-hidden="true"
                          animate={{
                            opacity: [0.28, 0.66, 0.28],
                            scale: [0.96, 1.08, 0.96],
                            x: [-2.5, 3, -2.5],
                            y: [2, -2.5, 2],
                          }}
                          transition={{ duration: 6.0, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none -inset-2.5 absolute rounded-full blur-lg will-change-transform"
                          style={{
                            background:
                              'radial-gradient(ellipse at 20% 50%, rgba(253, 230, 138, 0.36), rgba(165, 180, 252, 0.20) 58%, transparent 100%)',
                          }}
                        />

                        {/* Seamless breathing outer border halo */}
                        <motion.span
                          aria-hidden="true"
                          animate={{
                            scale: [0.99, 1.045, 0.99],
                            opacity: [0.2, 0.52, 0.2],
                          }}
                          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute -inset-0.5 rounded-full border border-indigo-200/45 will-change-transform"
                        />

                        {/* Clipped soft luminance sheen & subtle particle drift inside badge */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
                        >
                          <motion.span
                            animate={{ x: ['-120%', '140%'], opacity: [0, 0.36, 0] }}
                            transition={{
                              duration: 7.0,
                              repeat: Infinity,
                              repeatDelay: 1.8,
                              ease: 'easeInOut',
                            }}
                            className="absolute inset-y-0 w-1/2"
                            style={{
                              background:
                                'linear-gradient(105deg, transparent 0%, rgba(253, 230, 138, 0.22) 50%, transparent 100%)',
                            }}
                          />

                          <AnimatePresence>
                            {particlesEnabled && (
                              <motion.span
                                key="badge-inner-particles"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                className="absolute inset-0"
                              >
                                {BADGE_STARDUST_PARTICLES.map((pt, idx) => (
                                  <motion.span
                                    key={idx}
                                    className="absolute rounded-full will-change-transform"
                                    style={{
                                      left: pt.left,
                                      top: pt.top,
                                      width: pt.size,
                                      height: pt.size,
                                      backgroundColor: pt.color,
                                      boxShadow: `0 0 5px ${pt.color}`,
                                    }}
                                    animate={{
                                      x: [0, pt.dx * 0.6, pt.dx, 0],
                                      y: [0, pt.dy * 0.7, pt.dy, 0],
                                      scale: [0.7, 1.25, 0.9, 0.7],
                                      opacity: [0.05, pt.peak, pt.peak * 0.6, 0.05],
                                    }}
                                    transition={{
                                      duration: pt.duration,
                                      repeat: Infinity,
                                      ease: 'easeInOut',
                                      delay: pt.delay,
                                    }}
                                  />
                                ))}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </span>
                      </>
                    )}
                    <MoonPhaseSvg
                      illuminationPct={whiteRannDay4Moon.illuminationPct}
                      isWaxing={whiteRannDay4Moon.isWaxing}
                      size="sm"
                      pulseGlow
                      lang={lang}
                    />
                    <span className="relative inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-indigo-100">
                        <Sparkles className="w-3 h-3 text-amber-200 shrink-0" aria-hidden="true" />
                        <span>
                          {tr(
                            lang,
                            'Day 4 · White Rann Stargazing',
                            'દિવસ ૪ · સફેદ રણ સ્ટારગેઝિંગ',
                            'दिन 4 · सफ़ेद रण स्टारगेज़िंग',
                          )}
                        </span>
                      </span>
                      <span className="text-white/35" aria-hidden="true">·</span>
                      <span className="font-mono-num tabular-nums text-[#FDE68A] font-semibold">
                        {whiteRannDay4Moon.illuminationPct}%{' '}
                        <span className="font-sans font-normal text-white/80">
                          {t(whiteRannDay4Moon.moonPhaseLabel, lang)}
                        </span>
                      </span>
                      <span className="text-white/35 hidden sm:inline" aria-hidden="true">·</span>
                      <span className="font-mono-num text-[11px] text-white/70 group-hover:text-amber-200 transition-colors">
                        {tr(lang, 'Dec 22 →', '૨૨ ડિસે →', '22 दिसं →')}
                      </span>
                    </span>
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
          )}
        </AnimatePresence>

        {/* FULL-WIDTH SEAMLESS 7-DAY TEMPERATURE WAVE & INTERACTIVE DAY STRIP */}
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
                      onClick={() => {
                        if (i !== clampedIdx) {
                          triggerDaySwitchTransition();
                          setSelectedDayIdx(i);
                        }
                      }}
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
                    i === 0 ? heroZoneSnap.weatherCode : d.weatherCode,
                    i === 0 ? heroZoneSnap.temperature : d.tempMax,
                    i === 0 ? atmosphere : 'day',
                  );
                  const isActive = i === clampedIdx;
                  const isPlanned = d.date === activeMeta.plannedDateIso;
                  return (
                    <motion.button
                      key={`${activeMeta.id}-${selectedDay ?? 'route'}-${d.date}`}
                      type="button"
                      data-weather-day-btn={d.date}
                      onClick={() => {
                        if (i !== clampedIdx) {
                          triggerDaySwitchTransition();
                          setSelectedDayIdx(i);
                        }
                      }}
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
                        ease: [0.16, 1, 0.3, 1],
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

        {/* QUIET SINGLE-LINE ROUTE STOP SELECTOR (Zero Box Clutter) */}
        <div className="pt-2 border-t border-white/12 flex items-center gap-4 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {WEATHER_ROUTE_STOPS.map((stop) => {
            const snap = data.stops[stop.id];
            if (!snap) return null;
            const isSelected = stop.id === activeMeta.id;
            const stopDay = snap.daily[clampedIdx] ?? snap.daily[0];
            const stopZoneSnap = resolveZoneSnapshot(snap, tzMode, zoneTime);
            const stopTemp =
              clampedIdx === 0
                ? stopZoneSnap.temperature
                : stopDay?.tempMax ?? stopZoneSnap.temperature;

            return (
              <button
                key={stop.id}
                type="button"
                data-weather-stop-btn={stop.id}
                onClick={() => {
                  if (stop.id !== activeMeta.id) {
                    onSelectStop(stop.id);
                  }
                }}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1.5 py-1.5 border-b-2 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-amber-300 text-white font-semibold'
                    : 'border-transparent text-white/60 hover:text-white/95'
                }`}
              >
                <span>{t(stop.name, lang)}</span>
                <span
                  className={`font-mono-num tabular-nums ${
                    isSelected ? 'text-amber-200' : 'text-white/45'
                  }`}
                >
                  {formatTemp(stopTemp, unit)}
                </span>
              </button>
            );
          })}
        </div>
          </>
        )}
      </div>
    </div>
  );
}
