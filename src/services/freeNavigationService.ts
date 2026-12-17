import { KUTCH_PLACE_COORDS, lookupLocalCoord, type LatLngPoint } from '../data/kutchCoordinates';
import type { NearbyPitStopCategory } from '../types/navigation';
import type { Lang } from '../types/trip';

export type FreeTravelMode = 'DRIVING' | 'WALKING';

export interface FreeAutocompleteItem {
  id: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
  location: LatLngPoint;
}

export interface FreeRouteStep {
  index: number;
  legIndex: number;
  instructions: string;
  maneuver: string;
  distanceMeters: number;
  distanceText: string;
  durationSeconds: number;
  durationText: string;
  startLocation?: LatLngPoint;
  path: LatLngPoint[];
}

export interface FreeRouteLeg {
  legIndex: number;
  distanceMeters: number;
  distanceText: string;
  durationText: string;
  startLocation?: LatLngPoint;
  endLocation?: LatLngPoint;
}

export interface FreeRouteResult {
  distanceMeters: number;
  distanceText: string;
  durationSeconds: number;
  durationText: string;
  path: LatLngPoint[];
  legs: FreeRouteLeg[];
  steps: FreeRouteStep[];
  isFallbackStraightLine: boolean;
}

export interface FreeNearbyPlace {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  distanceMeters: number;
  osmUrl: string;
  extraTag?: string;
}

const GEOCODE_MEM_CACHE = new Map<string, LatLngPoint>();
const GEOCODE_STORAGE_KEY = 'kutch_yatra_osm_geocode_cache_v1';

function readStoredGeocodes(): Record<string, LatLngPoint> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GEOCODE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, LatLngPoint>) : {};
  } catch {
    return {};
  }
}

function writeStoredGeocode(query: string, point: LatLngPoint) {
  if (typeof window === 'undefined') return;
  try {
    const current = readStoredGeocodes();
    current[query.toLowerCase()] = point;
    window.localStorage.setItem(GEOCODE_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function formatDistanceMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} km`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '1 min';
  const totalMin = Math.max(1, Math.round(seconds / 60));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}

/**
 * Resolves a place query string using instant local Kutch coordinates first,
 * then localStorage cache, then free Photon/Nominatim OpenStreetMap geocoding.
 */
export async function geocodePlaceFree(query: string): Promise<LatLngPoint | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const localHit = lookupLocalCoord(trimmed);
  if (localHit) return localHit;

  const key = trimmed.toLowerCase();
  const memHit = GEOCODE_MEM_CACHE.get(key);
  if (memHit) return memHit;

  const stored = readStoredGeocodes();
  if (stored[key]) {
    GEOCODE_MEM_CACHE.set(key, stored[key]);
    return stored[key];
  }

  // Try free Photon (Komoot OpenStreetMap) API
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=23.242&lon=69.6669&limit=1`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const coords = data?.features?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const pt = { lat: Number(coords[1]), lng: Number(coords[0]) };
        if (Number.isFinite(pt.lat) && Number.isFinite(pt.lng)) {
          GEOCODE_MEM_CACHE.set(key, pt);
          writeStoredGeocode(trimmed, pt);
          return pt;
        }
      }
    }
  } catch {
    // Fall through to Nominatim
  }

  // Fallback free Nominatim (OpenStreetMap)
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url);
    if (res.ok) {
      const arr = await res.json();
      const first = Array.isArray(arr) ? arr[0] : null;
      if (first?.lat && first?.lon) {
        const pt = { lat: Number(first.lat), lng: Number(first.lon) };
        if (Number.isFinite(pt.lat) && Number.isFinite(pt.lng)) {
          GEOCODE_MEM_CACHE.set(key, pt);
          writeStoredGeocode(trimmed, pt);
          return pt;
        }
      }
    }
  } catch {
    // Offline or blocked
  }

  return null;
}

/**
 * Free search-as-you-type autocomplete combining local Kutch places and Photon (OpenStreetMap).
 */
