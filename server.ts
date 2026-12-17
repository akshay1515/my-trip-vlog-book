import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated v1beta TTS client initialized lazily so server boot never fails if GEMINI_API_KEY is unset
let ttsAiClient: GoogleGenAI | null = null;
function getTtsClient(): GoogleGenAI {
  if (!ttsAiClient) {
    ttsAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return ttsAiClient;
}

const TODDLER_HINDI_STORY_SCRIPT = [
  'हेलो हेलो दोस्तों! <laugh> देखो, मेरा बैग तैयार है! हम उन्नीस दिसंबर को कच्छ घूमने जा रहे हैं! आप भी चलोगे?',
  'रास्ते में चाय का ब्रेक होगा, और मेरे स्नैक्स तो सबसे ज़रूरी हैं! यम्मी! <laugh>',
  'आज मैं पीला चनिया-चोली पहनकर नानी-मम्मा के साथ आशापुरा माता के दर्शन करूँगी! देखो, कितनी प्यारी लग रही हूँ ना?',
  'वाओ! ये है मांडवी बीच! रेत के महल बनाऊँगी, लहरों के साथ दौड़ूँगी! और मम्मा, मेरी क्यूट फोटो खींचना, ठीक है?',
  'अब पेट में चूहे दौड़ रहे हैं! चलो, गरमागरम कच्छी दाबेली खाते हैं! म्म्म्म, यम्मी!',
  'भुज के बाज़ार में कितने रंग-बिरंगे कपड़े और प्यारी-प्यारी चीज़ें हैं! मुझे भी एक रंगीन दुपट्टा चाहिए! <laugh>',
  'और ये है सफेद रण! चारों तरफ बस सफेद ही सफेद! रात को बोनफायर होगा, बहुत मज़ा आएगा!',
  'ये रोड टू हेवन है, सीधा स्वर्ग का रास्ता! और वहाँ पिंक फ्लेमिंगो को मैं हेलो बोलूँगी! हेलो फ्लेमिंगो!',
  'फिर चलेंगे धोलावीरा! वहाँ बहुत पुराना शहर है, नानाजी बोले हज़ारों साल पुराना! वाओ!',
  'चौबीस दिसंबर को ढेर सारी यादें लेकर घर लौट आएँगे! <laugh> तो दोस्तों, बैग पैक करो और चलो कच्छ! बाय बाय!',
].join(' ');

const VOICEOVER_STYLE =
  'Adorable, super excited 3-year-old Indian little girl child speaking cheerful, lively, briskly paced Hindi with a sweet high-pitched girl-child tone, cute playful giggles, and energetic toddler wonder';

const CACHE_DIR = path.resolve(__dirname, '.cache');
const CACHE_WAV_PATH = path.join(CACHE_DIR, 'toddler_kutch_story_v2_10scenes_hi.wav');

// Persistent Family Memories & Progress Store (photos, videos, custom timeline stops, crossed stops)
const DATA_DIR = path.resolve(__dirname, '.data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const MEMORIES_JSON_PATH = path.resolve(DATA_DIR, 'trip_memories.json');
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB max per photo/video

const ALLOWED_MIME_MAP: Record<string, { ext: string; mediaType: 'photo' | 'video' }> = {
  'image/jpeg': { ext: 'jpg', mediaType: 'photo' },
  'image/png': { ext: 'png', mediaType: 'photo' },
  'image/webp': { ext: 'webp', mediaType: 'photo' },
  'image/gif': { ext: 'gif', mediaType: 'photo' },
  'video/mp4': { ext: 'mp4', mediaType: 'video' },
  'video/webm': { ext: 'webm', mediaType: 'video' },
  'video/quicktime': { ext: 'mov', mediaType: 'video' },
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

const SAFE_FILENAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm|mov)$/;
const SAFE_STOP_KINDS = new Set(['departure', 'break', 'sightseeing', 'temple', 'cng', 'stay', 'arrival']);

interface StoredGalleryItem {
  id: string;
  filename: string;
  url: string;
  mediaType: 'photo' | 'video';
  mimeType: string;
  sizeBytes: number;
  dayNumber: number;
  stopId: string;
  caption: string;
  createdAt: string;
}

interface StoredCustomStop {
  id: string;
  dayNumber: number;
  time: string;
  durationLabel: { en: string; gu: string };
  title: { en: string; gu: string };
  subtitle: { en: string; gu: string };
  description: { en: string; gu: string };
  kind: 'departure' | 'break' | 'sightseeing' | 'temple' | 'cng' | 'stay' | 'arrival';
  distanceFromPrevKm: number;
  toddlerTip: { en: string; gu: string };
  mapsQuery: string;
  mapCoord: { x: number; y: number };
  isCustom: true;
  addedAt: string;
}

const SAFE_FUEL_TYPES = new Set(['cng_petrol', 'petrol', 'diesel', 'ev']);
const SAFE_STAY_STATUSES = new Set(['confirmed', 'book', 'home']);
const SAFE_REVIEW_CATEGORIES = new Set(['place', 'road', 'food', 'stay', 'family']);
const SAFE_REVIEW_VERDICTS = new Set(['must_do', 'worth_it', 'skip']);

interface StoredVehicleProfile {
  id: string;
  name: string;
  fuelType: 'cng_petrol' | 'petrol' | 'diesel' | 'ev';
  seats: number;
  bootLiters: number;
  cngMileage: number;
  liquidMileage: number;
  usableCngKg: number;
  tankCapacity: number;
  defaultCngSharePct: number;
  luggageNote: string;
  isCustom?: boolean;
}

interface StoredToddlerRoutine {
  enabled: boolean;
  morningMilkTime: string;
  lunchTime: string;
  napStartTime: string;
  napDurationMin: number;
  eveningSnackTime: string;
  dinnerTime: string;
}

interface StoredChecklistItem {
  id: string;
  category: 'toddler' | 'car_cng' | 'elders' | 'clothes_temple';
  label: { en: string; gu: string; hi?: string };
  note?: { en: string; gu: string; hi?: string };
  isCustom?: boolean;
}

interface StoredTripConfig {
  vehicle?: StoredVehicleProfile;
  dayOverrides: Record<
    number,
    {
      dateShort?: string;
      title?: string;
      stayBase?: string;
      stayStatus?: 'confirmed' | 'book' | 'home';
      totalKm?: number;
    }
  >;
  stopOverrides: Record<
    string,
    {
      time?: string;
      title?: string;
      subtitle?: string;
      durationLabel?: string;
      kind?: StoredCustomStop['kind'];
    }
  >;
  hiddenStopIds: string[];
  stopOrderByDay: Record<number, string[]>;
  journeyStatus: {
    isStarted?: boolean;
    startedAt?: string;
    isFinished: boolean;
    finishedAt?: string;
    overallRating?: number;
    actualKm?: number;
    actualFuelSpend?: number;
    favoriteHighlight?: string;
    closingNote?: string;
  };
  weatherLog?: Array<{
    id: string;
    recordedAt: string;
    trigger: 'journey_start' | 'stop_crossed' | 'auto_interval' | 'manual' | 'journey_end';
    dayNumber?: number;
    stopId?: string;
    provider?: 'openweather' | 'openmeteo';
    readings: Record<
      string,
      {
        stopId: string;
        stopName: string;
        tempCelsius: number;
        apparentCelsius: number;
        weatherCode: number;
        humidity?: number;
        windSpeed?: number;
      }
    >;
  }>;
  toddlerRoutine?: StoredToddlerRoutine;
  customBreaks?: Array<{
    id: string;
    label: string;
    minutes: number;
    category: 'break' | 'halt';
  }>;
  customActivities?: Array<{
    id: string;
    mode: 'tea_break' | 'halt' | 'in_car';
    title: string;
    durationMinutes: number;
    description: string;
    bestForDay: string;
    createdAt: string;
  }>;
}

interface StoredReviewItem {
  id: string;
  category: 'place' | 'road' | 'food' | 'stay' | 'family';
  title: string;
  content: string;
  rating: number;
  author: string;
  verdict: 'must_do' | 'worth_it' | 'skip';
  dayNumber?: number;
  stopId?: string;
  createdAt: string;
}

interface TripMemoriesStore {
  gallery: StoredGalleryItem[];
  customStops: StoredCustomStop[];
  crossedStops: Record<string, { crossedAt: string }>;
  tripConfig: StoredTripConfig;
  reviews: StoredReviewItem[];
  driverByStop: Record<string, 'me' | 'fil'>;
  checkedIds: Record<string, boolean>;
  customItems: StoredChecklistItem[];
  dayNotes: Record<number, string>;
  syncRevision: number;
  updatedAt: string;
}

function defaultToddlerRoutine(): StoredToddlerRoutine {
  return {
    enabled: true,
    morningMilkTime: '07:00',
    lunchTime: '12:00',
    napStartTime: '13:45',
    napDurationMin: 90,
    eveningSnackTime: '17:00',
    dinnerTime: '19:45',
  };
}

function defaultTripConfig(): StoredTripConfig {
  return {
    dayOverrides: {},
    stopOverrides: {},
    hiddenStopIds: [],
    stopOrderByDay: {},
    journeyStatus: { isStarted: false, isFinished: false },
    weatherLog: [],
    toddlerRoutine: defaultToddlerRoutine(),
    customBreaks: [],
    customActivities: [],
  };
}

function ensureDataDirs() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readMemoriesStore(): TripMemoriesStore {
  ensureDataDirs();
  try {
    const emptyStore = (): TripMemoriesStore => ({
      gallery: [],
      customStops: [],
      crossedStops: {},
      tripConfig: defaultTripConfig(),
      reviews: [],
      driverByStop: {},
      checkedIds: {},
      customItems: [],
      dayNotes: {},
      syncRevision: 1,
      updatedAt: new Date().toISOString(),
    });

    if (!fs.existsSync(MEMORIES_JSON_PATH)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(MEMORIES_JSON_PATH, 'utf8');
    const rawParsed = JSON.parse(raw) as Record<string, unknown>;

    // Gracefully unwrap if file was previously upgraded to multi-trip v2 store
    let parsed: Partial<TripMemoriesStore>;
    if (rawParsed.version === 2 && Array.isArray(rawParsed.trips) && rawParsed.trips.length > 0) {
      const kutchVol =
        (rawParsed.trips as Array<Partial<TripMemoriesStore> & { meta?: { id?: string } }>).find(
          (vol) => vol.meta?.id === 'kutch-2026',
        ) ?? (rawParsed.trips[0] as Partial<TripMemoriesStore>);
      parsed = kutchVol;
    } else {
      parsed = rawParsed as Partial<TripMemoriesStore>;
    }

    const rawConfig = parsed.tripConfig;
    const rawRoutine = rawConfig?.toddlerRoutine;
    const fallbackRoutine = defaultToddlerRoutine();
    const TIME_24_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
    const toddlerRoutine: StoredToddlerRoutine =
      rawRoutine && typeof rawRoutine === 'object'
        ? {
            enabled: rawRoutine.enabled !== false,
            morningMilkTime:
              typeof rawRoutine.morningMilkTime === 'string' && TIME_24_RE.test(rawRoutine.morningMilkTime)
                ? rawRoutine.morningMilkTime
                : fallbackRoutine.morningMilkTime,
            lunchTime:
              typeof rawRoutine.lunchTime === 'string' && TIME_24_RE.test(rawRoutine.lunchTime)
                ? rawRoutine.lunchTime
                : fallbackRoutine.lunchTime,
            napStartTime:
              typeof rawRoutine.napStartTime === 'string' && TIME_24_RE.test(rawRoutine.napStartTime)
                ? rawRoutine.napStartTime
                : fallbackRoutine.napStartTime,
            napDurationMin:
              typeof rawRoutine.napDurationMin === 'number' && Number.isFinite(rawRoutine.napDurationMin)
                ? Math.max(30, Math.min(240, Math.round(rawRoutine.napDurationMin)))
                : fallbackRoutine.napDurationMin,
            eveningSnackTime:
              typeof rawRoutine.eveningSnackTime === 'string' && TIME_24_RE.test(rawRoutine.eveningSnackTime)
                ? rawRoutine.eveningSnackTime
                : fallbackRoutine.eveningSnackTime,
            dinnerTime:
              typeof rawRoutine.dinnerTime === 'string' && TIME_24_RE.test(rawRoutine.dinnerTime)
                ? rawRoutine.dinnerTime
                : fallbackRoutine.dinnerTime,
          }
        : fallbackRoutine;

    const tripConfig: StoredTripConfig = {
      vehicle: rawConfig?.vehicle,
      dayOverrides:
        rawConfig?.dayOverrides && typeof rawConfig.dayOverrides === 'object'
          ? rawConfig.dayOverrides
          : {},
      stopOverrides:
        rawConfig?.stopOverrides && typeof rawConfig.stopOverrides === 'object'
          ? rawConfig.stopOverrides
          : {},
      hiddenStopIds: Array.isArray(rawConfig?.hiddenStopIds) ? rawConfig.hiddenStopIds : [],
      stopOrderByDay:
        rawConfig?.stopOrderByDay && typeof rawConfig.stopOrderByDay === 'object'
          ? rawConfig.stopOrderByDay
          : {},
      journeyStatus:
        rawConfig?.journeyStatus && typeof rawConfig.journeyStatus === 'object'
          ? {
              isStarted: Boolean(rawConfig.journeyStatus.isStarted),
              startedAt: rawConfig.journeyStatus.startedAt,
              isFinished: Boolean(rawConfig.journeyStatus.isFinished),
              finishedAt: rawConfig.journeyStatus.finishedAt,
              overallRating: rawConfig.journeyStatus.overallRating,
              actualKm: rawConfig.journeyStatus.actualKm,
              actualFuelSpend: rawConfig.journeyStatus.actualFuelSpend,
              favoriteHighlight: rawConfig.journeyStatus.favoriteHighlight,
              closingNote: rawConfig.journeyStatus.closingNote,
            }
          : { isStarted: false, isFinished: false },
      weatherLog: Array.isArray(rawConfig?.weatherLog) ? rawConfig.weatherLog : [],
      toddlerRoutine,
      customBreaks: Array.isArray(rawConfig?.customBreaks) ? rawConfig.customBreaks : [],
      customActivities: Array.isArray(rawConfig?.customActivities) ? rawConfig.customActivities : [],
    };

    const rawDrivers: Record<string, 'me' | 'fil'> = {};
    if (parsed.driverByStop && typeof parsed.driverByStop === 'object') {
      for (const [k, v] of Object.entries(parsed.driverByStop)) {
        if ((v === 'me' || v === 'fil') && /^[a-zA-Z0-9_-]{1,80}$/.test(k)) {
          rawDrivers[k] = v;
        }
      }
    }

    const rawChecked: Record<string, boolean> = {};
    if (parsed.checkedIds && typeof parsed.checkedIds === 'object') {
      for (const [k, v] of Object.entries(parsed.checkedIds)) {
        if (v === true && /^[a-zA-Z0-9_-]{1,80}$/.test(k)) {
          rawChecked[k] = true;
        }
      }
    }

    const rawNotes: Record<number, string> = {};
    if (parsed.dayNotes && typeof parsed.dayNotes === 'object') {
      for (const [k, v] of Object.entries(parsed.dayNotes)) {
        const d = Number.parseInt(k, 10);
        if (isValidDayNumber(d) && typeof v === 'string') {
          rawNotes[d] = sanitizeText(v, 2000);
        }
      }
    }

    return {
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : [],
      customStops: Array.isArray(parsed.customStops) ? parsed.customStops : [],
      crossedStops:
        parsed.crossedStops && typeof parsed.crossedStops === 'object' ? parsed.crossedStops : {},
      tripConfig,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      driverByStop: rawDrivers,
      checkedIds: rawChecked,
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
      dayNotes: rawNotes,
      syncRevision:
        typeof parsed.syncRevision === 'number' && Number.isFinite(parsed.syncRevision)
          ? parsed.syncRevision
          : 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return {
      gallery: [],
      customStops: [],
      crossedStops: {},
      tripConfig: defaultTripConfig(),
      reviews: [],
      driverByStop: {},
      checkedIds: {},
      customItems: [],
      dayNotes: {},
      syncRevision: 1,
      updatedAt: new Date().toISOString(),
    };
  }
}

function writeMemoriesStore(store: TripMemoriesStore) {
  ensureDataDirs();
  store.syncRevision = (typeof store.syncRevision === 'number' ? store.syncRevision : 0) + 1;
  store.updatedAt = new Date().toISOString();
  const tmpPath = `${MEMORIES_JSON_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, MEMORIES_JSON_PATH);
}

function verifyMediaMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === 'gif') {
    const hdr = buf.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (ext === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === 'mp4' || ext === 'mov') {
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (ext === 'webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  return false;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function isValidDayNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6;
}

let cachedWavBuffer: Buffer | null = null;
let inflightGeneration: Promise<Buffer> | null = null;

async function generateToddlerHindiVoiceover(): Promise<Buffer> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await getTtsClient().models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: TODDLER_HINDI_STORY_SCRIPT,
                speechMetadata: {
                  style: VOICEOVER_STYLE,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Zephyr',
              },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;

      if (!base64Audio) {
        throw new Error('Voiceover model returned no audio data.');
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      cachedWavBuffer = wavBuffer;
      try {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.writeFileSync(CACHE_WAV_PATH, wavBuffer);
      } catch {
        // Disk cache write is optional; in-memory cache still holds the audio
      }
      return wavBuffer;
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to generate Hindi voiceover.');
}

async function getVoiceoverBuffer(forceRegenerate: boolean): Promise<Buffer> {
  if (!forceRegenerate) {
    if (cachedWavBuffer) return cachedWavBuffer;
    if (fs.existsSync(CACHE_WAV_PATH)) {
      const fromDisk = fs.readFileSync(CACHE_WAV_PATH);
      if (fromDisk.length > 44) {
        cachedWavBuffer = fromDisk;
        return fromDisk;
      }
    }
  }

  if (!inflightGeneration || forceRegenerate) {
    inflightGeneration = generateToddlerHindiVoiceover().finally(() => {
      inflightGeneration = null;
    });
  }
  return inflightGeneration;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  ensureDataDirs();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // Serve generated Hindi toddler voiceover (WAV 24kHz mono 16-bit)
  app.get('/api/story/voiceover', async (req, res) => {
    const forceRegenerate = req.query.regenerate === '1' || req.query.regenerate === 'true';
    try {
      const wavBuffer = await getVoiceoverBuffer(forceRegenerate);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('Cache-Control', forceRegenerate ? 'no-store' : 'public, max-age=3600');
      res.status(200).send(wavBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate voiceover audio.';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  // Get lightweight sync revision for cross-device polling
  app.get('/api/sync-version', (_req, res) => {
    const store = readMemoriesStore();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  // Get full persisted family memories state (gallery, custom timeline places, crossed stops)
  app.get('/api/memories', (_req, res) => {
    const store = readMemoriesStore();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(store);
  });

  // Upload a single photo or video with strict MIME + magic-byte validation
  app.post(
    '/api/gallery/upload',
    express.raw({
      type: Object.keys(ALLOWED_MIME_MAP),
      limit: `${MAX_UPLOAD_BYTES}`,
    }),
    (req, res) => {
      try {
        const rawContentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const mimeSpec = ALLOWED_MIME_MAP[rawContentType];
        if (!mimeSpec) {
          res.status(415).json({
            error: 'Unsupported file format. Please upload JPG, PNG, WebP, GIF photos or MP4, WebM, MOV videos.',
          });
          return;
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'Uploaded file is empty.' });
          return;
        }

        if (req.body.length > MAX_UPLOAD_BYTES) {
          res.status(413).json({ error: 'File exceeds the 50 MB size limit.' });
          return;
        }

        if (!verifyMediaMagicBytes(req.body, mimeSpec.ext)) {
          res.status(400).json({ error: 'File content does not match a valid photo or video format.' });
          return;
        }

        const metaHeader = req.headers['x-gallery-meta'];
        if (typeof metaHeader !== 'string') {
          res.status(400).json({ error: 'Missing upload metadata.' });
          return;
        }

        let meta: { dayNumber?: unknown; stopId?: unknown; caption?: unknown };
        try {
          meta = JSON.parse(decodeURIComponent(metaHeader)) as {
            dayNumber?: unknown;
            stopId?: unknown;
            caption?: unknown;
          };
        } catch {
          res.status(400).json({ error: 'Invalid upload metadata.' });
          return;
        }

        if (!isValidDayNumber(meta.dayNumber)) {
          res.status(400).json({ error: 'Valid day number (1-6) is required.' });
          return;
        }

        const stopId = sanitizeText(meta.stopId, 80);
        if (!stopId || !/^[a-zA-Z0-9_-]+$/.test(stopId)) {
          res.status(400).json({ error: 'Valid itinerary place selection is required.' });
          return;
        }

        const caption = sanitizeText(meta.caption, 280);
        const id = crypto.randomUUID();
        const filename = `${id}.${mimeSpec.ext}`;
        const targetPath = path.resolve(UPLOADS_DIR, filename);

        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid target path.' });
          return;
        }

        ensureDataDirs();
        fs.writeFileSync(targetPath, req.body);

        const item: StoredGalleryItem = {
          id,
          filename,
          url: `/api/gallery/media/${filename}`,
          mediaType: mimeSpec.mediaType,
          mimeType: rawContentType,
          sizeBytes: req.body.length,
          dayNumber: meta.dayNumber,
          stopId,
          caption,
          createdAt: new Date().toISOString(),
        };

        const store = readMemoriesStore();
        store.gallery.unshift(item);
        writeMemoriesStore(store);

        res.status(201).json(item);
      } catch {
        res.status(500).json({ error: 'Failed to save uploaded media.' });
      }
    },
  );

  // Stream stored photo or video safely with path confinement & HTTP Range support
  app.get('/api/gallery/media/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!SAFE_FILENAME_RE.test(filename)) {
      res.status(400).json({ error: 'Invalid media identifier.' });
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, filename);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Media file not found.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const contentType = EXT_TO_MIME[ext];
    if (!contentType) {
      res.status(400).json({ error: 'Unsupported media format.' });
      return;
    }

    const stat = fs.statSync(filePath);
    const totalSize = stat.size;

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Accept-Ranges', 'bytes');

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(Number.parseInt(match[2], 10), totalSize - 1) : totalSize - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.status(200);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(totalSize));
    fs.createReadStream(filePath).pipe(res);
  });

  // Update gallery item caption or attached itinerary place/day
  app.patch('/api/gallery/items/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f-]{36}$/.test(id)) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }

    const store = readMemoriesStore();
    const target = store.gallery.find((g) => g.id === id);
    if (!target) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }

    const body = req.body as { caption?: unknown; dayNumber?: unknown; stopId?: unknown };
    if (body.caption !== undefined) {
      target.caption = sanitizeText(body.caption, 280);
    }
    if (body.dayNumber !== undefined) {
      if (!isValidDayNumber(body.dayNumber)) {
        res.status(400).json({ error: 'Invalid day number.' });
        return;
      }
      target.dayNumber = body.dayNumber;
    }
    if (body.stopId !== undefined) {
      const stopId = sanitizeText(body.stopId, 80);
      if (!stopId || !/^[a-zA-Z0-9_-]+$/.test(stopId)) {
        res.status(400).json({ error: 'Invalid place selection.' });
        return;
      }
      target.stopId = stopId;
    }

    writeMemoriesStore(store);
    res.status(200).json(target);
  });

  // Delete a gallery item and remove its file from disk safely
  app.delete('/api/gallery/items/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f-]{36}$/.test(id)) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }

    const store = readMemoriesStore();
    const idx = store.gallery.findIndex((g) => g.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }

    const [removed] = store.gallery.splice(idx, 1);
    writeMemoriesStore(store);

    if (SAFE_FILENAME_RE.test(removed.filename)) {
      const filePath = path.resolve(UPLOADS_DIR, removed.filename);
      if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          // Ignore file unlink failure after removing metadata
        }
      }
    }

    res.status(200).json({ ok: true, id });
  });

  // Add a missing custom place to a day's itinerary timeline
  app.post('/api/trip-progress/custom-stops', (req, res) => {
    const body = req.body as {
      dayNumber?: unknown;
      title?: unknown;
      time?: unknown;
      kind?: unknown;
      note?: unknown;
      mapsQuery?: unknown;
      mapCoord?: { x?: unknown; y?: unknown };
      markCrossed?: unknown;
    };

    if (!isValidDayNumber(body.dayNumber)) {
      res.status(400).json({ error: 'Valid day number (1-6) is required.' });
      return;
    }

    const titleText = sanitizeText(body.title, 120);
    if (titleText.length < 2) {
      res.status(400).json({ error: 'Please enter a place name (at least 2 characters).' });
      return;
    }

    const timeText = sanitizeText(body.time, 32) || 'Flexible';
    const rawKind = typeof body.kind === 'string' && SAFE_STOP_KINDS.has(body.kind) ? body.kind : 'sightseeing';
    const noteText = sanitizeText(body.note, 280);
    const mapsQuery = sanitizeText(body.mapsQuery, 160) || `${titleText}, Kutch, Gujarat`;

    const coordX =
      typeof body.mapCoord?.x === 'number' && Number.isFinite(body.mapCoord.x)
        ? Math.max(40, Math.min(800, Math.round(body.mapCoord.x)))
        : 320;
    const coordY =
      typeof body.mapCoord?.y === 'number' && Number.isFinite(body.mapCoord.y)
        ? Math.max(40, Math.min(390, Math.round(body.mapCoord.y)))
        : 240;

    const nowIso = new Date().toISOString();
    const stopId = `custom-d${body.dayNumber}-${crypto.randomUUID().slice(0, 8)}`;

    const newStop: StoredCustomStop = {
      id: stopId,
      dayNumber: body.dayNumber,
      time: timeText,
      durationLabel: { en: 'Family Added Stop', gu: 'પરિવારે ઉમેરેલું સ્થળ' },
      title: { en: titleText, gu: titleText },
      subtitle: {
        en: noteText || 'Added from Trip Memories & Photo Gallery',
        gu: noteText || 'ફોટો ગેલેરીમાંથી ટાઇમલાઇનમાં ઉમેરેલું સ્થળ',
      },
      description: {
        en: noteText || `Custom stop added by the family during Day ${body.dayNumber} of the Kutch road trip.`,
        gu: noteText || `કચ્છ પ્રવાસના દિવસ ${body.dayNumber} દરમિયાન પરિવારે ઉમેરેલું ખાસ સ્થળ.`,
      },
      kind: rawKind as StoredCustomStop['kind'],
      distanceFromPrevKm: 0,
      toddlerTip: {
        en: 'Keep water, light snacks & camera handy while exploring this family stop.',
        gu: 'આ સ્થળે ફરતી વખતે પાણી, હળવો નાસ્તો અને કેમેરા સાથે રાખો.',
      },
      mapsQuery,
      mapCoord: { x: coordX, y: coordY },
      isCustom: true,
      addedAt: nowIso,
    };

    const store = readMemoriesStore();
    store.customStops.push(newStop);
    if (body.markCrossed === true) {
      store.crossedStops[stopId] = { crossedAt: nowIso };
    }
    writeMemoriesStore(store);

    res.status(201).json({
      stop: newStop,
      crossedRecord: body.markCrossed === true ? store.crossedStops[stopId] : null,
    });
  });

  // Delete a custom family-added timeline stop
  app.delete('/api/trip-progress/custom-stops/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    if (!id.startsWith('custom-') || !/^[a-zA-Z0-9_-]+$/.test(id)) {
      res.status(400).json({ error: 'Only custom added stops can be removed.' });
      return;
    }

    const store = readMemoriesStore();
    store.customStops = store.customStops.filter((s) => s.id !== id);
    delete store.crossedStops[id];
    writeMemoriesStore(store);

    res.status(200).json({ ok: true, id });
  });

  // Toggle whether a place/stop has been crossed
  app.put('/api/trip-progress/crossed/:stopId', (req, res) => {
    const stopId = sanitizeText(req.params.stopId, 80);
    if (!stopId || !/^[a-zA-Z0-9_-]+$/.test(stopId)) {
      res.status(400).json({ error: 'Invalid stop identifier.' });
      return;
    }

    const body = req.body as { crossed?: unknown };
    const isCrossed = body.crossed === true;
    const store = readMemoriesStore();

    if (isCrossed) {
      store.crossedStops[stopId] = { crossedAt: new Date().toISOString() };
    } else {
      delete store.crossedStops[stopId];
    }
    writeMemoriesStore(store);

    res.status(200).json({
      stopId,
      crossed: isCrossed,
      crossedRecord: store.crossedStops[stopId] ?? null,
    });
  });

  // Persist customized vehicle profile, schedule overrides/reordering, and journey completion status
  app.put('/api/trip-config', (req, res) => {
    const body = req.body as Partial<StoredTripConfig>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid trip configuration payload.' });
      return;
    }

    const store = readMemoriesStore();
    const nextConfig: StoredTripConfig = { ...store.tripConfig };

    if (body.vehicle !== undefined) {
      if (body.vehicle === null) {
        delete nextConfig.vehicle;
      } else if (typeof body.vehicle === 'object') {
        const v = body.vehicle as Partial<StoredVehicleProfile>;
        const name = sanitizeText(v.name, 80);
        const fuelType =
          typeof v.fuelType === 'string' && SAFE_FUEL_TYPES.has(v.fuelType)
            ? (v.fuelType as StoredVehicleProfile['fuelType'])
            : 'cng_petrol';
        if (name.length >= 2) {
          nextConfig.vehicle = {
            id: sanitizeText(v.id, 60) || 'custom-vehicle',
            name,
            fuelType,
            seats:
              typeof v.seats === 'number' && Number.isFinite(v.seats)
                ? Math.max(2, Math.min(12, Math.round(v.seats)))
                : 5,
            bootLiters:
              typeof v.bootLiters === 'number' && Number.isFinite(v.bootLiters)
                ? Math.max(50, Math.min(2500, Math.round(v.bootLiters)))
                : 210,
            cngMileage:
              typeof v.cngMileage === 'number' && Number.isFinite(v.cngMileage)
                ? Math.max(0, Math.min(60, Number(v.cngMileage.toFixed(1))))
                : 24,
            liquidMileage:
              typeof v.liquidMileage === 'number' && Number.isFinite(v.liquidMileage)
                ? Math.max(1, Math.min(60, Number(v.liquidMileage.toFixed(1))))
                : 17.5,
            usableCngKg:
              typeof v.usableCngKg === 'number' && Number.isFinite(v.usableCngKg)
                ? Math.max(0, Math.min(40, Number(v.usableCngKg.toFixed(1))))
                : 8.5,
            tankCapacity:
              typeof v.tankCapacity === 'number' && Number.isFinite(v.tankCapacity)
                ? Math.max(5, Math.min(200, Math.round(v.tankCapacity)))
                : 37,
            defaultCngSharePct:
              typeof v.defaultCngSharePct === 'number' && Number.isFinite(v.defaultCngSharePct)
                ? Math.max(0, Math.min(100, Math.round(v.defaultCngSharePct)))
                : fuelType === 'cng_petrol'
                  ? 75
                  : 0,
            luggageNote: sanitizeText(v.luggageNote, 240),
            isCustom: Boolean(v.isCustom),
          };
        }
      }
    }

    if (body.dayOverrides && typeof body.dayOverrides === 'object') {
      const cleanDays: StoredTripConfig['dayOverrides'] = {};
      for (const [key, val] of Object.entries(body.dayOverrides)) {
        const dayNum = Number.parseInt(key, 10);
        if (!isValidDayNumber(dayNum) || !val || typeof val !== 'object') continue;
        const entry: StoredTripConfig['dayOverrides'][number] = {};
        if (typeof val.dateShort === 'string' && val.dateShort.trim()) {
          entry.dateShort = sanitizeText(val.dateShort, 40);
        }
        if (typeof val.title === 'string' && val.title.trim()) {
          entry.title = sanitizeText(val.title, 120);
        }
        if (typeof val.stayBase === 'string' && val.stayBase.trim()) {
          entry.stayBase = sanitizeText(val.stayBase, 120);
        }
        if (typeof val.stayStatus === 'string' && SAFE_STAY_STATUSES.has(val.stayStatus)) {
          entry.stayStatus = val.stayStatus;
        }
        if (typeof val.totalKm === 'number' && Number.isFinite(val.totalKm)) {
          entry.totalKm = Math.max(0, Math.min(2000, Math.round(val.totalKm)));
        }
        if (Object.keys(entry).length > 0) {
          cleanDays[dayNum] = entry;
        }
      }
      nextConfig.dayOverrides = cleanDays;
    }

    if (body.stopOverrides && typeof body.stopOverrides === 'object') {
      const cleanStops: StoredTripConfig['stopOverrides'] = {};
      for (const [stopId, val] of Object.entries(body.stopOverrides)) {
        const cleanId = sanitizeText(stopId, 80);
        if (!cleanId || !/^[a-zA-Z0-9_-]+$/.test(cleanId) || !val || typeof val !== 'object') continue;
        const entry: StoredTripConfig['stopOverrides'][string] = {};
        if (typeof val.time === 'string' && val.time.trim()) {
          entry.time = sanitizeText(val.time, 36);
        }
        if (typeof val.title === 'string' && val.title.trim()) {
          entry.title = sanitizeText(val.title, 120);
        }
        if (typeof val.subtitle === 'string') {
          entry.subtitle = sanitizeText(val.subtitle, 200);
        }
        if (typeof val.durationLabel === 'string' && val.durationLabel.trim()) {
          entry.durationLabel = sanitizeText(val.durationLabel, 48);
        }
        if (typeof val.kind === 'string' && SAFE_STOP_KINDS.has(val.kind)) {
          entry.kind = val.kind;
        }
        if (Object.keys(entry).length > 0) {
          cleanStops[cleanId] = entry;
        }
      }
      nextConfig.stopOverrides = cleanStops;
    }

    if (Array.isArray(body.hiddenStopIds)) {
      nextConfig.hiddenStopIds = body.hiddenStopIds
        .map((id) => sanitizeText(id, 80))
        .filter((id) => /^[a-zA-Z0-9_-]+$/.test(id))
        .slice(0, 100);
    }

    if (body.stopOrderByDay && typeof body.stopOrderByDay === 'object') {
      const cleanOrders: Record<number, string[]> = {};
      for (const [key, list] of Object.entries(body.stopOrderByDay)) {
        const dayNum = Number.parseInt(key, 10);
        if (!isValidDayNumber(dayNum) || !Array.isArray(list)) continue;
        cleanOrders[dayNum] = list
          .map((id) => sanitizeText(id, 80))
          .filter((id) => /^[a-zA-Z0-9_-]+$/.test(id))
          .slice(0, 40);
      }
      nextConfig.stopOrderByDay = cleanOrders;
    }

    if (body.journeyStatus && typeof body.journeyStatus === 'object') {
      const js = body.journeyStatus;
      const isFinished = Boolean(js.isFinished);
      const isStarted =
        js.isStarted !== undefined
          ? Boolean(js.isStarted)
          : Boolean(store.tripConfig.journeyStatus.isStarted) || isFinished;
      const prevStartedAt = store.tripConfig.journeyStatus.startedAt;
      nextConfig.journeyStatus = {
        isStarted,
        startedAt: isStarted
          ? sanitizeText(js.startedAt, 40) || prevStartedAt || new Date().toISOString()
          : undefined,
        isFinished,
        finishedAt: isFinished
          ? sanitizeText(js.finishedAt, 40) || store.tripConfig.journeyStatus.finishedAt || new Date().toISOString()
          : undefined,
        overallRating:
          typeof js.overallRating === 'number' && Number.isFinite(js.overallRating)
            ? Math.max(1, Math.min(5, Math.round(js.overallRating)))
            : store.tripConfig.journeyStatus.overallRating,
        actualKm:
          typeof js.actualKm === 'number' && Number.isFinite(js.actualKm) && js.actualKm >= 0
            ? Math.min(20000, Math.round(js.actualKm))
            : undefined,
        actualFuelSpend:
          typeof js.actualFuelSpend === 'number' && Number.isFinite(js.actualFuelSpend) && js.actualFuelSpend >= 0
            ? Math.min(500000, Math.round(js.actualFuelSpend))
            : undefined,
        favoriteHighlight: sanitizeText(js.favoriteHighlight, 160) || undefined,
        closingNote: sanitizeText(js.closingNote, 600) || undefined,
      };
    }

    if (Array.isArray(body.weatherLog)) {
      const SAFE_TRIGGERS = new Set([
        'journey_start',
        'stop_crossed',
        'auto_interval',
        'manual',
        'journey_end',
      ]);
      const cleanLog: NonNullable<StoredTripConfig['weatherLog']> = [];
      for (const rawSnap of body.weatherLog.slice(-250)) {
        if (!rawSnap || typeof rawSnap !== 'object') continue;
        const id = sanitizeText(rawSnap.id, 80);
        const recordedAt = sanitizeText(rawSnap.recordedAt, 40);
        const trigger =
          typeof rawSnap.trigger === 'string' && SAFE_TRIGGERS.has(rawSnap.trigger)
            ? (rawSnap.trigger as NonNullable<StoredTripConfig['weatherLog']>[number]['trigger'])
            : 'manual';
        const rawReadings = rawSnap.readings;
        if (!id || !recordedAt || !rawReadings || typeof rawReadings !== 'object') continue;

        const cleanReadings: NonNullable<StoredTripConfig['weatherLog']>[number]['readings'] = {};
        for (const [rKey, rVal] of Object.entries(rawReadings)) {
          const cleanKey = sanitizeText(rKey, 60);
          if (!cleanKey || !rVal || typeof rVal !== 'object') continue;
          const tempC = Number(rVal.tempCelsius);
          if (!Number.isFinite(tempC) || tempC < -40 || tempC > 65) continue;
          const apparentC = Number(rVal.apparentCelsius);
          const wCode = Number(rVal.weatherCode);
          const humidityVal = rVal.humidity !== undefined ? Number(rVal.humidity) : undefined;
          const windVal = rVal.windSpeed !== undefined ? Number(rVal.windSpeed) : undefined;

          cleanReadings[cleanKey] = {
            stopId: sanitizeText(rVal.stopId, 60) || cleanKey,
            stopName: sanitizeText(rVal.stopName, 80) || cleanKey,
            tempCelsius: Number(tempC.toFixed(1)),
            apparentCelsius: Number.isFinite(apparentC)
              ? Number(apparentC.toFixed(1))
              : Number(tempC.toFixed(1)),
            weatherCode: Number.isFinite(wCode) ? Math.max(0, Math.round(wCode)) : 0,
            ...(humidityVal !== undefined && Number.isFinite(humidityVal)
              ? { humidity: Math.max(0, Math.min(100, Math.round(humidityVal))) }
              : {}),
            ...(windVal !== undefined && Number.isFinite(windVal)
              ? { windSpeed: Number(Math.max(0, windVal).toFixed(1)) }
              : {}),
          };
        }

        if (Object.keys(cleanReadings).length === 0) continue;

        cleanLog.push({
          id,
          recordedAt,
          trigger,
          ...(typeof rawSnap.dayNumber === 'number' && isValidDayNumber(rawSnap.dayNumber)
            ? { dayNumber: rawSnap.dayNumber }
            : {}),
          ...(typeof rawSnap.stopId === 'string' && sanitizeText(rawSnap.stopId, 80)
            ? { stopId: sanitizeText(rawSnap.stopId, 80) }
            : {}),
          ...(rawSnap.provider === 'openweather' || rawSnap.provider === 'openmeteo'
            ? { provider: rawSnap.provider }
            : {}),
          readings: cleanReadings,
        });
      }
      nextConfig.weatherLog = cleanLog;
    }

    if (body.toddlerRoutine && typeof body.toddlerRoutine === 'object') {
      const trInput = body.toddlerRoutine as Partial<StoredToddlerRoutine>;
      const TIME_24_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
      const prevRoutine = nextConfig.toddlerRoutine ?? defaultToddlerRoutine();
      nextConfig.toddlerRoutine = {
        enabled: trInput.enabled !== undefined ? Boolean(trInput.enabled) : prevRoutine.enabled,
        morningMilkTime:
          typeof trInput.morningMilkTime === 'string' && TIME_24_RE.test(trInput.morningMilkTime)
            ? trInput.morningMilkTime
            : prevRoutine.morningMilkTime,
        lunchTime:
          typeof trInput.lunchTime === 'string' && TIME_24_RE.test(trInput.lunchTime)
            ? trInput.lunchTime
            : prevRoutine.lunchTime,
        napStartTime:
          typeof trInput.napStartTime === 'string' && TIME_24_RE.test(trInput.napStartTime)
            ? trInput.napStartTime
            : prevRoutine.napStartTime,
        napDurationMin:
          typeof trInput.napDurationMin === 'number' && Number.isFinite(trInput.napDurationMin)
            ? Math.max(30, Math.min(240, Math.round(trInput.napDurationMin)))
            : prevRoutine.napDurationMin,
        eveningSnackTime:
          typeof trInput.eveningSnackTime === 'string' && TIME_24_RE.test(trInput.eveningSnackTime)
            ? trInput.eveningSnackTime
            : prevRoutine.eveningSnackTime,
        dinnerTime:
          typeof trInput.dinnerTime === 'string' && TIME_24_RE.test(trInput.dinnerTime)
            ? trInput.dinnerTime
            : prevRoutine.dinnerTime,
      };
    }

    if (Array.isArray(body.customBreaks)) {
      const cleanBreaks: NonNullable<StoredTripConfig['customBreaks']> = [];
      for (const raw of body.customBreaks.slice(0, 30)) {
        if (!raw || typeof raw !== 'object') continue;
        const id = sanitizeText(raw.id, 60);
        const label = sanitizeText(raw.label, 60);
        const mins =
          typeof raw.minutes === 'number' && Number.isFinite(raw.minutes)
            ? Math.max(1, Math.min(240, Math.round(raw.minutes)))
            : 20;
        const category = raw.category === 'halt' ? 'halt' : 'break';
        if (id && label) {
          cleanBreaks.push({ id, label, minutes: mins, category });
        }
      }
      nextConfig.customBreaks = cleanBreaks;
    }

    if (Array.isArray(body.customActivities)) {
      const SAFE_ACTIVITY_MODES = new Set(['tea_break', 'halt', 'in_car']);
      const cleanActivities: NonNullable<StoredTripConfig['customActivities']> = [];
      for (const raw of body.customActivities.slice(0, 50)) {
        if (!raw || typeof raw !== 'object') continue;
        const id = sanitizeText(raw.id, 60);
        const title = sanitizeText(raw.title, 100);
        const mode =
          typeof raw.mode === 'string' && SAFE_ACTIVITY_MODES.has(raw.mode)
            ? (raw.mode as 'tea_break' | 'halt' | 'in_car')
            : 'halt';
        const durationMinutes =
          typeof raw.durationMinutes === 'number' && Number.isFinite(raw.durationMinutes)
            ? Math.max(1, Math.min(360, Math.round(raw.durationMinutes)))
            : 30;
        const description = sanitizeText(raw.description, 320);
        const bestForDay = sanitizeText(raw.bestForDay, 48) || 'Any Day';
        const createdAt = sanitizeText(raw.createdAt, 40) || new Date().toISOString();
        if (id && title) {
          cleanActivities.push({
            id,
            mode,
            title,
            durationMinutes,
            description,
            bestForDay,
            createdAt,
          });
        }
      }
      nextConfig.customActivities = cleanActivities;
    }

    store.tripConfig = nextConfig;
    writeMemoriesStore(store);
    res.status(200).json({ ...nextConfig, syncRevision: store.syncRevision, updatedAt: store.updatedAt });
  });

  // Cross-device sync: Driver rotation per stop
  app.put('/api/trip-sync/drivers', (req, res) => {
    const body = req.body as { driverByStop?: unknown };
    if (!body || !body.driverByStop || typeof body.driverByStop !== 'object') {
      res.status(400).json({ error: 'Invalid driver rotation payload.' });
      return;
    }
    const cleanDrivers: Record<string, 'me' | 'fil'> = {};
    for (const [k, v] of Object.entries(body.driverByStop as Record<string, unknown>)) {
      if ((v === 'me' || v === 'fil') && /^[a-zA-Z0-9_-]{1,80}$/.test(k)) {
        cleanDrivers[k] = v;
      }
    }
    const store = readMemoriesStore();
    store.driverByStop = cleanDrivers;
    writeMemoriesStore(store);
    res.status(200).json({
      driverByStop: store.driverByStop,
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  // Cross-device sync: Packing checklist checked items & custom family items
  const SAFE_CHECKLIST_CATEGORIES = new Set(['toddler', 'car_cng', 'elders', 'clothes_temple']);
  app.put('/api/trip-sync/checklist', (req, res) => {
    const body = req.body as { checkedIds?: unknown; customItems?: unknown };
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid checklist payload.' });
      return;
    }

    const store = readMemoriesStore();

    if (body.checkedIds && typeof body.checkedIds === 'object') {
      const cleanChecked: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(body.checkedIds as Record<string, unknown>)) {
        if (v === true && /^[a-zA-Z0-9_-]{1,80}$/.test(k)) {
          cleanChecked[k] = true;
        }
      }
      store.checkedIds = cleanChecked;
    }

    if (Array.isArray(body.customItems)) {
      const cleanCustom: StoredChecklistItem[] = [];
      for (const rawItem of body.customItems.slice(0, 80)) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const item = rawItem as Partial<StoredChecklistItem>;
        const id = sanitizeText(item.id, 80);
        const category =
          typeof item.category === 'string' && SAFE_CHECKLIST_CATEGORIES.has(item.category)
            ? (item.category as StoredChecklistItem['category'])
            : 'toddler';
        const enLabel = sanitizeText(item.label?.en, 120);
        const guLabel = sanitizeText(item.label?.gu, 120) || enLabel;
        const hiLabel = sanitizeText(item.label?.hi, 120) || enLabel;
        if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || !enLabel) continue;
        cleanCustom.push({
          id,
          category,
          label: { en: enLabel, gu: guLabel, hi: hiLabel },
          note: item.note?.en
            ? {
                en: sanitizeText(item.note.en, 160),
                gu: sanitizeText(item.note.gu, 160) || sanitizeText(item.note.en, 160),
                hi: sanitizeText(item.note.hi, 160) || sanitizeText(item.note.en, 160),
              }
            : undefined,
          isCustom: true,
        });
      }
      store.customItems = cleanCustom;
    }

    writeMemoriesStore(store);
    res.status(200).json({
      checkedIds: store.checkedIds,
      customItems: store.customItems,
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  // Cross-device sync: Day-by-day family journal notes
  app.put('/api/trip-sync/notes', (req, res) => {
    const body = req.body as { dayNotes?: unknown };
    if (!body || !body.dayNotes || typeof body.dayNotes !== 'object') {
      res.status(400).json({ error: 'Invalid notes payload.' });
      return;
    }
    const cleanNotes: Record<number, string> = {};
    for (const [k, v] of Object.entries(body.dayNotes as Record<string, unknown>)) {
      const dayNum = Number.parseInt(k, 10);
      if (isValidDayNumber(dayNum) && typeof v === 'string') {
        const sanitized = sanitizeText(v, 2000);
        if (sanitized) {
          cleanNotes[dayNum] = sanitized;
        }
      }
    }
    const store = readMemoriesStore();
    store.dayNotes = cleanNotes;
    writeMemoriesStore(store);
    res.status(200).json({
      dayNotes: store.dayNotes,
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  // Add a post-trip tip or review
  app.post('/api/trip-reviews', (req, res) => {
    const body = req.body as {
      category?: unknown;
      title?: unknown;
      content?: unknown;
      rating?: unknown;
      author?: unknown;
      verdict?: unknown;
      dayNumber?: unknown;
      stopId?: unknown;
    };

    const title = sanitizeText(body.title, 120);
    const content = sanitizeText(body.content, 1000);
    if (title.length < 2 || content.length < 4) {
      res.status(400).json({ error: 'Please provide both a title and review or tip details.' });
      return;
    }

    const category =
      typeof body.category === 'string' && SAFE_REVIEW_CATEGORIES.has(body.category)
        ? (body.category as StoredReviewItem['category'])
        : 'place';
    const verdict =
      typeof body.verdict === 'string' && SAFE_REVIEW_VERDICTS.has(body.verdict)
        ? (body.verdict as StoredReviewItem['verdict'])
        : 'must_do';
    const rating =
      typeof body.rating === 'number' && Number.isFinite(body.rating)
        ? Math.max(1, Math.min(5, Math.round(body.rating)))
        : 5;
    const author = sanitizeText(body.author, 60) || 'Family Crew';
    const dayNumber = isValidDayNumber(body.dayNumber) ? body.dayNumber : undefined;
    const rawStopId = sanitizeText(body.stopId, 80);
    const stopId = rawStopId && /^[a-zA-Z0-9_-]+$/.test(rawStopId) ? rawStopId : undefined;

    const item: StoredReviewItem = {
      id: crypto.randomUUID(),
      category,
      title,
      content,
      rating,
      author,
      verdict,
      dayNumber,
      stopId,
      createdAt: new Date().toISOString(),
    };

    const store = readMemoriesStore();
    store.reviews.unshift(item);
    writeMemoriesStore(store);

    res.status(201).json(item);
  });

  // Delete a post-trip tip or review
  app.delete('/api/trip-reviews/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f-]{36}$/.test(id)) {
      res.status(400).json({ error: 'Invalid review identifier.' });
      return;
    }

    const store = readMemoriesStore();
    const before = store.reviews.length;
    store.reviews = store.reviews.filter((r) => r.id !== id);
    if (store.reviews.length === before) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    writeMemoriesStore(store);
    res.status(200).json({ ok: true, id });
  });

  // Live 7-day weather proxy: backend automatically selects OpenWeatherMap (when configured & within quota) or Open-Meteo
  const WEATHER_STOPS = [
    { id: 'ahmedabad', lat: 23.0225, lon: 72.5714 },
    { id: 'bhuj', lat: 23.242, lon: 69.6669 },
    { id: 'mata-no-madh', lat: 23.5416, lon: 68.9478 },
    { id: 'koteshwar', lat: 23.6869, lon: 68.5269 },
    { id: 'mandvi', lat: 22.8328, lon: 69.3526 },
    { id: 'dhordo', lat: 23.8167, lon: 69.5167 },
    { id: 'dholavira', lat: 23.8866, lon: 70.2125 },
    { id: 'modhera', lat: 23.5835, lon: 72.133 },
  ] as const;

  const OWM_DAILY_CALL_LIMIT = 700;
  const OWM_CACHE_TTL_MS = 30 * 60 * 1000;
  const OM_CACHE_TTL_MS = 10 * 60 * 1000;
  const OWM_QUOTA_PATH = path.resolve(DATA_DIR, 'owm_daily_quota.json');

  interface OwmDailyQuota {
    date: string;
    count: number;
  }

  function getIstDateKey(nowMs = Date.now()): string {
    return new Date(nowMs + 19800 * 1000).toISOString().slice(0, 10);
  }

  let owmQuotaMem: OwmDailyQuota | null = null;

  function loadOwmDailyQuota(nowMs = Date.now()): OwmDailyQuota {
    const todayIst = getIstDateKey(nowMs);
    if (owmQuotaMem && owmQuotaMem.date === todayIst) {
      return owmQuotaMem;
    }

    try {
      if (fs.existsSync(OWM_QUOTA_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(OWM_QUOTA_PATH, 'utf8')) as Partial<OwmDailyQuota>;
        if (
          parsed.date === todayIst &&
          typeof parsed.count === 'number' &&
          Number.isFinite(parsed.count) &&
          parsed.count >= 0
        ) {
          owmQuotaMem = { date: todayIst, count: Math.min(OWM_DAILY_CALL_LIMIT, Math.floor(parsed.count)) };
          return owmQuotaMem;
        }
      }
    } catch {
      // Ignore corrupt quota file and reset cleanly for today
    }

    owmQuotaMem = { date: todayIst, count: 0 };
    return owmQuotaMem;
  }

  function persistOwmDailyQuota(quota: OwmDailyQuota): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${OWM_QUOTA_PATH}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(quota), 'utf8');
      fs.renameSync(tmpPath, OWM_QUOTA_PATH);
    } catch {
      // Keep in-memory quota authoritative even if disk write fails
    }
  }

  function reserveOwmCalls(callsNeeded: number, nowMs = Date.now()): { allowed: boolean; quota: OwmDailyQuota } {
    const quota = loadOwmDailyQuota(nowMs);
    if (callsNeeded <= 0 || quota.count + callsNeeded > OWM_DAILY_CALL_LIMIT) {
      return { allowed: false, quota: { ...quota } };
    }
    const next: OwmDailyQuota = { date: quota.date, count: quota.count + callsNeeded };
    owmQuotaMem = next;
    persistOwmDailyQuota(next);
    return { allowed: true, quota: { ...next } };
  }

  function mapOwmConditionToWmo(owmId: number | undefined): number {
    if (typeof owmId !== 'number' || !Number.isFinite(owmId)) return 1;
    if (owmId >= 200 && owmId < 300) return 95;
    if (owmId >= 300 && owmId < 400) return 51;
    if (owmId >= 500 && owmId < 600) return 61;
    if (owmId >= 700 && owmId < 800) return 45;
    if (owmId === 800) return 0;
    if (owmId === 801 || owmId === 802) return 2;
    if (owmId === 803 || owmId === 804) return 3;
    return 1;
  }

  let cachedWeather: { expiresAt: number; payload: Record<string, unknown> } | null = null;
  let inFlightWeather: Promise<Record<string, unknown>> | null = null;

  app.get('/api/weather', async (req, res) => {
    const forceRefresh = req.query.refresh === '1';

    const owmApiKey = (process.env.OPENWEATHERMAP_API_KEY ?? '').trim();
    const openWeatherConfigured = owmApiKey.length >= 16 && owmApiKey !== 'MY_OPENWEATHERMAP_API_KEY';
    const shouldTryOpenWeather = openWeatherConfigured;
    const now = Date.now();

    if (!forceRefresh && cachedWeather && cachedWeather.expiresAt > now) {
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.status(200).json({
        ...cachedWeather.payload,
        cached: true,
      });
      return;
    }

    if (inFlightWeather) {
      try {
        const sharedPayload = await inFlightWeather;
        res.setHeader('Cache-Control', 'public, max-age=180');
        res.status(200).json({ ...sharedPayload, cached: true });
        return;
      } catch {
        // Proceed with fresh attempt below if shared promise rejected
      }
    }

    const fetchWeatherPayload = async (): Promise<Record<string, unknown>> => {

    const lats = WEATHER_STOPS.map((s) => s.lat).join(',');
    const lons = WEATHER_STOPS.map((s) => s.lon).join(',');
    const openMeteoUrl =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day` +
      `&hourly=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max,sunrise,sunset` +
      `&timezone=Asia%2FKolkata&forecast_days=7`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    try {
      const upstream = await fetch(openMeteoUrl, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!upstream.ok) {
        throw new Error(`Open-Meteo HTTP ${upstream.status}`);
      }

      const raw = (await upstream.json()) as unknown;
      const list = Array.isArray(raw) ? raw : [raw];
      if (list.length !== WEATHER_STOPS.length) {
        throw new Error(`Unexpected weather location count: ${list.length}`);
      }

      const stops: Record<string, {
        stopId: string;
        current: {
          time: string;
          temperature: number;
          apparentTemperature: number;
          humidity: number;
          weatherCode: number;
          windSpeed: number;
          windDirection?: number;
          windGusts?: number;
          pressureHpa?: number;
          visibilityKm?: number;
          isDay: boolean;
          liveProvider: 'openweather' | 'openmeteo';
        };
        daily: Array<{
          date: string;
          weatherCode: number;
          tempMax: number;
          tempMin: number;
          precipProbMax: number;
          uvIndexMax: number;
          windSpeedMax: number;
          sunrise: string;
          sunset: string;
        }>;
        hourly?: Array<{
          time: string;
          temperature: number;
          apparentTemperature: number;
          weatherCode: number;
          windSpeed: number;
          isDay: boolean;
        }>;
      }> = {};

      for (let i = 0; i < WEATHER_STOPS.length; i++) {
        const stopMeta = WEATHER_STOPS[i];
        const entry = list[i] as {
          current?: {
            time?: string;
            temperature_2m?: number;
            apparent_temperature?: number;
            relative_humidity_2m?: number;
            weather_code?: number;
            wind_speed_10m?: number;
            wind_direction_10m?: number;
            wind_gusts_10m?: number;
            is_day?: number;
          };
          daily?: {
            time?: string[];
            weather_code?: number[];
            temperature_2m_max?: number[];
            temperature_2m_min?: number[];
            precipitation_probability_max?: number[];
            uv_index_max?: number[];
            wind_speed_10m_max?: number[];
            sunrise?: string[];
            sunset?: string[];
          };
          hourly?: {
            time?: string[];
            temperature_2m?: number[];
            apparent_temperature?: number[];
            weather_code?: number[];
            wind_speed_10m?: number[];
            is_day?: number[];
          };
        };

        const cur = entry.current ?? {};
        const d = entry.daily ?? {};
        const hr = entry.hourly ?? {};
        const dates = Array.isArray(d.time) ? d.time : [];
        const hourTimes = Array.isArray(hr.time) ? hr.time : [];

        const daily = dates.map((dateStr, idx) => {
          const sr = d.sunrise?.[idx] ?? '';
          const ss = d.sunset?.[idx] ?? '';
          return {
            date: dateStr,
            weatherCode: Number(d.weather_code?.[idx] ?? 0),
            tempMax: Number(d.temperature_2m_max?.[idx] ?? 0),
            tempMin: Number(d.temperature_2m_min?.[idx] ?? 0),
            precipProbMax: Number(d.precipitation_probability_max?.[idx] ?? 0),
            uvIndexMax: Number(d.uv_index_max?.[idx] ?? 0),
            windSpeedMax: Number(d.wind_speed_10m_max?.[idx] ?? 0),
            sunrise: sr.includes('T') ? sr.split('T')[1].slice(0, 5) : sr,
            sunset: ss.includes('T') ? ss.split('T')[1].slice(0, 5) : ss,
          };
        });

        const hourly = hourTimes.slice(0, 48).map((timeStr, idx) => ({
          time: timeStr,
          temperature: Number(hr.temperature_2m?.[idx] ?? cur.temperature_2m ?? 0),
          apparentTemperature: Number(
            hr.apparent_temperature?.[idx] ?? hr.temperature_2m?.[idx] ?? cur.temperature_2m ?? 0,
          ),
          weatherCode: Number(hr.weather_code?.[idx] ?? cur.weather_code ?? 0),
          windSpeed: Number(hr.wind_speed_10m?.[idx] ?? cur.wind_speed_10m ?? 0),
          isDay: hr.is_day?.[idx] !== 0,
        }));

        stops[stopMeta.id] = {
          stopId: stopMeta.id,
          current: {
            time: cur.time ?? new Date().toISOString(),
            temperature: Number(cur.temperature_2m ?? 0),
            apparentTemperature: Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
            humidity: Number(cur.relative_humidity_2m ?? 0),
            weatherCode: Number(cur.weather_code ?? 0),
            windSpeed: Number(cur.wind_speed_10m ?? 0),
            windDirection:
              typeof cur.wind_direction_10m === 'number' ? cur.wind_direction_10m : undefined,
            windGusts:
              typeof cur.wind_gusts_10m === 'number' ? cur.wind_gusts_10m : undefined,
            isDay: cur.is_day !== 0,
            liveProvider: 'openmeteo',
          },
          daily,
          hourly,
        };
      }

      let activeProvider: 'openweather' | 'openmeteo' = 'openmeteo';

      // Enrich real-time & hyper-local 5-day forecast from OpenWeatherMap strictly within 700 calls/day limit
      if (shouldTryOpenWeather) {
        const currentQuota = loadOwmDailyQuota(Date.now());
        const remainingBefore = OWM_DAILY_CALL_LIMIT - currentQuota.count;
        const fullBatchCalls = WEATHER_STOPS.length * 2; // 16 calls (current + forecast for 8 stops)
        const currentOnlyCalls = WEATHER_STOPS.length; // 8 calls (current only for 8 stops)

        const includeOwmForecast = remainingBefore >= fullBatchCalls;
        const callsToReserve = includeOwmForecast
          ? fullBatchCalls
          : remainingBefore >= currentOnlyCalls
            ? currentOnlyCalls
            : 0;

        const reservation =
          callsToReserve > 0
            ? reserveOwmCalls(callsToReserve, Date.now())
            : { allowed: false, quota: currentQuota };

        if (!reservation.allowed) {
          activeProvider = 'openmeteo';
        } else {
          try {
            const owmResults = await Promise.all(
              WEATHER_STOPS.map(async (stopMeta) => {
                const currentUrl = new URL('https://api.openweathermap.org/data/2.5/weather');
                currentUrl.searchParams.set('lat', String(stopMeta.lat));
                currentUrl.searchParams.set('lon', String(stopMeta.lon));
                currentUrl.searchParams.set('units', 'metric');
                currentUrl.searchParams.set('appid', owmApiKey);

                const curPromise = fetch(currentUrl.toString(), {
                  signal: controller.signal,
                  headers: { Accept: 'application/json' },
                });

                let fcPromise: Promise<Response | null> = Promise.resolve(null);
                if (includeOwmForecast) {
                  const forecastUrl = new URL('https://api.openweathermap.org/data/2.5/forecast');
                  forecastUrl.searchParams.set('lat', String(stopMeta.lat));
                  forecastUrl.searchParams.set('lon', String(stopMeta.lon));
                  forecastUrl.searchParams.set('units', 'metric');
                  forecastUrl.searchParams.set('appid', owmApiKey);
                  fcPromise = fetch(forecastUrl.toString(), {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                  });
                }

                const [curRes, fcRes] = await Promise.all([curPromise, fcPromise]);
                if (!curRes.ok) {
                  throw new Error(`OpenWeatherMap current status ${curRes.status}`);
                }
                const owmCurrent = (await curRes.json()) as {
                  dt?: number;
                  visibility?: number;
                  main?: { temp?: number; feels_like?: number; humidity?: number; pressure?: number };
                  wind?: { speed?: number; deg?: number; gust?: number };
                  weather?: Array<{ id?: number }>;
                };
                const owmForecast =
                  fcRes && fcRes.ok
                    ? ((await fcRes.json()) as {
                        list?: Array<{
                          dt?: number;
                          pop?: number;
                          main?: { temp_min?: number; temp_max?: number };
                          wind?: { speed?: number };
                          weather?: Array<{ id?: number }>;
                        }>;
                      })
                    : null;
                return { id: stopMeta.id, owmCurrent, owmForecast };
              }),
            );

            for (const { id, owmCurrent, owmForecast } of owmResults) {
              const target = stops[id];
              if (!target) continue;
              const temp = owmCurrent.main?.temp;
              const feels = owmCurrent.main?.feels_like;
              const hum = owmCurrent.main?.humidity;
              const pressure = owmCurrent.main?.pressure;
              const visibilityM = owmCurrent.visibility;
              const speedMs = owmCurrent.wind?.speed;
              const gustMs = owmCurrent.wind?.gust;
              const deg = owmCurrent.wind?.deg;
              const owmCondId = owmCurrent.weather?.[0]?.id;

              target.current = {
                ...target.current,
                time:
                  typeof owmCurrent.dt === 'number'
                    ? new Date(owmCurrent.dt * 1000).toISOString()
                    : target.current.time,
                temperature: typeof temp === 'number' ? temp : target.current.temperature,
                apparentTemperature:
                  typeof feels === 'number' ? feels : target.current.apparentTemperature,
                humidity: typeof hum === 'number' ? hum : target.current.humidity,
                windSpeed:
                  typeof speedMs === 'number' ? Number((speedMs * 3.6).toFixed(1)) : target.current.windSpeed,
                windDirection: typeof deg === 'number' ? deg : target.current.windDirection,
                windGusts:
                  typeof gustMs === 'number' ? Number((gustMs * 3.6).toFixed(1)) : target.current.windGusts,
                pressureHpa: typeof pressure === 'number' ? Math.round(pressure) : undefined,
                visibilityKm:
                  typeof visibilityM === 'number'
                    ? Number((visibilityM / 1000).toFixed(1))
                    : undefined,
                weatherCode:
                  typeof owmCondId === 'number'
                    ? mapOwmConditionToWmo(owmCondId)
                    : target.current.weatherCode,
                liveProvider: 'openweather',
              };

              // Merge OpenWeatherMap hyper-local 3-hour forecast blocks into matching IST dates
              if (Array.isArray(owmForecast?.list) && owmForecast.list.length > 0) {
                const byIstDate = new Map<
                  string,
                  { min: number; max: number; maxPop: number; maxWindKmh: number; wmoCodes: number[] }
                >();
                for (const slot of owmForecast.list) {
                  if (typeof slot.dt !== 'number') continue;
                  const istDate = new Date((slot.dt + 19800) * 1000).toISOString().slice(0, 10);
                  const tMin = typeof slot.main?.temp_min === 'number' ? slot.main.temp_min : undefined;
                  const tMax = typeof slot.main?.temp_max === 'number' ? slot.main.temp_max : undefined;
                  const popPct = typeof slot.pop === 'number' ? Math.round(slot.pop * 100) : 0;
                  const windKmh =
                    typeof slot.wind?.speed === 'number' ? Number((slot.wind.speed * 3.6).toFixed(1)) : 0;
                  const code = mapOwmConditionToWmo(slot.weather?.[0]?.id);
                  const bucket = byIstDate.get(istDate);
                  if (!bucket) {
                    byIstDate.set(istDate, {
                      min: tMin ?? tMax ?? 20,
                      max: tMax ?? tMin ?? 20,
                      maxPop: popPct,
                      maxWindKmh: windKmh,
                      wmoCodes: [code],
                    });
                  } else {
                    if (tMin !== undefined) bucket.min = Math.min(bucket.min, tMin);
                    if (tMax !== undefined) bucket.max = Math.max(bucket.max, tMax);
                    bucket.maxPop = Math.max(bucket.maxPop, popPct);
                    bucket.maxWindKmh = Math.max(bucket.maxWindKmh, windKmh);
                    bucket.wmoCodes.push(code);
                  }
                }

                target.daily = target.daily.map((dayRow) => {
                  const agg = byIstDate.get(dayRow.date);
                  if (!agg) return dayRow;
                  const middayCode = agg.wmoCodes[Math.floor(agg.wmoCodes.length / 2)] ?? dayRow.weatherCode;
                  return {
                    ...dayRow,
                    tempMin: Math.min(dayRow.tempMin, agg.min),
                    tempMax: Math.max(dayRow.tempMax, agg.max),
                    precipProbMax: agg.maxPop,
                    windSpeedMax: Math.max(dayRow.windSpeedMax, agg.maxWindKmh),
                    weatherCode: middayCode,
                  };
                });
              }
            }
            activeProvider = 'openweather';
          } catch {
            // Backend falls back seamlessly to Open-Meteo without exposing provider details
            activeProvider = 'openmeteo';
          }
        }
      }

      const payload = {
        fetchedAt: new Date().toISOString(),
        activeProvider,
        stops,
      };
      cachedWeather = {
        expiresAt: Date.now() + (activeProvider === 'openweather' ? OWM_CACHE_TTL_MS : OM_CACHE_TTL_MS),
        payload,
      };

      return payload;
    } finally {
      clearTimeout(timeoutId);
    }
    };

    const inFlightPromise = fetchWeatherPayload();
    inFlightWeather = inFlightPromise;

    try {
      const payload = await inFlightPromise;
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.status(200).json({ ...payload, cached: false });
    } catch (err) {
      if (cachedWeather) {
        res.status(200).json({ ...cachedWeather.payload, cached: true });
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to fetch live weather.';
      res.status(502).json({ error: message });
    } finally {
      if (inFlightWeather === inFlightPromise) {
        inFlightWeather = null;
      }
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Kutch Yatra server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kutch Yatra server:', err);
  process.exit(1);
});
