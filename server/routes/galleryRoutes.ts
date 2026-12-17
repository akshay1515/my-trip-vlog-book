import crypto from 'crypto';
import express, { Router } from 'express';
import fs from 'fs';
import path from 'path';
import {
  ALLOWED_MIME_MAP,
  EXT_TO_MIME,
  MAX_UPLOAD_BYTES,
  SAFE_FILENAME_RE,
  UPLOADS_DIR,
  UUID_RE,
} from '../config/constants.ts';
import {
  isSafeId,
  isValidDayNumber,
  sanitizeText,
  verifyMediaMagicBytes,
} from '../domain/validators.ts';
import type { StoredGalleryItem } from '../domain/types.ts';
import {
  ensureDataDirs,
  readMemoriesStore,
  writeMemoriesStore,
} from '../infrastructure/memoriesRepository.ts';

export function createGalleryRouter(): Router {
  const router = Router();

  router.post(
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
          meta = JSON.parse(decodeURIComponent(metaHeader)) as typeof meta;
        } catch {
          res.status(400).json({ error: 'Invalid upload metadata.' });
          return;
        }

        if (!isValidDayNumber(meta.dayNumber)) {
          res.status(400).json({ error: 'Valid day number (1-6) is required.' });
          return;
        }

        const stopId = sanitizeText(meta.stopId, 80);
        if (!isSafeId(stopId)) {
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

  router.get('/api/gallery/media/:filename', (req, res) => {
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

    const totalSize = fs.statSync(filePath).size;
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

  router.patch('/api/gallery/items/:id', (req, res) => {
    const id = req.params.id;
    if (!UUID_RE.test(id)) {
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
      if (!isSafeId(stopId)) {
        res.status(400).json({ error: 'Invalid place selection.' });
        return;
      }
      target.stopId = stopId;
    }

    writeMemoriesStore(store);
    res.status(200).json(target);
  });

  router.delete('/api/gallery/items/:id', (req, res) => {
    const id = req.params.id;
    if (!UUID_RE.test(id)) {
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
          // Ignore file unlink failure after metadata removal
        }
      }
    }

    res.status(200).json({ ok: true, id });
  });

  return router;
}
