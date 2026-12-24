import { GoogleGenAI } from '@google/genai';

export type CompanionLang = 'en' | 'gu' | 'hi';

export interface CompanionRequestPayload {
  question: string;
  lang: CompanionLang;
  dayNumber: number;
  dayTitle: string;
  stopTitle: string;
  stopSubtitle?: string;
  cngStatus?: string;
  activeDriver?: 'me' | 'fil';
  vehicleName?: string;
  tripTitle?: string;
  destination?: string;
  crewSummary?: string;
  isKutchTrip?: boolean;
}

export interface CompanionGuideResponse {
  headline: string;
  answer: string;
  heritageStory: string;
  familyTip: string;
  kutchiPhrase: string;
}

const COMPANION_MODEL = 'gemini-3.5-flash-lite';

let companionAiClient: GoogleGenAI | null = null;

function getCompanionClient(): GoogleGenAI {
  if (!companionAiClient) {
    companionAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return companionAiClient;
}

function extractUpstreamStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const typed = err as {
    status?: number;
    statusCode?: number;
    cause?: { status?: number; statusCode?: number };
  };
  return typed.statusCode ?? typed.status ?? typed.cause?.statusCode ?? typed.cause?.status;
}

function normalizeUpstreamError(err: unknown, fallbackMessage: string): Error & { statusCode?: number } {
  const statusCode = extractUpstreamStatus(err);
  const typed = err as {
    message?: string;
    error?: { message?: string };
    cause?: { message?: string; error?: { message?: string } };
  };
  const upstreamMsg =
    typed?.cause?.error?.message ||
    typed?.error?.message ||
    typed?.cause?.message ||
    (err instanceof Error ? err.message : '') ||
    fallbackMessage;
  const cleanMsg =
    statusCode === 429
      ? 'AI companion rate limit reached temporarily. Please wait a moment and try again.'
      : upstreamMsg.length > 260
        ? fallbackMessage
        : upstreamMsg;
  const normalized = new Error(cleanMsg) as Error & { statusCode?: number };
  if (statusCode && statusCode >= 400) {
    normalized.statusCode = statusCode;
  }
  return normalized;
}

const LANGUAGE_DIRECTIVE: Record<CompanionLang, string> = {
  en: 'CRITICAL: Write EVERY JSON field value strictly in natural English.',
  gu: 'CRITICAL: Write EVERY JSON field value strictly in Gujarati script (ગુજરાતી). NEVER answer in English even if the user question is written in English.',
  hi: 'CRITICAL: Write EVERY JSON field value strictly in Hindi Devanagari script (हिन्दी). NEVER answer in English even if the user question is written in English.',
};

const COMPANION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Short, welcoming 5-10 word title answering the question.',
    },
    answer: {
      type: 'string',
      description:
        'Practical, concise 2-4 sentence answer tailored to this exact Kutch stop and family road trip.',
    },
    heritageStory: {
      type: 'string',
      description:
        '2-3 vivid sentences sharing authentic Kutch cultural, historical, folklore, or geological heritage for this stop or corridor.',
    },
    familyTip: {
      type: 'string',
      description:
        '1-2 concrete tips for toddler comfort, senior accessibility (wheelchair/steps/shade), or CNG/hydration planning.',
    },
    kutchiPhrase: {
      type: 'string',
      description:
        'One helpful local Kutchi or Gujarati phrase with phonetic pronunciation and meaning.',
    },
  },
  required: ['headline', 'answer', 'heritageStory', 'familyTip', 'kutchiPhrase'],
} as const;

