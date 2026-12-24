import { KUTCH_PLACE_COORDS, lookupLocalCoord, type LatLngPoint } from '../data/kutchCoordinates';
import {
  buildFormattedOsrmRoute,
  buildOfflineGeodesicRoute,
  type FormattedRouteLeg,
  type FormattedRouteStep,
  type FormattedRouteSummary,
} from '../domain/navigation/routeInstructionFormatter';
import {
  formatDistanceMeters,
  formatDurationSeconds,
  haversineMeters,
} from '../domain/shared/geo';
import {
  fetchNominatimGeocodePoint,
  fetchOsrmRoute,
  fetchOverpassElements,
  fetchPhotonAutocompleteFeatures,
  fetchPhotonGeocodePoint,
} from '../infrastructure/navigation/osmGateway';
import { readLocalJson, writeLocalJson } from '../infrastructure/storage/localJsonStorage';
import type { NearbyPitStopCategory } from '../types/navigation';
import type { Lang } from '../types/trip';

export { haversineMeters, formatDistanceMeters, formatDurationSeconds };

export type FreeTravelMode = 'DRIVING' | 'WALKING';

export interface FreeAutocompleteItem {
  id: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
  location: LatLngPoint;
}

export type FreeRouteStep = FormattedRouteStep;
export type FreeRouteLeg = FormattedRouteLeg;
export type FreeRouteResult = FormattedRouteSummary;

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
  const parsed = readLocalJson<unknown>(GEOCODE_STORAGE_KEY, {});
  return parsed && typeof parsed === 'object' ? (parsed as Record<string, LatLngPoint>) : {};
}

function cacheResolvedGeocode(query: string, point: LatLngPoint): LatLngPoint {
  GEOCODE_MEM_CACHE.set(query.toLowerCase(), point);
  const current = readStoredGeocodes();
  current[query.toLowerCase()] = point;
  writeLocalJson(GEOCODE_STORAGE_KEY, current);
  return point;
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

  try {
    const photonPt = await fetchPhotonGeocodePoint(trimmed);
    if (photonPt) return cacheResolvedGeocode(trimmed, photonPt);
  } catch {
    // Fall through to Nominatim
  }

  try {
    const nominatimPt = await fetchNominatimGeocodePoint(trimmed);
    if (nominatimPt) return cacheResolvedGeocode(trimmed, nominatimPt);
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
    const features = await fetchPhotonAutocompleteFeatures(trimmed, biasCenter, signal);
    const isIndiaBias =
      biasCenter.lat >= 6 && biasCenter.lat <= 38 && biasCenter.lng >= 67 && biasCenter.lng <= 98;
    const sortedFeatures = isIndiaBias
      ? [...features].sort((a, b) => {
          const aIn = String(a.properties?.countrycode ?? '').toUpperCase() === 'IN' ? 0 : 1;
          const bIn = String(b.properties?.countrycode ?? '').toUpperCase() === 'IN' ? 0 : 1;
          return aIn - bIn;
        })
      : features;
    const remoteMatches: FreeAutocompleteItem[] = [];
    for (const f of sortedFeatures) {
      const coords = f.geometry?.coordinates;
      const props = f.properties ?? {};
      if (!Array.isArray(coords) || coords.length < 2) continue;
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
  try {
    const route = await fetchOsrmRoute({
      profile,
      waypoints: waypoints.map((w) => w.point),
      signal,
    });
    if (!route.geometry?.coordinates) {
      throw new Error('No road route found.');
    }
    return buildFormattedOsrmRoute({
      route: {
        distance: route.distance,
        duration: route.duration,
        geometry: { coordinates: route.geometry.coordinates },
        legs: route.legs,
      },
      waypoints,
      lang,
    });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw err;
    }
    return buildOfflineGeodesicRoute({ waypoints, mode, lang });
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
  const elements = await fetchOverpassElements(query, signal);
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
