import type {
  OsrmRawLeg,
  RouteGeoPoint,
} from '../../domain/navigation/routeInstructionFormatter';

export interface PhotonFeaturePayload {
  geometry?: { coordinates?: unknown };
  properties?: {
    osm_id?: string | number;
    countrycode?: string;
    name?: string;
    street?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
  };
}

export interface OsrmRawRoutePayload {
  distance?: number;
  duration?: number;
  geometry?: { coordinates?: Array<[number, number]> };
  legs?: OsrmRawLeg[];
}

export interface OverpassRawElement {
  type?: string;
  id?: number | string;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string | undefined>;
}

/** Queries Komoot Photon geocoder (OpenStreetMap) for coordinates of a query string. */
export async function fetchPhotonGeocodePoint(query: string): Promise<RouteGeoPoint | null> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=23.242&lon=69.6669&limit=1`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const coords = data?.features?.[0]?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const pt = { lat: Number(coords[1]), lng: Number(coords[0]) };
  return Number.isFinite(pt.lat) && Number.isFinite(pt.lng) ? pt : null;
}

/** Queries OpenStreetMap Nominatim geocoder constrained to India (`countrycodes=in`). */
export async function fetchNominatimGeocodePoint(query: string): Promise<RouteGeoPoint | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const arr = await res.json();
  const first = Array.isArray(arr) ? arr[0] : null;
  if (!first?.lat || !first?.lon) return null;
  const pt = { lat: Number(first.lat), lng: Number(first.lon) };
  return Number.isFinite(pt.lat) && Number.isFinite(pt.lng) ? pt : null;
}

/** Fetches biased place autocomplete features from Komoot Photon. */
export async function fetchPhotonAutocompleteFeatures(
  query: string,
  biasCenter: RouteGeoPoint,
  signal?: AbortSignal,
): Promise<PhotonFeaturePayload[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${biasCenter.lat}&lon=${biasCenter.lng}&limit=6`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.features) ? (data.features as PhotonFeaturePayload[]) : [];
}

/** Fetches full GeoJSON + step-by-step road route from public OSRM router. */
export async function fetchOsrmRoute(params: {
  profile: 'foot' | 'driving';
  waypoints: RouteGeoPoint[];
  signal?: AbortSignal;
}): Promise<OsrmRawRoutePayload> {
  const coordStr = params.waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/${params.profile}/${coordStr}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, { signal: params.signal });
  if (!res.ok) {
    throw new Error(`Routing status ${res.status}`);
  }
  const data = await res.json();
  const route = data?.routes?.[0] as OsrmRawRoutePayload | undefined;
  if (!route || !route.geometry?.coordinates) {
    throw new Error('No road route found.');
  }
  return route;
}

/** Executes an Overpass QL query against overpass-api.de and returns raw elements. */
export async function fetchOverpassElements(
  query: string,
  signal?: AbortSignal,
): Promise<OverpassRawElement[]> {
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
  return Array.isArray(data?.elements) ? (data.elements as OverpassRawElement[]) : [];
}
