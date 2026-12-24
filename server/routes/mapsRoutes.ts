import express from 'express';

interface GoogleGeocodeAddressComponent {
  longText?: string;
  shortText?: string;
  types?: string[];
}

interface GoogleGeocodeResult {
  placeId?: string;
  formattedAddress?: string;
  addressComponents?: GoogleGeocodeAddressComponent[];
}

interface GoogleGeocodeResponse {
  results?: GoogleGeocodeResult[];
  error?: {
    code?: number;
    status?: string;
    message?: string;
  };
}

function pickBestLabel(result: GoogleGeocodeResult, lat: number, lng: number): string {
  const comps = result.addressComponents ?? [];
  const preferredTypes = [
    'sublocality_level_1',
    'locality',
    'administrative_area_level_2',
    'administrative_area_level_1',
  ];
  for (const type of preferredTypes) {
    const match = comps.find((c) => c.types?.includes(type) && c.longText);
    if (match?.longText) return match.longText;
  }
  if (result.formattedAddress) {
    const firstPart = result.formattedAddress.split(',')[0]?.trim();
    if (firstPart) return firstPart;
  }
  return `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
}

async function fallbackNominatimReverse(
  lat: number,
  lng: number,
): Promise<{ label: string; formattedAddress: string; source: 'osm' | 'gps' }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=14`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'MyKutchTrip/1.0',
        },
      },
    );
    if (!res.ok) throw new Error('Nominatim unavailable');
    const data = (await res.json()) as {
      name?: string;
      display_name?: string;
      address?: {
        suburb?: string;
        village?: string;
        town?: string;
        city?: string;
        county?: string;
        state?: string;
      };
    };
    const addr = data.address ?? {};
    const label =
      data.name ||
      addr.suburb ||
      addr.village ||
      addr.town ||
      addr.city ||
      addr.county ||
      addr.state ||
      `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    return {
      label,
      formattedAddress: data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      source: 'osm',
    };
  } catch {
    return {
      label: `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      formattedAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      source: 'gps',
    };
  }
}

export function createMapsRouter(): express.Router {
  const router = express.Router();

  router.get('/api/maps/reverse-geocode', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
      return;
    }

    const apiKey = (
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      ''
    ).trim();

    if (apiKey) {
      try {
        const url = new URL('https://geocode.googleapis.com/v4/geocode/location');
        url.searchParams.set('location.latitude', String(lat));
        url.searchParams.set('location.longitude', String(lng));
        url.searchParams.set('languageCode', 'en');

        const googleRes = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask':
              'results.placeId,results.formattedAddress,results.addressComponents',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
        });

        const payload = (await googleRes.json().catch(() => ({}))) as GoogleGeocodeResponse;

        if (
          googleRes.status === 429 ||
          payload.error?.status === 'RESOURCE_EXHAUSTED'
        ) {
          res.status(429).json({
            error: 'Google Maps Geocoding quota reached.',
            quotaExceeded: true,
          });
          return;
        }

        const first = payload.results?.[0];
        if (googleRes.ok && first) {
          res.json({
            label: pickBestLabel(first, lat, lng),
            formattedAddress: first.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            placeId: first.placeId,
            source: 'google',
          });
          return;
        }
      } catch (err) {
        console.warn('Google Geocoding reverse lookup failed, using fallback:', err);
      }
    }

    const fallback = await fallbackNominatimReverse(lat, lng);
    res.json(fallback);
  });

  router.get('/api/maps/nearby', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const category = String(req.query.category || 'food');

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
      return;
    }

    const typeMap: Record<string, string[]> = {
      food: ['restaurant', 'cafe'],
      fuel: ['gas_station'],
      stay: ['lodging'],
    };
    const includedTypes = typeMap[category] ?? ['restaurant'];

    const apiKey = (
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      ''
    ).trim();

    if (apiKey) {
      try {
        const googleRes = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask':
              'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.rating',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
          body: JSON.stringify({
            includedTypes,
            maxResultCount: 10,
            rankPreference: 'DISTANCE',
            locationRestriction: {
              circle: {
                center: { latitude: lat, longitude: lng },
                radius: 22000,
              },
            },
          }),
        });

        const payload = (await googleRes.json().catch(() => ({}))) as {
          places?: Array<{
            id?: string;
            displayName?: { text?: string };
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
            googleMapsUri?: string;
            rating?: number;
          }>;
          error?: { status?: string; message?: string };
        };

        if (googleRes.status === 429 || payload.error?.status === 'RESOURCE_EXHAUSTED') {
          res.status(429).json({
            error: 'Google Maps Places quota reached.',
            quotaExceeded: true,
          });
          return;
        }

        if (googleRes.ok && Array.isArray(payload.places)) {
          const places = payload.places
            .filter(
              (p) =>
                typeof p.location?.latitude === 'number' &&
                typeof p.location?.longitude === 'number',
            )
            .map((p, idx) => ({
              id: p.id || `gp-${idx}`,
              name: p.displayName?.text || 'Nearby Place',
              address: p.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              lat: p.location!.latitude!,
              lng: p.location!.longitude!,
              rating: p.rating,
              mapsUri:
                p.googleMapsUri ||
                `https://www.google.com/maps/search/?api=1&query=${p.location!.latitude},${p.location!.longitude}`,
              source: 'google' as const,
            }));
          res.json({ places, source: 'google' });
          return;
        }
      } catch (err) {
        console.warn('Google Places searchNearby failed, falling back to Overpass:', err);
      }
    }

    // Overpass OSM fallback when Google key is not configured or transient network issue
    try {
      const osmFilter =
        category === 'fuel'
          ? `nwr(around:22000,${lat},${lng})["amenity"~"^(fuel|charging_station)$"];`
          : category === 'stay'
            ? `nwr(around:22000,${lat},${lng})["tourism"~"^(hotel|guest_house|resort|motel)$"];`
            : `nwr(around:22000,${lat},${lng})["amenity"~"^(restaurant|cafe|fast_food)$"];`;
      const overpassQuery = `[out:json][timeout:10];(${osmFilter});out center 16;`;
      const osmRes = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      });
      if (!osmRes.ok) throw new Error('Overpass HTTP error');
      const osmData = (await osmRes.json()) as {
        elements?: Array<{
          type: string;
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };
      const places = (osmData.elements ?? [])
        .map((el) => {
          const pLat = Number(el.lat ?? el.center?.lat);
          const pLng = Number(el.lon ?? el.center?.lon);
          if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
          const tags = el.tags ?? {};
          const name =
            tags.name ||
            tags['name:en'] ||
            tags.brand ||
            (category === 'fuel' ? 'Fuel Station' : category === 'stay' ? 'Guest House / Stay' : 'Local Eatery');
          const addr =
            [tags['addr:street'], tags['addr:city'] || tags['addr:town']].filter(Boolean).join(', ') ||
            `${pLat.toFixed(4)}, ${pLng.toFixed(4)}`;
          return {
            id: `${el.type}-${el.id}`,
            name,
            address: addr,
            lat: pLat,
            lng: pLng,
            mapsUri: `https://www.google.com/maps/search/?api=1&query=${pLat},${pLng}`,
            source: 'osm' as const,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .slice(0, 10);

      res.json({ places, source: 'osm' });
    } catch {
      res.json({ places: [], source: 'osm' });
    }
  });

  return router;
}
