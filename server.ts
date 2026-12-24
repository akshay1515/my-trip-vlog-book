import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { ROOT_DIR, SERVER_PORT } from './server/config/constants.ts';
import { ensureDataDirs } from './server/infrastructure/memoriesRepository.ts';
import { createGalleryRouter } from './server/routes/galleryRoutes.ts';
import { createMediaRouter } from './server/routes/mediaRoutes.ts';
import { createTripSyncRouter } from './server/routes/tripSyncRoutes.ts';
import { createCompanionRouter } from './server/routes/companionRoutes.ts';
import { createAiPlannerRouter } from './server/routes/aiPlannerRoutes.ts';
import { createMapsRouter } from './server/routes/mapsRoutes.ts';

async function startServer(): Promise<void> {
  const app = express();
  try {
    ensureDataDirs();
  } catch (err) {
    console.warn('Could not pre-create local data directories (continuing startup):', err);
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(createMediaRouter());
  app.use(createGalleryRouter());
  app.use(createTripSyncRouter());
  app.use(createCompanionRouter());
  app.use(createAiPlannerRouter());
  app.use(createMapsRouter());

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    let viteMiddleware:
      | ((req: express.Request, res: express.Response, next: express.NextFunction) => void)
      | null = null;
    let viteInitError: unknown = null;

    const viteReady = (async () => {
      try {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
          server: {
            middlewareMode: true,
            allowedHosts: true,
            hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
          },
          appType: 'spa',
        });
        viteMiddleware = vite.middlewares as unknown as (
          req: express.Request,
          res: express.Response,
          next: express.NextFunction,
        ) => void;
      } catch (err) {
        viteInitError = err;
        console.error('Failed to initialize Vite dev middleware:', err);
      }
    })();

    app.use(async (req, res, next) => {
      if (!viteMiddleware) {
        await viteReady;
      }
      if (viteMiddleware) {
        viteMiddleware(req, res, next);
        return;
      }
      next(viteInitError ?? new Error('Vite dev middleware failed to initialize.'));
    });
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.on('error', (err) => {
    console.error('Kutch Yatra HTTP server error:', err);
    process.exit(1);
  });

  httpServer.listen(SERVER_PORT, '0.0.0.0', () => {
    console.log(`Kutch Yatra server running on http://0.0.0.0:${SERVER_PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kutch Yatra server:', err);
  process.exit(1);
});
