import { Router } from 'express';
import { getVoiceoverBuffer } from '../infrastructure/voiceoverGateway.ts';
import { getWeatherSnapshot } from '../infrastructure/weatherGateway.ts';

export function createMediaRouter(): Router {
  const router = Router();

  router.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  router.get('/api/story/voiceover', async (req, res) => {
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

  router.get('/api/weather', async (req, res) => {
    const forceRefresh = req.query.refresh === '1';
    try {
      const { payload, cached } = await getWeatherSnapshot(forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.status(200).json({ ...payload, cached });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live weather.';
      res.status(502).json({ error: message });
    }
  });

  return router;
}
