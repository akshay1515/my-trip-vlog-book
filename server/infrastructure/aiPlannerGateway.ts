import { GoogleGenAI } from '@google/genai';

export type TripPace = 'Relaxed' | 'Balanced' | 'Packed';
export type TravelerType = 'Solo' | 'Couple' | 'Family' | 'Group';

export interface PlannerLocationInput {
  label: string;
  lat?: number;
  lng?: number;
}

export interface AiPlannerRequestPayload {
  source: PlannerLocationInput;
  destination: PlannerLocationInput;
  durationDays: number;
  pace: TripPace;
  interests: string[];
  travelerType: TravelerType;
  includeCosts: boolean;
  customPrompt?: string;
  dayToRegenerate?: number;
  existingStopNames?: string[];
}

export interface AiGeneratedStop {
  name: string;
  locationTag: string;
  timeSlot: string;
  lat: number;
  lng: number;
  bestTime: string;
  duration: string;
  description: string;
  localTip: string;
  estimatedCostInr: number;
}

export interface AiGeneratedDay {
  dayNumber: number;
  title: string;
  daySummary?: string;
  stops: AiGeneratedStop[];
}

export interface AiPlannerResponse {
  mode: 'gemini';
  suggestedTitle?: string;
  suggestedRegion?: string;
  routeOverview: string;
  sourceCoord?: { lat: number; lng: number };
  destinationCoord?: { lat: number; lng: number };
  suggestedRouteStops: AiGeneratedStop[];
  days: AiGeneratedDay[];
}

export class AiPlannerServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'AiPlannerServiceError';
    this.statusCode = statusCode;
  }
}

const PLANNER_MODEL = 'gemini-helium';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const STOP_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Concise landmark or stop name.' },
    locationTag: { type: 'string', description: 'Town, neighborhood, or corridor tag.' },
    timeSlot: { type: 'string', description: 'Suggested start time e.g. 09:00 AM.' },
    lat: { type: 'number', description: 'Approximate WGS84 latitude decimal.' },
    lng: { type: 'number', description: 'Approximate WGS84 longitude decimal.' },
    bestTime: { type: 'string', description: 'Best window to visit e.g. Sunrise, Late Afternoon.' },
    duration: { type: 'string', description: 'Recommended visit duration e.g. 1.5 hrs.' },
    description: { type: 'string', description: '1-2 sentence editorial overview of the stop.' },
    localTip: { type: 'string', description: 'Practical insider tip for travelers.' },
    estimatedCostInr: {
      type: 'number',
      description: 'Approximate cost per group in INR (0 if free or costs excluded).',
    },
  },
  required: [
    'name',
    'locationTag',
    'timeSlot',
    'lat',
    'lng',
    'bestTime',
    'duration',
    'description',
    'localTip',
    'estimatedCostInr',
  ],
} as const;

const COORD_SCHEMA = {
  type: 'object',
  properties: {
    lat: { type: 'number', description: 'WGS84 latitude decimal.' },
    lng: { type: 'number', description: 'WGS84 longitude decimal.' },
  },
  required: ['lat', 'lng'],
} as const;

const AI_PLANNER_SCHEMA = {
  type: 'object',
  properties: {
    suggestedTitle: {
      type: 'string',
      description: 'Short editorial book title for the trip, e.g. "Udaipur Winter Escape".',
    },
    suggestedRegion: {
      type: 'string',
      description: 'Region / State / Country covered by the trip, e.g. "Rajasthan, India".',
    },
    routeOverview: {
      type: 'string',
      description: '2 sentence editorial route arc connecting Source to Destination and addressing custom preferences.',
    },
    sourceCoord: COORD_SCHEMA,
    destinationCoord: COORD_SCHEMA,
    suggestedRouteStops: {
      type: 'array',
      description: '4 to 6 recommended stops along the corridor between Source and Destination.',
      items: STOP_SCHEMA,
    },
    days: {
      type: 'array',
      description: 'Structured day-by-day itinerary with 3-4 stops per day.',
      items: {
        type: 'object',
        properties: {
          dayNumber: { type: 'integer' },
          title: { type: 'string', description: 'Short magazine-style chapter title for the day.' },
          daySummary: { type: 'string', description: 'One concise sentence summarizing the day flow.' },
          stops: {
            type: 'array',
            items: STOP_SCHEMA,
          },
        },
        required: ['dayNumber', 'title', 'daySummary', 'stops'],
      },
    },
  },
  required: [
    'suggestedTitle',
    'suggestedRegion',
    'routeOverview',
    'sourceCoord',
    'destinationCoord',
    'suggestedRouteStops',
    'days',
  ],
} as const;