export async function askKutchCompanion(
  payload: CompanionRequestPayload,
): Promise<CompanionGuideResponse> {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured in server environment.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const isKutch = payload.isKutchTrip ?? true;
  const systemInstruction = isKutch
    ? [
        'You are the Kutch Yatra AI Travel Companion & Heritage Guide for a loving Indian family of 5:',
        'Husband (primary driver), Wife, 2-year-old toddler girl, Father-in-law (senior driver <25% cap), and Mother-in-law.',
        'They are on a 6-day Ahmedabad-to-Kutch winter road trip (19–24 Dec 2026) in a CNG + Petrol car.',
        LANGUAGE_DIRECTIVE[payload.lang],
        'Keep every field accurate, culturally authentic to Kutch/Gujarat, respectful of elders and toddler naps, and concise enough to read quickly during a highway stop.',
      ].join(' ')
    : [
        `You are a practical, warm AI Travel Companion & Local Guide for the trip "${payload.tripTitle || payload.destination || 'Custom Trip'}" to ${payload.destination || payload.stopTitle}.`,
        `Travelers: ${payload.crewSummary || 'Family & Friends'} traveling via ${payload.vehicleName || 'car/transport'}.`,
        LANGUAGE_DIRECTIVE[payload.lang],
        'Keep every field accurate, culturally authentic to the destination, helpful for food/comfort/logistics, and concise. Put a genuinely useful local phrase for that region in kutchiPhrase.',
      ].join(' ');

  const promptInput = [
    `Trip: ${payload.tripTitle || (isKutch ? 'Kutch Yatra' : 'Custom Trip')}${payload.destination ? ` (${payload.destination})` : ''}`,
    `Active Trip Context: Day ${payload.dayNumber} (${payload.dayTitle})`,
    `Current / Next Stop: ${payload.stopTitle}${payload.stopSubtitle ? ` — ${payload.stopSubtitle}` : ''}`,
    isKutch
      ? `Vehicle: ${payload.vehicleName || 'CNG/Petrol Family Car'} | CNG Zone: ${payload.cngStatus || 'reliable'}`
      : `Transport: ${payload.vehicleName || 'Road Trip Vehicle'}`,
    isKutch ? `Active Driver: ${payload.activeDriver === 'fil' ? 'Father-in-law' : 'Son-in-law'}` : '',
    `Question: ${payload.question}`,
    `Required Response Language: ${LANGUAGE_DIRECTIVE[payload.lang]}`,
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await getCompanionClient().interactions.create({
        model: COMPANION_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: COMPANION_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Travel companion returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Partial<CompanionGuideResponse>;
      if (!parsed.answer || !parsed.heritageStory) {
        throw new Error('Travel companion response was missing required guidance fields.');
      }

      return {
        headline: String(parsed.headline || payload.stopTitle),
        answer: String(parsed.answer),
        heritageStory: String(parsed.heritageStory),
        familyTip: String(parsed.familyTip || ''),
        kutchiPhrase: String(parsed.kutchiPhrase || ''),
      };
    } catch (err) {
      lastError = err;
      const status = extractUpstreamStatus(err);
      if (status && status >= 400 && status < 500) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
    }
  }

  throw normalizeUpstreamError(lastError, 'Unable to reach AI Travel Companion.');
}

export type SupportedCaptionMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface PhotoCaptionRequestPayload {
  imageBase64: string;
  mimeType: SupportedCaptionMime;
  lang: CompanionLang;
  dayNumber: number;
  dayTitle: string;
  stopTitle: string;
  existingNote?: string;
  tripTitle?: string;
  destination?: string;
}

export interface PhotoCaptionResponse {
  caption: string;
  memoryTag: string;
}

const PHOTO_CAPTION_SCHEMA = {
  type: 'object',
  properties: {
    caption: {
      type: 'string',
      description:
        'A warm, concise 1-2 sentence travel photo caption (under 220 characters) capturing the scene and stop spirit.',
    },
    memoryTag: {
      type: 'string',
      description: 'Short 2-4 word album label describing the mood (e.g., Golden Salt Sunset).',
    },
  },
  required: ['caption', 'memoryTag'],
} as const;

export async function captionTripPhoto(
  payload: PhotoCaptionRequestPayload,
): Promise<PhotoCaptionResponse> {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured in server environment.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const systemInstruction = [
    `You write warm, heartfelt, concise photo album captions for travelers on ${payload.tripTitle || 'their trip'}${payload.destination ? ` to ${payload.destination}` : ''}.`,
    LANGUAGE_DIRECTIVE[payload.lang],
    'Describe only what is genuinely visible in the photo blended naturally with the tagged stop—never invent people or details not present. Keep caption under 220 characters, no hashtags.',
  ].join(' ');

  const textContext = [
    `Trip Day: Day ${payload.dayNumber} — ${payload.dayTitle}`,
    `Stop: ${payload.stopTitle}`,
    payload.existingNote ? `User hint: ${payload.existingNote}` : '',
    'Write a natural, affectionate family memory caption for this photo.',
    `Required Output Language: ${LANGUAGE_DIRECTIVE[payload.lang]}`,
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await getCompanionClient().interactions.create({
        model: COMPANION_MODEL,
        input: [
          {
            type: 'image',
            mime_type: payload.mimeType,
            data: payload.imageBase64,
          },
          {
            type: 'text',
            text: textContext,
          },
        ],
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PHOTO_CAPTION_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Photo captioning returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Partial<PhotoCaptionResponse>;
      if (!parsed.caption) {
        throw new Error('Photo caption response missed the caption field.');
      }

      return {
        caption: String(parsed.caption).trim().slice(0, 260),
        memoryTag: String(parsed.memoryTag || '').trim().slice(0, 48),
      };
    } catch (err) {
      lastError = err;
      const status = extractUpstreamStatus(err);
      if (status && status >= 400 && status < 500) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
    }
  }

  throw normalizeUpstreamError(lastError, 'Unable to generate photo caption.');
}

export interface DailyHighlightRequestPayload {
  lang: CompanionLang;
  dayNumber: number;
  dayTitle: string;
  crossedStopTitles: string[];
  dayNote?: string;
  photoCaptions: string[];
  reviewSnippets: string[];
  tripTitle?: string;
  destination?: string;
}

export interface DailyHighlightResponse {
  headline: string;
  highlight: string;
}

const DAILY_HIGHLIGHT_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Short 4-7 word chapter title for this day of the trip.',
    },
    highlight: {
      type: 'string',
      description:
        'A warm 2-3 sentence keepsake diary summary (under 380 characters) weaving together the places visited, notes, and captured photo moments.',
    },
  },
  required: ['headline', 'highlight'],
} as const;

