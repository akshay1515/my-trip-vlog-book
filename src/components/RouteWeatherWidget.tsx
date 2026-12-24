import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  BookmarkCheck,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  RefreshCw,
  Sun,
  Thermometer,
  WifiOff,
} from 'lucide-react';
import {
  WEATHER_ROUTE_STOPS,
  type RouteWeatherResponse,
  type WeatherIconKind,
  type WeatherRouteStop,
} from '../data/weatherStopsData';
import { fetchRouteWeatherWithFallback } from '../infrastructure/api/weatherGateway';
import { geocodePlaceFree } from '../services/freeNavigationService';
import { t, tr } from '../data/tripData';
import { readWeatherCache, writeWeatherCache } from '../utils/weatherCache';
import { WeatherDesignCockpit } from './WeatherDesignsPreview';
import type { JourneyStatus, JourneyWeatherSnapshot, Lang, TripDay, TripMeta } from '../types/trip';

interface RouteWeatherWidgetProps {
  lang: Lang;
  tripDays?: TripDay[];
  tripMeta?: TripMeta;
  isKutchTrip?: boolean;
  selectedDay?: number;
  onJumpToDay: (dayNumber: number) => void;
  journeyStatus?: JourneyStatus;
  weatherLog?: JourneyWeatherSnapshot[];
  onCaptureWeatherNow?: (payload?: RouteWeatherResponse | null) => void;
  onJumpToWeatherArchive?: () => void;
  onWeatherDataUpdate?: (payload: RouteWeatherResponse) => void;
}

type TempUnit = 'C' | 'F';
export type TimezoneMode = 'place' | 'user';

const PLACE_TIMEZONE = 'Asia/Kolkata';

function detectUserTimeZone(): { timeZone: string; shortLabel: string } {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || PLACE_TIMEZONE;
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    const shortName = parts.find((p) => p.type === 'timeZoneName')?.value?.trim();
    return {
      timeZone: tz,
      shortLabel: shortName && shortName.length <= 10 ? shortName : 'Local',
    };
  } catch {
    return { timeZone: PLACE_TIMEZONE, shortLabel: 'IST' };
  }
}