function sanitizeStop(
  raw: Partial<AiGeneratedStop> | undefined,
  fallbackLat: number,
  fallbackLng: number,
  includeCosts: boolean,
): AiGeneratedStop {
  const lat = typeof raw?.lat === 'number' && Number.isFinite(raw.lat) ? raw.lat : fallbackLat;
  const lng = typeof raw?.lng === 'number' && Number.isFinite(raw.lng) ? raw.lng : fallbackLng;
  return {
    name: String(raw?.name || 'Scenic Highway Stop').trim().slice(0, 90),
    locationTag: String(raw?.locationTag || 'Along Route').trim().slice(0, 60),
    timeSlot: String(raw?.timeSlot || '09:30 AM').trim().slice(0, 24),
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    bestTime: String(raw?.bestTime || 'Morning / Golden Hour').trim().slice(0, 50),
    duration: String(raw?.duration || '1.5 hrs').trim().slice(0, 32),
    description: String(raw?.description || 'Curated regional landmark along your planned corridor.')
      .trim()
      .slice(0, 240),
    localTip: String(raw?.localTip || 'Arrive 20 minutes early for easier parking and softer light.')
      .trim()
      .slice(0, 180),
    estimatedCostInr: includeCosts
      ? Math.max(0, Math.round(Number(raw?.estimatedCostInr) || 0))
      : 0,
  };
}

function sanitizeCoord(
  raw: { lat?: unknown; lng?: unknown } | undefined,
  fallbackLat: number,
  fallbackLng: number,
): { lat: number; lng: number } {
  const lat =
    typeof raw?.lat === 'number' && Number.isFinite(raw.lat) ? raw.lat : fallbackLat;
  const lng =
    typeof raw?.lng === 'number' && Number.isFinite(raw.lng) ? raw.lng : fallbackLng;
  return { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) };
}

function classifyGeminiError(err: unknown): AiPlannerServiceError {
  if (err instanceof AiPlannerServiceError) return err;
  const rawMessage = err instanceof Error ? err.message : String(err);
  const upper = rawMessage.toUpperCase();
  const statusProp =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (statusProp === 403 || upper.includes('PERMISSION_DENIED')) {
    return new AiPlannerServiceError(
      'Gemini API access was denied. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403,
    );
  }
  if (statusProp === 400 || upper.includes('API_KEY_INVALID')) {
    return new AiPlannerServiceError(
      'Gemini API key or request parameters are invalid. Check GEMINI_API_KEY in Settings > Secrets.',
      400,
    );
  }
  if (statusProp === 429 || upper.includes('RESOURCE_EXHAUSTED')) {
    return new AiPlannerServiceError(
      'Gemini API rate limit or quota reached (429). Please wait briefly and try again.',
      429,
    );
  }
  if (statusProp === 404 || upper.includes('NOT_FOUND')) {
    return new AiPlannerServiceError(
      'Configured Gemini planner model was not found.',
      404,
    );
  }
  return new AiPlannerServiceError(
    `Unable to generate itinerary from Gemini right now: ${rawMessage.slice(0, 140)}`,
    502,
  );
}