export async function generateDailyHighlight(
  payload: DailyHighlightRequestPayload,
): Promise<DailyHighlightResponse> {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured in server environment.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const systemInstruction = [
    `You summarize one day of ${payload.tripTitle || 'a road trip'}${payload.destination ? ` in ${payload.destination}` : ''} for a keepsake memory book.`,
    LANGUAGE_DIRECTIVE[payload.lang],
    'Keep the tone affectionate, grounded in the real stops, notes, and captions provided, and under 380 characters.',
  ].join(' ');

  const promptInput = [
    `Day ${payload.dayNumber}: ${payload.dayTitle}`,
    payload.crossedStopTitles.length > 0
      ? `Stops visited: ${payload.crossedStopTitles.join(', ')}`
      : 'Stops visited: Trip day planned route',
    payload.dayNote ? `Family journal note: ${payload.dayNote}` : '',
    payload.photoCaptions.length > 0
      ? `Photo captions captured: ${payload.photoCaptions.join(' | ')}`
      : '',
    payload.reviewSnippets.length > 0
      ? `Family tips/reviews: ${payload.reviewSnippets.join(' | ')}`
      : '',
    `Required Output Language: ${LANGUAGE_DIRECTIVE[payload.lang]}`,
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await getCompanionClient().interactions.create({
        model: COMPANION_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DAILY_HIGHLIGHT_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Daily highlight generator returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Partial<DailyHighlightResponse>;
      if (!parsed.highlight) {
        throw new Error('Daily highlight response missed the highlight summary.');
      }

      return {
        headline: String(parsed.headline || payload.dayTitle).trim().slice(0, 80),
        highlight: String(parsed.highlight).trim().slice(0, 440),
      };
    } catch (err) {
      lastError = err;
      const status = extractUpstreamStatus(err);
      if (status && status >= 400 && status < 500) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
    }
  }

  throw normalizeUpstreamError(lastError, 'Unable to generate daily highlight.');
}
