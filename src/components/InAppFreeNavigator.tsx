import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  Circle,
  Compass,
  Crosshair,
  ExternalLink,
  Flag,
  Footprints,
  Fuel,
  HeartPulse,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  Utensils,
  X,
} from 'lucide-react';
import {
  buildFullDayOsmUrl,
  buildOpenStreetMapUrl,
  t,
  tr,
} from '../data/tripData';
import type { LatLngPoint } from '../data/kutchCoordinates';
import {
  computeRouteFree,
  formatDistanceMeters,
  geocodePlaceFree,
  haversineMeters,
  searchNearbyFree,
  searchPlacesFree,
  type FreeAutocompleteItem,
  type FreeNearbyPlace,
  type FreeRouteResult,
  type FreeTravelMode,
} from '../services/freeNavigationService';
import type { InAppNavMode, InAppNavTarget, NearbyPitStopCategory } from '../types/navigation';
import type { CrossedStopRecord, Lang, TripDay, TripStop } from '../types/trip';

interface InAppFreeNavigatorProps {
  lang: Lang;
  tripDays: TripDay[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  crossedStops: Record<string, CrossedStopRecord>;
  onToggleStopCrossed: (stopId: string) => void;
  externalTarget?: InAppNavTarget | null;
  compactHeight?: boolean;
  onJumpToStopCard?: (dayNumber: number, stopId: string) => void;
}

type FreeMapLayerStyle = 'street' | 'satellite' | 'terrain';

interface ResolvedDayStop {
  stop: TripStop;
  index: number;
  location: LatLngPoint;
}

const DEFAULT_BHUJ_CENTER: LatLngPoint = { lat: 23.242, lng: 69.6669 };

const TILE_LAYER_CONFIGS: Record<
  FreeMapLayerStyle,
  { url: string; attribution: string; maxZoom: number }
> = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 18,
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap (CC-BY-SA)',
    maxZoom: 17,
  },
};

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderManeuverIcon(maneuver: string) {
  const m = (maneuver || '').toUpperCase();
  if (m === 'ARRIVE') return <Flag className="w-4 h-4" />;
  if (m.includes('LEFT')) return <ArrowLeft className="w-4 h-4" />;
  if (m.includes('RIGHT')) return <ArrowRight className="w-4 h-4" />;
  if (m.includes('UTURN')) return <RotateCcw className="w-4 h-4" />;
  if (m.includes('ROUNDABOUT')) return <RefreshCw className="w-4 h-4" />;
  return <ArrowUp className="w-4 h-4" />;
}

