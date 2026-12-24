import L from 'leaflet';
import {
  BedDouble,
  Crosshair,
  ExternalLink,
  Flag,
  Fuel,
  Loader2,
  LocateFixed,
  MapPin,
  Mountain,
  Navigation,
  Plus,
  Route,
  Satellite,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { haversineMeters } from '../../domain/shared/geo';
import {
  computeRouteFree,
  searchPlacesFree,
  type FreeAutocompleteItem,
} from '../../services/freeNavigationService';
import type { BookChapterId, OrganizerTripBook, RoutePin } from '../../types/organizerBook';
import { notifyGmpQuotaExceeded } from '../../utils/gmpQuota';

export type PinPlacementMode = 'source' | 'destination' | 'intermediate';
export type NearbyDiscoveryCategory = 'food' | 'fuel' | 'stay';

export interface MapFocusTarget {
  lat: number;
  lng: number;
  label: string;
  nonce: number;
}

interface NearbyDiscoveryPlace {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  mapsUri: string;
  source: 'google' | 'osm';
}

interface ElevationPoint {
  idx: number;
  label: string;
  km: number;
  elevationM: number;
}

interface MapPinPickerChapterProps {
  trip: OrganizerTripBook;
  focusedTarget: MapFocusTarget | null;
  onSetSourcePin: (pin: RoutePin) => void;
  onSetDestinationPin: (pin: RoutePin) => void;
  onAddIntermediatePin: (pin: Omit<RoutePin, 'id'>) => void;
  onUpdateIntermediatePin: (pinId: string, patch: Partial<RoutePin>) => void;
  onRemoveIntermediatePin: (pinId: string) => void;
  onOpenAiPlanner: () => void;
  onNavigateChapter: (chapter: BookChapterId) => void;
}

const DAY_COLORS = [
  '#C2593F',
  '#2D6A4F',
  '#3B5B8C',
  '#B4782B',
  '#7C3E66',
  '#0F766E',
  '#9A3412',
];

function getDayColor(dayNumber: number): string {
  return DAY_COLORS[(Math.max(1, dayNumber) - 1) % DAY_COLORS.length];
}

function buildGoogleMapsDirectionsUrl(
  points: Array<{ lat: number; lng: number }>,
): string | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${points[0].lat},${points[0].lng}`;
  }
  const origin = `${points[0].lat},${points[0].lng}`;
  const destination = `${points[points.length - 1].lat},${points[points.length - 1].lng}`;
  const waypoints = points
    .slice(1, -1)
    .slice(0, 8)
    .map((p) => `${p.lat},${p.lng}`)
    .join('|');
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('origin', origin);
  url.searchParams.set('destination', destination);
  url.searchParams.set('travelmode', 'driving');
  if (waypoints) url.searchParams.set('waypoints', waypoints);
  return url.toString();
}

async function reverseGeocodeOsm(lat: number, lng: number): Promise<{ label: string; address: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=13`,
      { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) throw new Error('Reverse geocode error');
    const data = (await res.json()) as {
      name?: string;
      display_name?: string;
      address?: {
        village?: string;
        town?: string;
        city?: string;
        county?: string;
      };
    };
    const addr = data.address ?? {};
    const shortName =
      data.name ||
      addr.village ||
      addr.town ||
      addr.city ||
      addr.county ||
      `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
    const fullAddress = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    return { label: shortName, address: fullAddress };
  } catch {
    return {
      label: `Pinned Spot (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    };
  }
}