export async function searchPlacesFree(
  input: string,
  biasCenter: LatLngPoint,
  signal?: AbortSignal,
): Promise<FreeAutocompleteItem[]> {
  const trimmed = input.trim();
  if (trimmed.length < 2) return [];

  const lower = trimmed.toLowerCase();
  const localMatches: FreeAutocompleteItem[] = [];
  for (const [label, loc] of Object.entries(KUTCH_PLACE_COORDS)) {
    if (label.toLowerCase().includes(lower)) {
      const parts = label.split(',');
      localMatches.push({
        id: `local-${label}`,
        mainText: parts[0].trim(),
        secondaryText: parts.slice(1).join(',').trim() || 'Kutch, Gujarat',
        fullText: label,
        location: loc,
      });
    }
    if (localMatches.length >= 3) break;
  }

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=${biasCenter.lat}&lon=${biasCenter.lng}&limit=6`;
    const res = await fetch(url, { signal });
    if (!res.ok) return localMatches;
    const data = await res.json();
    const features = Array.isArray(data?.features) ? data.features : [];
    const remoteMatches: FreeAutocompleteItem[] = [];
    for (const f of features) {
      const coords = f?.geometry?.coordinates;
      const props = f?.properties ?? {};
      if (!Array.isArray(coords) || coords.length < 2) continue;
      if (props.countrycode && String(props.countrycode).toUpperCase() !== 'IN') continue;
      const mainText = String(props.name || props.street || props.city || trimmed);
      const secondaryParts = [props.city, props.district, props.state, props.country]
        .filter(Boolean)
        .map(String);
      const secondaryText = Array.from(new Set(secondaryParts)).join(', ');
      remoteMatches.push({
        id: `osm-${props.osm_id ?? `${coords[1]}-${coords[0]}`}`,
        mainText,
        secondaryText,
        fullText: secondaryText ? `${mainText}, ${secondaryText}` : mainText,
        location: { lat: Number(coords[1]), lng: Number(coords[0]) },
      });
    }

    // Deduplicate slightly by mainText
    const seen = new Set(localMatches.map((m) => m.mainText.toLowerCase()));
    const merged = [...localMatches];
    for (const r of remoteMatches) {
      if (!seen.has(r.mainText.toLowerCase())) {
        seen.add(r.mainText.toLowerCase());
        merged.push(r);
      }
    }
    return merged.slice(0, 7);
  } catch {
    return localMatches;
  }
}

function mapOsrmManeuverToKey(type?: string, modifier?: string): string {
  const tUpper = (type || '').toUpperCase();
  const mUpper = (modifier || '').toUpperCase();
  if (tUpper === 'ARRIVE') return 'ARRIVE';
  if (tUpper === 'DEPART') return 'DEPART';
  if (tUpper === 'ROUNDABOUT' || tUpper === 'ROTARY') return 'ROUNDABOUT';
  if (mUpper.includes('UTURN')) return 'UTURN';
  if (mUpper.includes('SLIGHT LEFT')) return 'SLIGHT_LEFT';
  if (mUpper.includes('SLIGHT RIGHT')) return 'SLIGHT_RIGHT';
  if (mUpper.includes('LEFT')) return 'TURN_LEFT';
  if (mUpper.includes('RIGHT')) return 'TURN_RIGHT';
  return 'STRAIGHT';
}

function formatOsrmStepInstruction(
  step: {
    name?: string;
    ref?: string;
    maneuver?: { type?: string; modifier?: string; exit?: number };
  },
  lang: Lang,
): string {
  const type = step.maneuver?.type ?? '';
  const mod = step.maneuver?.modifier ?? '';
  const exitNum = step.maneuver?.exit;
  const roadLabel = step.name?.trim() || step.ref?.trim() || '';

  const modEn =
    mod === 'slight left'
      ? 'Keep left'
      : mod === 'slight right'
        ? 'Keep right'
        : mod === 'sharp left'
          ? 'Turn sharp left'
          : mod === 'sharp right'
            ? 'Turn sharp right'
            : mod === 'left'
              ? 'Turn left'
              : mod === 'right'
                ? 'Turn right'
                : mod === 'uturn'
                  ? 'Make a U-turn'
                  : 'Continue straight';

  const modGu =
    mod === 'slight left'
      ? 'ડાબી બાજુ રહો'
      : mod === 'slight right'
        ? 'જમણી બાજુ રહો'
        : mod.includes('left')
          ? 'ડાબે વળો'
          : mod.includes('right')
            ? 'જમણે વળો'
            : mod === 'uturn'
              ? 'યુ-ટર્ન લો'
              : 'સીધા આગળ વધો';

  const modHi =
    mod === 'slight left'
      ? 'बाईं ओर रहें'
      : mod === 'slight right'
        ? 'दाईं ओर रहें'
        : mod.includes('left')
          ? 'बाएँ मुड़ें'
          : mod.includes('right')
            ? 'दाएँ मुड़ें'
            : mod === 'uturn'
              ? 'यू-टर्न लें'
              : 'सीधे आगे बढ़ें';

  if (type === 'arrive') {
    return lang === 'gu'
      ? 'તમારા ગંતવ્ય સ્થળે પહોંચી ગયા છો'
      : lang === 'hi'
        ? 'आप अपने गंतव्य पर पहुँच गए हैं'
        : 'Arrive at your destination';
  }
  if (type === 'depart') {
    if (lang === 'gu') return roadLabel ? `${roadLabel} પર પ્રસ્થાન કરો` : 'મુખ્ય રસ્તા પર આગળ વધો';
    if (lang === 'hi') return roadLabel ? `${roadLabel} से प्रस्थान करें` : 'मार्ग पर आगे बढ़ें';
    return roadLabel ? `Head out on ${roadLabel}` : 'Depart onto the route';
  }
  if (type === 'roundabout' || type === 'rotary') {
    const ex = exitNum ? `${exitNum}` : 'next';
    if (lang === 'gu') {
      return roadLabel
        ? `રાઉન્ડઅબાઉટ પરથી ${ex} એક્ઝિટ લઈ ${roadLabel} પર જાઓ`
        : `રાઉન્ડઅબાઉટ પરથી ${ex} એક્ઝિટ લો`;
    }
    if (lang === 'hi') {
      return roadLabel
        ? `राउंडअबाउट से ${ex} निकास लेकर ${roadLabel} पर जाएँ`
        : `राउंडअबाउट से ${ex} निकास लें`;
    }
    return roadLabel
      ? `At roundabout, take exit ${ex} onto ${roadLabel}`
      : `At roundabout, take exit ${ex}`;
  }
  if (type === 'fork') {
    const forkEn = mod.includes('left') ? 'Keep left at the fork' : 'Keep right at the fork';
    const forkGu = mod.includes('left') ? 'ફોર્ક પર ડાબી બાજુ રહો' : 'ફોર્ક પર જમણી બાજુ રહો';
    const forkHi = mod.includes('left') ? 'मोड़ पर बाईं ओर रहें' : 'मोड़ पर दाईं ओर रहें';
    if (lang === 'gu') return roadLabel ? `${forkGu} · ${roadLabel}` : forkGu;
    if (lang === 'hi') return roadLabel ? `${forkHi} · ${roadLabel}` : forkHi;
    return roadLabel ? `${forkEn} onto ${roadLabel}` : forkEn;
  }

  if (lang === 'gu') return roadLabel ? `${modGu} (${roadLabel})` : modGu;
  if (lang === 'hi') return roadLabel ? `${modHi} (${roadLabel})` : modHi;
  return roadLabel ? `${modEn} onto ${roadLabel}` : modEn;
}

/**
 * Computes a complete multi-stop or point-to-point route via OSRM (free & open-source),
 * falling back to direct geodesic segments if offline or unreachable.
 */
export async function computeRouteFree(params: {
  waypoints: Array<{ label: string; point: LatLngPoint }>;
  mode: FreeTravelMode;
  lang: Lang;
  signal?: AbortSignal;
}): Promise<FreeRouteResult> {
  const { waypoints, mode, lang, signal } = params;
  if (waypoints.length < 2) {
    throw new Error('At least two points are required to compute a route.');
  }

  const profile = mode === 'WALKING' ? 'foot' : 'driving';
  const coordStr = waypoints.map((w) => `${w.point.lng},${w.point.lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/${profile}/${coordStr}?overview=full&geometries=geojson&steps=true`;

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Routing status ${res.status}`);
    }
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || !route.geometry?.coordinates) {
      throw new Error('No road route found.');
    }

    const path: LatLngPoint[] = (route.geometry.coordinates as Array<[number, number]>).map(
      ([lng, lat]) => ({ lat, lng }),
    );

    const rawLegs = Array.isArray(route.legs) ? route.legs : [];
    const legs: FreeRouteLeg[] = [];
    const steps: FreeRouteStep[] = [];
    let globalStepIdx = 0;

    rawLegs.forEach(
      (
        leg: {
          distance?: number;
          duration?: number;
          steps?: Array<{
            distance?: number;
            duration?: number;
            name?: string;
            ref?: string;
            maneuver?: { type?: string; modifier?: string; exit?: number; location?: [number, number] };
            geometry?: { coordinates?: Array<[number, number]> };
          }>;
        },
        legIdx: number,
      ) => {
        const legDist = Number(leg.distance ?? 0);
        const legDur = Number(leg.duration ?? 0);
        legs.push({
          legIndex: legIdx,
          distanceMeters: legDist,
          distanceText: formatDistanceMeters(legDist),
          durationText: formatDurationSeconds(legDur),
          startLocation: waypoints[legIdx]?.point,
          endLocation: waypoints[legIdx + 1]?.point,
        });

        for (const st of leg.steps ?? []) {
          const stDist = Number(st.distance ?? 0);
          const stDur = Number(st.duration ?? 0);
          const stLoc = st.maneuver?.location
            ? { lat: Number(st.maneuver.location[1]), lng: Number(st.maneuver.location[0]) }
            : undefined;
          const stPath = (st.geometry?.coordinates ?? []).map(([lng, lat]) => ({ lat, lng }));
          steps.push({
            index: globalStepIdx,
            legIndex: legIdx,
            instructions: formatOsrmStepInstruction(st, lang),
            maneuver: mapOsrmManeuverToKey(st.maneuver?.type, st.maneuver?.modifier),
            distanceMeters: stDist,
            distanceText: formatDistanceMeters(stDist),
            durationSeconds: stDur,
            durationText: formatDurationSeconds(stDur),
            startLocation: stLoc,
            path: stPath,
          });
          globalStepIdx += 1;
        }
      },
    );

    const totalMeters = Number(route.distance ?? 0);
    const totalSeconds = Number(route.duration ?? 0);

    return {
      distanceMeters: totalMeters,
      distanceText: formatDistanceMeters(totalMeters),
      durationSeconds: totalSeconds,
      durationText: formatDurationSeconds(totalSeconds),
      path,
      legs,
      steps,
      isFallbackStraightLine: false,
    };
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw err;
    }
    // Graceful direct offline geodesic fallback
    const legs: FreeRouteLeg[] = [];
    const steps: FreeRouteStep[] = [];
    let totalMeters = 0;
    const avgSpeedMps = mode === 'WALKING' ? 1.3 : 13.8; // ~50 km/h highway average

    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dist = haversineMeters(a.point, b.point);
      const dur = dist / avgSpeedMps;
      totalMeters += dist;
      legs.push({
        legIndex: i,
        distanceMeters: dist,
        distanceText: formatDistanceMeters(dist),
        durationText: formatDurationSeconds(dur),
        startLocation: a.point,
        endLocation: b.point,
      });
      steps.push({
        index: i,
        legIndex: i,
        instructions:
          lang === 'gu'
            ? `${b.label} તરફ આગળ વધો (ઓફલાઇન સીધો અંદાજ)`
            : lang === 'hi'
              ? `${b.label} की ओर बढ़ें (ऑफ़लाइन सीधा अनुमान)`
              : `Head toward ${b.label} (direct route estimate)`,
        maneuver: i === waypoints.length - 2 ? 'ARRIVE' : 'STRAIGHT',
        distanceMeters: dist,
        distanceText: formatDistanceMeters(dist),
        durationSeconds: dur,
        durationText: formatDurationSeconds(dur),
        startLocation: a.point,
        path: [a.point, b.point],
      });
    }

    const totalSeconds = totalMeters / avgSpeedMps;
    return {
      distanceMeters: totalMeters,
      distanceText: formatDistanceMeters(totalMeters),
      durationSeconds: totalSeconds,
      durationText: formatDurationSeconds(totalSeconds),
      path: waypoints.map((w) => w.point),
      legs,
      steps,
      isFallbackStraightLine: true,
    };
  }
}