function createDayPinIcon(index: number, isCrossed: boolean, isFocused: boolean): L.DivIcon {
  const bg = isCrossed ? '#2E634D' : isFocused ? '#C4452B' : '#FFFFFF';
  const color = isCrossed || isFocused ? '#FFFFFF' : '#1D3557';
  const border = isFocused ? '#FAF8F4' : isCrossed ? '#FAF8F4' : '#1D3557';
  const size = isFocused ? 30 : 24;
  const label = isCrossed ? '✓' : String(index + 1);
  return L.divIcon({
    className: 'kutch-free-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${color};border:2.5px solid ${border};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${isFocused ? 12 : 10}px;box-shadow:0 3px 8px rgba(0,0,0,0.32);cursor:pointer;">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createEndpointIcon(letter: 'A' | 'B'): L.DivIcon {
  const bg = letter === 'A' ? '#1D3557' : '#C4452B';
  return L.divIcon({
    className: 'kutch-free-endpoint',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bg};color:#FAF8F4;border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 3px 10px rgba(0,0,0,0.35);">${letter}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createNearbyPinIcon(index: number, isActive: boolean): L.DivIcon {
  const bg = isActive ? '#C4452B' : '#2E634D';
  return L.divIcon({
    className: 'kutch-free-nearby',
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:${bg};color:#FFFFFF;border:2px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${index + 1}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function createGpsPuckIcon(headingDeg: number): L.DivIcon {
  return L.divIcon({
    className: 'kutch-free-gps',
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:rgba(29,53,87,0.18);display:flex;align-items:center;justify-content:center;">
      <div style="width:20px;height:20px;border-radius:9999px;background:#1D3557;border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.35);transform:rotate(${Math.round(headingDeg)}deg);">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="#FAF8F4"><path d="M12 2L19 21L12 17L5 21L12 2Z"/></svg>
      </div>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

export function InAppFreeNavigator({
  lang,
  tripDays,
  selectedDay,
  onSelectDay,
  crossedStops,
  onToggleStopCrossed,
  externalTarget,
  compactHeight = false,
  onJumpToStopCard,
}: InAppFreeNavigatorProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const activeStepLayerRef = useRef<L.LayerGroup | null>(null);
  const stopsLayerRef = useRef<L.LayerGroup | null>(null);
  const pointMarkersLayerRef = useRef<L.LayerGroup | null>(null);
  const nearbyLayerRef = useRef<L.LayerGroup | null>(null);
  const gpsLayerRef = useRef<L.LayerGroup | null>(null);

  const [navMode, setNavMode] = useState<InAppNavMode>(
    externalTarget?.mode ?? 'day',
  );
  const [travelMode, setTravelMode] = useState<FreeTravelMode>('DRIVING');
  const [mapLayerStyle, setMapLayerStyle] = useState<FreeMapLayerStyle>('street');

  // Point-to-point origin & destination state
  const [originText, setOriginText] = useState(
    externalTarget?.originLabel ?? externalTarget?.originQuery ?? '',
  );
  const [originCoord, setOriginCoord] = useState<LatLngPoint | null>(null);
  const [useGpsOrigin, setUseGpsOrigin] = useState(
    Boolean(externalTarget?.preferGpsOrigin ?? true),
  );
  const [destText, setDestText] = useState(
    externalTarget?.destinationLabel ??
      externalTarget?.destinationQuery ??
      'Bhuj, Gujarat',
  );
  const [destCoord, setDestCoord] = useState<LatLngPoint | null>(
    externalTarget?.destinationLocation ?? null,
  );
  const [activeDestStopId, setActiveDestStopId] = useState<string | undefined>(
    externalTarget?.stopId,
  );

  // Autocomplete dropdown state
  const [activeInputFocus, setActiveInputFocus] = useState<'origin' | 'dest' | null>(null);
  const [autocompleteItems, setAutocompleteItems] = useState<FreeAutocompleteItem[]>([]);
  const [autocompleteLoading, setAutocompleteLoading] = useState(false);

  // Route computation state
  const [routeResult, setRouteResult] = useState<FreeRouteResult | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  // Day circuit resolved stops
  const [dayStopsResolved, setDayStopsResolved] = useState<ResolvedDayStop[]>([]);
  const [selectedDayStopId, setSelectedDayStopId] = useState<string | null>(null);
  const [dayRouteKey, setDayRouteKey] = useState(0);

  // Live GPS tracking state
  const [isTrackingGps, setIsTrackingGps] = useState(false);
  const [followCar, setFollowCar] = useState(true);
  const [gpsPosition, setGpsPosition] = useState<LatLngPoint | null>(null);
  const [gpsHeading, setGpsHeading] = useState<number>(0);
  const [gpsSpeedKmh, setGpsSpeedKmh] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const gpsWatchIdRef = useRef<number | null>(null);

  // Nearby Overpass search state
  const [nearbyCategory, setNearbyCategory] = useState<NearbyPitStopCategory | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<FreeNearbyPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [selectedNearbyPlace, setSelectedNearbyPlace] = useState<FreeNearbyPlace | null>(null);

  // Keep latest callbacks in refs for map popup/marker listeners
  const crossedStopsRef = useRef(crossedStops);
  crossedStopsRef.current = crossedStops;

  const currentDayObj = useMemo(
    () => tripDays.find((d) => d.dayNumber === selectedDay) ?? tripDays[0],
    [tripDays, selectedDay],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [DEFAULT_BHUJ_CENTER.lat, DEFAULT_BHUJ_CENTER.lng],
      zoom: 9,
      zoomControl: true,
      scrollWheelZoom: false,
      touchZoom: true,
      zoomSnap: 0.25,
      zoomDelta: 1,
    });

    // Allow two-finger trackpad scroll / mouse wheel to scroll the page normally,
    // while capturing trackpad pinch gestures (ctrlKey wheel + Safari GestureEvent) to zoom the map.
    let pinchDelta = 0;
    let pinchStartTime = 0;
    let pinchTimer: number | null = null;
    let lastPinchPoint: L.Point | null = null;

    const applyPinchZoom = () => {
      pinchTimer = null;
      const accumulated = pinchDelta;
      pinchDelta = 0;
      pinchStartTime = 0;
      if (!accumulated || !lastPinchPoint) return;

      const currentZoom = map.getZoom();
      const snap = map.options.zoomSnap || 0.25;
      const d2 = accumulated / 240;
      const d3 = (4 * Math.log(2 / (1 + Math.exp(-Math.abs(d2))))) / Math.LN2;
      const d4 = snap ? Math.ceil(d3 / snap) * snap : d3;
      const rawTarget = currentZoom + (accumulated > 0 ? d4 : -d4);
      const clampedTarget = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), rawTarget));
      if (clampedTarget === currentZoom) return;

      map.setZoomAround(lastPinchPoint, clampedTarget, { animate: true });
    };

    const handleWheel = (e: WheelEvent) => {
      // Normal mouse wheel & two-finger trackpad scroll have ctrlKey === false -> let page scroll naturally
      if (!e.ctrlKey) return;

      // Trackpad pinch-in / pinch-out sets ctrlKey === true
      e.preventDefault();
      e.stopPropagation();

      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const normalizedDelta = -e.deltaY * scale;
      if (!normalizedDelta) return;

      pinchDelta += normalizedDelta;
      lastPinchPoint = map.mouseEventToContainerPoint(e);

      if (!pinchStartTime) {
        pinchStartTime = Date.now();
      }
      const waitMs = Math.max(36 - (Date.now() - pinchStartTime), 0);
      if (pinchTimer !== null) {
        window.clearTimeout(pinchTimer);
      }
      pinchTimer = window.setTimeout(applyPinchZoom, waitMs);
    };

    // Safari trackpad pinch emits WebKit GestureEvents instead of ctrlKey wheel events
    let gestureBaseZoom: number | null = null;
    type SafariGestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };

    const handleGestureStart = (e: Event) => {
      const ge = e as SafariGestureEvent;
      e.preventDefault();
      e.stopPropagation();
      gestureBaseZoom = map.getZoom();
      lastPinchPoint = map.mouseEventToContainerPoint(ge as unknown as MouseEvent);
    };

    const handleGestureChange = (e: Event) => {
      const ge = e as SafariGestureEvent;
      e.preventDefault();
      e.stopPropagation();
      if (gestureBaseZoom === null || typeof ge.scale !== 'number' || ge.scale <= 0) return;

      const point = map.mouseEventToContainerPoint(ge as unknown as MouseEvent);
      const rawTarget = gestureBaseZoom + Math.log2(ge.scale);
      const clampedTarget = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), rawTarget));
      map.setZoomAround(point, clampedTarget, { animate: false });
    };

    const handleGestureEnd = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      gestureBaseZoom = null;
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('gesturestart', handleGestureStart, { passive: false });
    container.addEventListener('gesturechange', handleGestureChange, { passive: false });
    container.addEventListener('gestureend', handleGestureEnd, { passive: false });

    const cfg = TILE_LAYER_CONFIGS.street;
    const tileLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);

    const routeGroup = L.layerGroup().addTo(map);
    const activeStepGroup = L.layerGroup().addTo(map);
    const stopsGroup = L.layerGroup().addTo(map);
    const pointMarkersGroup = L.layerGroup().addTo(map);
    const nearbyGroup = L.layerGroup().addTo(map);
    const gpsGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    tileLayerRef.current = tileLayer;
    routeLayerRef.current = routeGroup;
    activeStepLayerRef.current = activeStepGroup;
    stopsLayerRef.current = stopsGroup;
    pointMarkersLayerRef.current = pointMarkersGroup;
    nearbyLayerRef.current = nearbyGroup;
    gpsLayerRef.current = gpsGroup;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(container);

    const initTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 120);

    return () => {
      window.clearTimeout(initTimer);
      if (pinchTimer !== null) {
        window.clearTimeout(pinchTimer);
      }
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('gesturestart', handleGestureStart);
      container.removeEventListener('gesturechange', handleGestureChange);
      container.removeEventListener('gestureend', handleGestureEnd);
      ro.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      routeLayerRef.current = null;
      activeStepLayerRef.current = null;
      stopsLayerRef.current = null;
      pointMarkersLayerRef.current = null;
      nearbyLayerRef.current = null;
      gpsLayerRef.current = null;
    };
  }, []);

  // Switch free tile layer (Street OSM / Satellite Esri / Terrain OpenTopoMap)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYER_CONFIGS[mapLayerStyle];
    const nextLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current = nextLayer;
  }, [mapLayerStyle]);

  // Apply external target requests (e.g. clicking "Navigate" on an itinerary stop or CNG hub)
  useEffect(() => {
    if (!externalTarget) return;
    setNavMode(externalTarget.mode);
    if (externalTarget.dayNumber && externalTarget.dayNumber !== selectedDay) {
      onSelectDay(externalTarget.dayNumber);
    }
    if (externalTarget.mode === 'point') {
      const targetQuery =
        externalTarget.destinationQuery ?? externalTarget.destinationLabel ?? '';
      setDestText(externalTarget.destinationLabel ?? targetQuery);
      setActiveDestStopId(externalTarget.stopId);
      setNearbyPlaces([]);
      setNearbyCategory(null);
      setSelectedNearbyPlace(null);

      if (externalTarget.destinationLocation) {
        setDestCoord(externalTarget.destinationLocation);
      } else if (targetQuery) {
        void geocodePlaceFree(targetQuery).then((pt) => {
          if (pt) setDestCoord(pt);
        });
      }

      if (externalTarget.preferGpsOrigin) {
        setUseGpsOrigin(true);
        setOriginText('');
        setOriginCoord(null);
      } else if (externalTarget.originQuery || externalTarget.originLabel) {
        setUseGpsOrigin(false);
        const oQuery = externalTarget.originQuery ?? externalTarget.originLabel ?? '';
        setOriginText(externalTarget.originLabel ?? oQuery);
        void geocodePlaceFree(oQuery).then((pt) => {
          if (pt) setOriginCoord(pt);
        });
      }
    }
  }, [externalTarget, onSelectDay, selectedDay]);

  // Cleanup GPS watcher on unmount
  useEffect(() => {
    return () => {
      if (gpsWatchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }
    };
  }, []);

  const stopGpsWatch = useCallback(() => {
    if (gpsWatchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
    setIsTrackingGps(false);
  }, []);

  const startGpsWatch = useCallback(
    (panOnFix = true) => {
      if (!navigator.geolocation) {
        setGpsError(
          tr(
            lang,
            'GPS geolocation is not supported on this browser.',
            'આ બ્રાઉઝરમાં GPS સપોર્ટ નથી.',
            'इस ब्राउज़र में GPS लोकेशन समर्थित नहीं है।',
          ),
        );
        return;
      }
      setGpsError(null);
      setIsTrackingGps(true);

      if (gpsWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }

      gpsWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const next = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setGpsPosition(next);
          if (typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)) {
            setGpsHeading(pos.coords.heading);
          }
          if (typeof pos.coords.speed === 'number' && !Number.isNaN(pos.coords.speed)) {
            setGpsSpeedKmh(Math.round(pos.coords.speed * 3.6));
          } else {
            setGpsSpeedKmh(0);
          }
          if (panOnFix && followCar && mapInstanceRef.current) {
            mapInstanceRef.current.panTo([next.lat, next.lng], { animate: true });
          }
        },
        (err) => {
          setIsTrackingGps(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGpsError(
              tr(
                lang,
                'Location permission denied. Pick a starting stop or city manually.',
                'લોકેશન પરવાનગી નકારાઈ છે. કૃપા કરીને શરૂઆતનું સ્થળ પસંદ કરો.',
                'लोकेशन अनुमति अस्वीकृत। कृपया प्रारंभिक स्थान चुनें।',
              ),
            );
          } else {
            setGpsError(
              tr(
                lang,
                'Unable to lock GPS signal right now. Using selected starting city.',
                'હાલમાં GPS સિગ્નલ મળતું નથી. પસંદ કરેલ શહેરનો ઉપયોગ થાય છે.',
                'अभी GPS सिग्नल उपलब्ध नहीं है। चुने गए शहर का उपयोग हो रहा है।',
              ),
            );
          }
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 },
      );
    },
    [followCar, lang],
  );

  // Sync live GPS marker on Leaflet map
  useEffect(() => {
    const group = gpsLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!gpsPosition) return;

    L.marker([gpsPosition.lat, gpsPosition.lng], {
      icon: createGpsPuckIcon(gpsHeading),
      zIndexOffset: 900,
    }).addTo(group);

    if (followCar && isTrackingGps && mapInstanceRef.current) {
      mapInstanceRef.current.panTo([gpsPosition.lat, gpsPosition.lng], { animate: true });
    }
  }, [gpsPosition, gpsHeading, followCar, isTrackingGps]);

  // Live autocomplete search via free Photon OSM + local Kutch coords
  const activeQueryForAutocomplete =
    activeInputFocus === 'origin'
      ? originText
      : activeInputFocus === 'dest'
        ? destText
        : '';

  useEffect(() => {
    if (!activeInputFocus || activeQueryForAutocomplete.trim().length < 2) {
      setAutocompleteItems([]);
      setAutocompleteLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setAutocompleteLoading(true);
      const bias = gpsPosition ?? destCoord ?? DEFAULT_BHUJ_CENTER;
      searchPlacesFree(activeQueryForAutocomplete, bias, controller.signal)
        .then((items) => {
          setAutocompleteItems(items);
        })
        .catch(() => {
          // Ignore aborted/offline
        })
        .finally(() => {
          setAutocompleteLoading(false);
        });
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeInputFocus, activeQueryForAutocomplete, gpsPosition, destCoord]);

  // Compute Day Circuit multi-stop route via OSRM
  useEffect(() => {
    if (navMode !== 'day') return;

    let cancelled = false;
    const controller = new AbortController();
    setIsRouting(true);
    setRouteError(null);
    setActiveStepIdx(0);
    setSelectedDayStopId(null);

    const runDayRoute = async () => {
      const resolved: ResolvedDayStop[] = [];
      for (let i = 0; i < currentDayObj.stops.length; i++) {
        const stop = currentDayObj.stops[i];
        const pt = await geocodePlaceFree(stop.mapsQuery);
        if (cancelled) return;
        if (pt) {
          resolved.push({ stop, index: i, location: pt });
        }
      }

      if (cancelled) return;
      setDayStopsResolved(resolved);

      if (resolved.length < 2) {
        setRouteResult(null);
        setIsRouting(false);
        return;
      }

      // Collapse identical consecutive coordinates so OSRM doesn't produce zero-length bugs
      const waypoints: Array<{ label: string; point: LatLngPoint }> = [];
      for (const r of resolved) {
        const prev = waypoints[waypoints.length - 1];
        if (
          !prev ||
          Math.abs(prev.point.lat - r.location.lat) > 0.0002 ||
          Math.abs(prev.point.lng - r.location.lng) > 0.0002
        ) {
          waypoints.push({ label: t(r.stop.title, lang), point: r.location });
        }
      }

      if (waypoints.length < 2) {
        setRouteResult(null);
        setIsRouting(false);
        return;
      }

      const result = await computeRouteFree({
        waypoints,
        mode: travelMode,
        lang,
        signal: controller.signal,
      });

      if (cancelled) return;
      setRouteResult(result);
      setIsRouting(false);

      if (mapInstanceRef.current && result.path.length > 0) {
        const bounds = L.latLngBounds(result.path.map((p) => [p.lat, p.lng]));
        mapInstanceRef.current.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
      }
    };

    void runDayRoute().catch((err) => {
      if (cancelled || (err as { name?: string })?.name === 'AbortError') return;
      setIsRouting(false);
      setRouteError(
        err instanceof Error ? err.message : 'Unable to compute day route.',
      );
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [navMode, currentDayObj, travelMode, lang, dayRouteKey]);

  // Trigger Point-to-Point route calculation via OSRM
  const computePointRoute = useCallback(async () => {
    setIsRouting(true);
    setRouteError(null);
    setActiveStepIdx(0);

    try {
      let originPt: LatLngPoint | null = null;
      let originName = originText.trim();

      if (useGpsOrigin) {
        if (gpsPosition) {
          originPt = gpsPosition;
          originName = tr(lang, 'My GPS Location', 'મારું GPS સ્થાન', 'मेरा GPS स्थान');
        } else {
          // Graceful immediate fallback to Day 1/Selected Day starting point if GPS isn't locked yet
          const dayAnchor = currentDayObj.stops[0];
          const fallbackPt =
            (dayAnchor ? await geocodePlaceFree(dayAnchor.mapsQuery) : null) ??
            DEFAULT_BHUJ_CENTER;
          originPt = fallbackPt;
          originName = dayAnchor
            ? t(dayAnchor.title, lang)
            : 'Bhuj, Gujarat';
          if (!isTrackingGps) {
            startGpsWatch(false);
          }
        }
      } else {
        originPt =
          originCoord ??
          (originText.trim() ? await geocodePlaceFree(originText.trim()) : null);
        if (!originPt) {
          const fallbackStop = currentDayObj.stops[0];
          originPt =
            (fallbackStop ? await geocodePlaceFree(fallbackStop.mapsQuery) : null) ??
            DEFAULT_BHUJ_CENTER;
          originName = fallbackStop ? t(fallbackStop.title, lang) : 'Bhuj, Gujarat';
        } else {
          setOriginCoord(originPt);
        }
      }

      const targetDestPt =
        destCoord ??
        (destText.trim() ? await geocodePlaceFree(destText.trim()) : null);

      if (!targetDestPt) {
        setRouteError(
          tr(
            lang,
            'Could not find that destination on OpenStreetMap. Pick a trip stop or another landmark.',
            'ઓપનસ્ટ્રીટમેપ પર આ સ્થળ મળ્યું નથી. કૃપા કરીને ટ્રિપ સ્ટોપ પસંદ કરો.',
            'ओपनस्ट्रीटमैप पर यह स्थान नहीं मिला। कृपया यात्रा पड़ाव चुनें।',
          ),
        );
        setIsRouting(false);
        return;
      }

      setDestCoord(targetDestPt);

      const result = await computeRouteFree({
        waypoints: [
          { label: originName || 'Start', point: originPt },
          { label: destText || 'Destination', point: targetDestPt },
        ],
        mode: travelMode,
        lang,
      });

      setRouteResult(result);
      setIsRouting(false);

      if (mapInstanceRef.current && result.path.length > 0) {
        const bounds = L.latLngBounds(result.path.map((p) => [p.lat, p.lng]));
        bounds.extend([originPt.lat, originPt.lng]);
        bounds.extend([targetDestPt.lat, targetDestPt.lng]);
        mapInstanceRef.current.fitBounds(bounds, { padding: [52, 52], maxZoom: 14 });
      }
    } catch (err) {
      setIsRouting(false);
      setRouteError(
        err instanceof Error ? err.message : 'Unable to calculate route.',
      );
    }
  }, [
    originText,
    originCoord,
    useGpsOrigin,
    gpsPosition,
    currentDayObj.stops,
    destCoord,
    destText,
    travelMode,
    lang,
    isTrackingGps,
    startGpsWatch,
  ]);

  // Auto-run Point-to-Point route when entering Point mode or changing travelMode/destCoord
  useEffect(() => {
    if (navMode !== 'point') return;
    if (!destText.trim() && !destCoord) return;
    const timer = window.setTimeout(() => {
      void computePointRoute();
    }, 60);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navMode, travelMode, destCoord, useGpsOrigin]);

  // Render main route polyline on Leaflet map
  useEffect(() => {
    const group = routeLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!routeResult || routeResult.path.length < 2) return;

    const latLngs: L.LatLngExpression[] = routeResult.path.map((p) => [p.lat, p.lng]);

    // Soft casing
    L.polyline(latLngs, {
      color: '#FFFFFF',
      weight: 8,
      opacity: 0.78,
      lineJoin: 'round',
      lineCap: 'round',
    }).addTo(group);

    // Primary route stroke
    L.polyline(latLngs, {
      color: '#1D3557',
      weight: 5,
      opacity: 0.92,
      dashArray: routeResult.isFallbackStraightLine ? '8 8' : undefined,
      lineJoin: 'round',
      lineCap: 'round',
    }).addTo(group);
  }, [routeResult]);

  // Render active maneuver step highlight in terracotta #C4452B
  useEffect(() => {
    const group = activeStepLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (navMode !== 'point' || !routeResult || routeResult.steps.length === 0) return;

    const step = routeResult.steps[activeStepIdx];
    if (!step) return;

    if (step.path.length >= 2) {
      const stepLatLngs: L.LatLngExpression[] = step.path.map((p) => [p.lat, p.lng]);
      L.polyline(
        stepLatLngs,
        {
          color: '#C4452B',
          weight: 7,
          opacity: 0.95,
          lineCap: 'round',
        },
      ).addTo(group);
    } else if (step.startLocation) {
      L.circleMarker([step.startLocation.lat, step.startLocation.lng], {
        radius: 9,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: '#C4452B',
        fillOpacity: 1,
      }).addTo(group);
    }
  }, [navMode, routeResult, activeStepIdx]);

  // Render Point-to-Point A/B pins
  useEffect(() => {
    const group = pointMarkersLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (navMode !== 'point') return;

    if (routeResult && routeResult.legs.length > 0) {
      const startPt = routeResult.legs[0].startLocation;
      const endPt = routeResult.legs[routeResult.legs.length - 1].endLocation;
      if (startPt && !useGpsOrigin) {
        L.marker([startPt.lat, startPt.lng], {
          icon: createEndpointIcon('A'),
          zIndexOffset: 500,
        })
          .bindTooltip(originText || 'Start')
          .addTo(group);
      }
      if (endPt) {
        L.marker([endPt.lat, endPt.lng], {
          icon: createEndpointIcon('B'),
          zIndexOffset: 600,
        })
          .bindTooltip(destText || 'Destination')
          .addTo(group);
      }
    } else if (destCoord) {
      L.marker([destCoord.lat, destCoord.lng], {
        icon: createEndpointIcon('B'),
        zIndexOffset: 600,
      })
        .bindTooltip(destText || 'Destination')
        .addTo(group);
    }
  }, [navMode, routeResult, useGpsOrigin, originText, destText, destCoord]);

  // Render Day Circuit numbered stop pins + interactive popups
  useEffect(() => {
    const group = stopsLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (navMode !== 'day') return;

    for (const item of dayStopsResolved) {
      const isCrossed = Boolean(crossedStops[item.stop.id]);
      const isFocused = selectedDayStopId === item.stop.id;
      const marker = L.marker([item.location.lat, item.location.lng], {
        icon: createDayPinIcon(item.index, isCrossed, isFocused),
        zIndexOffset: isFocused ? 700 : 300,
      }).addTo(group);

      const titleText = t(item.stop.title, lang);
      const subText = `${item.stop.time} · ${t(item.stop.durationLabel, lang)}`;
      const navBtnId = `free-nav-go-${item.stop.id}`;
      const crossBtnId = `free-nav-cross-${item.stop.id}`;

      const popupHtml = `
        <div style="min-width:205px;font-family:Inter,sans-serif;color:#1D1A17;">
          <div style="font-size:11px;font-weight:700;color:#C4452B;margin-bottom:2px;">
            Stop ${String(item.index + 1).padStart(2, '0')} · ${escapeHtmlAttr(item.stop.time)}
          </div>
          <div style="font-weight:700;font-size:13px;line-height:1.3;margin-bottom:3px;">
            ${escapeHtmlAttr(titleText)}
          </div>
          <div style="font-size:11px;color:#5E564C;margin-bottom:8px;">
            ${escapeHtmlAttr(subText)}
          </div>
          <div style="display:flex;gap:6px;">
            <button id="${navBtnId}" type="button" style="flex:1;background:#1D3557;color:#FAF8F4;border:none;border-radius:6px;padding:6px 8px;font-size:11px;font-weight:600;cursor:pointer;">
              ${escapeHtmlAttr(tr(lang, 'Navigate Here', 'અહીં નેવિગેટ કરો', 'यहाँ नेविगेट करें'))}
            </button>
            <button id="${crossBtnId}" type="button" style="background:${isCrossed ? '#EEF5F1' : '#FAF8F4'};color:${isCrossed ? '#2E634D' : '#1D1A17'};border:1px solid #D8CDB9;border-radius:6px;padding:6px 8px;font-size:11px;font-weight:600;cursor:pointer;">
              ${isCrossed ? '✓' : escapeHtmlAttr(tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण'))}
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { closeButton: true });
      marker.on('click', () => {
        setSelectedDayStopId(item.stop.id);
      });
      marker.on('popupopen', () => {
        const navEl = document.getElementById(navBtnId);
        const crossEl = document.getElementById(crossBtnId);
        if (navEl) {
          navEl.onclick = () => {
            setNavMode('point');
            setUseGpsOrigin(true);
            setOriginText('');
            setOriginCoord(null);
            setDestText(titleText);
            setDestCoord(item.location);
            setActiveDestStopId(item.stop.id);
            marker.closePopup();
          };
        }
        if (crossEl) {
          crossEl.onclick = () => {
            onToggleStopCrossed(item.stop.id);
            marker.closePopup();
          };
        }
      });
    }
  }, [navMode, dayStopsResolved, crossedStops, selectedDayStopId, lang, onToggleStopCrossed]);

  // Render Nearby Pit-Stop pins on Leaflet map
  useEffect(() => {
    const group = nearbyLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (nearbyPlaces.length === 0) return;

    nearbyPlaces.forEach((place, idx) => {
      const isSelected = selectedNearbyPlace?.id === place.id;
      const marker = L.marker([place.location.lat, place.location.lng], {
        icon: createNearbyPinIcon(idx, isSelected),
        zIndexOffset: isSelected ? 650 : 400,
      }).addTo(group);

      const routeHereBtnId = `free-nearby-route-${idx}`;
      const html = `
        <div style="min-width:190px;font-family:Inter,sans-serif;color:#1D1A17;">
          <div style="font-weight:700;font-size:13px;margin-bottom:2px;">
            ${escapeHtmlAttr(place.name)}
          </div>
          <div style="font-size:11px;color:#5E564C;margin-bottom:6px;">
            ${escapeHtmlAttr(place.address)} · ${formatDistanceMeters(place.distanceMeters)}
          </div>
          <button id="${routeHereBtnId}" type="button" style="width:100%;background:#1D3557;color:#FAF8F4;border:none;border-radius:6px;padding:6px 8px;font-size:11px;font-weight:600;cursor:pointer;">
            ${escapeHtmlAttr(tr(lang, 'Route Here In-App', 'અહીં નો રૂટ જુઓ', 'यहाँ का रूट देखें'))}
          </button>
        </div>
      `;

      marker.bindPopup(html);
      marker.on('click', () => {
        setSelectedNearbyPlace(place);
      });
      marker.on('popupopen', () => {
        const btn = document.getElementById(routeHereBtnId);
        if (btn) {
          btn.onclick = () => {
            setNavMode('point');
            setUseGpsOrigin(true);
            setDestText(place.name);
            setDestCoord(place.location);
            setActiveDestStopId(undefined);
            marker.closePopup();
          };
        }
      });
    });
  }, [nearbyPlaces, selectedNearbyPlace, lang]);

  // Nearby Pit-Stop search via free Overpass API
  const handleNearbySearch = useCallback(
    async (category: NearbyPitStopCategory) => {
      if (nearbyCategory === category && nearbyPlaces.length > 0) {
        setNearbyCategory(null);
        setNearbyPlaces([]);
        setSelectedNearbyPlace(null);
        setNearbyError(null);
        return;
      }

      setNearbyCategory(category);
      setNearbyLoading(true);
      setNearbyError(null);
      setSelectedNearbyPlace(null);

      let center: LatLngPoint = DEFAULT_BHUJ_CENTER;
      if (navMode === 'point' && destCoord) {
        center = destCoord;
      } else if (navMode === 'point' && gpsPosition) {
        center = gpsPosition;
      } else if (dayStopsResolved.length > 0) {
        const focused = dayStopsResolved.find((s) => s.stop.id === selectedDayStopId);
        center = focused?.location ?? dayStopsResolved[0].location;
      } else if (destText.trim()) {
        const pt = await geocodePlaceFree(destText.trim());
        if (pt) center = pt;
      }

      try {
        const places = await searchNearbyFree({
          center,
          category,
          radiusMeters: 25000,
        });
        setNearbyPlaces(places);
        if (places.length === 0) {
          setNearbyError(
            tr(
              lang,
              'No OpenStreetMap listings found within 25 km for this category.',
              '૨૫ કિમીની અંદર આ કેટેગરી માટે કોઈ સ્થળ મળ્યું નથી.',
              '25 किमी के भीतर इस श्रेणी के लिए कोई स्थान नहीं मिला।',
            ),
          );
        } else if (mapInstanceRef.current) {
          const bounds = L.latLngBounds([[center.lat, center.lng]]);
          places.forEach((p) => bounds.extend([p.location.lat, p.location.lng]));
          mapInstanceRef.current.fitBounds(bounds, { padding: [46, 46], maxZoom: 13 });
        }
      } catch {
        setNearbyError(
          tr(
            lang,
            'Nearby search is temporarily unavailable offline or busy. Try again in a moment.',
            'નજીકના સ્થળોની શોધ હાલમાં ઉપલબ્ધ નથી. થોડી વાર પછી ફરી પ્રયાસ કરો.',
            'नज़दीकी खोज अभी उपलब्ध नहीं है। कृपया कुछ क्षण बाद पुनः प्रयास करें।',
          ),
        );
      } finally {
        setNearbyLoading(false);
      }
    },
    [
      nearbyCategory,
      nearbyPlaces.length,
      navMode,
      destCoord,
      gpsPosition,
      dayStopsResolved,
      selectedDayStopId,
      destText,
      lang,
    ],
  );

  // Focus a specific turn step on the map
  const handleSelectStep = (idx: number) => {
    setActiveStepIdx(idx);
    const step = routeResult?.steps[idx];
    if (step?.startLocation && mapInstanceRef.current) {
      mapInstanceRef.current.setView([step.startLocation.lat, step.startLocation.lng], 14, {
        animate: true,
      });
    }
  };

  const handleSwapOriginDestination = () => {
    const prevOriginText = useGpsOrigin
      ? gpsPosition
        ? `${gpsPosition.lat.toFixed(4)}, ${gpsPosition.lng.toFixed(4)}`
        : t(currentDayObj.stops[0].title, lang)
      : originText;
    const prevOriginCoord = useGpsOrigin ? gpsPosition : originCoord;

    setUseGpsOrigin(false);
    setOriginText(destText);
    setOriginCoord(destCoord);
    setDestText(prevOriginText);
    setDestCoord(prevOriginCoord);
    setActiveDestStopId(undefined);
  };

  const activeStep = routeResult?.steps[activeStepIdx] ?? null;
  const remainingMeters = useMemo(() => {
    if (!gpsPosition) return null;
    if (navMode === 'point' && destCoord) {
      return haversineMeters(gpsPosition, destCoord);
    }
    if (navMode === 'day' && selectedDayStopId) {
      const targetStop = dayStopsResolved.find((s) => s.stop.id === selectedDayStopId);
      if (targetStop) return haversineMeters(gpsPosition, targetStop.location);
    }
    return null;
  }, [gpsPosition, navMode, destCoord, selectedDayStopId, dayStopsResolved]);

  const externalOsmUrl = useMemo(() => {
    if (navMode === 'day') {
      return buildFullDayOsmUrl(currentDayObj.stops);
    }
    if (destCoord) {
      return `https://www.openstreetmap.org/?mlat=${destCoord.lat}&mlon=${destCoord.lng}#map=14/${destCoord.lat}/${destCoord.lng}`;
    }
    return buildOpenStreetMapUrl(destText || 'Bhuj, Gujarat');
  }, [navMode, currentDayObj.stops, destCoord, destText]);

  const mapHeightClass = compactHeight
    ? 'h-[360px] sm:h-[440px]'
    : 'h-[430px] sm:h-[540px]';

  const selectedDayStop = useMemo(
    () => dayStopsResolved.find((s) => s.stop.id === selectedDayStopId) ?? null,
    [dayStopsResolved, selectedDayStopId],
  );

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Mode Switcher + Free Tile Layer + GPS Tracker */}
      <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNavMode('day')}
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
            onClick={() => setNavMode('point')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              navMode === 'point'
                ? 'bg-[#C4452B] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] dark:bg-[#231F1B] text-[#5E564C] dark:text-[#B5AA9B] border border-[#E4DBCB] dark:border-[#302A24] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>
              {tr(lang, 'Turn-by-Turn GPS', 'ટર્ન-બાય-ટર્ન GPS', 'टर्न-बाय-टर्न GPS')}
            </span>
          </button>

          {navMode === 'point' && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24]">
              <button
                type="button"
                onClick={() => setTravelMode('DRIVING')}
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
                onClick={() => setTravelMode('WALKING')}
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
                onClick={() => setMapLayerStyle(key)}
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
            onClick={() => (isTrackingGps ? stopGpsWatch() : startGpsWatch(true))}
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
              onClick={() => setFollowCar((f) => !f)}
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

      {/* Point-to-Point Origin & Destination Search Panel */}
      {navMode === 'point' && (
        <div className="bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
            {/* Origin input */}
            <div className="md:col-span-5 relative">
              <label className="block text-[11px] font-semibold text-[#665E54] dark:text-[#A89E90] mb-1">
                {tr(lang, 'From (Origin)', 'ક્યાંથી (શરૂઆત)', 'कहाँ से (प्रारंभ)')}
              </label>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={
                      useGpsOrigin
                        ? tr(
                            lang,
                            gpsPosition
                              ? `My GPS (${gpsPosition.lat.toFixed(3)}, ${gpsPosition.lng.toFixed(3)})`
                              : 'My Live GPS (or Day Start)',
                            'મારું લાઇવ GPS',
                            'मेरा लाइव GPS',
                          )
                        : originText
                    }
                    onFocus={() => {
                      if (useGpsOrigin) {
                        setUseGpsOrigin(false);
                        setOriginText('');
                      }
                      setActiveInputFocus('origin');
                    }}
                    onChange={(e) => {
                      setUseGpsOrigin(false);
                      setOriginCoord(null);
                      setOriginText(e.target.value);
                      setActiveInputFocus('origin');
                    }}
                    placeholder={tr(
                      lang,
                      'Search starting city or hotel...',
                      'શરૂઆતનું શહેર કે હોટેલ શોધો...',
                      'प्रारंभिक शहर या होटल खोजें...',
                    )}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] dark:placeholder:text-[#7E7468] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUseGpsOrigin(true);
                    setActiveInputFocus(null);
                    startGpsWatch(false);
                  }}
                  title={tr(lang, 'Use My GPS', 'મારું GPS વાપરો', 'मेरा GPS उपयोग करें')}
                  className={`p-2 rounded-lg border text-xs font-semibold cursor-pointer shrink-0 ${
                    useGpsOrigin
                      ? 'bg-[#2E634D] border-[#2E634D] text-[#FAF8F4]'
                      : 'bg-white dark:bg-[#231F1B] border-[#D8CDB9] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D3557] dark:hover:text-[#9BC0EE]'
                  }`}
                >
                  <LocateFixed className="w-4 h-4" />
                </button>
              </div>

              {activeInputFocus === 'origin' &&
                (autocompleteItems.length > 0 || autocompleteLoading) && (
                  <div className="absolute left-0 right-10 top-full mt-1 z-30 bg-white dark:bg-[#1B1815] rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] shadow-lg overflow-hidden max-h-56 overflow-y-auto">
                    {autocompleteLoading && (
                      <div className="px-3 py-2 text-xs text-[#665E54] dark:text-[#A89E90] flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{tr(lang, 'Searching OpenStreetMap...', 'શોધી રહ્યું છે...', 'खोज रहे हैं...')}</span>
                      </div>
                    )}
                    {autocompleteItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setUseGpsOrigin(false);
                          setOriginText(item.fullText);
                          setOriginCoord(item.location);
                          setActiveInputFocus(null);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] border-b last:border-b-0 border-[#EFE8DA] dark:border-[#2C2620] cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">{item.mainText}</div>
                        <div className="text-[11px] text-[#665E54] dark:text-[#A89E90] truncate">{item.secondaryText}</div>
                      </button>
                    ))}
                  </div>
                )}
            </div>

            {/* Swap button */}
            <div className="md:col-span-1 flex items-end justify-center pt-5">
              <button
                type="button"
                onClick={handleSwapOriginDestination}
                title={tr(lang, 'Swap origin and destination', 'અદલાબદલી કરો', 'अदला-बदली करें')}
                className="p-2 rounded-lg border border-[#E4DBCB] dark:border-[#302A24] bg-[#FAF8F4] dark:bg-[#231F1B] hover:bg-[#F2ECE1] dark:hover:bg-[#2C2722] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D3557] dark:hover:text-[#9BC0EE] transition-colors cursor-pointer"
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
            </div>

            {/* Destination input + Quick Stop Picker */}
            <div className="md:col-span-6 relative">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[11px] font-semibold text-[#665E54] dark:text-[#A89E90]">
                  {tr(lang, 'To (Destination)', 'ક્યાં જવું છે (ગંતવ્ય)', 'कहाँ जाना है (गंतव्य)')}
                </label>
                <select
                  aria-label={tr(lang, 'Quick pick trip stop', 'ટ્રિપનું સ્થળ પસંદ કરો', 'यात्रा पड़ाव चुनें')}
                  value={activeDestStopId ?? ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!id) return;
                    for (const d of tripDays) {
                      const found = d.stops.find((s) => s.id === id);
                      if (found) {
                        setActiveDestStopId(found.id);
                        setDestText(t(found.title, lang));
                        setDestCoord(null);
                        setActiveInputFocus(null);
                        void geocodePlaceFree(found.mapsQuery).then((pt) => {
                          if (pt) setDestCoord(pt);
                        });
                        break;
                      }
                    }
                  }}
                  className="text-[11px] font-medium text-[#1D3557] dark:text-[#9BC0EE] bg-[#FAF8F4] dark:bg-[#231F1B] border border-[#D8CDB9] dark:border-[#3A332B] rounded-md px-2 py-0.5 max-w-[200px] cursor-pointer"
                >
                  <option value="">
                    {tr(lang, 'Quick Pick Trip Stop...', 'ઝડપથી સ્થળ પસંદ કરો...', 'पड़ाव जल्दी चुनें...')}
                  </option>
                  {tripDays.map((d) => (
                    <optgroup key={d.dayNumber} label={t(d.dateShort, lang)}>
                      {d.stops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {t(s.title, lang)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={destText}
                    onFocus={() => setActiveInputFocus('dest')}
                    onChange={(e) => {
                      setDestText(e.target.value);
                      setDestCoord(null);
                      setActiveDestStopId(undefined);
                      setActiveInputFocus('dest');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setActiveInputFocus(null);
                        void computePointRoute();
                      }
                    }}
                    placeholder={tr(
                      lang,
                      'Search any Kutch temple, CNG pump, beach or hotel...',
                      'કોઈપણ મંદિર, CNG પંપ, બીચ કે હોટેલ શોધો...',
                      'कोई भी मंदिर, CNG पंप, बीच या होटल खोजें...',
                    )}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#8C8274] dark:placeholder:text-[#7E7468] focus:outline-none focus:border-[#C4452B] dark:focus:border-[#F07C62]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveInputFocus(null);
                    void computePointRoute();
                  }}
                  disabled={isRouting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C4452B] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#AA3720] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                >
                  {isRouting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{tr(lang, 'Get Route', 'રૂટ શોધો', 'रूट देखें')}</span>
                </button>
              </div>

              {activeInputFocus === 'dest' &&
                (autocompleteItems.length > 0 || autocompleteLoading) && (
                  <div className="absolute left-0 right-24 top-full mt-1 z-30 bg-white dark:bg-[#1B1815] rounded-xl border border-[#D8CDB9] dark:border-[#3A332B] shadow-lg overflow-hidden max-h-56 overflow-y-auto">
                    {autocompleteLoading && (
                      <div className="px-3 py-2 text-xs text-[#665E54] dark:text-[#A89E90] flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{tr(lang, 'Searching OpenStreetMap...', 'શોધી રહ્યું છે...', 'खोज रहे हैं...')}</span>
                      </div>
                    )}
                    {autocompleteItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDestText(item.fullText);
                          setDestCoord(item.location);
                          setActiveDestStopId(undefined);
                          setActiveInputFocus(null);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-[#FAF8F4] dark:hover:bg-[#231F1B] border-b last:border-b-0 border-[#EFE8DA] dark:border-[#2C2620] cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">{item.mainText}</div>
                        <div className="text-[11px] text-[#665E54] dark:text-[#A89E90] truncate">{item.secondaryText}</div>
                      </button>
                    ))}
                  </div>
                )}
            </div>
          </div>

          {/* Nearby OpenStreetMap Pit-Stops Bar */}
          <div className="pt-2 border-t border-[#EFE8DA] dark:border-[#2C2620] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#665E54] dark:text-[#A89E90] mr-1">
                {tr(lang, 'Find Nearby:', 'નજીકમાં શોધો:', 'नज़दीक खोजें:')}
              </span>
              {(
                [
                  ['gas_station', Fuel, tr(lang, 'CNG & Fuel', 'CNG / પેટ્રોલ', 'CNG और ईंधन')],
                  ['restaurant', Utensils, tr(lang, 'Food & Chai', 'ભોજન અને ચા', 'भोजन व चाय')],
                  ['medical', HeartPulse, tr(lang, 'Hospital / Med', 'હોસ્પિટલ / દવા', 'अस्पताल / दवा')],
                  ['atm', Building2, tr(lang, 'ATM & Stay', 'ATM અને રોકાણ', 'ATM और ठहराव')],
                ] as const
              ).map(([cat, Icon, label]) => {
                const active = nearbyCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => void handleNearbySearch(cat)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2E634D] border-[#2E634D] text-[#FAF8F4]'
                        : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] text-[#3E3832] dark:text-[#D5CCC0] hover:border-[#2E634D] dark:hover:border-[#6EC29E]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {nearbyLoading && (
              <span className="text-[11px] text-[#665E54] dark:text-[#A89E90] inline-flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                {tr(lang, 'Searching OpenStreetMap...', 'ઓપનસ્ટ્રીટમેપમાં શોધી રહ્યું છે...', 'ओपनस्ट्रीटमैप पर खोज रहे हैं...')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Day Mode Nearby Bar */}
      {navMode === 'day' && (
        <div className="bg-white dark:bg-[#1B1815] rounded-xl border border-[#E4DBCB] dark:border-[#302A24] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#665E54] dark:text-[#A89E90] mr-1">
              {tr(lang, 'Find Along Day Route:', 'રૂટ પર નજીકમાં શોધો:', 'रूट के पास खोजें:')}
            </span>
            {(
              [
                ['gas_station', Fuel, tr(lang, 'CNG & Fuel', 'CNG / પેટ્રોલ', 'CNG और ईंधन')],
                ['restaurant', Utensils, tr(lang, 'Food & Chai', 'ભોજન અને ચા', 'भोजन व चाय')],
                ['medical', HeartPulse, tr(lang, 'Medical', 'દવાખાનું', 'अस्पताल')],
                ['atm', Building2, tr(lang, 'ATM & Stay', 'ATM અને હોટેલ', 'ATM और होटल')],
              ] as const
            ).map(([cat, Icon, label]) => {
              const active = nearbyCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => void handleNearbySearch(cat)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2E634D] border-[#2E634D] text-[#FAF8F4]'
                      : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#302A24] text-[#3E3832] dark:text-[#D5CCC0] hover:border-[#2E634D] dark:hover:border-[#6EC29E]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setDayRouteKey((k) => k + 1)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>{tr(lang, 'Fit Day Route', 'પૂરો રૂટ ફિટ કરો', 'रूट फ़िट करें')}</span>
          </button>
        </div>
      )}

      {/* Alerts: GPS or Route Error */}
      {(gpsError || routeError) && (
        <div className="rounded-xl bg-[#FDF3EF] dark:bg-[#2E1814] border border-[#E8B7A9] dark:border-[#532B24] px-4 py-2.5 text-xs text-[#8F2F1B] dark:text-[#F39B87] flex items-center justify-between gap-2">
          <span>{routeError || gpsError}</span>
          <button
            type="button"
            onClick={() => {
              setRouteError(null);
              setGpsError(null);
            }}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Split Grid: Leaflet Map (8 cols) + Route Steps & Stops Panel (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Interactive Free Leaflet Map */}
        <div className="lg:col-span-8 relative rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-[#EFE9DD] dark:bg-[#231F1B] overflow-hidden shadow-xs">
          <div ref={mapContainerRef} className={`w-full ${mapHeightClass} z-0`} />

          {/* Active Turn-by-Turn Maneuver HUD overlay */}
          {navMode === 'point' && activeStep && (
            <div className="absolute top-3 left-14 right-3 sm:right-auto sm:max-w-sm z-[400] rounded-xl bg-[#1D3557]/95 backdrop-blur-xs text-[#FAF8F4] px-3.5 py-2.5 shadow-lg border border-white/15">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#C4452B] text-[#FAF8F4] flex items-center justify-center shrink-0 mt-0.5">
                  {renderManeuverIcon(activeStep.maneuver)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#F4B972] font-mono-num">
                    <span>
                      Step {activeStepIdx + 1}/{routeResult?.steps.length ?? 1} · {activeStep.distanceText}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={activeStepIdx <= 0}
                        onClick={() => handleSelectStep(Math.max(0, activeStepIdx - 1))}
                        className="p-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                        aria-label={tr(lang, 'Previous step', 'અગાઉનું પગલું', 'पिछला चरण')}
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={
                          !routeResult || activeStepIdx >= routeResult.steps.length - 1
                        }
                        onClick={() =>
                          handleSelectStep(
                            Math.min(
                              (routeResult?.steps.length ?? 1) - 1,
                              activeStepIdx + 1,
                            ),
                          )
                        }
                        className="p-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                        aria-label={tr(lang, 'Next step', 'આગળનું પગલું', 'अगला चरण')}
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs sm:text-[13px] font-semibold leading-snug mt-0.5">
                    {activeStep.instructions}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Selected Day Stop Floating Card */}
          {navMode === 'day' && selectedDayStop && (
            <div className="absolute bottom-11 left-3 right-3 sm:right-auto sm:max-w-sm z-[400] rounded-xl bg-white/95 dark:bg-[#1B1815]/95 backdrop-blur-xs border border-[#E4DBCB] dark:border-[#302A24] p-3 shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono-num font-semibold text-[#C4452B] dark:text-[#F07C62]">
                    Stop {String(selectedDayStop.index + 1).padStart(2, '0')} · {selectedDayStop.stop.time}
                  </div>
                  <div className="text-sm font-semibold text-[#1D1A17] dark:text-[#F4EFE6] truncate">
                    {t(selectedDayStop.stop.title, lang)}
                  </div>
                  <div className="text-[11px] text-[#5E564C] dark:text-[#B5AA9B] truncate">
                    {t(selectedDayStop.stop.durationLabel, lang)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDayStopId(null)}
                  className="p-1 text-[#665E54] dark:text-[#A89E90] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setNavMode('point');
                    setUseGpsOrigin(true);
                    setDestText(t(selectedDayStop.stop.title, lang));
                    setDestCoord(selectedDayStop.location);
                    setActiveDestStopId(selectedDayStop.stop.id);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-[11px] font-semibold cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span>{tr(lang, 'Navigate Here', 'અહીં નેવિગેટ કરો', 'यहाँ नेविगेट करें')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleStopCrossed(selectedDayStop.stop.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    crossedStops[selectedDayStop.stop.id]
                      ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#2E634D] dark:border-[#29493B] text-[#2E634D] dark:text-[#8CD4B5]'
                      : 'bg-white dark:bg-[#231F1B] border-[#D8CDB9] dark:border-[#3A332B] text-[#1D1A17] dark:text-[#F4EFE6]'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {crossedStops[selectedDayStop.stop.id]
                      ? tr(lang, 'Crossed', 'પૂર્ણ', 'पूर्ण')
                      : tr(lang, 'Mark Crossed', 'પૂર્ણ કરો', 'पूर्ण करें')}
                  </span>
                </button>
                {onJumpToStopCard && (
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToStopCard(currentDayObj.dayNumber, selectedDayStop.stop.id)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] text-[11px] font-semibold text-[#1D1A17] dark:text-[#F4EFE6] cursor-pointer"
                  >
                    <span>{tr(lang, 'Details', 'વિગતો', 'विवरण')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bottom Map HUD Bar: Speed + Remaining Distance + Free Routing Badge */}
          <div className="bg-white/95 dark:bg-[#1B1815]/95 border-t border-[#E4DBCB] dark:border-[#302A24] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5E564C] dark:text-[#B5AA9B]">
            <div className="flex flex-wrap items-center gap-3 font-mono-num">
              {routeResult ? (
                <span className="font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                  {routeResult.distanceText} · {routeResult.durationText}
                  {routeResult.isFallbackStraightLine
                    ? ` (${tr(lang, 'Direct Estimate', 'સીધો અંદાજ', 'सीधा अनुमान')})`
                    : ''}
                </span>
              ) : isRouting ? (
                <span className="inline-flex items-center gap-1 text-[#1D3557] dark:text-[#88B4EB]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {tr(lang, 'Calculating free road route...', 'રૂટ ગણતરી થઈ રહી છે...', 'रूट की गणना हो रही है...')}
                </span>
              ) : (
                <span>
                  {tr(lang, 'Free OpenStreetMap + OSRM', 'મફત OpenStreetMap + OSRM', 'मुफ़्त OpenStreetMap + OSRM')}
                </span>
              )}

              {gpsPosition && gpsSpeedKmh !== null && (
                <span className="px-2 py-0.5 rounded bg-[#EEF5F1] dark:bg-[#162921] text-[#2E634D] dark:text-[#8CD4B5] font-semibold">
                  {gpsSpeedKmh} km/h
                  {remainingMeters !== null
                    ? ` · ${formatDistanceMeters(remainingMeters)} left`
                    : ''}
                </span>
              )}
            </div>

            <a
              href={externalOsmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:underline whitespace-nowrap"
            >
              <MapPin className="w-3 h-3" />
              <span>{tr(lang, 'Open in OpenStreetMap', 'OpenStreetMap માં ખોલો', 'OpenStreetMap में खोलें')}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Right: Directions Steps / Day Stops / Nearby Pit-Stops Sidebar */}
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
                  onClick={() => {
                    setNearbyCategory(null);
                    setNearbyPlaces([]);
                    setNearbyError(null);
                    setSelectedNearbyPlace(null);
                  }}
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
                      onClick={() => {
                        setSelectedNearbyPlace(place);
                        mapInstanceRef.current?.setView(
                          [place.location.lat, place.location.lng],
                          14,
                          { animate: true },
                        );
                      }}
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
                            setNavMode('point');
                            setUseGpsOrigin(true);
                            setDestText(place.name);
                            setDestCoord(place.location);
                            setActiveDestStopId(undefined);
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
                          onClick={() => {
                            setSelectedDayStopId(stop.id);
                            if (resolvedItem && mapInstanceRef.current) {
                              mapInstanceRef.current.setView(
                                [resolvedItem.location.lat, resolvedItem.location.lng],
                                12,
                                { animate: true },
                              );
                            }
                          }}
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
                          onClick={() => {
                            setNavMode('point');
                            setUseGpsOrigin(true);
                            setDestText(t(stop.title, lang));
                            setDestCoord(resolvedItem?.location ?? null);
                            setActiveDestStopId(stop.id);
                          }}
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
                        onClick={() => handleSelectStep(idx)}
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
      </div>
    </div>
  );
}