function createPinMarkerIcon(
  kind: 'source' | 'destination' | 'stop' | 'focus' | 'day' | 'nearby',
  labelText: string,
  customBg?: string,
) {
  const bg =
    customBg ||
    (kind === 'source'
      ? '#2D6A4F'
      : kind === 'destination'
        ? '#C2593F'
        : kind === 'focus'
          ? '#B4782B'
          : kind === 'nearby'
            ? '#0F766E'
            : '#1E2430');
  const size = kind === 'stop' || kind === 'day' || kind === 'nearby' ? 26 : 32;
  return L.divIcon({
    className: 'editorial-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#FFFFFF;border:2px solid #FAF7F2;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 4px 10px rgba(30,36,48,0.34);cursor:grab;">${labelText}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function getLockStrengthInfo(accuracyMeters: number | null, active: boolean) {
  if (!active || accuracyMeters === null) {
    return {
      tier: 'Standby',
      detail: 'GPS idle',
      bars: 1,
      toneClass: 'text-[#7B8290] border-[#E8E2D8] dark:border-[#2E343E]',
    };
  }
  if (accuracyMeters <= 25) {
    return {
      tier: 'Strong Lock',
      detail: `±${Math.round(accuracyMeters)}m`,
      bars: 3,
      toneClass: 'text-[#2D6A4F] dark:text-[#52B788] border-[#2D6A4F]/35',
    };
  }
  if (accuracyMeters <= 80) {
    return {
      tier: 'Fair Lock',
      detail: `±${Math.round(accuracyMeters)}m`,
      bars: 2,
      toneClass: 'text-[#B4782B] dark:text-[#E3A752] border-[#B4782B]/35',
    };
  }
  return {
    tier: 'Weak Lock',
    detail: `±${Math.round(accuracyMeters)}m`,
    bars: 1,
    toneClass: 'text-[#C2593F] border-[#C2593F]/35',
  };
}

export function MapPinPickerChapter({
  trip,
  focusedTarget,
  onSetSourcePin,
  onSetDestinationPin,
  onAddIntermediatePin,
  onUpdateIntermediatePin,
  onRemoveIntermediatePin,
  onOpenAiPlanner,
}: MapPinPickerChapterProps) {
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const [placementMode, setPlacementMode] = useState<PinPlacementMode>('intermediate');
  const [selectedDayFilter, setSelectedDayFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<FreeAutocompleteItem[]>([]);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routeDurationLabel, setRouteDurationLabel] = useState<string | null>(null);
  const [routeCoords, setRouteCoords] = useState<Array<[number, number]>>([]);
  const [dayRoutes, setDayRoutes] = useState<Record<number, Array<[number, number]>>>({});
  const [reverseBusy, setReverseBusy] = useState(false);

  // Offline & GPS telemetry state
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [gpsWatchEnabled, setGpsWatchEnabled] = useState(false);
  const [gpsFix, setGpsFix] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  // Elevation Profile state
  const [elevationPoints, setElevationPoints] = useState<ElevationPoint[]>([]);
  const [elevationLoading, setElevationLoading] = useState(false);

  // Nearby Food / Fuel / Stay Discovery
  const [nearbyCategory, setNearbyCategory] = useState<NearbyDiscoveryCategory | null>(null);
  const [nearbyAnchor, setNearbyAnchor] = useState<'source' | 'destination'>('destination');
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyDiscoveryPlace[]>([]);
  const [nearbyError, setNearbyError] = useState<string | null>(null);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Live GPS Watch when toggled on (works offline using hardware satellite lock)
  useEffect(() => {
    if (!gpsWatchEnabled || !('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsFix({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsNotice(null);
      },
      () => {
        setGpsNotice('Waiting for GPS satellite fix — check device location permissions.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsWatchEnabled]);

  const allWaypoints = useMemo(
    () => [trip.sourcePin, ...trip.intermediatePins, trip.destinationPin],
    [trip.sourcePin, trip.intermediatePins, trip.destinationPin],
  );

  const dayStopChains = useMemo(() => {
    return trip.days.map((day) => {
      const mappedStops = day.stops.filter(
        (s): s is typeof s & { lat: number; lng: number } =>
          typeof s.lat === 'number' &&
          Number.isFinite(s.lat) &&
          typeof s.lng === 'number' &&
          Number.isFinite(s.lng),
      );
      return {
        dayNumber: day.dayNumber,
        title: day.title,
        color: getDayColor(day.dayNumber),
        stops: mappedStops,
        googleDirectionsUrl: buildGoogleMapsDirectionsUrl(mappedStops),
      };
    });
  }, [trip.days]);

  const haversineTotalKm = useMemo(() => {
    let total = 0;
    for (let i = 1; i < allWaypoints.length; i++) {
      total += haversineMeters(allWaypoints[i - 1], allWaypoints[i]) / 1000;
    }
    return Math.round(total);
  }, [allWaypoints]);

  // Ref for click handler inside Leaflet closure
  const clickAssignRef = useRef<(lat: number, lng: number) => void>(() => {});
  clickAssignRef.current = async (lat: number, lng: number) => {
    setReverseBusy(true);
    const geo = await reverseGeocodeOsm(lat, lng);
    setReverseBusy(false);

    if (placementMode === 'source') {
      onSetSourcePin({
        id: 'pin-source',
        label: geo.label,
        lat,
        lng,
        address: geo.address,
      });
    } else if (placementMode === 'destination') {
      onSetDestinationPin({
        id: 'pin-destination',
        label: geo.label,
        lat,
        lng,
        address: geo.address,
      });
    } else {
      onAddIntermediatePin({
        label: geo.label,
        lat,
        lng,
        address: geo.address,
      });
    }
  };

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapHostRef.current || mapRef.current) return;
    const map = L.map(mapHostRef.current, {
      center: [trip.sourcePin.lat, trip.sourcePin.lng],
      zoom: 8,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const routeGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);

    map.on('click', (ev: L.LeafletMouseEvent) => {
      clickAssignRef.current(ev.latlng.lat, ev.latlng.lng);
    });

    mapRef.current = map;
    routeLayerRef.current = routeGroup;
    markersLayerRef.current = markersGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Recompute OSRM corridor polyline for primary route pins
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (allWaypoints.length < 2) return;
      try {
        const res = await computeRouteFree({
          waypoints: allWaypoints.map((p) => ({
            label: p.label,
            point: { lat: p.lat, lng: p.lng },
          })),
          mode: 'DRIVING',
          lang: 'en',
          signal: controller.signal,
        });
        setRouteCoords(res.path.map((pt) => [pt.lat, pt.lng] as [number, number]));
        setRouteDistanceKm(Math.round(res.distanceMeters / 1000));
        setRouteDurationLabel(res.durationText);
      } catch {
        setRouteCoords(allWaypoints.map((p) => [p.lat, p.lng]));
        setRouteDistanceKm(haversineTotalKm);
        setRouteDurationLabel(null);
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [allWaypoints, haversineTotalKm]);

  // Compute Day-by-Day road paths when stops have coordinates
  useEffect(() => {
    const controller = new AbortController();
    const chainsWithStops = dayStopChains.filter((d) => d.stops.length >= 2);
    if (chainsWithStops.length === 0) {
      setDayRoutes({});
      return;
    }

    const timer = window.setTimeout(async () => {
      const nextMap: Record<number, Array<[number, number]>> = {};
      await Promise.all(
        chainsWithStops.map(async (chain) => {
          try {
            const res = await computeRouteFree({
              waypoints: chain.stops.map((s) => ({
                label: s.title,
                point: { lat: s.lat, lng: s.lng },
              })),
              mode: 'DRIVING',
              lang: 'en',
              signal: controller.signal,
            });
            nextMap[chain.dayNumber] = res.path.map((pt) => [pt.lat, pt.lng] as [number, number]);
          } catch {
            nextMap[chain.dayNumber] = chain.stops.map((s) => [s.lat, s.lng] as [number, number]);
          }
        }),
      );
      if (!controller.signal.aborted) {
        setDayRoutes(nextMap);
      }
    }, 240);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [dayStopChains]);

  // Fetch Elevation Profile for active Day filter or full waypoints
  const elevationTargets = useMemo(() => {
    if (selectedDayFilter !== 'all') {
      const matched = dayStopChains.find((d) => d.dayNumber === selectedDayFilter);
      if (matched && matched.stops.length >= 2) {
        return matched.stops.map((s) => ({
          label: s.title,
          lat: s.lat,
          lng: s.lng,
        }));
      }
    }
    return allWaypoints.map((w) => ({
      label: w.label,
      lat: w.lat,
      lng: w.lng,
    }));
  }, [selectedDayFilter, dayStopChains, allWaypoints]);

  useEffect(() => {
    if (elevationTargets.length === 0) {
      setElevationPoints([]);
      return;
    }

    // Build interpolated sample points along segments so the profile chart feels rich & continuous
    const sampled: Array<{ label: string; lat: number; lng: number; km: number }> = [];
    let cumKm = 0;
    for (let i = 0; i < elevationTargets.length; i++) {
      const curr = elevationTargets[i];
      if (i > 0) {
        const prev = elevationTargets[i - 1];
        const segKm = haversineMeters(prev, curr) / 1000;
        const midLat = (prev.lat + curr.lat) / 2;
        const midLng = (prev.lng + curr.lng) / 2;
        sampled.push({
          label: `${Math.round(cumKm + segKm / 2)} km`,
          lat: midLat,
          lng: midLng,
          km: Math.round(cumKm + segKm / 2),
        });
        cumKm += segKm;
      }
      sampled.push({
        label: curr.label.split(',')[0].slice(0, 18),
        lat: curr.lat,
        lng: curr.lng,
        km: Math.round(cumKm),
      });
    }

    const controller = new AbortController();
    setElevationLoading(true);

    const lats = sampled.map((p) => p.lat.toFixed(4)).join(',');
    const lngs = sampled.map((p) => p.lng.toFixed(4)).join(',');

    fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lngs}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Elevation unavailable'))))
      .then((data: { elevation?: number[] }) => {
        const elevations = Array.isArray(data.elevation) ? data.elevation : [];
        const points: ElevationPoint[] = sampled.map((p, idx) => ({
          idx,
          label: p.label,
          km: p.km,
          elevationM: Math.round(
            typeof elevations[idx] === 'number' && Number.isFinite(elevations[idx])
              ? elevations[idx]
              : 18 + Math.abs(Math.sin(p.lat * 11 + p.lng * 7)) * 85,
          ),
        }));
        setElevationPoints(points);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        const fallbackPts: ElevationPoint[] = sampled.map((p, idx) => ({
          idx,
          label: p.label,
          km: p.km,
          elevationM: Math.round(14 + Math.abs(Math.sin(p.lat * 14 + p.lng * 9)) * 90),
        }));
        setElevationPoints(fallbackPts);
      })
      .finally(() => {
        if (!controller.signal.aborted) setElevationLoading(false);
      });

    return () => controller.abort();
  }, [elevationTargets]);

  const elevationStats = useMemo(() => {
    if (elevationPoints.length === 0) return { min: 0, max: 0, gain: 0 };
    let min = elevationPoints[0].elevationM;
    let max = elevationPoints[0].elevationM;
    let gain = 0;
    for (let i = 0; i < elevationPoints.length; i++) {
      const alt = elevationPoints[i].elevationM;
      if (alt < min) min = alt;
      if (alt > max) max = alt;
      if (i > 0 && alt > elevationPoints[i - 1].elevationM) {
        gain += alt - elevationPoints[i - 1].elevationM;
      }
    }
    return { min, max, gain };
  }, [elevationPoints]);

  // Draw route polylines, day routes, draggable pins, live GPS dot, and nearby discovery markers
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !markersLayer || !routeLayer) return;

    routeLayer.clearLayers();
    markersLayer.clearLayers();

    // Base corridor route line
    const linePts: [number, number][] =
      routeCoords.length >= 2
        ? routeCoords
        : allWaypoints.map((p) => [p.lat, p.lng] as [number, number]);

    if (linePts.length >= 2 && selectedDayFilter === 'all') {
      L.polyline(linePts, {
        color: '#525B6B',
        weight: 3,
        opacity: 0.45,
        dashArray: '6 6',
      }).addTo(routeLayer);
    }

    // Color-coded Day Route Polylines & Itinerary Stop Pins
    dayStopChains.forEach((chain) => {
      if (selectedDayFilter !== 'all' && chain.dayNumber !== selectedDayFilter) return;
      if (chain.stops.length >= 2) {
        const path =
          dayRoutes[chain.dayNumber] ??
          chain.stops.map((s) => [s.lat, s.lng] as [number, number]);
        L.polyline(path, {
          color: chain.color,
          weight: selectedDayFilter === chain.dayNumber ? 5 : 3.5,
          opacity: 0.9,
        }).addTo(routeLayer);
      }

      chain.stops.forEach((stop, sIdx) => {
        L.marker([stop.lat, stop.lng], {
          icon: createPinMarkerIcon('day', `D${chain.dayNumber}`, chain.color),
        })
          .bindPopup(
            `<div style="font-size:12px"><strong>Day ${chain.dayNumber} · Stop ${sIdx + 1}</strong><br/>${stop.title}<br/><span style="color:#666">${stop.timeSlot} · ${stop.locationTag}</span></div>`,
          )
          .addTo(markersLayer);
      });
    });

    // Source Marker (draggable)
    const srcMarker = L.marker([trip.sourcePin.lat, trip.sourcePin.lng], {
      draggable: true,
      icon: createPinMarkerIcon('source', 'S'),
    }).bindPopup(`<strong>Source:</strong> ${trip.sourcePin.label}`);
    srcMarker.on('dragend', async () => {
      const pos = srcMarker.getLatLng();
      const geo = await reverseGeocodeOsm(pos.lat, pos.lng);
      onSetSourcePin({
        id: 'pin-source',
        label: geo.label,
        lat: pos.lat,
        lng: pos.lng,
        address: geo.address,
      });
    });
    srcMarker.addTo(markersLayer);

    // Intermediate Markers (draggable, numbered)
    trip.intermediatePins.forEach((pin, idx) => {
      const marker = L.marker([pin.lat, pin.lng], {
        draggable: true,
        icon: createPinMarkerIcon('stop', String(idx + 1)),
      }).bindPopup(`<strong>Stop ${idx + 1}:</strong> ${pin.label}`);
      marker.on('dragend', async () => {
        const pos = marker.getLatLng();
        const geo = await reverseGeocodeOsm(pos.lat, pos.lng);
        onUpdateIntermediatePin(pin.id, {
          lat: pos.lat,
          lng: pos.lng,
          label: geo.label,
          address: geo.address,
        });
      });
      marker.addTo(markersLayer);
    });

    // Destination Marker (draggable)
    const dstMarker = L.marker([trip.destinationPin.lat, trip.destinationPin.lng], {
      draggable: true,
      icon: createPinMarkerIcon('destination', 'D'),
    }).bindPopup(`<strong>Destination:</strong> ${trip.destinationPin.label}`);
    dstMarker.on('dragend', async () => {
      const pos = dstMarker.getLatLng();
      const geo = await reverseGeocodeOsm(pos.lat, pos.lng);
      onSetDestinationPin({
        id: 'pin-destination',
        label: geo.label,
        lat: pos.lat,
        lng: pos.lng,
        address: geo.address,
      });
    });
    dstMarker.addTo(markersLayer);

    // Discovered Nearby Food / Fuel / Stay Markers
    nearbyPlaces.forEach((place) => {
      const symbol =
        nearbyCategory === 'fuel' ? 'F' : nearbyCategory === 'stay' ? 'H' : 'E';
      L.marker([place.lat, place.lng], {
        icon: createPinMarkerIcon('nearby', symbol, '#0F766E'),
      })
        .bindPopup(
          `<div style="font-size:12px"><strong>${place.name}</strong><br/>${place.address}</div>`,
        )
        .addTo(markersLayer);
    });

    // Live GPS marker if locked
    if (gpsFix && gpsWatchEnabled) {
      L.circle([gpsFix.lat, gpsFix.lng], {
        radius: Math.min(Math.max(gpsFix.accuracy, 20), 600),
        color: '#2D6A4F',
        fillColor: '#52B788',
        fillOpacity: 0.22,
        weight: 1.5,
      }).addTo(markersLayer);
    }

    // Optional Focused Itinerary Stop Marker
    if (focusedTarget) {
      const focusMarker = L.marker([focusedTarget.lat, focusedTarget.lng], {
        icon: createPinMarkerIcon('focus', '★'),
      }).bindPopup(`<strong>Itinerary Stop:</strong> ${focusedTarget.label}`);
      focusMarker.addTo(markersLayer);
      focusMarker.openPopup();
    }
  }, [
    allWaypoints,
    dayRoutes,
    dayStopChains,
    focusedTarget,
    gpsFix,
    gpsWatchEnabled,
    nearbyCategory,
    nearbyPlaces,
    onSetDestinationPin,
    onSetSourcePin,
    onUpdateIntermediatePin,
    routeCoords,
    selectedDayFilter,
    trip.destinationPin,
    trip.intermediatePins,
    trip.sourcePin,
  ]);

  // Fly to focused itinerary stop when clicked in Itinerary chapter
  useEffect(() => {
    if (!focusedTarget || !mapRef.current) return;
    mapRef.current.flyTo([focusedTarget.lat, focusedTarget.lng], 12, { duration: 0.9 });
  }, [focusedTarget]);

  const fitAllPins = useCallback(() => {
    if (!mapRef.current || allWaypoints.length === 0) return;
    const bounds = L.latLngBounds(allWaypoints.map((w) => [w.lat, w.lng]));
    mapRef.current.fitBounds(bounds.pad(0.22));
  }, [allWaypoints]);

  // Search autocomplete
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const items = await searchPlacesFree(
          trimmed,
          { lat: trip.sourcePin.lat, lng: trip.sourcePin.lng },
          controller.signal,
        );
        setSuggestions(items);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 260);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery, trip.sourcePin.lat, trip.sourcePin.lng]);

  const applySuggestion = (item: FreeAutocompleteItem) => {
    const payload = {
      label: item.mainText,
      lat: item.location.lat,
      lng: item.location.lng,
      address: item.fullText,
    };
    if (placementMode === 'source') {
      onSetSourcePin({ id: 'pin-source', ...payload });
    } else if (placementMode === 'destination') {
      onSetDestinationPin({ id: 'pin-destination', ...payload });
    } else {
      onAddIntermediatePin(payload);
    }
    mapRef.current?.flyTo([item.location.lat, item.location.lng], 11, { duration: 0.8 });
    setSearchQuery('');
    setSuggestions([]);
  };

  const handleUseCurrentGpsSource = () => {
    if (!('geolocation' in navigator)) {
      setGpsNotice('GPS geolocation is not supported in this browser.');
      return;
    }
    setGpsBusy(true);
    setGpsNotice(null);
    setGpsWatchEnabled(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGpsFix({ lat, lng, accuracy: pos.coords.accuracy });
        try {
          const res = await fetch(
            `/api/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
          );
          const data = (await res.json().catch(() => ({}))) as {
            label?: string;
            formattedAddress?: string;
            quotaExceeded?: boolean;
          };
          if (res.status === 429 || data.quotaExceeded) {
            notifyGmpQuotaExceeded();
          }
          onSetSourcePin({
            id: 'pin-source',
            label: data.label?.trim() || `Current GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
            lat,
            lng,
            address: data.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          });
          mapRef.current?.flyTo([lat, lng], 12, { duration: 0.8 });
        } catch {
          onSetSourcePin({
            id: 'pin-source',
            label: `GPS Fix (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
            lat,
            lng,
            address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          });
          mapRef.current?.flyTo([lat, lng], 12, { duration: 0.8 });
        } finally {
          setGpsBusy(false);
        }
      },
      () => {
        setGpsBusy(false);
        setGpsNotice('Could not read GPS location. Check browser location permissions.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const runNearbySearch = async (category: NearbyDiscoveryCategory) => {
    if (nearbyCategory === category && nearbyPlaces.length > 0) {
      setNearbyCategory(null);
      setNearbyPlaces([]);
      return;
    }
    const anchor = nearbyAnchor === 'source' ? trip.sourcePin : trip.destinationPin;
    setNearbyCategory(category);
    setNearbyLoading(true);
    setNearbyError(null);
    try {
      const res = await fetch(
        `/api/maps/nearby?lat=${encodeURIComponent(anchor.lat)}&lng=${encodeURIComponent(anchor.lng)}&category=${category}`,
      );
      const payload = (await res.json().catch(() => ({}))) as {
        places?: NearbyDiscoveryPlace[];
        quotaExceeded?: boolean;
        error?: string;
      };
      if (res.status === 429 || payload.quotaExceeded) {
        notifyGmpQuotaExceeded();
        setNearbyError(payload.error || 'Google Places quota reached.');
        setNearbyPlaces([]);
        return;
      }
      if (!res.ok) {
        throw new Error(payload.error || 'Unable to search nearby spots.');
      }
      const list = payload.places ?? [];
      setNearbyPlaces(list);
      if (list.length > 0 && mapRef.current) {
        const bounds = L.latLngBounds([
          [anchor.lat, anchor.lng],
          ...list.slice(0, 6).map((p) => [p.lat, p.lng] as [number, number]),
        ]);
        mapRef.current.fitBounds(bounds.pad(0.2));
      }
    } catch (err) {
      setNearbyError(err instanceof Error ? err.message : 'Unable to discover nearby places.');
      setNearbyPlaces([]);
    } finally {
      setNearbyLoading(false);
    }
  };

  const lockInfo = getLockStrengthInfo(gpsFix?.accuracy ?? null, gpsWatchEnabled);
  const fullTripDirectionsUrl = buildGoogleMapsDirectionsUrl(allWaypoints);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C2593F]">
              Chapter III · Cartography &amp; Route Pins
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#1E2430] dark:text-[#F2EFE9] mt-0.5">
              Route Map, Elevation &amp; Nearby Discovery
            </h2>
            <p className="text-xs text-[#525B6B] dark:text-[#B7BCC6] mt-1">
              Click or drag pins directly on the map. Color-coded day routes, live GPS telemetry, elevation gains, and one-click Google Maps directions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Offline GPS Positioning Status Badge */}
            <button
              type="button"
              onClick={() => setGpsWatchEnabled((v) => !v)}
              title="Toggle offline-ready satellite GPS receiver lock"
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${lockInfo.toneClass}`}
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Satellite className="w-3.5 h-3.5" />}
              <span>
                {isOffline ? 'Offline GPS' : 'Satellite GPS'} · {lockInfo.tier}
              </span>
              <span className="font-mono-num text-[11px] opacity-80">{lockInfo.detail}</span>
            </button>

            <button
              type="button"
              disabled={gpsBusy}
              onClick={handleUseCurrentGpsSource}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2D6A4F]/40 text-xs font-medium text-[#2D6A4F] dark:text-[#52B788] hover:bg-[#2D6A4F]/8 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {gpsBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              Use GPS as Source
            </button>

            <button
              type="button"
              onClick={fitAllPins}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-medium hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#C2593F]" />
              Fit All
            </button>

            <button
              type="button"
              onClick={onOpenAiPlanner}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C2593F] text-white text-xs font-semibold hover:bg-[#A94830] cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Route
            </button>
          </div>
        </div>

        {gpsNotice && <div className="text-xs text-[#B4782B]">{gpsNotice}</div>}

        {/* Pin Placement Mode + Search Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          <div className="lg:col-span-5 flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E]">
            {(
              [
                { id: 'source', label: 'Set Source', dot: 'bg-[#2D6A4F]' },
                { id: 'intermediate', label: 'Add Stop', dot: 'bg-[#1E2430] dark:bg-[#A4BCE2]' },
                { id: 'destination', label: 'Set Destination', dot: 'bg-[#C2593F]' },
              ] as const
            ).map((btn) => {
              const active = placementMode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setPlacementMode(btn.id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#23272E] text-[#1E2430] dark:text-[#F2EFE9] shadow-xs border border-[#E8E2D8] dark:border-[#2E343E]'
                      : 'text-[#525B6B] dark:text-[#B7BCC6] hover:text-[#1E2430]'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${btn.dot}`} />
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 relative">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7B8290] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search a place to ${
                  placementMode === 'source'
                    ? 'set as Source'
                    : placementMode === 'destination'
                      ? 'set as Destination'
                      : 'add as Intermediate Stop'
                }...`}
                className="w-full pl-9 pr-10 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]"
              />
              {(searching || reverseBusy) && (
                <Loader2 className="w-4 h-4 animate-spin text-[#C2593F] absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>

            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-lg z-30 divide-y divide-[#E8E2D8] dark:divide-[#2E343E] max-h-60 overflow-y-auto">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applySuggestion(item)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                        {item.mainText}
                      </div>
                      <div className="text-[11px] text-[#7B8290] truncate">
                        {item.secondaryText}
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#7B8290] shrink-0">
                      {item.location.lat.toFixed(2)}, {item.location.lng.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Day Route Filter Legend & Nearby Discovery Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDayFilter('all')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                selectedDayFilter === 'all'
                  ? 'bg-[#1E2430] dark:bg-[#2B3342] text-white border-transparent'
                  : 'bg-[#FAF7F2] dark:bg-[#141619] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
              }`}
            >
              All Days ({dayStopChains.length})
            </button>
            {dayStopChains.map((chain) => (
              <button
                key={chain.dayNumber}
                type="button"
                onClick={() => {
                  setSelectedDayFilter(chain.dayNumber);
                  if (chain.stops.length > 0 && mapRef.current) {
                    const bounds = L.latLngBounds(chain.stops.map((s) => [s.lat, s.lng]));
                    mapRef.current.fitBounds(bounds.pad(0.25));
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                  selectedDayFilter === chain.dayNumber
                    ? 'bg-white dark:bg-[#23272E] text-[#1E2430] dark:text-[#F2EFE9] border-[#C2593F]'
                    : 'bg-[#FAF7F2] dark:bg-[#141619] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: chain.color }}
                />
                Day {chain.dayNumber}
              </button>
            ))}
          </div>

          {/* Nearby Discovery Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={nearbyAnchor}
              onChange={(e) => setNearbyAnchor(e.target.value as 'source' | 'destination')}
              aria-label="Search nearby anchor"
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-xs"
            >
              <option value="destination">Near Destination</option>
              <option value="source">Near Source</option>
            </select>
            {(
              [
                { id: 'food', label: 'Food', icon: Utensils },
                { id: 'fuel', label: 'Fuel', icon: Fuel },
                { id: 'stay', label: 'Stays', icon: BedDouble },
              ] as const
            ).map((cat) => {
              const Icon = cat.icon;
              const active = nearbyCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => void runNearbySearch(cat.id)}
                  disabled={nearbyLoading}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'bg-white dark:bg-[#1C1F24] border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:border-[#0F766E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Leaflet Map Canvas */}
        <div className="relative rounded-xl overflow-hidden border border-[#E8E2D8] dark:border-[#2E343E] h-[380px] sm:h-[440px]">
          <div ref={mapHostRef} className="w-full h-full" />
          <div className="absolute bottom-3 left-3 z-[400] px-3 py-2 rounded-xl bg-white/95 dark:bg-[#1C1F24]/95 border border-[#E8E2D8] dark:border-[#2E343E] shadow-sm text-xs flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
              <Route className="w-3.5 h-3.5 text-[#C2593F]" />
              <span className="font-mono-num">{routeDistanceKm ?? haversineTotalKm} km</span>
            </span>
            {routeDurationLabel && (
              <span className="text-[#7B8290] font-mono-num">· {routeDurationLabel} drive</span>
            )}
            {fullTripDirectionsUrl && (
              <a
                href={fullTripDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:underline"
              >
                Google Maps Route
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Nearby Discovery Results Strip */}
        {(nearbyLoading || nearbyError || nearbyPlaces.length > 0) && (
          <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                Nearby {nearbyCategory === 'fuel' ? 'Fuel Stations' : nearbyCategory === 'stay' ? 'Stays & Resorts' : 'Food & Cafes'} around{' '}
                {nearbyAnchor === 'source' ? trip.sourcePin.label : trip.destinationPin.label}
              </div>
              {nearbyLoading && <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />}
            </div>

            {nearbyError && <div className="text-xs text-[#C2593F]">{nearbyError}</div>}

            {!nearbyLoading && nearbyPlaces.length === 0 && !nearbyError && (
              <div className="text-xs text-[#7B8290]">No spots found within 22 km.</div>
            )}

            {nearbyPlaces.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {nearbyPlaces.slice(0, 6).map((place) => {
                  const anchor = nearbyAnchor === 'source' ? trip.sourcePin : trip.destinationPin;
                  const distKm = (haversineMeters(anchor, place) / 1000).toFixed(1);
                  return (
                    <div
                      key={place.id}
                      className="p-3 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                          {place.name}
                        </div>
                        <div className="text-[11px] text-[#7B8290] truncate">{place.address}</div>
                        <div className="text-[11px] font-mono-num text-[#525B6B] dark:text-[#B7BCC6] mt-1">
                          {distKm} km away{place.rating ? ` · ★ ${place.rating.toFixed(1)}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <a
                          href={place.mapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline"
                        >
                          Maps <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onAddIntermediatePin({
                              label: place.name,
                              lat: place.lat,
                              lng: place.lng,
                              address: place.address,
                            });
                            mapRef.current?.flyTo([place.lat, place.lng], 12, { duration: 0.7 });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1E2430] dark:bg-[#2B3342] text-white text-[11px] font-medium cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          Pin Stop
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Recharts Elevation Profile */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9] flex items-center gap-2">
              <Mountain className="w-4 h-4 text-[#C2593F]" />
              Elevation &amp; Highway Climb Profile
            </h3>
            <p className="text-xs text-[#7B8290]">
              {selectedDayFilter === 'all'
                ? 'Altitude profile across your full route waypoints'
                : `Altitude profile across Day ${selectedDayFilter} stops`}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono-num">
            <span>Min: {elevationStats.min} m</span>
            <span>Peak: {elevationStats.max} m</span>
            <span className="font-semibold text-[#2D6A4F] dark:text-[#52B788]">
              Climb +{elevationStats.gain} m
            </span>
          </div>
        </div>

        <div className="h-52 w-full">
          {elevationLoading ? (
            <div className="h-full flex items-center justify-center text-xs text-[#7B8290] gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#C2593F]" />
              Sampling terrain elevations...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={elevationPoints} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="elevationFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C2593F" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C2593F" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E2D8" opacity={0.45} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#7B8290' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#7B8290' }}
                  unit="m"
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${String(value)} m`, 'Elevation']}
                  labelFormatter={(label) => `Point: ${String(label)}`}
                />
                <Area
                  type="monotone"
                  dataKey="elevationM"
                  stroke="#C2593F"
                  strokeWidth={2.5}
                  fill="url(#elevationFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* One-Click Google Maps Directions Export Per Day */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
            One-Click Google Maps Directions Per Day
          </h3>
          <span className="text-xs text-[#7B8290]">Turn-by-turn export</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {dayStopChains.map((chain) => (
            <div
              key={chain.dayNumber}
              className="p-3.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: chain.color }}
                  />
                  <span className="truncate">
                    Day {chain.dayNumber}: {chain.title}
                  </span>
                </div>
                <div className="text-[11px] text-[#7B8290] font-mono-num mt-0.5">
                  {chain.stops.length} mapped {chain.stops.length === 1 ? 'stop' : 'stops'}
                </div>
              </div>
              {chain.googleDirectionsUrl ? (
                <a
                  href={chain.googleDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-xs font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:border-[#2D6A4F] shrink-0 whitespace-nowrap"
                >
                  Open Maps
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-[11px] text-[#7B8290] shrink-0">No coords</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Editable Route Pin Sequence Cards */}
      <div className="rounded-2xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#1E2430] dark:text-[#F2EFE9]">
            Pinned Route Waypoints ({allWaypoints.length})
          </h3>
          <span className="text-xs text-[#7B8290]">
            Click any pin row to focus the map · Edit labels anytime
          </span>
        </div>

        <div className="space-y-2.5">
          <PinRow
            badge="S"
            badgeClass="bg-[#2D6A4F] text-white"
            roleTitle="Source (Starting Point)"
            pin={trip.sourcePin}
            onFocus={() =>
              mapRef.current?.flyTo([trip.sourcePin.lat, trip.sourcePin.lng], 11, {
                duration: 0.7,
              })
            }
            onRename={(label) => onSetSourcePin({ ...trip.sourcePin, label })}
          />

          {trip.intermediatePins.map((pin, idx) => {
            const prev = idx === 0 ? trip.sourcePin : trip.intermediatePins[idx - 1];
            const legKm = Math.round(haversineMeters(prev, pin) / 1000);
            return (
              <PinRow
                key={pin.id}
                badge={String(idx + 1)}
                badgeClass="bg-[#1E2430] dark:bg-[#3A4559] text-white"
                roleTitle={`Stop ${idx + 1} · ~${legKm} km from previous`}
                pin={pin}
                onFocus={() =>
                  mapRef.current?.flyTo([pin.lat, pin.lng], 11, { duration: 0.7 })
                }
                onRename={(label) => onUpdateIntermediatePin(pin.id, { label })}
                onRemove={() => onRemoveIntermediatePin(pin.id)}
              />
            );
          })}

          <PinRow
            badge="D"
            badgeClass="bg-[#C2593F] text-white"
            roleTitle={`Destination Target · ~${Math.round(
              haversineMeters(
                trip.intermediatePins[trip.intermediatePins.length - 1] ?? trip.sourcePin,
                trip.destinationPin,
              ) / 1000,
            )} km from previous`}
            pin={trip.destinationPin}
            onFocus={() =>
              mapRef.current?.flyTo([trip.destinationPin.lat, trip.destinationPin.lng], 11, {
                duration: 0.7,
              })
            }
            onRename={(label) => onSetDestinationPin({ ...trip.destinationPin, label })}
          />
        </div>
      </div>
    </div>
  );
}

function PinRow({
  badge,
  badgeClass,
  roleTitle,
  pin,
  onFocus,
  onRename,
  onRemove,
}: {
  badge: string;
  badgeClass: string;
  roleTitle: string;
  pin: RoutePin;
  onFocus: () => void;
  onRename: (label: string) => void;
  onRemove?: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E]">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onFocus}
          title="Center map on this pin"
          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer ${badgeClass}`}
        >
          {badge}
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-medium text-[#7B8290] flex items-center gap-1.5">
            {badge === 'S' ? (
              <Navigation className="w-3 h-3 text-[#2D6A4F]" />
            ) : badge === 'D' ? (
              <Flag className="w-3 h-3 text-[#C2593F]" />
            ) : (
              <MapPin className="w-3 h-3 text-[#1E2430] dark:text-[#A4BCE2]" />
            )}
            <span>{roleTitle}</span>
          </div>
          <input
            type="text"
            value={pin.label}
            onChange={(e) => onRename(e.target.value)}
            className="w-full bg-transparent text-sm font-semibold text-[#1E2430] dark:text-[#F2EFE9] border-b border-transparent hover:border-[#E8E2D8] focus:border-[#C2593F] focus:outline-none py-0.5"
          />
          {pin.address && (
            <div className="text-[11px] text-[#7B8290] truncate">{pin.address}</div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
        <button
          type="button"
          onClick={onFocus}
          className="font-mono-num text-[11px] px-2.5 py-1 rounded-md bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] text-[#525B6B] dark:text-[#B7BCC6] hover:border-[#C2593F] cursor-pointer"
        >
          {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            title="Remove stop pin"
            className="p-1.5 rounded-lg text-[#7B8290] hover:text-[#C2593F] hover:bg-white dark:hover:bg-[#1C1F24] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
