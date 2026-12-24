import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { EMPTY_TRIP_CONFIG } from '../../application/tripStorageTypes';
import { TRIP_DAYS } from '../../data/tripData';
import { buildDefaultDriverMap } from '../../domain/itinerary/itineraryMerger';
import { auth, db, handleFirestoreError, OperationType, storage } from '../../firebase';
import { tripSyncGateway, type ServerMemoriesPayload } from '../api/tripSyncGateway';
import { KUTCH_DEFAULT_META } from '../../data/tripPresets';
import type {
  ChecklistItem,
  CrossedStopRecord,
  CustomTripStop,
  DriverId,
  GalleryMediaItem,
  TripConfig,
  TripDay,
  TripExpenseItem,
  TripMeta,
  TripPresetKind,
  TripReviewItem,
  TripStatus,
  UpcomingPostRsvp,
  UpcomingRsvpStatus,
  UpcomingTripPost,
} from '../../types/trip';

export const SHARED_FAMILY_TRIP_ID = 'kutch-yatra-2026';
export const BOOTSTRAP_ADMIN_EMAIL = 'akshayrathi203@gmail.com';

export interface TripWorkspaceMeta {
  tripId: string;
  title: string;
  destination: string;
  origin: string;
  startDate: string;
  endDate: string;
  tripStatus: TripStatus;
  preset: TripPresetKind;
  crewSummary: string;
  updatedAt: string;
  ownerUid: string;
  ownerEmail: string;
  memberEmails: string[];
  memberUids: string[];
  isSharedFamilyTrip: boolean;
}

export interface FirestoreTripSnapshot extends ServerMemoriesPayload {
  meta?: TripWorkspaceMeta;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        clean[key] = stripUndefinedDeep(val);
      }
    }
    return clean as T;
  }
  return value;
}

function sanitizeTripConfigForFirestore(config: TripConfig): TripConfig {
  const cleanDailyHighlights: Record<number, string> = {};
  if (config.dailyHighlights && typeof config.dailyHighlights === 'object') {
    for (const [k, v] of Object.entries(config.dailyHighlights)) {
      const dayNum = Number.parseInt(k, 10);
      if (Number.isInteger(dayNum) && dayNum >= 1 && dayNum <= 30 && typeof v === 'string' && v.trim()) {
        cleanDailyHighlights[dayNum] = v.trim().slice(0, 480);
      }
    }
  }

  const cleanPreflight: Record<string, boolean> = {};
  if (config.preflightChecks && typeof config.preflightChecks === 'object') {
    for (const [k, v] of Object.entries(config.preflightChecks)) {
      if (v === true && k.length > 0 && k.length <= 80 && Object.keys(cleanPreflight).length < 40) {
        cleanPreflight[k] = true;
      }
    }
  }

  const cleaned: TripConfig = {
    ...config,
    weatherLog: Array.isArray(config.weatherLog) ? config.weatherLog.slice(-80) : [],
    customBreaks: Array.isArray(config.customBreaks) ? config.customBreaks.slice(-30) : [],
    customActivities: Array.isArray(config.customActivities)
      ? config.customActivities.slice(0, 50)
      : [],
    tastedDishIds: Array.isArray(config.tastedDishIds)
      ? Array.from(new Set(config.tastedDishIds.filter((id) => typeof id === 'string'))).slice(0, 40)
      : [],
    dailyHighlights: cleanDailyHighlights,
    preflightChecks: cleanPreflight,
    ...(config.driverShift
      ? {
          driverShift: {
            ...config.driverShift,
            logs: Array.isArray(config.driverShift.logs)
              ? config.driverShift.logs.slice(-40)
              : [],
          },
        }
      : {}),
    ...(config.liveStatus
      ? {
          liveStatus: {
            mode: config.liveStatus.mode,
            ...(typeof config.liveStatus.dayNumber === 'number'
              ? { dayNumber: config.liveStatus.dayNumber }
              : {}),
            ...(config.liveStatus.stopId
              ? { stopId: config.liveStatus.stopId.slice(0, 96) }
              : {}),
            ...(config.liveStatus.stopTitle
              ? { stopTitle: config.liveStatus.stopTitle.trim().slice(0, 140) }
              : {}),
            ...(config.liveStatus.note
              ? { note: config.liveStatus.note.trim().slice(0, 200) }
              : {}),
            updatedAt: config.liveStatus.updatedAt.slice(0, 64),
            ...(config.liveStatus.updatedBy
              ? { updatedBy: config.liveStatus.updatedBy.trim().slice(0, 80) }
              : {}),
          },
        }
      : {}),
    ...(config.elderComfort
      ? {
          elderComfort: {
            ...(config.elderComfort.currentNudge
              ? {
                  currentNudge: {
                    id: config.elderComfort.currentNudge.id.slice(0, 80),
                    kind: config.elderComfort.currentNudge.kind,
                    senderRole: config.elderComfort.currentNudge.senderRole,
                    status: config.elderComfort.currentNudge.status,
                    createdAt: config.elderComfort.currentNudge.createdAt.slice(0, 64),
                    ...(config.elderComfort.currentNudge.senderLabel
                      ? {
                          senderLabel: config.elderComfort.currentNudge.senderLabel
                            .trim()
                            .slice(0, 60),
                        }
                      : {}),
                    ...(config.elderComfort.currentNudge.note
                      ? { note: config.elderComfort.currentNudge.note.trim().slice(0, 200) }
                      : {}),
                    ...(typeof config.elderComfort.currentNudge.dayNumber === 'number'
                      ? { dayNumber: config.elderComfort.currentNudge.dayNumber }
                      : {}),
                    ...(config.elderComfort.currentNudge.stopId
                      ? { stopId: config.elderComfort.currentNudge.stopId.slice(0, 96) }
                      : {}),
                    ...(config.elderComfort.currentNudge.stopTitle
                      ? {
                          stopTitle: config.elderComfort.currentNudge.stopTitle
                            .trim()
                            .slice(0, 140),
                        }
                      : {}),
                    ...(config.elderComfort.currentNudge.acknowledgedAt
                      ? {
                          acknowledgedAt: config.elderComfort.currentNudge.acknowledgedAt.slice(
                            0,
                            64,
                          ),
                        }
                      : {}),
                    ...(config.elderComfort.currentNudge.acknowledgedBy
                      ? {
                          acknowledgedBy: config.elderComfort.currentNudge.acknowledgedBy
                            .trim()
                            .slice(0, 60),
                        }
                      : {}),
                    ...(config.elderComfort.currentNudge.driverReply
                      ? {
                          driverReply: config.elderComfort.currentNudge.driverReply
                            .trim()
                            .slice(0, 200),
                        }
                      : {}),
                    ...(typeof config.elderComfort.currentNudge.etaMinutes === 'number'
                      ? { etaMinutes: config.elderComfort.currentNudge.etaMinutes }
                      : {}),
                    ...(config.elderComfort.currentNudge.resolvedAt
                      ? { resolvedAt: config.elderComfort.currentNudge.resolvedAt.slice(0, 64) }
                      : {}),
                  },
                }
              : {}),
            recentNudges: Array.isArray(config.elderComfort.recentNudges)
              ? config.elderComfort.recentNudges.slice(0, 12)
              : [],
          },
        }
      : {}),
    ...(config.paceSettings
      ? {
          paceSettings: {
            departureShiftByDay: normalizeStringKeys(config.paceSettings.departureShiftByDay) as unknown as Record<number, number>,
            sunsetAlertThresholdMin: Math.max(
              10,
              Math.min(90, Math.round(config.paceSettings.sunsetAlertThresholdMin || 35)),
            ),
          },
        }
      : {}),
    ...(config.cachedDayBriefs
      ? {
          cachedDayBriefs: normalizeStringKeys(config.cachedDayBriefs) as unknown as TripConfig['cachedDayBriefs'],
        }
      : {}),
  };

  return stripUndefinedDeep(cleaned);
}