/**
 * Queries free Overpass API (OpenStreetMap) for nearby CNG/Fuel, Food, Medical, or ATM/Stay spots
 * within a 25 km radius around the target coordinates.
 */
export async function searchNearbyFree(params: {
  center: LatLngPoint;
  category: NearbyPitStopCategory;
  radiusMeters?: number;
  signal?: AbortSignal;
}): Promise<FreeNearbyPlace[]> {
  const { center, category, radiusMeters = 25000, signal } = params;
  const r = Math.min(Math.max(radiusMeters, 2000), 30000);

  let filterClause = '';
  if (category === 'gas_station') {
    filterClause = `nwr(around:${r},${center.lat},${center.lng})["amenity"~"^(fuel|charging_station)$"];`;
  } else if (category === 'restaurant') {
    filterClause = `nwr(around:${r},${center.lat},${center.lng})["amenity"~"^(restaurant|cafe|fast_food)$"];`;
  } else if (category === 'medical') {
    filterClause = `nwr(around:${r},${center.lat},${center.lng})["amenity"~"^(hospital|clinic|pharmacy)$"];`;
  } else {
    filterClause = `(
      nwr(around:${r},${center.lat},${center.lng})["amenity"~"^(atm|bank)$"];
      nwr(around:${r},${center.lat},${center.lng})["tourism"~"^(hotel|guest_house|resort)$"];
    );`;
  }

  const query = `[out:json][timeout:12];(${filterClause});out center 25;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
    signal,
  });

  if (!res.ok) {
    throw new Error(`Overpass search error (${res.status})`);
  }

  const data = await res.json();
  const elements = Array.isArray(data?.elements) ? data.elements : [];
  const results: FreeNearbyPlace[] = [];

  for (const el of elements) {
    const lat = Number(el.lat ?? el.center?.lat);
    const lng = Number(el.lon ?? el.center?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const tags = el.tags ?? {};
    const name =
      tags.name ||
      tags['name:en'] ||
      tags.operator ||
      tags.brand ||
      (category === 'gas_station'
        ? 'Fuel / CNG Station'
        : category === 'restaurant'
          ? 'Local Eatery / Cafe'
          : category === 'medical'
            ? 'Clinic / Pharmacy'
            : 'ATM / Lodge');

    const addressParts = [
      tags['addr:street'],
      tags['addr:city'] || tags['addr:village'] || tags['addr:town'],
      tags.brand && tags.brand !== name ? tags.brand : undefined,
    ].filter(Boolean);

    const extraTag = tags['fuel:cng'] === 'yes' ? 'CNG' : tags.amenity || tags.tourism || undefined;
    const dist = Math.round(haversineMeters(center, { lat, lng }));

    results.push({
      id: `${el.type}-${el.id}`,
      name: String(name),
      address: addressParts.join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      location: { lat, lng },
      distanceMeters: dist,
      osmUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
      extraTag: extraTag ? String(extraTag) : undefined,
    });
  }

  results.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return results.slice(0, 12);
}
