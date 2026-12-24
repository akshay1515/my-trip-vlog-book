import { Router } from 'express';
import { sanitizeText } from '../domain/validators.ts';
import {
  AiPlannerServiceError,
  generateAiEssentials,
  generateAiTripPlan,
  type TravelerType,
  type TripPace,
} from '../infrastructure/aiPlannerGateway.ts';

function parsePace(raw: unknown): TripPace {
  if (raw === 'Relaxed' || raw === 'Balanced' || raw === 'Packed') return raw;
  return 'Balanced';
}

function parseTraveler(raw: unknown): TravelerType {
  if (raw === 'Solo' || raw === 'Couple' || raw === 'Family' || raw === 'Group') return raw;
  return 'Family';
}

function parseOptionalCoord(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  return undefined;
}

export function createAiPlannerRouter(): Router {
  const router = Router();

  router.post('/api/ai-planner/generate', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;

      const rawSource =
        body.source && typeof body.source === 'object'
          ? (body.source as Record<string, unknown>)
          : {};
      const rawDest =
        body.destination && typeof body.destination === 'object'
          ? (body.destination as Record<string, unknown>)
          : {};

      const customPrompt = sanitizeText(body.customPrompt, 1200) || undefined;
      const sourceLabel = sanitizeText(rawSource.label, 140) || (customPrompt ? 'As described in custom prompt' : 'Bhuj, Gujarat');
      const destinationLabel = sanitizeText(rawDest.label, 140) || (customPrompt ? 'As described in custom prompt' : 'White Rann, Dhordo');

      const durationRaw = typeof body.durationDays === 'number' ? body.durationDays : 4;
      const durationDays = Math.min(Math.max(Math.round(durationRaw), 1), 14);

      const interests = Array.isArray(body.interests)
        ? body.interests.map((x) => sanitizeText(x, 40)).filter(Boolean).slice(0, 8)
        : ['Heritage', 'Nature', 'Food'];

      const existingStopNames = Array.isArray(body.existingStopNames)
        ? body.existingStopNames.map((x) => sanitizeText(x, 90)).filter(Boolean).slice(0, 20)
        : undefined;

      const dayToRegenerate =
        typeof body.dayToRegenerate === 'number' &&
        Number.isFinite(body.dayToRegenerate) &&
        body.dayToRegenerate >= 1
          ? Math.round(body.dayToRegenerate)
          : undefined;

      const result = await generateAiTripPlan({
        source: {
          label: sourceLabel,
          lat: parseOptionalCoord(rawSource.lat),
          lng: parseOptionalCoord(rawSource.lng),
        },
        destination: {
          label: destinationLabel,
          lat: parseOptionalCoord(rawDest.lat),
          lng: parseOptionalCoord(rawDest.lng),
        },
        durationDays,
        pace: parsePace(body.pace),
        interests,
        travelerType: parseTraveler(body.travelerType),
        includeCosts: Boolean(body.includeCosts),
        customPrompt,
        dayToRegenerate,
        existingStopNames,
      });

      res.json(result);
    } catch (err) {
      if (err instanceof AiPlannerServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unable to generate itinerary.';
      res.status(500).json({ error: msg });
    }
  });

  router.post('/api/ai-planner/essentials', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const modeRaw = body.mode;
      const mode =
        modeRaw === 'packing' || modeRaw === 'food' || modeRaw === 'both' ? modeRaw : 'both';

      const region = sanitizeText(body.region, 140) || 'Rann of Kutch, Gujarat';
      const destination = sanitizeText(body.destination, 140) || region;
      const startDate = sanitizeText(body.startDate, 40) || '';
      const endDate = sanitizeText(body.endDate, 40) || '';
      const travelerCount =
        typeof body.travelerCount === 'number' && Number.isFinite(body.travelerCount)
          ? Math.max(1, Math.min(30, Math.round(body.travelerCount)))
          : 2;
      const stopTitles = Array.isArray(body.stopTitles)
        ? body.stopTitles.map((x) => sanitizeText(x, 80)).filter(Boolean).slice(0, 14)
        : [];

      const result = await generateAiEssentials({
        region,
        destination,
        startDate,
        endDate,
        travelerCount,
        stopTitles,
        mode,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiPlannerServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unable to generate trip essentials.';
      res.status(500).json({ error: msg });
    }
  });

  return router;
}
