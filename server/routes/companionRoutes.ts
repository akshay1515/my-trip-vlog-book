import { Router } from 'express';
import { isValidDayNumber, sanitizeText } from '../domain/validators.ts';
import {
  askKutchCompanion,
  captionTripPhoto,
  generateDailyHighlight,
  type CompanionLang,
  type SupportedCaptionMime,
} from '../infrastructure/companionGateway.ts';

const ALLOWED_CAPTION_MIMES = new Set<SupportedCaptionMime>([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const BASE64_BODY_RE = /^[A-Za-z0-9+/]+={0,2}$/;

function parseLang(raw: unknown): CompanionLang {
  if (raw === 'gu' || raw === 'hi') return raw;
  return 'en';
}

function handleCompanionError(err: unknown, res: import('express').Response, fallbackMsg: string) {
  const typed = err as { status?: number; statusCode?: number; message?: string };
  const status =
    typeof typed.statusCode === 'number'
      ? typed.statusCode
      : typeof typed.status === 'number' && typed.status >= 400
        ? typed.status
        : 500;
  const message = err instanceof Error ? err.message : fallbackMsg;
  console.error('Companion route error:', message);
  res.status(status).json({ error: message });
}

export function createCompanionRouter(): Router {
  const router = Router();

  router.post('/api/companion/ask', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;

      const question = sanitizeText(body.question, 450);
      if (question.length < 3) {
        res.status(400).json({ error: 'Please enter a short question (at least 3 characters).' });
        return;
      }

      const lang = parseLang(body.lang);
      const dayNumber = isValidDayNumber(body.dayNumber) ? body.dayNumber : 1;
      const dayTitle = sanitizeText(body.dayTitle, 120) || `Day ${dayNumber}`;
      const stopTitle = sanitizeText(body.stopTitle, 120) || 'Travel Stop';
      const stopSubtitle = sanitizeText(body.stopSubtitle, 240);
      const cngStatus = sanitizeText(body.cngStatus, 32) || 'reliable';
      const activeDriver = body.activeDriver === 'fil' ? 'fil' : 'me';
      const vehicleName = sanitizeText(body.vehicleName, 80);
      const tripTitle = sanitizeText(body.tripTitle, 140);
      const destination = sanitizeText(body.destination, 120);
      const crewSummary = sanitizeText(body.crewSummary, 140);
      const isKutchTrip = typeof body.isKutchTrip === 'boolean' ? body.isKutchTrip : true;

      const guide = await askKutchCompanion({
        question,
        lang,
        dayNumber,
        dayTitle,
        stopTitle,
        stopSubtitle,
        cngStatus,
        activeDriver,
        vehicleName,
        tripTitle: tripTitle || undefined,
        destination: destination || undefined,
        crewSummary: crewSummary || undefined,
        isKutchTrip,
      });

      res.json(guide);
    } catch (err) {
      handleCompanionError(err, res, 'Unable to reach AI Travel Companion right now.');
    }
  });

  router.post('/api/companion/caption-photo', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;

      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      if (!ALLOWED_CAPTION_MIMES.has(rawMime as SupportedCaptionMime)) {
        res.status(400).json({ error: 'Unsupported photo mime type for AI captioning.' });
        return;
      }

      const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.replace(/\s+/g, '') : '';
      if (!rawBase64 || rawBase64.length < 64 || rawBase64.length > 1_200_000 || !BASE64_BODY_RE.test(rawBase64)) {
        res.status(400).json({ error: 'Photo payload must be a compressed image under 900 KB.' });
        return;
      }

      const lang = parseLang(body.lang);
      const dayNumber = isValidDayNumber(body.dayNumber) ? body.dayNumber : 1;
      const dayTitle = sanitizeText(body.dayTitle, 120) || `Day ${dayNumber}`;
      const stopTitle = sanitizeText(body.stopTitle, 120) || 'Travel Stop';
      const existingNote = sanitizeText(body.existingNote, 240);
      const tripTitle = sanitizeText(body.tripTitle, 140);
      const destination = sanitizeText(body.destination, 120);

      const result = await captionTripPhoto({
        imageBase64: rawBase64,
        mimeType: rawMime as SupportedCaptionMime,
        lang,
        dayNumber,
        dayTitle,
        stopTitle,
        existingNote,
        tripTitle: tripTitle || undefined,
        destination: destination || undefined,
      });

      res.json(result);
    } catch (err) {
      handleCompanionError(err, res, 'Unable to generate photo story caption right now.');
    }
  });

  router.post('/api/companion/daily-highlight', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;

      const lang = parseLang(body.lang);
      const dayNumber = isValidDayNumber(body.dayNumber) ? body.dayNumber : 1;
      const dayTitle = sanitizeText(body.dayTitle, 120) || `Day ${dayNumber}`;
      const dayNote = sanitizeText(body.dayNote, 500);
      const tripTitle = sanitizeText(body.tripTitle, 140);
      const destination = sanitizeText(body.destination, 120);

      const crossedStopTitles = Array.isArray(body.crossedStopTitles)
        ? body.crossedStopTitles
            .map((s) => sanitizeText(s, 100))
            .filter(Boolean)
            .slice(0, 25)
        : [];

      const photoCaptions = Array.isArray(body.photoCaptions)
        ? body.photoCaptions
            .map((c) => sanitizeText(c, 220))
            .filter(Boolean)
            .slice(0, 25)
        : [];

      const reviewSnippets = Array.isArray(body.reviewSnippets)
        ? body.reviewSnippets
            .map((r) => sanitizeText(r, 200))
            .filter(Boolean)
            .slice(0, 12)
        : [];

      const result = await generateDailyHighlight({
        lang,
        dayNumber,
        dayTitle,
        crossedStopTitles,
        dayNote,
        photoCaptions,
        reviewSnippets,
        tripTitle: tripTitle || undefined,
        destination: destination || undefined,
      });

      res.json(result);
    } catch (err) {
      handleCompanionError(err, res, 'Unable to generate daily highlight right now.');
    }
  });

  return router;
}