export function compressImageToDataUrl(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const dimSteps = Array.from(new Set([maxDim, 960, 720, 540]));
        let dataUrl = '';

        for (const stepDim of dimSteps) {
          const ratio = Math.min(1, stepDim / Math.max(img.width || 1, img.height || 1));
          const width = Math.max(1, Math.round((img.width || 1) * ratio));
          const height = Math.max(1, Math.round((img.height || 1) * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context unavailable.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.8;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > 460_000 && quality > 0.35) {
            quality -= 0.12;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          if (dataUrl.length <= 460_000) {
            break;
          }
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function normalizeStringKeys<T>(record: Record<number, T> | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  if (!record) return out;
  for (const [k, v] of Object.entries(record)) {
    out[String(k)] = v;
  }
  return out;
}

function parseNumericDayNotes(raw: Record<string, unknown> | undefined): Record<number, string> {
  const out: Record<number, string> = {};
  if (!raw) return out;
  for (const [k, v] of Object.entries(raw)) {
    const num = Number.parseInt(k, 10);
    if (Number.isFinite(num) && typeof v === 'string') {
      out[num] = v;
    }
  }
  return out;
}

export async function upsertUserProfile(user: User, defaultTripId: string): Promise<void> {
  const exactEmail = user.email || '';
  const lowerEmail = exactEmail.toLowerCase();
  if (!exactEmail) return;
  const userRef = doc(db, 'users', user.uid);
  try {
    const existing = await getDoc(userRef);
    const existingRole = existing.exists() ? (existing.data().role as string | undefined) : undefined;
    const role =
      lowerEmail === BOOTSTRAP_ADMIN_EMAIL
        ? 'admin'
        : existingRole === 'admin'
          ? 'admin'
          : 'member';

    await setDoc(
      userRef,
      {
        uid: user.uid,
        email: exactEmail,
        displayName: user.displayName || exactEmail.split('@')[0],
        photoURL: user.photoURL || '',
        role,
        defaultTripId,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function extractWorkspaceMetaFromDoc(
  tripId: string,
  data: Record<string, unknown>,
): TripWorkspaceMeta {
  const isKutch = tripId === SHARED_FAMILY_TRIP_ID;
  const cfg = (data.tripConfig as Partial<TripConfig> | undefined) ?? undefined;
  const cfgMeta = cfg?.meta;
  const rawStatus = (data.tripStatus as TripStatus | undefined) ?? cfgMeta?.status;
  const inferredStatus: TripStatus =
    rawStatus === 'planning' || rawStatus === 'active' || rawStatus === 'completed'
      ? rawStatus
      : cfg?.journeyStatus?.isFinished
        ? 'completed'
        : cfg?.journeyStatus?.isStarted
          ? 'active'
          : isKutch
            ? 'completed'
            : 'planning';

  const rawPreset = (data.preset as TripPresetKind | undefined) ?? cfgMeta?.preset;
  const preset: TripPresetKind =
    rawPreset === 'kutch' ||
    rawPreset === 'blank' ||
    rawPreset === 'weekend' ||
    rawPreset === 'hills' ||
    rawPreset === 'coastal'
      ? rawPreset
      : isKutch
        ? 'kutch'
        : 'blank';

  return {
    tripId,
    title:
      typeof data.title === 'string' && data.title.trim()
        ? data.title
        : isKutch
          ? KUTCH_DEFAULT_META.title
          : 'My Road Trip',
    destination:
      typeof data.destination === 'string' && data.destination.trim()
        ? data.destination
        : cfgMeta?.destination || (isKutch ? KUTCH_DEFAULT_META.destination : 'Custom Destination'),
    origin:
      typeof data.origin === 'string' && data.origin.trim()
        ? data.origin
        : cfgMeta?.origin || (isKutch ? KUTCH_DEFAULT_META.origin : 'Home Base'),
    startDate:
      typeof data.startDate === 'string'
        ? data.startDate
        : cfgMeta?.startDate || (isKutch ? KUTCH_DEFAULT_META.startDate : ''),
    endDate:
      typeof data.endDate === 'string'
        ? data.endDate
        : cfgMeta?.endDate || (isKutch ? KUTCH_DEFAULT_META.endDate : ''),
    tripStatus: inferredStatus,
    preset,
    crewSummary:
      typeof data.crewSummary === 'string' && data.crewSummary.trim()
        ? data.crewSummary
        : cfgMeta?.crewSummary || (isKutch ? KUTCH_DEFAULT_META.crewSummary : 'Travel Crew'),
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
    ownerEmail: typeof data.ownerEmail === 'string' ? data.ownerEmail : '',
    memberEmails: Array.isArray(data.memberEmails) ? (data.memberEmails as string[]) : [],
    memberUids: Array.isArray(data.memberUids) ? (data.memberUids as string[]) : [],
    isSharedFamilyTrip: tripId === SHARED_FAMILY_TRIP_ID,
  };
}

export function workspaceMetaToTripMeta(meta: TripWorkspaceMeta): TripMeta {
  return {
    id: meta.tripId,
    title: meta.title,
    destination: meta.destination,
    origin: meta.origin,
    startDate: meta.startDate,
    endDate: meta.endDate,
    status: meta.tripStatus,
    preset: meta.preset,
    crewSummary: meta.crewSummary,
    updatedAt: meta.updatedAt,
  };
}

export async function resolveOrBootstrapTripWorkspace(
  user: User,
  seedLocalState?: {
    driverByStop?: Record<string, DriverId>;
    checkedIds?: Record<string, boolean>;
    customItems?: ChecklistItem[];
    dayNotes?: Record<number, string>;
    crossedStops?: Record<string, CrossedStopRecord>;
    tripConfig?: TripConfig;
    customStops?: CustomTripStop[];
    reviews?: TripReviewItem[];
    expenses?: TripExpenseItem[];
  },
): Promise<string> {
  const exactEmail = user.email || '';
  const email = exactEmail.toLowerCase();
  const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL;

  let targetTripId = `trip_${user.uid}`;

  // Prefer the user's saved defaultTripId if the workspace exists
  try {
    const userSnap = await getDoc(doc(db, 'users', user.uid));
    const savedDefault = userSnap.exists() ? (userSnap.data().defaultTripId as string | undefined) : undefined;
    if (savedDefault && /^[a-zA-Z0-9_-]{2,128}$/.test(savedDefault)) {
      const candidateSnap = await getDoc(doc(db, 'trips', savedDefault));
      if (candidateSnap.exists()) {
        await upsertUserProfile(user, savedDefault);
        return savedDefault;
      }
    }
  } catch {
    // Continue with standard resolution
  }

  if (isBootstrapAdmin) {
    targetTripId = SHARED_FAMILY_TRIP_ID;
  } else if (email) {
    try {
      const invitedQuery = query(
        collection(db, 'trips'),
        where('memberEmails', 'array-contains', email),
        limit(1),
      );
      const invitedSnap = await getDocs(invitedQuery);
      if (!invitedSnap.empty) {
        targetTripId = invitedSnap.docs[0].id;
      }
    } catch {
      targetTripId = `trip_${user.uid}`;
    }
  }

  const tripPath = `trips/${targetTripId}`;
  const tripRef = doc(db, 'trips', targetTripId);

  try {
    const snap = await getDoc(tripRef);
    if (!snap.exists()) {
      let serverSeed: ServerMemoriesPayload | null = null;
      try {
        serverSeed = await tripSyncGateway.fetchMemories();
      } catch {
        serverSeed = null;
      }

      const nowIso = new Date().toISOString();
      const baseDrivers = buildDefaultDriverMap(TRIP_DAYS);
      const mergedDrivers = {
        ...baseDrivers,
        ...(seedLocalState?.driverByStop ?? {}),
        ...(serverSeed?.driverByStop ?? {}),
      };

      const initialConfig = sanitizeTripConfigForFirestore({
        ...EMPTY_TRIP_CONFIG,
        ...(seedLocalState?.tripConfig ?? {}),
        ...(serverSeed?.tripConfig ?? {}),
      });

      const docData = {
        title: KUTCH_DEFAULT_META.title,
        destination: KUTCH_DEFAULT_META.destination,
        origin: KUTCH_DEFAULT_META.origin,
        startDate: KUTCH_DEFAULT_META.startDate,
        endDate: KUTCH_DEFAULT_META.endDate,
        tripStatus: 'completed' as TripStatus,
        preset: 'kutch' as TripPresetKind,
        crewSummary: KUTCH_DEFAULT_META.crewSummary,
        ownerUid: user.uid,
        ownerEmail: exactEmail || email,
        memberUids: [user.uid],
        memberEmails: Array.from(new Set([email, exactEmail].filter(Boolean))),
        driverByStop: mergedDrivers,
        checkedIds:
          serverSeed?.checkedIds && Object.keys(serverSeed.checkedIds).length > 0
            ? serverSeed.checkedIds
            : seedLocalState?.checkedIds ?? {},
        customItems:
          serverSeed?.customItems && serverSeed.customItems.length > 0
            ? serverSeed.customItems.slice(0, 100)
            : (seedLocalState?.customItems ?? []).slice(0, 100),
        dayNotes: normalizeStringKeys(
          serverSeed?.dayNotes && Object.keys(serverSeed.dayNotes).length > 0
            ? serverSeed.dayNotes
            : seedLocalState?.dayNotes ?? {},
        ),
        crossedStops:
          serverSeed?.crossedStops && Object.keys(serverSeed.crossedStops).length > 0
            ? serverSeed.crossedStops
            : seedLocalState?.crossedStops ?? {},
        tripConfig: initialConfig,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await setDoc(tripRef, stripUndefinedDeep(docData));

      const seedStops =
        Array.isArray(serverSeed?.customStops) && serverSeed.customStops.length > 0
          ? serverSeed.customStops
          : seedLocalState?.customStops ?? [];
      for (const stop of seedStops.slice(0, 40)) {
        await setDoc(
          doc(db, 'trips', targetTripId, 'customStops', stop.id),
          stripUndefinedDeep({
            ...stop,
            tripId: targetTripId,
            authorUid: user.uid,
          }),
        );
      }

      const seedReviews =
        Array.isArray(serverSeed?.reviews) && serverSeed.reviews.length > 0
          ? serverSeed.reviews
          : seedLocalState?.reviews ?? [];
      for (const review of seedReviews.slice(0, 50)) {
        await setDoc(
          doc(db, 'trips', targetTripId, 'reviews', review.id),
          stripUndefinedDeep({
            ...review,
            tripId: targetTripId,
            authorUid: user.uid,
          }),
        );
      }

      const seedExpenses =
        Array.isArray(serverSeed?.expenses) && serverSeed.expenses.length > 0
          ? serverSeed.expenses
          : seedLocalState?.expenses ?? [];
      for (const exp of seedExpenses.slice(0, 100)) {
        await setDoc(
          doc(db, 'trips', targetTripId, 'expenses', exp.id),
          stripUndefinedDeep({
            ...exp,
            tripId: targetTripId,
            authorUid: user.uid,
          }),
        );
      }
    } else if (seedLocalState) {
      // Rescue local offline edits into an existing cloud doc if cloud fields are still blank
      const cloudData = snap.data() as Record<string, unknown>;
      const patch: Record<string, unknown> = {};

      const cloudCrossed = (cloudData.crossedStops as Record<string, unknown>) ?? {};
      if (
        Object.keys(cloudCrossed).length === 0 &&
        seedLocalState.crossedStops &&
        Object.keys(seedLocalState.crossedStops).length > 0
      ) {
        patch.crossedStops = stripUndefinedDeep(seedLocalState.crossedStops);
      }

      const cloudNotes = (cloudData.dayNotes as Record<string, unknown>) ?? {};
      if (
        Object.keys(cloudNotes).length === 0 &&
        seedLocalState.dayNotes &&
        Object.keys(seedLocalState.dayNotes).length > 0
      ) {
        patch.dayNotes = stripUndefinedDeep(normalizeStringKeys(seedLocalState.dayNotes));
      }

      const cloudChecked = (cloudData.checkedIds as Record<string, unknown>) ?? {};
      if (
        Object.keys(cloudChecked).length === 0 &&
        seedLocalState.checkedIds &&
        Object.keys(seedLocalState.checkedIds).length > 0
      ) {
        patch.checkedIds = stripUndefinedDeep(seedLocalState.checkedIds);
      }

      const cloudCustomItems = Array.isArray(cloudData.customItems) ? cloudData.customItems : [];
      if (
        cloudCustomItems.length === 0 &&
        Array.isArray(seedLocalState.customItems) &&
        seedLocalState.customItems.length > 0
      ) {
        patch.customItems = stripUndefinedDeep(seedLocalState.customItems.slice(0, 100));
      }

      if (Object.keys(patch).length > 0) {
        patch.updatedAt = new Date().toISOString();
        await updateDoc(tripRef, patch);
      }

      if (Array.isArray(seedLocalState.customStops) && seedLocalState.customStops.length > 0) {
        const existingStops = await getDocs(query(collection(db, 'trips', targetTripId, 'customStops'), limit(1)));
        if (existingStops.empty) {
          for (const stop of seedLocalState.customStops.slice(0, 40)) {
            await setDoc(
              doc(db, 'trips', targetTripId, 'customStops', stop.id),
              stripUndefinedDeep({ ...stop, tripId: targetTripId, authorUid: user.uid }),
            );
          }
        }
      }

      if (Array.isArray(seedLocalState.reviews) && seedLocalState.reviews.length > 0) {
        const existingReviews = await getDocs(query(collection(db, 'trips', targetTripId, 'reviews'), limit(1)));
        if (existingReviews.empty) {
          for (const review of seedLocalState.reviews.slice(0, 50)) {
            await setDoc(
              doc(db, 'trips', targetTripId, 'reviews', review.id),
              stripUndefinedDeep({ ...review, tripId: targetTripId, authorUid: user.uid }),
            );
          }
        }
      }

      if (Array.isArray(seedLocalState.expenses) && seedLocalState.expenses.length > 0) {
        const existingExpenses = await getDocs(query(collection(db, 'trips', targetTripId, 'expenses'), limit(1)));
        if (existingExpenses.empty) {
          for (const exp of seedLocalState.expenses.slice(0, 100)) {
            await setDoc(
              doc(db, 'trips', targetTripId, 'expenses', exp.id),
              stripUndefinedDeep({ ...exp, tripId: targetTripId, authorUid: user.uid }),
            );
          }
        }
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, tripPath);
  }

  await upsertUserProfile(user, targetTripId);
  return targetTripId;
}

export function subscribeTripWorkspace(
  tripId: string,
  callbacks: {
    onData: (snapshot: FirestoreTripSnapshot, fromCache: boolean) => void;
    onError: (err: unknown) => void;
  },
): Unsubscribe {
  let latestDoc: Record<string, unknown> | null = null;
  let latestStops: CustomTripStop[] = [];
  let latestReviews: TripReviewItem[] = [];
  let latestGallery: GalleryMediaItem[] = [];
  let latestExpenses: TripExpenseItem[] = [];
  let latestFromCache = false;

  const emit = () => {
    if (!latestDoc) return;
    const payload: FirestoreTripSnapshot = {
      driverByStop: (latestDoc.driverByStop as Record<string, DriverId>) ?? {},
      checkedIds: (latestDoc.checkedIds as Record<string, boolean>) ?? {},
      customItems: Array.isArray(latestDoc.customItems)
        ? (latestDoc.customItems as ChecklistItem[])
        : [],
      dayNotes: parseNumericDayNotes(latestDoc.dayNotes as Record<string, unknown> | undefined),
      crossedStops: (latestDoc.crossedStops as Record<string, CrossedStopRecord>) ?? {},
      tripConfig: (latestDoc.tripConfig as Partial<TripConfig>) ?? EMPTY_TRIP_CONFIG,
      customStops: latestStops,
      reviews: latestReviews,
      gallery: latestGallery,
      expenses: latestExpenses,
      updatedAt: typeof latestDoc.updatedAt === 'string' ? latestDoc.updatedAt : undefined,
      meta: extractWorkspaceMetaFromDoc(tripId, latestDoc),
    };
    callbacks.onData(payload, latestFromCache);
  };

  const forwardSnapshotError = (err: unknown, path: string) => {
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch (formatted) {
      callbacks.onError(formatted);
    }
  };

  const unsubTrip = onSnapshot(
    doc(db, 'trips', tripId),
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.exists()) return;
      latestDoc = snap.data() as Record<string, unknown>;
      latestFromCache = snap.metadata.fromCache;
      emit();
    },
    (err) => forwardSnapshotError(err, `trips/${tripId}`),
  );

  const unsubStops = onSnapshot(
    query(collection(db, 'trips', tripId, 'customStops'), orderBy('addedAt', 'asc'), limit(100)),
    (snap) => {
      latestStops = snap.docs.map((d) => d.data() as CustomTripStop);
      emit();
    },
    (err) => forwardSnapshotError(err, `trips/${tripId}/customStops`),
  );

  const unsubReviews = onSnapshot(
    query(collection(db, 'trips', tripId, 'reviews'), orderBy('createdAt', 'desc'), limit(150)),
    (snap) => {
      latestReviews = snap.docs.map((d) => d.data() as TripReviewItem);
      emit();
    },
    (err) => forwardSnapshotError(err, `trips/${tripId}/reviews`),
  );

  const unsubGallery = onSnapshot(
    query(collection(db, 'trips', tripId, 'gallery'), orderBy('createdAt', 'desc'), limit(200)),
    (snap) => {
      latestGallery = snap.docs.map((d) => d.data() as GalleryMediaItem);
      emit();
    },
    (err) => forwardSnapshotError(err, `trips/${tripId}/gallery`),
  );

  const unsubExpenses = onSnapshot(
    query(collection(db, 'trips', tripId, 'expenses'), orderBy('createdAt', 'desc'), limit(250)),
    (snap) => {
      latestExpenses = snap.docs.map((d) => d.data() as TripExpenseItem);
      emit();
    },
    (err) => forwardSnapshotError(err, `trips/${tripId}/expenses`),
  );

  return () => {
    unsubTrip();
    unsubStops();
    unsubReviews();
    unsubGallery();
    unsubExpenses();
  };
}

export const tripFirestoreRepo = {
  async saveDrivers(tripId: string, driverByStop: Record<string, DriverId>) {
    const path = `trips/${tripId}`;
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        driverByStop: stripUndefinedDeep(driverByStop),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async saveChecklist(
    tripId: string,
    checkedIds: Record<string, boolean>,
    customItems: ChecklistItem[],
  ) {
    const path = `trips/${tripId}`;
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        checkedIds: stripUndefinedDeep(checkedIds),
        customItems: stripUndefinedDeep(customItems.slice(0, 100)),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async saveDayNotes(tripId: string, dayNotes: Record<number, string>) {
    const path = `trips/${tripId}`;
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        dayNotes: stripUndefinedDeep(normalizeStringKeys(dayNotes)),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async saveTripConfig(tripId: string, config: TripConfig) {
    const path = `trips/${tripId}`;
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        tripConfig: sanitizeTripConfigForFirestore(config),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async saveCrossedStops(tripId: string, crossedStops: Record<string, CrossedStopRecord>) {
    const path = `trips/${tripId}`;
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        crossedStops: stripUndefinedDeep(crossedStops),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async updateMemberEmails(tripId: string, memberEmails: string[]) {
    const path = `trips/${tripId}`;
    const cleaned = Array.from(
      new Set(memberEmails.map((e) => e.trim().toLowerCase()).filter(Boolean)),
    ).slice(0, 25);
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        memberEmails: cleaned,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async createCustomStop(
    tripId: string,
    stop: CustomTripStop,
    crossedRecord: CrossedStopRecord | null,
    nextCrossedMap?: Record<string, CrossedStopRecord>,
  ) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to save stops.');
    const path = `trips/${tripId}/customStops/${stop.id}`;
    try {
      await setDoc(
        doc(db, 'trips', tripId, 'customStops', stop.id),
        stripUndefinedDeep({
          ...stop,
          tripId,
          authorUid: uid,
        }),
      );
      if (crossedRecord && nextCrossedMap) {
        await updateDoc(doc(db, 'trips', tripId), {
          crossedStops: stripUndefinedDeep(nextCrossedMap),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async deleteCustomStop(
    tripId: string,
    stopId: string,
    nextCrossedMap?: Record<string, CrossedStopRecord>,
  ) {
    const path = `trips/${tripId}/customStops/${stopId}`;
    try {
      await deleteDoc(doc(db, 'trips', tripId, 'customStops', stopId));
      if (nextCrossedMap) {
        await updateDoc(doc(db, 'trips', tripId), {
          crossedStops: stripUndefinedDeep(nextCrossedMap),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async createReview(tripId: string, review: TripReviewItem) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to publish review.');
    const path = `trips/${tripId}/reviews/${review.id}`;
    try {
      await setDoc(
        doc(db, 'trips', tripId, 'reviews', review.id),
        stripUndefinedDeep({
          ...review,
          tripId,
          authorUid: uid,
        }),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async deleteReview(tripId: string, reviewId: string) {
    const path = `trips/${tripId}/reviews/${reviewId}`;
    try {
      await deleteDoc(doc(db, 'trips', tripId, 'reviews', reviewId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async createExpense(tripId: string, expense: TripExpenseItem) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to save expense to cloud.');
    const path = `trips/${tripId}/expenses/${expense.id}`;
    const docData: Record<string, unknown> = {
      id: expense.id,
      tripId,
      authorUid: uid,
      category: expense.category,
      amount: Math.max(0.01, Math.min(500000, Math.round(expense.amount * 100) / 100)),
      title: expense.title.trim().slice(0, 140),
      dayNumber: Math.max(1, Math.min(30, Math.round(expense.dayNumber))),
      paidBy: expense.paidBy,
      createdAt: expense.createdAt.slice(0, 64),
    };
    if (expense.stopLabel && expense.stopLabel.trim()) {
      docData.stopLabel = expense.stopLabel.trim().slice(0, 140);
    }
    if (typeof expense.cngKg === 'number' && Number.isFinite(expense.cngKg)) {
      docData.cngKg = Math.max(0, Math.min(60, Math.round(expense.cngKg * 100) / 100));
    }
    if (typeof expense.odometerKm === 'number' && Number.isFinite(expense.odometerKm)) {
      docData.odometerKm = Math.max(0, Math.min(999999, Math.round(expense.odometerKm)));
    }
    try {
      await setDoc(doc(db, 'trips', tripId, 'expenses', expense.id), docData);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async deleteExpense(tripId: string, expenseId: string) {
    const path = `trips/${tripId}/expenses/${expenseId}`;
    try {
      await deleteDoc(doc(db, 'trips', tripId, 'expenses', expenseId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async uploadGalleryMedia(
    tripId: string,
    file: File,
    mimeType: string,
    meta: { dayNumber: number; stopId: string; caption: string },
  ): Promise<GalleryMediaItem & { storagePath?: string }> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to upload media to cloud.');

    const id = crypto.randomUUID();
    const isVideo = mimeType.startsWith('video/');
    const safeFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || `${id}.${isVideo ? 'mp4' : 'jpg'}`;
    const storagePath = `trips/${tripId}/gallery/${id}_${safeFilename}`;

    let finalUrl = '';
    let resolvedStoragePath: string | undefined;

    // 1. Try Firebase Storage first
    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: mimeType || undefined });
      finalUrl = await getDownloadURL(storageRef);
      resolvedStoragePath = storagePath;
    } catch {
      // 2. Fallback: for photos generate compressed cloud-synced data URL (<480 KB); for videos use server upload
      if (!isVideo) {
        finalUrl = await compressImageToDataUrl(file);
      } else {
        const uploaded = await tripSyncGateway.uploadGalleryMedia(file, mimeType, meta);
        finalUrl = uploaded.url;
      }
    }

    const item: GalleryMediaItem & { storagePath?: string; tripId: string; authorUid: string } = {
      id,
      tripId,
      authorUid: uid,
      filename: safeFilename,
      url: finalUrl,
      ...(resolvedStoragePath ? { storagePath: resolvedStoragePath } : {}),
      mediaType: isVideo ? 'video' : 'photo',
      mimeType: mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
      sizeBytes: file.size,
      dayNumber: meta.dayNumber,
      stopId: meta.stopId,
      caption: meta.caption.trim().slice(0, 280),
      createdAt: new Date().toISOString(),
    };

    const docPath = `trips/${tripId}/gallery/${id}`;
    try {
      await setDoc(doc(db, 'trips', tripId, 'gallery', id), item);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }

    return item;
  },

  async updateGalleryMedia(
    tripId: string,
    itemId: string,
    updates: { caption?: string; dayNumber?: number; stopId?: string },
  ) {
    const path = `trips/${tripId}/gallery/${itemId}`;
    try {
      await updateDoc(doc(db, 'trips', tripId, 'gallery', itemId), {
        ...(updates.caption !== undefined ? { caption: updates.caption.trim().slice(0, 280) } : {}),
        ...(updates.dayNumber !== undefined ? { dayNumber: updates.dayNumber } : {}),
        ...(updates.stopId !== undefined ? { stopId: updates.stopId } : {}),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteGalleryMedia(tripId: string, item: GalleryMediaItem & { storagePath?: string }) {
    const path = `trips/${tripId}/gallery/${item.id}`;
    try {
      await deleteDoc(doc(db, 'trips', tripId, 'gallery', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }

    if (item.storagePath) {
      await deleteObject(ref(storage, item.storagePath)).catch(() => {});
    } else if (item.url.startsWith('/api/gallery/media/')) {
      await tripSyncGateway.deleteGalleryMedia(item.id).catch(() => {});
    }
  },

  subscribeUserTrips(
    user: User,
    callbacks: {
      onData: (trips: TripWorkspaceMeta[]) => void;
      onError?: (err: unknown) => void;
    },
  ): Unsubscribe {
    const email = (user.email || '').toLowerCase();
    if (!email) {
      callbacks.onData([]);
      return () => {};
    }
    const q = query(collection(db, 'trips'), where('memberEmails', 'array-contains', email), limit(30));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => extractWorkspaceMetaFromDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        callbacks.onData(list);
      },
      (err) => {
        callbacks.onError?.(err);
      },
    );
  },

  async createTripWorkspace(
    user: User,
    input: {
      id: string;
      title: string;
      destination: string;
      origin: string;
      startDate: string;
      endDate: string;
      status: TripStatus;
      preset: TripPresetKind;
      crewSummary: string;
      customBaseDays: TripDay[];
    },
  ): Promise<string> {
    const exactEmail = user.email || '';
    const email = exactEmail.toLowerCase();
    const tripId = input.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
    const nowIso = new Date().toISOString();
    const driverByStop = buildDefaultDriverMap(input.customBaseDays);
    const tripConfig = sanitizeTripConfigForFirestore({
      ...EMPTY_TRIP_CONFIG,
      meta: {
        id: tripId,
        title: input.title.trim().slice(0, 160),
        destination: input.destination.trim().slice(0, 140),
        origin: input.origin.trim().slice(0, 140),
        startDate: input.startDate.slice(0, 40),
        endDate: input.endDate.slice(0, 40),
        status: input.status,
        preset: input.preset,
        crewSummary: input.crewSummary.trim().slice(0, 140),
        updatedAt: nowIso,
      },
      customBaseDays: input.customBaseDays,
      journeyStatus: {
        isStarted: input.status === 'active' || input.status === 'completed',
        startedAt: input.status !== 'planning' ? nowIso : undefined,
        isFinished: input.status === 'completed',
        finishedAt: input.status === 'completed' ? nowIso : undefined,
      },
    });

    const docData = {
      title: input.title.trim().slice(0, 160),
      destination: input.destination.trim().slice(0, 140),
      origin: input.origin.trim().slice(0, 140),
      startDate: input.startDate.slice(0, 40),
      endDate: input.endDate.slice(0, 40),
      tripStatus: input.status,
      preset: input.preset,
      crewSummary: input.crewSummary.trim().slice(0, 140),
      ownerUid: user.uid,
      ownerEmail: exactEmail || email,
      memberUids: [user.uid],
      memberEmails: Array.from(new Set([email, exactEmail].filter(Boolean))),
      driverByStop,
      checkedIds: {},
      customItems: [],
      dayNotes: {},
      crossedStops: {},
      tripConfig,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const path = `trips/${tripId}`;
    try {
      await setDoc(doc(db, 'trips', tripId), stripUndefinedDeep(docData));
      await upsertUserProfile(user, tripId);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    return tripId;
  },

  async updateTripMetaFields(
    tripId: string,
    updates: Partial<{
      title: string;
      destination: string;
      origin: string;
      startDate: string;
      endDate: string;
      tripStatus: TripStatus;
      crewSummary: string;
    }>,
  ) {
    const path = `trips/${tripId}`;
    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (updates.title !== undefined) patch.title = updates.title.trim().slice(0, 160);
    if (updates.destination !== undefined) patch.destination = updates.destination.trim().slice(0, 140);
    if (updates.origin !== undefined) patch.origin = updates.origin.trim().slice(0, 140);
    if (updates.startDate !== undefined) patch.startDate = updates.startDate.slice(0, 40);
    if (updates.endDate !== undefined) patch.endDate = updates.endDate.slice(0, 40);
    if (updates.tripStatus !== undefined) patch.tripStatus = updates.tripStatus;
    if (updates.crewSummary !== undefined) patch.crewSummary = updates.crewSummary.trim().slice(0, 140);

    try {
      await updateDoc(doc(db, 'trips', tripId), patch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteTripWorkspace(tripId: string) {
    const path = `trips/${tripId}`;
    try {
      await deleteDoc(doc(db, 'trips', tripId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  subscribeUpcomingPosts(
    userUid: string,
    callbacks: {
      onData: (posts: UpcomingTripPost[]) => void;
      onError?: (err: unknown) => void;
    },
  ): Unsubscribe {
    let communityPosts: UpcomingTripPost[] = [];
    let myPosts: UpcomingTripPost[] = [];

    const emit = () => {
      const merged = new Map<string, UpcomingTripPost>();
      for (const p of communityPosts) merged.set(p.id, p);
      for (const p of myPosts) merged.set(p.id, p);
      const sorted = Array.from(merged.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
      callbacks.onData(sorted);
    };

    const unsubCommunity = onSnapshot(
      query(collection(db, 'upcomingPosts'), where('visibility', '==', 'community'), limit(60)),
      (snap) => {
        communityPosts = snap.docs.map((d) => d.data() as UpcomingTripPost);
        emit();
      },
      (err) => callbacks.onError?.(err),
    );

    const unsubMine = onSnapshot(
      query(collection(db, 'upcomingPosts'), where('authorUid', '==', userUid), limit(30)),
      (snap) => {
        myPosts = snap.docs.map((d) => d.data() as UpcomingTripPost);
        emit();
      },
      (err) => callbacks.onError?.(err),
    );

    return () => {
      unsubCommunity();
      unsubMine();
    };
  },

  async createUpcomingPost(post: UpcomingTripPost) {
    const path = `upcomingPosts/${post.id}`;
    try {
      await setDoc(doc(db, 'upcomingPosts', post.id), stripUndefinedDeep(post));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async updateUpcomingPost(postId: string, updates: Partial<UpcomingTripPost>) {
    const path = `upcomingPosts/${postId}`;
    try {
      await updateDoc(
        doc(db, 'upcomingPosts', postId),
        stripUndefinedDeep({
          ...updates,
          updatedAt: new Date().toISOString(),
        }),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteUpcomingPost(postId: string) {
    const path = `upcomingPosts/${postId}`;
    try {
      await deleteDoc(doc(db, 'upcomingPosts', postId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async setUpcomingPostRsvp(
    postId: string,
    rsvp: UpcomingPostRsvp,
    nextCounts: { goingCount: number; interestedCount: number },
  ) {
    const rsvpPath = `upcomingPosts/${postId}/rsvps/${rsvp.uid}`;
    try {
      await setDoc(doc(db, 'upcomingPosts', postId, 'rsvps', rsvp.uid), stripUndefinedDeep(rsvp));
      await updateDoc(doc(db, 'upcomingPosts', postId), {
        rsvpGoingCount: Math.max(0, Math.min(500, Math.round(nextCounts.goingCount))),
        rsvpInterestedCount: Math.max(0, Math.min(500, Math.round(nextCounts.interestedCount))),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, rsvpPath);
    }
  },

  async fetchUpcomingPostRsvps(postId: string): Promise<UpcomingPostRsvp[]> {
    const path = `upcomingPosts/${postId}/rsvps`;
    try {
      const snap = await getDocs(query(collection(db, 'upcomingPosts', postId, 'rsvps'), limit(60)));
      return snap.docs.map((d) => d.data() as UpcomingPostRsvp);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async getMyRsvpForPost(postId: string, uid: string): Promise<UpcomingPostRsvp | null> {
    const path = `upcomingPosts/${postId}/rsvps/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'upcomingPosts', postId, 'rsvps', uid));
      return snap.exists() ? (snap.data() as UpcomingPostRsvp) : null;
    } catch {
      return null;
    }
  },
};

export type { UpcomingRsvpStatus };