function formatTemp(celsius: number, unit: TempUnit): string {
  const val = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(val)}°`;
}

function HeroWeatherSvg({ kind, className }: { kind: WeatherIconKind; className: string }) {
  switch (kind) {
    case 'sun':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="heroSunOrb" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </radialGradient>
          </defs>
          <g stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" opacity="0.9">
            <line x1="32" y1="6" x2="32" y2="12" />
            <line x1="32" y1="52" x2="32" y2="58" />
            <line x1="6" y1="32" x2="12" y2="32" />
            <line x1="52" y1="32" x2="58" y2="32" />
            <line x1="13.6" y1="13.6" x2="17.8" y2="17.8" />
            <line x1="46.2" y1="46.2" x2="50.4" y2="50.4" />
            <line x1="50.4" y1="13.6" x2="46.2" y2="17.8" />
            <line x1="17.8" y1="46.2" x2="13.6" y2="50.4" />
          </g>
          <circle cx="32" cy="32" r="14.5" fill="url(#heroSunOrb)" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="heroMoonGrad" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="60%" stopColor="#DBEAFE" />
              <stop offset="100%" stopColor="#93C5FD" />
            </linearGradient>
          </defs>
          <path
            d="M41.5 43.5C31.5 43.5 23.5 35.5 23.5 25.5C23.5 19.8 26.2 14.7 30.4 11.4C20.5 12.6 13 21 13 31.2C13 42.2 21.8 51 32.8 51C41 51 48 46.1 51.1 39C48.2 41.8 45 43.5 41.5 43.5Z"
            fill="url(#heroMoonGrad)"
          />
          <path d="M46 15L47.4 18.6L51 20L47.4 21.4L46 25L44.6 21.4L41 20L44.6 18.6Z" fill="#FEF08A" />
          <circle cx="52" cy="29" r="1.8" fill="#E0F2FE" />
        </svg>
      );
    case 'partly-cloudy':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="heroPartlySun" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </radialGradient>
            <linearGradient id="heroCloudFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="23" r="11" fill="url(#heroPartlySun)" />
          <path
            d="M21 48H46C51 48 55 44 55 39C55 34.4 51.5 30.6 47 30.1C45.5 23.8 39.8 19 33 19C25.3 19 19 25.3 19 33C19 33.4 19 33.7 19.1 34.1C15.6 34.9 13 38 13 41.7C13 45.2 16.5 48 21 48Z"
            fill="url(#heroCloudFill)"
          />
        </svg>
      );
    case 'partly-cloudy-night':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="heroNightMoon" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#93C5FD" />
            </linearGradient>
            <linearGradient id="heroNightCloud" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <path
            d="M27.5 28.5C22.2 28.5 18 24.3 18 19C18 16 19.4 13.3 21.6 11.5C16.3 12.1 12.2 16.6 12.2 22C12.2 27.8 17 32.5 22.8 32.5C27.2 32.5 30.9 29.9 32.6 26.1C31 27.6 29.3 28.5 27.5 28.5Z"
            fill="url(#heroNightMoon)"
          />
          <path
            d="M22 49H47C51.8 49 55.5 45.2 55.5 40.5C55.5 36.1 52.2 32.5 47.9 32C46.4 26 41 21.5 34.5 21.5C27.1 21.5 21 27.6 21 35.1C17.2 35.9 14.5 39.2 14.5 43C14.5 46.3 17.8 49 22 49Z"
            fill="url(#heroNightCloud)"
          />
        </svg>
      );
    case 'cloudy':
    case 'fog':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="heroOvercast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
          <path
            d="M19 45H46C51 45 55 41 55 36C55 31.3 51.4 27.4 46.8 27C45.3 20.7 39.6 16 32.8 16C25 16 18.6 22.3 18.6 30.1C18.6 30.4 18.6 30.7 18.7 31C14.8 31.8 12 35.2 12 39.2C12 42.4 15.1 45 19 45Z"
            fill="url(#heroOvercast)"
          />
          {kind === 'fog' && (
            <g stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" opacity="0.85">
              <line x1="16" y1="51" x2="48" y2="51" />
              <line x1="22" y1="56" x2="42" y2="56" />
            </g>
          )}
        </svg>
      );
    case 'drizzle':
    case 'rain':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M19 40H46C51 40 55 36 55 31C55 26.3 51.4 22.4 46.8 22C45.3 15.7 39.6 11 32.8 11C25 11 18.6 17.3 18.6 25.1C18.6 25.4 18.6 25.7 18.7 26C14.8 26.8 12 30.2 12 34.2C12 37.4 15.1 40 19 40Z"
            fill="#E2E8F0"
          />
          <g stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round">
            <line x1="24" y1="45" x2="21" y2="53" />
            <line x1="34" y1="45" x2="31" y2="54" />
            <line x1="44" y1="45" x2="41" y2="53" />
          </g>
        </svg>
      );
    case 'storm':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M19 39H46C51 39 55 35 55 30C55 25.3 51.4 21.4 46.8 21C45.3 14.7 39.6 10 32.8 10C25 10 18.6 16.3 18.6 24.1C18.6 24.4 18.6 24.7 18.7 25C14.8 25.8 12 29.2 12 33.2C12 36.4 15.1 39 19 39Z"
            fill="#CBD5E1"
          />
          <path d="M35 37L27 49H34L31 58L41 45H34L37 37Z" fill="#FBBF24" />
        </svg>
      );
  }
}

function WeatherGlyph({
  kind,
  className = 'w-5 h-5',
  onDark = false,
  animate = false,
  phaseDelay = 0,
  variant = 'compact',
}: {
  kind: WeatherIconKind;
  className?: string;
  onDark?: boolean;
  animate?: boolean;
  phaseDelay?: number;
  variant?: 'hero' | 'compact';
}) {
  const prefersReducedMotion = useReducedMotion();

  const iconEl =
    variant === 'hero' ? (
      <HeroWeatherSvg kind={kind} className={className} />
    ) : (() => {
        switch (kind) {
          case 'sun':
            return (
              <Sun
                className={`${className} ${onDark ? 'text-amber-300' : 'text-[#C97D20]'}`}
                aria-hidden="true"
              />
            );
          case 'moon':
            return (
              <Moon
                className={`${className} ${onDark ? 'text-sky-100' : 'text-[#1D3557]'}`}
                aria-hidden="true"
              />
            );
          case 'partly-cloudy':
            return (
              <CloudSun
                className={`${className} ${onDark ? 'text-amber-200' : 'text-[#B7791F]'}`}
                aria-hidden="true"
              />
            );
          case 'partly-cloudy-night':
            return (
              <CloudMoon
                className={`${className} ${onDark ? 'text-sky-200' : 'text-[#1D3557]'}`}
                aria-hidden="true"
              />
            );
          case 'cloudy':
            return (
              <Cloud
                className={`${className} ${onDark ? 'text-slate-200' : 'text-[#6B6359]'}`}
                aria-hidden="true"
              />
            );
          case 'fog':
            return (
              <CloudFog
                className={`${className} ${onDark ? 'text-slate-300' : 'text-[#7C746A]'}`}
                aria-hidden="true"
              />
            );
          case 'drizzle':
            return (
              <CloudDrizzle
                className={`${className} ${onDark ? 'text-sky-300' : 'text-[#1D3557]'}`}
                aria-hidden="true"
              />
            );
          case 'rain':
            return (
              <CloudRain
                className={`${className} ${onDark ? 'text-sky-300' : 'text-[#1D3557]'}`}
                aria-hidden="true"
              />
            );
          case 'storm':
            return (
              <CloudLightning
                className={`${className} ${onDark ? 'text-orange-300' : 'text-[#9A3412]'}`}
                aria-hidden="true"
              />
            );
        }
      })();

  if (!animate || prefersReducedMotion) {
    return iconEl;
  }

  const ambientConfig = (() => {
    switch (kind) {
      case 'sun':
        return {
          animate: { y: [0, -2.5, 0], scale: [1, 1.09, 1], rotate: [0, 7, 0] },
          duration: 4.2,
          haloColor: 'bg-amber-300/28',
        };
      case 'moon':
        return {
          animate: { y: [0, -2.4, 0], scale: [1, 1.06, 1], rotate: [0, -5, 0] },
          duration: 4.8,
          haloColor: 'bg-sky-200/25',
        };
      case 'partly-cloudy':
        return {
          animate: { y: [0, -2.5, 0], scale: [1, 1.06, 1] },
          duration: 4.6,
          haloColor: 'bg-amber-200/20',
        };
      case 'partly-cloudy-night':
        return {
          animate: { y: [0, -2.2, 0], scale: [1, 1.05, 1] },
          duration: 4.8,
          haloColor: 'bg-sky-300/20',
        };
      case 'cloudy':
      case 'fog':
        return {
          animate: { x: [0, 1.8, 0], y: [0, -1.8, 0], opacity: [0.86, 1, 0.86] },
          duration: 5.0,
          haloColor: null,
        };
      case 'drizzle':
      case 'rain':
        return {
          animate: { y: [0, -2.2, 0], scale: [1, 1.05, 1], opacity: [0.86, 1, 0.86] },
          duration: 3.4,
          haloColor: 'bg-sky-300/20',
        };
      case 'storm':
        return {
          animate: { y: [0, -2.2, 0], scale: [1, 1.11, 1], opacity: [0.82, 1, 0.82] },
          duration: 3.0,
          haloColor: 'bg-orange-300/25',
        };
    }
  })();

  return (
    <span className="relative inline-flex items-center justify-center shrink-0">
      {ambientConfig.haloColor && (
        <motion.span
          aria-hidden="true"
          animate={
            variant === 'hero'
              ? {
                  scale: [0.88, 1.32, 0.88],
                  opacity: [0.24, 0.56, 0.24],
                  y: [1.5, -2.5, 1.5],
                  x: [-1, 1.5, -1],
                }
              : {
                  scale: [0.85, 1.25, 0.85],
                  opacity: [0.22, 0.48, 0.22],
                }
          }
          transition={{
            duration: ambientConfig.duration,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: phaseDelay,
          }}
          className={`pointer-events-none absolute inset-0 rounded-full blur-[7px] will-change-transform ${ambientConfig.haloColor}`}
        />
      )}
      <motion.span
        className="relative inline-flex items-center justify-center will-change-transform"
        animate={ambientConfig.animate}
        transition={{
          duration: ambientConfig.duration,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: phaseDelay,
        }}
      >
        {iconEl}
      </motion.span>
    </span>
  );
}

function formatDayShort(
  isoDate: string,
  index: number,
  lang: Lang,
): { weekday: string; dateLabel: string } {
  const [y, m, d] = isoDate.split('-').map((n) => Number.parseInt(n, 10));
  const dateObj = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  const locale = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';

  const weekday =
    index === 0
      ? tr(lang, 'Today', 'આજે', 'आज')
      : index === 1
        ? tr(lang, 'Tomorrow', 'કાલે', 'कल')
        : new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(dateObj);

  const dateLabel = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(dateObj);

  return { weekday, dateLabel };
}

function formatUpdatedTime(
  iso: string,
  lang: Lang,
  includeDate = false,
  timeZone = PLACE_TIMEZONE,
): string {
  try {
    const locale = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    return new Intl.DateTimeFormat(locale, {
      ...(includeDate ? { day: 'numeric', month: 'short' } : {}),
      hour: 'numeric',
      minute: '2-digit',
      timeZone,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

// Live weather fetch delegates to infrastructure/api/weatherGateway + domain/weather/openMeteoMapper

export function RouteWeatherWidget({
  lang,
  tripDays = [],
  tripMeta,
  isKutchTrip = true,
  selectedDay,
  onJumpToDay,
  journeyStatus,
  weatherLog = [],
  onCaptureWeatherNow,
  onJumpToWeatherArchive,
  onWeatherDataUpdate,
}: RouteWeatherWidgetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [justLoggedNow, setJustLoggedNow] = useState(false);
  const [userTz] = useState(() => detectUserTimeZone());
  const [tzMode, setTzMode] = useState<TimezoneMode>('place');
  const activeTimeZone = tzMode === 'place' ? PLACE_TIMEZONE : userTz.timeZone;
  const activeTzShort = tzMode === 'place' ? 'IST' : userTz.shortLabel;

  const cacheScope = tripMeta?.id || 'kutch-yatra-2026';
  const [resolvedStops, setResolvedStops] = useState<WeatherRouteStop[]>(() =>
    isKutchTrip ? WEATHER_ROUTE_STOPS : [],
  );
  const [activeStopId, setActiveStopId] = useState<string>('bhuj');
  const [unit, setUnit] = useState<TempUnit>('C');
  const [initialCache] = useState(() => readWeatherCache(cacheScope));
  const [data, setData] = useState<RouteWeatherResponse | null>(() => initialCache?.payload ?? null);
  const [loading, setLoading] = useState<boolean>(() => !initialCache);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    () => (typeof navigator !== 'undefined' ? navigator.onLine : true),
  );
  const [usingOfflineCache, setUsingOfflineCache] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine && Boolean(initialCache),
  );
  const [cacheSavedAt, setCacheSavedAt] = useState<string | null>(
    () => initialCache?.savedAt ?? null,
  );

  // Resolve weather checkpoints for the active trip (Kutch uses static curated coords; custom trips geocode destination + key day stops)
  useEffect(() => {
    if (isKutchTrip) {
      setResolvedStops(WEATHER_ROUTE_STOPS);
      return;
    }

    let cancelled = false;
    const candidates: Array<{
      id: string;
      dayNumber: number;
      query: string;
      label: string;
    }> = [];
    const seen = new Set<string>();

    const addCandidate = (dayNumber: number, query: string, label: string) => {
      const cleaned = query.trim();
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      candidates.push({
        id: `trip-stop-${dayNumber}-${candidates.length}`,
        dayNumber,
        query: cleaned,
        label: label.trim() || cleaned,
      });
    };

    if (tripMeta?.destination) {
      addCandidate(1, tripMeta.destination, tripMeta.destination);
    }
    for (const day of tripDays) {
      const firstStop = day.stops[0];
      if (firstStop) {
        addCandidate(day.dayNumber, firstStop.mapsQuery || firstStop.title.en, firstStop.title.en);
      } else if (day.stayBase.en) {
        addCandidate(day.dayNumber, day.stayBase.en, day.stayBase.en);
      }
      if (candidates.length >= 6) break;
    }

    void (async () => {
      const resolved: WeatherRouteStop[] = [];
      const baseStart = tripMeta?.startDate ? new Date(`${tripMeta.startDate}T09:00:00`) : new Date();
      for (const item of candidates) {
        const pt = await geocodePlaceFree(item.query);
        if (!pt) continue;
        const dt = new Date(baseStart.getTime() + (item.dayNumber - 1) * 86400000);
        const plannedDateIso = !Number.isNaN(dt.getTime())
          ? dt.toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10);
        resolved.push({
          id: item.id,
          dayNumber: item.dayNumber,
          plannedDateIso,
          lat: pt.lat,
          lon: pt.lng,
          name: { en: item.label, gu: item.label, hi: item.label },
          regionTag: {
            en: `Day ${item.dayNumber}`,
            gu: `દિવસ ${item.dayNumber}`,
            hi: `दिन ${item.dayNumber}`,
          },
          microclimateNote: {
            en: `Live Open-Meteo 7-day forecast for ${item.label}.`,
            gu: `${item.label} માટે ૭-દિવસનું લાઇવ હવામાન.`,
            hi: `${item.label} के लिए 7-दिन का लाइव मौसम पूर्वानुमान।`,
          },
        });
      }

      if (cancelled) return;
      if (resolved.length > 0) {
        setResolvedStops(resolved);
      } else {
        // Fallback single anchor if offline geocoding found nothing
        setResolvedStops([
          {
            ...WEATHER_ROUTE_STOPS[1],
            id: 'custom-fallback',
            name: {
              en: tripMeta?.destination || 'Trip Route',
              gu: tripMeta?.destination || 'પ્રવાસ રૂટ',
              hi: tripMeta?.destination || 'यात्रा रूट',
            },
          },
        ]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isKutchTrip, tripDays, tripMeta?.destination, tripMeta?.id, tripMeta?.startDate]);

  useEffect(() => {
    if (resolvedStops.length === 0) return;
    if (!resolvedStops.some((s) => s.id === activeStopId)) {
      setActiveStopId(resolvedStops[0].id);
    }
  }, [resolvedStops, activeStopId]);

  useEffect(() => {
    const cached = readWeatherCache(cacheScope);
    if (cached) {
      setData(cached.payload);
      setCacheSavedAt(cached.savedAt);
      setLoading(false);
    } else {
      setData(null);
      setCacheSavedAt(null);
      setLoading(true);
    }
  }, [cacheScope]);

  useEffect(() => {
    if (data && onWeatherDataUpdate) {
      onWeatherDataUpdate(data);
    }
  }, [data, onWeatherDataUpdate]);

  const restoreCachedForecast = useCallback((): boolean => {
    const cached = readWeatherCache(cacheScope);
    if (cached) {
      setData(cached.payload);
      setCacheSavedAt(cached.savedAt);
      setUsingOfflineCache(true);
      setErrorMsg(null);
      return true;
    }
    return false;
  }, [cacheScope]);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      if (!isKutchTrip && resolvedStops.length === 0) return;

      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading((prev) => prev && !readWeatherCache(cacheScope));
      }
      setErrorMsg(null);

      // If browser reports offline, serve saved localStorage snapshot immediately
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const restored = restoreCachedForecast();
        if (!restored) {
          setErrorMsg(
            tr(
              lang,
              'You are offline. Connect once to cache the 7-day forecast for offline viewing.',
              'તમે ઓફલાઇન છો. ઓફલાઇન જોવા માટે એકવાર ઇન્ટરનેટથી હવામાન લોડ કરો.',
              'आप ऑफ़लाइन हैं। ऑफ़लाइन देखने के लिए एक बार इंटरनेट से मौसम लोड करें।',
            ),
          );
        }
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        const parsed = await fetchRouteWeatherWithFallback({
          forceRefresh,
          directDays: 7,
          stops: resolvedStops,
          isKutchTrip,
        });
        const saved = writeWeatherCache(parsed, cacheScope);
        setData(parsed);
        setUsingOfflineCache(false);
        setCacheSavedAt(saved?.savedAt ?? parsed.fetchedAt);
      } catch (err) {
        if (!restoreCachedForecast()) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Unable to load live weather forecast.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cacheScope, isKutchTrip, lang, resolvedStops, restoreCachedForecast],
  );

  useEffect(() => {
    void loadWeather(false);
  }, [loadWeather]);

  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      restoreCachedForecast();
    };
    const handleOnline = () => {
      setIsOnline(true);
      void loadWeather(false);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [loadWeather, restoreCachedForecast]);

  // Gently sync the selected weather stop when the user switches days on the route map
  useEffect(() => {
    if (!selectedDay || resolvedStops.length === 0) return;
    const match = resolvedStops.find((s) => s.dayNumber === selectedDay && s.id !== 'ahmedabad');
    if (match) {
      setActiveStopId(match.id);
    }
  }, [resolvedStops, selectedDay]);

  return (
    <section
      id="weather"
      aria-labelledby="weather-heading"
      className="py-12 sm:py-14 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#12100E]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Section Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '03. Climate & Sky', '૦૩. હવામાન અને આકાશ', '03. मौसम और आकाश')}
            </p>
            <h2
              id="weather-heading"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6] text-balance"
            >
              {isKutchTrip
                ? tr(
                    lang,
                    'Kutch Route Climate & Sky',
                    'કચ્છ રૂટનું હવામાન અને આકાશ',
                    'कच्छ रूट मौसम और आकाश',
                  )
                : tr(
                    lang,
                    `${tripMeta?.destination || 'Route'} Climate & Sky`,
                    `${tripMeta?.destination || 'રૂટ'} હવામાન અને આકાશ`,
                    `${tripMeta?.destination || 'रूट'} मौसम और आकाश`,
                  )}
            </h2>
            <p className="mt-1 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {isKutchTrip
                ? tr(
                    lang,
                    '7-day forecast, golden hours, and White Rann moon illumination.',
                    '૭-દિવસનું હવામાન, ગોલ્ડન અવર અને સફેદ રણનો ચંદ્રપ્રકાશ.',
                    '7-दिन का मौसम, गोल्डन आवर और सफ़ेद रण की चाँदनी।',
                  )
                : tr(
                    lang,
                    '7-day Open-Meteo forecast and golden hours along your planned stops.',
                    'તમારા પ્લાન કરેલ સ્થળો માટે ૭-દિવસનું લાઇવ હવામાન અને ગોલ્ડન અવર.',
                    'आपकी यात्रा के पड़ावों के लिए 7-दिन का लाइव मौसम और गोल्डन आवर।',
                  )}
            </p>
          </div>

          {/* Minimal Header Controls: °C/°F Unit & Refresh */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={tr(lang, 'Temperature unit', 'તાપમાન એકમ', 'तापमान इकाई')}
              className="inline-flex items-center p-1 rounded-lg bg-[#EFE8DA] dark:bg-[#231F1B] text-xs font-mono-num font-semibold"
            >
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  aria-pressed={unit === u}
                  className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    unit === u
                      ? 'bg-white dark:bg-[#352E28] text-[#1D3557] dark:text-[#F4EFE6] shadow-2xs'
                      : 'text-[#5E564C] dark:text-[#A89E90] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void loadWeather(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-white dark:bg-[#1B1815] text-xs font-medium text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#F4EFE5] dark:hover:bg-[#26211C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{tr(lang, 'Refresh', 'રિફ્રેશ', 'रिफ्रेश')}</span>
            </button>
          </div>
        </div>

        {/* Offline Cached Forecast Notice (when network is unavailable or offline) */}
        {(usingOfflineCache || !isOnline) && data && (
          <div className="mt-4 px-4 py-2.5 rounded-xl border border-[#DFD2BA] dark:border-[#4D3B1D] bg-[#FAF5EB] dark:bg-[#251D11] text-xs text-[#4F473E] dark:text-[#F4C983] flex flex-wrap items-center gap-2">
            <WifiOff className="w-4 h-4 text-[#9A3412] dark:text-[#F07C62] shrink-0" aria-hidden="true" />
            <span>
              {tr(
                lang,
                `Offline cache active — viewing saved forecast (${formatUpdatedTime(cacheSavedAt ?? data.fetchedAt, lang, true, activeTimeZone)} ${activeTzShort}).`,
                `ઓફલાઇન કૅશ ચાલુ — સાચવેલું હવામાન (${formatUpdatedTime(cacheSavedAt ?? data.fetchedAt, lang, true, activeTimeZone)} ${activeTzShort}).`,
                `ऑफ़लाइन कैश सक्रिय — सहेजा गया पूर्वानुमान (${formatUpdatedTime(cacheSavedAt ?? data.fetchedAt, lang, true, activeTimeZone)} ${activeTzShort})।`,
              )}
            </span>
          </div>
        )}

        {/* Main Seamless Atmospheric Cockpit Container */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 rounded-2xl bg-[#101114] border border-[#D8CDB9]/70 dark:border-[#3A332B] overflow-hidden shadow-md"
        >
          {/* Body: Loading / Error / Atmospheric Cockpit */}
          {loading && !data ? (
            <div className="p-6 sm:p-8 space-y-6 animate-pulse text-white" aria-busy="true">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-4 w-44 rounded bg-white/15" />
                  <div className="h-8 w-64 rounded bg-white/15" />
                </div>
                <div className="h-12 w-32 rounded bg-white/15" />
              </div>
              <div className="flex gap-3 overflow-hidden pt-4 border-t border-white/10">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="w-28 h-28 shrink-0 rounded-2xl bg-white/10" />
                ))}
              </div>
            </div>
          ) : errorMsg && !data ? (
            <div className="p-8 text-center space-y-3 bg-white dark:bg-[#1B1815]">
              <AlertCircle className="w-6 h-6 text-[#9A3412] dark:text-[#F07C62] mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1D1A17] dark:text-[#F4EFE6]">
                {tr(
                  lang,
                  'Could not load live route weather right now.',
                  'હાલમાં લાઇવ હવામાન લોડ થઈ શક્યું નથી.',
                  'अभी लाइव मौसम डेटा लोड नहीं हो सका।',
                )}
              </p>
              <p className="text-xs text-[#665E54] dark:text-[#A89E90]">{errorMsg}</p>
              <button
                type="button"
                onClick={() => void loadWeather(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tr(lang, 'Try Again', 'ફરી પ્રયાસ કરો', 'पुनः प्रयास करें')}</span>
              </button>
            </div>
          ) : data ? (
            <WeatherDesignCockpit
              lang={lang}
              data={data}
              unit={unit}
              tzMode={tzMode}
              activeTimeZone={activeTimeZone}
              activeTzLabel={activeTzShort}
              userTzLabel={userTz.shortLabel}
              onToggleTzMode={() => setTzMode((prev) => (prev === 'place' ? 'user' : 'place'))}
              selectedDay={selectedDay}
              activeStopId={activeStopId}
              onSelectStop={setActiveStopId}
              onJumpToDay={onJumpToDay}
              WeatherGlyph={WeatherGlyph}
              formatTemp={formatTemp}
              formatDayShort={formatDayShort}
              routeStops={resolvedStops}
              isKutchTrip={isKutchTrip}
            />
          ) : null}

          {/* Journey Temperature Archiver Strip */}
          {journeyStatus && (journeyStatus.isStarted || journeyStatus.isFinished || weatherLog.length > 0) && (
            <div className="px-5 sm:px-8 py-2.5 border-t border-white/10 bg-[#141312] flex flex-wrap items-center justify-between gap-3 text-[11px] text-white/90">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {journeyStatus.isFinished ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `Journey temps archived (${weatherLog.length} checkpoints)`,
                        `પ્રવાસ તાપમાન સચવાયેલ (${weatherLog.length} નોંધો)`,
                        `यात्रा तापमान सहेजा गया (${weatherLog.length} रिकॉर्ड)`,
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <Thermometer className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `Recording route temps · ${weatherLog.length} saved`,
                        `રૂટ તાપમાન નોંધ · ${weatherLog.length} સાચવેલ`,
                        `रूट तापमान रिकॉर्ड · ${weatherLog.length} सहेजे गए`,
                      )}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {journeyStatus.isStarted && !journeyStatus.isFinished && onCaptureWeatherNow && (
                  <button
                    type="button"
                    onClick={() => {
                      onCaptureWeatherNow(data);
                      setJustLoggedNow(true);
                      window.setTimeout(() => setJustLoggedNow(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Thermometer className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    <span>
                      {justLoggedNow
                        ? tr(lang, 'Saved!', 'સાચવ્યું!', 'सहेजा गया!')
                        : tr(lang, 'Save Temp', 'તાપમાન સાચવો', 'तापमान सहेजें')}
                    </span>
                  </button>
                )}

                {weatherLog.length > 0 && onJumpToWeatherArchive && (
                  <button
                    type="button"
                    onClick={onJumpToWeatherArchive}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <span>
                      {journeyStatus.isFinished
                        ? tr(lang, 'View Archive', 'સાચવેલ જુઓ', 'आर्काइव देखें')
                        : tr(lang, 'Saved Log', 'સાચવેલ લોગ', 'सहेजा लॉग')}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Quiet Integrated Timestamp Footer */}
          {data?.fetchedAt && (
            <div className="px-5 sm:px-8 py-2.5 border-t border-white/10 bg-[#0E0E10] flex flex-wrap items-center justify-between gap-3 text-[11px] text-white/60">
              <span>
                {isKutchTrip
                  ? tr(
                      lang,
                      '8 Kutch & highway checkpoints',
                      '૮ કચ્છ અને હાઇવે પડાવ',
                      '8 कच्छ व हाईवे पड़ाव',
                    )
                  : tr(
                      lang,
                      `${resolvedStops.length} route checkpoints`,
                      `${resolvedStops.length} રૂટ પડાવ`,
                      `${resolvedStops.length} रूट पड़ाव`,
                    )}
              </span>
              <span className="font-mono-num tabular-nums text-white/75">
                {usingOfflineCache
                  ? tr(lang, 'Saved offline', 'ઓફલાઇન સાચવેલ', 'ऑफ़लाइन सहेजा गया')
                  : tr(lang, 'Updated', 'અપડેટ', 'अपडेट')}{' '}
                {formatUpdatedTime(
                  usingOfflineCache ? (cacheSavedAt ?? data.fetchedAt) : data.fetchedAt,
                  lang,
                  usingOfflineCache,
                  activeTimeZone,
                )}{' '}
                {activeTzShort}
              </span>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
