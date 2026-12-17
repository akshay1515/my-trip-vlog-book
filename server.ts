import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { ROOT_DIR, SERVER_PORT } from './server/config/constants.ts';
import { ensureDataDirs } from './server/infrastructure/memoriesRepository.ts';
import { createGalleryRouter } from './server/routes/galleryRoutes.ts';
import { createMediaRouter } from './server/routes/mediaRoutes.ts';
import { createTripSyncRouter } from './server/routes/tripSyncRoutes.ts';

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
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(SERVER_PORT, '0.0.0.0', () => {
    console.log(`Kutch Yatra server running on http://0.0.0.0:${SERVER_PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kutch Yatra server:', err);
  process.exit(1);
});