function isRetryableError(err: unknown): boolean {
  const statusProp =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  if ([400, 401, 403, 404, 429].includes(statusProp)) return false;
  const upper = (err instanceof Error ? err.message : String(err)).toUpperCase();
  if (
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('INVALID_ARGUMENT')
  ) {
    return false;
  }
  return true;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateAiTripPlan(
  payload: AiPlannerRequestPayload,
): Promise<AiPlannerResponse> {
  if (!process.env.GEMINI_API_KEY?.trim()) {
    throw new AiPlannerServiceError(
      'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      503,
    );
  }

  const daysCount = Math.min(Math.max(Math.round(payload.durationDays || 3), 1), 12);
  const srcCoordText =
    typeof payload.source.lat === 'number' && typeof payload.source.lng === 'number'
      ? `(${payload.source.lat.toFixed(4)}, ${payload.source.lng.toFixed(4)})`
      : '';
  const dstCoordText =
    typeof payload.destination.lat === 'number' && typeof payload.destination.lng === 'number'
      ? `(${payload.destination.lat.toFixed(4)}, ${payload.destination.lng.toFixed(4)})`
      : '';

  const fallbackSrcLat = payload.source.lat ?? 23.242;
  const fallbackSrcLng = payload.source.lng ?? 69.6669;
  const fallbackDstLat = payload.destination.lat ?? 23.8318;
  const fallbackDstLng = payload.destination.lng ?? 69.5015;
  const midLat = (fallbackSrcLat + fallbackDstLat) / 2;
  const midLng = (fallbackSrcLng + fallbackDstLng) / 2;

  const systemInstruction = [
    'You are an editorial travel magazine cartographer and itinerary architect (Condé Nast Traveler meets practical route planner).',
    'Create realistic, geographically accurate route stops, endpoint coordinates (sourceCoord, destinationCoord), and a structured day-by-day schedule.',
    'Honour EVERY custom requirement written by the traveler (dietary preferences, accessibility/elder comfort, kids, pace, preferred stops, budget limits, transport mode).',
    'Keep all coordinates grounded accurately in WGS84 decimal degrees (lat, lng).',
    payload.includeCosts
      ? 'Include realistic INR estimatedCostInr per stop.'
      : 'Set estimatedCostInr to 0 for every stop since budget estimates are disabled.',
  ].join(' ');

  const singleDayPrompt = payload.dayToRegenerate
    ? `REGENERATE ONLY Day ${payload.dayToRegenerate} of the ${daysCount}-day trip. Return ONLY 1 object in the "days" array with dayNumber=${payload.dayToRegenerate}, inventing fresh stops different from: ${(payload.existingStopNames || []).join(', ') || 'none'}.`
    : `Generate all ${daysCount} days in "days" numbered 1..${daysCount}.`;

  const promptInput = [
    `Source: ${payload.source.label} ${srcCoordText}`,
    `Destination: ${payload.destination.label} ${dstCoordText}`,
    `Duration: ${daysCount} days`,
    `Travel Pace: ${payload.pace}`,
    `Traveler Type: ${payload.travelerType}`,
    `Interests: ${payload.interests.length > 0 ? payload.interests.join(', ') : 'Heritage, Nature, Local Food'}`,
    payload.customPrompt?.trim()
      ? `CUSTOM TRAVELER REQUIREMENTS (CRITICAL): ${payload.customPrompt.trim()}`
      : '',
    `Include Estimated Costs: ${payload.includeCosts ? 'Yes (INR)' : 'No (set 0)'}`,
    singleDayPrompt,
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await getAiClient().interactions.create({
        model: PLANNER_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_PLANNER_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new AiPlannerServiceError('Gemini planner returned an empty response.', 502);
      }

      const parsed = JSON.parse(rawText) as Partial<AiPlannerResponse>;
      const suggestedRouteStops = Array.isArray(parsed.suggestedRouteStops)
        ? parsed.suggestedRouteStops
            .slice(0, 6)
            .map((s) => sanitizeStop(s, midLat, midLng, payload.includeCosts))
        : [];

      const days = Array.isArray(parsed.days)
        ? parsed.days.map((d, idx) => ({
            dayNumber:
              typeof d?.dayNumber === 'number' && Number.isFinite(d.dayNumber)
                ? Math.max(1, Math.round(d.dayNumber))
                : payload.dayToRegenerate || idx + 1,
            title: String(d?.title || `Day ${idx + 1}`).trim().slice(0, 80),
            daySummary: d?.daySummary ? String(d.daySummary).trim().slice(0, 180) : undefined,
            stops: Array.isArray(d?.stops)
              ? d.stops
                  .slice(0, 6)
                  .map((s) => sanitizeStop(s, midLat, midLng, payload.includeCosts))
              : [],
          }))
        : [];

      if (days.length === 0) {
        throw new AiPlannerServiceError('Gemini planner returned zero itinerary days.', 502);
      }

      return {
        mode: 'gemini',
        suggestedTitle: parsed.suggestedTitle
          ? String(parsed.suggestedTitle).trim().slice(0, 80)
          : undefined,
        suggestedRegion: parsed.suggestedRegion
          ? String(parsed.suggestedRegion).trim().slice(0, 80)
          : undefined,
        routeOverview: String(
          parsed.routeOverview ||
            `Curated ${daysCount}-day ${payload.pace.toLowerCase()} journey from ${payload.source.label} to ${payload.destination.label}.`,
        )
          .trim()
          .slice(0, 320),
        sourceCoord: sanitizeCoord(parsed.sourceCoord, fallbackSrcLat, fallbackSrcLng),
        destinationCoord: sanitizeCoord(
          parsed.destinationCoord,
          fallbackDstLat,
          fallbackDstLng,
        ),
        suggestedRouteStops,
        days,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isRetryableError(err)) {
        await sleep(600);
        continue;
      }
      throw classifyGeminiError(err);
    }
  }

  throw classifyGeminiError(lastError);
}

export interface AiEssentialsRequestPayload {
  region: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelerCount: number;
  stopTitles: string[];
  mode: 'packing' | 'food' | 'both';
}

export interface AiPackingSuggestion {
  group: 'Clothing' | 'Documents & Permits' | 'Camera & Tech' | 'Health & Essentials';
  label: string;
  note: string;
}

export interface AiFoodSuggestion {
  name: string;
  town: string;
  mustTryDish: string;
  notes: string;
}

export interface AiEssentialsResponse {
  packingSuggestions: AiPackingSuggestion[];
  foodSuggestions: AiFoodSuggestion[];
}

const ESSENTIALS_SCHEMA = {
  type: 'object',
  properties: {
    packingSuggestions: {
      type: 'array',
      description: '8 to 10 climate-aware, destination-specific packing items.',
      items: {
        type: 'object',
        properties: {
          group: {
            type: 'string',
            enum: ['Clothing', 'Documents & Permits', 'Camera & Tech', 'Health & Essentials'],
          },
          label: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['group', 'label', 'note'],
      },
    },
    foodSuggestions: {
      type: 'array',
      description: '5 to 7 authentic regional food spots or street-food must-tries along the route.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          town: { type: 'string' },
          mustTryDish: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['name', 'town', 'mustTryDish', 'notes'],
      },
    },
  },
  required: ['packingSuggestions', 'foodSuggestions'],
} as const;

const VALID_PACKING_GROUPS = new Set([
  'Clothing',
  'Documents & Permits',
  'Camera & Tech',
  'Health & Essentials',
]);

export async function generateAiEssentials(
  payload: AiEssentialsRequestPayload,
): Promise<AiEssentialsResponse> {
  if (!process.env.GEMINI_API_KEY?.trim()) {
    throw new AiPlannerServiceError(
      'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      503,
    );
  }

  const promptInput = [
    `Region: ${payload.region}`,
    `Main Destination: ${payload.destination}`,
    `Dates: ${payload.startDate} to ${payload.endDate}`,
    `Travelers: ${payload.travelerCount}`,
    payload.stopTitles.length > 0
      ? `Planned Itinerary Stops: ${payload.stopTitles.slice(0, 14).join(', ')}`
      : '',
    `Focus Requested: ${payload.mode}`,
    'Suggest practical season-appropriate packing gear and authentic local dishes/eateries (never generic chain restaurants).',
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await getAiClient().interactions.create({
        model: PLANNER_MODEL,
        input: promptInput,
        system_instruction:
          'You are an experienced regional travel outfitter and culinary chronicler. Return structured JSON with practical packing essentials tailored to dates/terrain and iconic local food stops.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ESSENTIALS_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new AiPlannerServiceError('Gemini returned an empty response.', 502);
      }

      const parsed = JSON.parse(rawText) as Partial<AiEssentialsResponse>;
      const packingSuggestions: AiPackingSuggestion[] = Array.isArray(parsed.packingSuggestions)
        ? parsed.packingSuggestions.slice(0, 12).map((item) => ({
            group: VALID_PACKING_GROUPS.has(String(item?.group))
              ? (item.group as AiPackingSuggestion['group'])
              : 'Health & Essentials',
            label: String(item?.label || 'Travel Essential').trim().slice(0, 100),
            note: String(item?.note || 'Recommended for trip weather and route.').trim().slice(0, 160),
          }))
        : [];

      const foodSuggestions: AiFoodSuggestion[] = Array.isArray(parsed.foodSuggestions)
        ? parsed.foodSuggestions.slice(0, 8).map((item) => ({
            name: String(item?.name || 'Local Kitchen').trim().slice(0, 90),
            town: String(item?.town || payload.region).trim().slice(0, 60),
            mustTryDish: String(item?.mustTryDish || 'Regional Thali').trim().slice(0, 90),
            notes: String(item?.notes || 'Authentic local specialty spot.').trim().slice(0, 180),
          }))
        : [];

      return { packingSuggestions, foodSuggestions };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isRetryableError(err)) {
        await sleep(600);
        continue;
      }
      throw classifyGeminiError(err);
    }
  }

  throw classifyGeminiError(lastError);
}
