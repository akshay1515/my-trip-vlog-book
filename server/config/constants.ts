import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..', '..');

export const CACHE_DIR = path.resolve(ROOT_DIR, '.cache');
export const CACHE_WAV_PATH = path.join(CACHE_DIR, 'toddler_kutch_story_v2_10scenes_hi.wav');

export const DATA_DIR = path.resolve(ROOT_DIR, '.data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
export const MEMORIES_JSON_PATH = path.resolve(DATA_DIR, 'trip_memories.json');
export const OWM_QUOTA_PATH = path.resolve(DATA_DIR, 'owm_daily_quota.json');

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const SERVER_PORT = Number(process.env.PORT) || 3000;

export const OWM_DAILY_CALL_LIMIT = 700;
export const OWM_CACHE_TTL_MS = 30 * 60 * 1000;
export const OM_CACHE_TTL_MS = 10 * 60 * 1000;

export const ALLOWED_MIME_MAP: Record<string, { ext: string; mediaType: 'photo' | 'video' }> = {
  'image/jpeg': { ext: 'jpg', mediaType: 'photo' },
  'image/png': { ext: 'png', mediaType: 'photo' },
  'image/webp': { ext: 'webp', mediaType: 'photo' },
  'image/gif': { ext: 'gif', mediaType: 'photo' },
  'video/mp4': { ext: 'mp4', mediaType: 'video' },
  'video/webm': { ext: 'webm', mediaType: 'video' },
  'video/quicktime': { ext: 'mov', mediaType: 'video' },
};

export const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

export const SAFE_FILENAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm|mov)$/;
export const UUID_RE = /^[0-9a-f-]{36}$/;
export const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
export const TIME_24_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const SAFE_STOP_KINDS = new Set([
  'departure',
  'break',
  'sightseeing',
  'temple',
  'cng',
  'stay',
  'arrival',
]);
export const SAFE_FUEL_TYPES = new Set(['cng_petrol', 'petrol', 'diesel', 'ev']);
export const SAFE_STAY_STATUSES = new Set(['confirmed', 'book', 'home']);
export const SAFE_REVIEW_CATEGORIES = new Set(['place', 'road', 'food', 'stay', 'family']);
export const SAFE_REVIEW_VERDICTS = new Set(['must_do', 'worth_it', 'skip']);
export const SAFE_CHECKLIST_CATEGORIES = new Set([
  'toddler',
  'car_cng',
  'elders',
  'clothes_temple',
]);
export const SAFE_WEATHER_TRIGGERS = new Set([
  'journey_start',
  'stop_crossed',
  'auto_interval',
  'manual',
  'journey_end',
]);
export const SAFE_ACTIVITY_MODES = new Set(['tea_break', 'halt', 'in_car']);
export const SAFE_EXPENSE_CATEGORIES = new Set([
  'cng',
  'petrol',
  'toll',
  'food',
  'stay',
  'tickets',
  'other',
]);
export const SAFE_EXPENSE_PAYERS = new Set(['me', 'wife', 'fil', 'mil', 'shared']);

export const WEATHER_STOPS = [
  { id: 'ahmedabad', lat: 23.0225, lon: 72.5714 },
  { id: 'bhuj', lat: 23.242, lon: 69.6669 },
  { id: 'mata-no-madh', lat: 23.5416, lon: 68.9478 },
  { id: 'koteshwar', lat: 23.6869, lon: 68.5269 },
  { id: 'mandvi', lat: 22.8328, lon: 69.3526 },
  { id: 'dhordo', lat: 23.8167, lon: 69.5167 },
  { id: 'dholavira', lat: 23.8866, lon: 70.2125 },
  { id: 'modhera', lat: 23.5835, lon: 72.133 },
] as const;
