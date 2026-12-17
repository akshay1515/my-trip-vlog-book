import type { StopWeatherSnapshot } from '../../data/weatherStopsData';

export type WeatherTempUnit = 'C' | 'F';
export type AtmospherePhase = 'dawn' | 'day' | 'evening' | 'night';
export type SkyMode = 'auto' | AtmospherePhase;

export interface AtmosphereTheme {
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

export const ATMOSPHERE_PHASES: AtmospherePhase[] = ['dawn', 'day', 'evening', 'night'];
export const SKY_MODE_ORDER: SkyMode[] = ['auto', 'dawn', 'day', 'evening', 'night'];
export const PARTICLES_STORAGE_KEY = 'kutch_weather_particles_v1';

export const ATMOSPHERE_THEMES: Record<AtmospherePhase, AtmosphereTheme> = {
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

export const STAR_COORDS = [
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

export const SPARKLE_STARS = [
  { x: 19, y: 12, size: 0.95, color: '#F8FAFC', delay: 0.2, duration: 4.2 },
  { x: 41, y: 24, size: 0.8, color: '#FEF3C7', delay: 1.4, duration: 4.8 },
  { x: 61, y: 9, size: 1.05, color: '#E0F2FE', delay: 0.8, duration: 3.9 },
  { x: 77, y: 19, size: 0.9, color: '#F8FAFC', delay: 2.1, duration: 4.5 },
  { x: 89, y: 8, size: 0.85, color: '#FEF3C7', delay: 1.1, duration: 5.1 },
  { x: 28, y: 30, size: 0.75, color: '#E0F2FE', delay: 2.6, duration: 4.4 },
] as const;

export const SKY_DRIFT_PARTICLES = [
  { left: '12%', top: '26%', size: 2.0, dx: 24, dy: -14, duration: 13.5, delay: 0 },
  { left: '26%', top: '62%', size: 2.5, dx: 28, dy: -16, duration: 15.5, delay: 1.4 },
  { left: '44%', top: '22%', size: 2.0, dx: 18, dy: 12, duration: 14.5, delay: 2.6 },
  { left: '58%', top: '54%', size: 2.5, dx: -22, dy: -14, duration: 14.0, delay: 1.1 },
  { left: '72%', top: '30%', size: 2.0, dx: -18, dy: -12, duration: 13.0, delay: 2.2 },
  { left: '84%', top: '64%', size: 2.5, dx: -24, dy: -15, duration: 15.5, delay: 0.7 },
  { left: '36%', top: '76%', size: 2.0, dx: 22, dy: -14, duration: 16.5, delay: 1.9 },
  { left: '91%', top: '42%', size: 1.8, dx: -16, dy: -11, duration: 14.2, delay: 3.1 },
] as const;

export const NIGHT_FLOATING_STAR_PARTICLES = [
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

export const HERO_EMBLEM_DRIFT_PARTICLES = [
  { left: '8%', top: '18%', size: 2.4, dx: 10, dy: -12, duration: 6.4, delay: 0.1, peak: 0.78 },
  { left: '82%', top: '16%', size: 2.0, dx: -9, dy: -11, duration: 7.1, delay: 1.2, peak: 0.7 },
  { left: '90%', top: '72%', size: 2.2, dx: -11, dy: 8, duration: 6.8, delay: 0.7, peak: 0.74 },
  { left: '14%', top: '80%', size: 1.8, dx: 11, dy: -8, duration: 7.5, delay: 1.9, peak: 0.64 },
  { left: '50%', top: '4%', size: 1.8, dx: 7, dy: -10, duration: 6.2, delay: 2.4, peak: 0.68 },
] as const;

export const BADGE_STARDUST_PARTICLES = [
  { left: '6%', top: '22%', size: 2.2, dx: 12, dy: -8, duration: 5.6, delay: 0.2, color: '#FDE68A', peak: 0.85 },
  { left: '16%', top: '78%', size: 2.0, dx: 14, dy: -10, duration: 6.2, delay: 1.1, color: '#E0E7FF', peak: 0.72 },
  { left: '38%', top: '14%', size: 1.8, dx: 16, dy: 6, duration: 6.8, delay: 2.0, color: '#FDE68A', peak: 0.65 },
  { left: '66%', top: '82%', size: 2.0, dx: -12, dy: -9, duration: 6.0, delay: 0.8, color: '#E0E7FF', peak: 0.7 },
  { left: '86%', top: '22%', size: 2.4, dx: 10, dy: -7, duration: 5.4, delay: 1.6, color: '#FDE68A', peak: 0.82 },
  { left: '94%', top: '70%', size: 1.8, dx: -9, dy: -8, duration: 6.6, delay: 2.6, color: '#C7D2FE', peak: 0.64 },
] as const;

export const HALO_ORBIT_PARTICLES = [
  { left: '-3%', top: '16%', size: 2.4, dx: 10, dy: -12, duration: 7.2, delay: 0.1, color: '#FDE68A', peak: 0.8 },
  { left: '22%', top: '-20%', size: 2.0, dx: 14, dy: -7, duration: 8.0, delay: 1.5, color: '#E0E7FF', peak: 0.68 },
  { left: '78%', top: '112%', size: 2.2, dx: -11, dy: -8, duration: 7.6, delay: 0.7, color: '#FDE68A', peak: 0.72 },
  { left: '102%', top: '34%', size: 2.2, dx: 10, dy: -10, duration: 6.8, delay: 2.1, color: '#C7D2FE', peak: 0.74 },
  { left: '52%', top: '-18%', size: 1.8, dx: -9, dy: -6, duration: 7.4, delay: 2.9, color: '#FDE68A', peak: 0.65 },
] as const;

export function getTimeInZone(timeZone: string): {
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

export function resolveLiveAtmosphere(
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

export function resolveZoneSnapshot(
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

export function computeSmoothPath(points: Array<{ x: number; y: number }>): string {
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
