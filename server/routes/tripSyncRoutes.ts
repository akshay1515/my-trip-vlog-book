import crypto from 'crypto';
import { Router } from 'express';
import { SAFE_STOP_KINDS, UUID_RE } from '../config/constants.ts';
import {
  applyTripConfigPatch,
  clampRounded,
  isSafeId,
  isValidDayNumber,
  sanitizeCheckedMap,
  sanitizeCustomChecklist,
  sanitizeDayNotes,
  sanitizeDriverMap,
  sanitizeExpenseInput,
  sanitizeReviewInput,
  sanitizeText,
} from '../domain/validators.ts';
import type {
  StoredCustomStop,
  StoredExpenseItem,
  StoredReviewItem,
  StoredTripConfig,
} from '../domain/types.ts';
import { readMemoriesStore, writeMemoriesStore } from '../infrastructure/memoriesRepository.ts';

export function createTripSyncRouter(): Router {
  const router = Router();

  router.get('/api/sync-version', (_req, res) => {
    const store = readMemoriesStore();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ syncRevision: store.syncRevision, updatedAt: store.updatedAt });
  });

  router.get('/api/memories', (_req, res) => {
    const store = readMemoriesStore();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(store);
  });

  router.post('/api/trip-progress/custom-stops', (req, res) => {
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
    const kind =
      typeof body.kind === 'string' && SAFE_STOP_KINDS.has(body.kind)
        ? (body.kind as StoredCustomStop['kind'])
        : 'sightseeing';
    const noteText = sanitizeText(body.note, 280);
    const mapsQuery = sanitizeText(body.mapsQuery, 160) || `${titleText}, Kutch, Gujarat`;
    const x = clampRounded(body.mapCoord?.x, 40, 800, 320);
    const y = clampRounded(body.mapCoord?.y, 40, 390, 240);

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
      kind,
      distanceFromPrevKm: 0,
      toddlerTip: {
        en: 'Keep water, light snacks & camera handy while exploring this family stop.',
        gu: 'આ સ્થળે ફરતી વખતે પાણી, હળવો નાસ્તો અને કેમેરા સાથે રાખો.',
      },
      mapsQuery,
      mapCoord: { x, y },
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

  router.delete('/api/trip-progress/custom-stops/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    if (!id.startsWith('custom-') || !isSafeId(id)) {
      res.status(400).json({ error: 'Only custom added stops can be removed.' });
      return;
    }

    const store = readMemoriesStore();
    store.customStops = store.customStops.filter((s) => s.id !== id);
    delete store.crossedStops[id];
    writeMemoriesStore(store);
    res.status(200).json({ ok: true, id });
  });

  router.put('/api/trip-progress/crossed/:stopId', (req, res) => {
    const stopId = sanitizeText(req.params.stopId, 80);
    if (!isSafeId(stopId)) {
      res.status(400).json({ error: 'Invalid stop identifier.' });
      return;
    }

    const isCrossed = (req.body as { crossed?: unknown }).crossed === true;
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

  router.put('/api/trip-config', (req, res) => {
    const body = req.body as Partial<StoredTripConfig>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid trip configuration payload.' });
      return;
    }

    const store = readMemoriesStore();
    const nextConfig = applyTripConfigPatch(store.tripConfig, body);
    store.tripConfig = nextConfig;
    writeMemoriesStore(store);
    res.status(200).json({ ...nextConfig, syncRevision: store.syncRevision, updatedAt: store.updatedAt });
  });

  router.put('/api/trip-sync/drivers', (req, res) => {
    const body = req.body as { driverByStop?: unknown };
    if (!body || !body.driverByStop || typeof body.driverByStop !== 'object') {
      res.status(400).json({ error: 'Invalid driver rotation payload.' });
      return;
    }
    const store = readMemoriesStore();
    store.driverByStop = sanitizeDriverMap(body.driverByStop as Record<string, unknown>);
    writeMemoriesStore(store);
    res.status(200).json({
      driverByStop: store.driverByStop,
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  router.put('/api/trip-sync/checklist', (req, res) => {
    const body = req.body as { checkedIds?: unknown; customItems?: unknown };
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid checklist payload.' });
      return;
    }
    const store = readMemoriesStore();
    if (body.checkedIds && typeof body.checkedIds === 'object') {
      store.checkedIds = sanitizeCheckedMap(body.checkedIds as Record<string, unknown>);
    }
    if (Array.isArray(body.customItems)) {
      store.customItems = sanitizeCustomChecklist(body.customItems);
    }
    writeMemoriesStore(store);
    res.status(200).json({
      checkedIds: store.checkedIds,
      customItems: store.customItems,
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  router.put('/api/trip-sync/notes', (req, res) => {
    const body = req.body as { dayNotes?: unknown };
    if (!body || !body.dayNotes || typeof body.dayNotes !== 'object') {
      res.status(400).json({ error: 'Invalid notes payload.' });
      return;
    }
    const store = readMemoriesStore();
    store.dayNotes = sanitizeDayNotes(body.dayNotes as Record<string, unknown>);
    writeMemoriesStore(store);
    res.status(200).json({
      dayNotes: store.dayNotes,
      syncRevision: store.syncRevision,
      updatedAt: store.updatedAt,
    });
  });

  router.post('/api/trip-reviews', (req, res) => {
    const sanitized = sanitizeReviewInput((req.body ?? {}) as Record<string, unknown>);
    if (!sanitized) {
      res.status(400).json({ error: 'Please provide both a title and review or tip details.' });
      return;
    }

    const item: StoredReviewItem = {
      id: crypto.randomUUID(),
      ...sanitized,
      createdAt: new Date().toISOString(),
    };

    const store = readMemoriesStore();
    store.reviews.unshift(item);
    writeMemoriesStore(store);
    res.status(201).json(item);
  });

  router.delete('/api/trip-reviews/:id', (req, res) => {
    const id = req.params.id;
    if (!UUID_RE.test(id)) {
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

  router.post('/api/trip-expenses', (req, res) => {
    const sanitized = sanitizeExpenseInput((req.body ?? {}) as Record<string, unknown>);
    if (!sanitized) {
      res.status(400).json({ error: 'Please provide an expense label and a valid INR amount.' });
      return;
    }

    const item: StoredExpenseItem = {
      id: crypto.randomUUID(),
      ...sanitized,
      createdAt: new Date().toISOString(),
    };

    const store = readMemoriesStore();
    store.expenses = [item, ...(store.expenses ?? [])].slice(0, 300);
    writeMemoriesStore(store);
    res.status(201).json(item);
  });

  router.delete('/api/trip-expenses/:id', (req, res) => {
    const id = req.params.id;
    if (!UUID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid expense identifier.' });
      return;
    }

    const store = readMemoriesStore();
    const current = store.expenses ?? [];
    const next = current.filter((e) => e.id !== id);
    if (next.length === current.length) {
      res.status(404).json({ error: 'Expense entry not found.' });
      return;
    }

    store.expenses = next;
    writeMemoriesStore(store);
    res.status(200).json({ ok: true, id });
  });

  return router;
}
