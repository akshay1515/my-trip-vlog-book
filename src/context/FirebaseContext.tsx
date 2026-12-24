import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser, testFirestoreConnection } from '../firebase';
import {
  resolveOrBootstrapTripWorkspace,
  SHARED_FAMILY_TRIP_ID,
  tripFirestoreRepo,
  upsertUserProfile,
  workspaceMetaToTripMeta,
  type TripWorkspaceMeta,
} from '../infrastructure/firebase/tripFirestoreRepository';
import {
  readLocalJson,
  readLocalString,
  writeLocalJson,
  writeLocalString,
} from '../infrastructure/storage/localJsonStorage';
import {
  EMPTY_TRIP_CONFIG,
  getTripStorageKeys,
  TRAVEL_ACTIVE_TRIP_ID_KEY,
  TRAVEL_TRIPS_REGISTRY_KEY,
  TRIP_STORAGE_KEYS,
  UPCOMING_POSTS_LOCAL_KEY,
  UPCOMING_RSVPS_LOCAL_KEY,
} from '../application/tripStorageTypes';
import {
  computeEndDateFromStart,
  createStarterTripDays,
  KUTCH_DEFAULT_META,
  KUTCH_TRIP_ID,
} from '../data/tripPresets';
import { TRIP_DAYS } from '../data/tripData';
import { buildDefaultDriverMap } from '../domain/itinerary/itineraryMerger';
import type {
  ChecklistItem,
  CrossedStopRecord,
  CustomTripStop,
  DriverId,
  TripConfig,
  TripDay,
  TripExpenseItem,
  TripMeta,
  TripPresetKind,
  TripReviewItem,
  TripStatus,
  UpcomingPostRsvp,
  UpcomingPostVisibility,
  UpcomingRsvpStatus,
  UpcomingTripPost,
} from '../types/trip';

export interface CreateTripInput {
  title: string;
  destination: string;
  origin: string;
  startDate: string;
  endDate?: string;
  dayCount: number;
  status: TripStatus;
  preset: TripPresetKind;
  crewSummary: string;
  vehicleSummary?: string;
  customBaseDays?: TripDay[];
}

export interface CreateUpcomingPostInput {
  title: string;
  destination: string;
  origin?: string;
  startDate?: string;
  endDate?: string;
  durationDays: number;
  estimatedBudget?: string;
  summary: string;
  highlights: string[];
  openToJoin: boolean;
  visibility: UpcomingPostVisibility;
  linkedTripId?: string;
}

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  activeTripId: string | null;
  selectedTripId: string;
  workspaceMeta: TripWorkspaceMeta | null;
  setWorkspaceMeta: (meta: TripWorkspaceMeta | null) => void;
  availableTrips: TripMeta[];
  activeTripMeta: TripMeta;
  isKutchTrip: boolean;
  switchTrip: (tripId: string) => Promise<void>;
  createTripWorkspace: (input: CreateTripInput) => Promise<string>;
  updateTripMeta: (tripId: string, updates: Partial<TripMeta>) => Promise<void>;
  deleteTripWorkspace: (tripId: string) => Promise<void>;
  upcomingPosts: UpcomingTripPost[];
  myUpcomingRsvps: Record<string, UpcomingPostRsvp>;
  createUpcomingPost: (input: CreateUpcomingPostInput) => Promise<UpcomingTripPost>;
  updateUpcomingPost: (postId: string, updates: Partial<UpcomingTripPost>) => Promise<void>;
  deleteUpcomingPost: (postId: string) => Promise<void>;
  rsvpToUpcomingPost: (postId: string, status: UpcomingRsvpStatus, note?: string) => Promise<void>;
  authError: string | null;
  signingIn: boolean;
  handleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
}

function loadLocalTripsRegistry(): TripMeta[] {
  const stored = readLocalJson<TripMeta[]>(TRAVEL_TRIPS_REGISTRY_KEY, []);
  if (!Array.isArray(stored) || stored.length === 0) {
    return [KUTCH_DEFAULT_META];
  }
  const hasKutch = stored.some((t) => t.id === KUTCH_TRIP_ID);
  return hasKutch ? stored : [KUTCH_DEFAULT_META, ...stored];
}

function loadLocalActiveTripId(): string {
  return readLocalString(TRAVEL_ACTIVE_TRIP_ID_KEY) || KUTCH_TRIP_ID;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  authReady: false,
  user: null,
  activeTripId: null,
  selectedTripId: KUTCH_TRIP_ID,
  workspaceMeta: null,
  setWorkspaceMeta: () => {},
  availableTrips: [KUTCH_DEFAULT_META],
  activeTripMeta: KUTCH_DEFAULT_META,
  isKutchTrip: true,
  switchTrip: async () => {},
  createTripWorkspace: async () => KUTCH_TRIP_ID,
  updateTripMeta: async () => {},
  deleteTripWorkspace: async () => {},
  upcomingPosts: [],
  myUpcomingRsvps: {},
  createUpcomingPost: async () => ({
    id: 'post',
    authorUid: 'local',
    authorName: 'Traveler',
    title: '',
    destination: '',
    durationDays: 1,
    summary: '',
    highlights: [],
    openToJoin: true,
    visibility: 'community',
    createdAt: '',
    updatedAt: '',
  }),
  updateUpcomingPost: async () => {},
  deleteUpcomingPost: async () => {},
  rsvpToUpcomingPost: async () => {},
  authError: null,
  signingIn: false,
  handleSignIn: async () => {},
  handleSignOut: async () => {},
});

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [workspaceMeta, setWorkspaceMeta] = useState<TripWorkspaceMeta | null>(null);
  const [cloudTrips, setCloudTrips] = useState<TripWorkspaceMeta[]>([]);
  const [localTrips, setLocalTrips] = useState<TripMeta[]>(() => loadLocalTripsRegistry());
  const [localSelectedTripId, setLocalSelectedTripId] = useState<string>(() =>
    loadLocalActiveTripId(),
  );
  const [cloudUpcomingPosts, setCloudUpcomingPosts] = useState<UpcomingTripPost[]>([]);
  const [localUpcomingPosts, setLocalUpcomingPosts] = useState<UpcomingTripPost[]>(() =>
    readLocalJson<UpcomingTripPost[]>(UPCOMING_POSTS_LOCAL_KEY, []),
  );
  const [myUpcomingRsvps, setMyUpcomingRsvps] = useState<Record<string, UpcomingPostRsvp>>(() =>
    readLocalJson<Record<string, UpcomingPostRsvp>>(UPCOMING_RSVPS_LOCAL_KEY, {}),
  );

  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    writeLocalJson(TRAVEL_TRIPS_REGISTRY_KEY, localTrips);
  }, [localTrips]);

  useEffect(() => {
    writeLocalString(TRAVEL_ACTIVE_TRIP_ID_KEY, localSelectedTripId);
  }, [localSelectedTripId]);

  useEffect(() => {
    writeLocalJson(UPCOMING_POSTS_LOCAL_KEY, localUpcomingPosts);
  }, [localUpcomingPosts]);

  useEffect(() => {
    writeLocalJson(UPCOMING_RSVPS_LOCAL_KEY, myUpcomingRsvps);
  }, [myUpcomingRsvps]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setActiveTripId(null);
        setWorkspaceMeta(null);
        setCloudTrips([]);
        setCloudUpcomingPosts([]);
        setAuthReady(true);
        return;
      }

      void testFirestoreConnection(true);

      try {
        const seedLocalState = {
          driverByStop: readLocalJson<Record<string, DriverId>>(TRIP_STORAGE_KEYS.drivers, {}),
          checkedIds: readLocalJson<Record<string, boolean>>(TRIP_STORAGE_KEYS.checked, {}),
          customItems: readLocalJson<ChecklistItem[]>(TRIP_STORAGE_KEYS.customItems, []),
          dayNotes: readLocalJson<Record<number, string>>(TRIP_STORAGE_KEYS.notes, {}),
          crossedStops: readLocalJson<Record<string, CrossedStopRecord>>(
            TRIP_STORAGE_KEYS.crossedStops,
            {},
          ),
          tripConfig: readLocalJson<TripConfig>(TRIP_STORAGE_KEYS.tripConfig, EMPTY_TRIP_CONFIG),
          customStops: readLocalJson<CustomTripStop[]>(TRIP_STORAGE_KEYS.customStops, []),
          reviews: readLocalJson<TripReviewItem[]>(TRIP_STORAGE_KEYS.reviews, []),
          expenses: readLocalJson<TripExpenseItem[]>(TRIP_STORAGE_KEYS.expenses, []),
        };
        const resolvedTripId = await resolveOrBootstrapTripWorkspace(nextUser, seedLocalState);
        setActiveTripId(resolvedTripId);
      } catch (err) {
        const raw = err instanceof Error ? err.message : 'Unable to connect to cloud trip.';
        try {
          const parsed = JSON.parse(raw) as { error?: string };
          setAuthError(parsed.error || raw);
        } catch {
          setAuthError(raw);
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubTrips = tripFirestoreRepo.subscribeUserTrips(user, {
      onData: (trips) => {
        setCloudTrips(trips);
      },
    });
    const unsubPosts = tripFirestoreRepo.subscribeUpcomingPosts(user.uid, {
      onData: (posts) => {
        setCloudUpcomingPosts(posts);
      },
    });
    return () => {
      unsubTrips();
      unsubPosts();
    };
  }, [user]);

  const selectedTripId = activeTripId ?? localSelectedTripId;

  const availableTrips = useMemo<TripMeta[]>(() => {
    if (user && cloudTrips.length > 0) {
      return cloudTrips.map(workspaceMetaToTripMeta);
    }
    return localTrips;
  }, [cloudTrips, localTrips, user]);

  const activeTripMeta = useMemo<TripMeta>(() => {
    const matched = availableTrips.find((t) => t.id === selectedTripId);
    if (matched) return matched;
    if (workspaceMeta && workspaceMeta.tripId === selectedTripId) {
      return workspaceMetaToTripMeta(workspaceMeta);
    }
    return availableTrips[0] ?? KUTCH_DEFAULT_META;
  }, [availableTrips, selectedTripId, workspaceMeta]);

  const isKutchTrip =
    activeTripMeta.preset === 'kutch' || activeTripMeta.id === SHARED_FAMILY_TRIP_ID;

  const switchTrip = useCallback(
    async (tripId: string) => {
      if (!tripId) return;
      if (user) {
        setActiveTripId(tripId);
        void upsertUserProfile(user, tripId).catch(() => {});
      } else {
        setLocalSelectedTripId(tripId);
      }
    },
    [user],
  );

  const createTripWorkspace = useCallback(
    async (input: CreateTripInput): Promise<string> => {
      const cleanDest = input.destination.trim() || 'Destination';
      const cleanOrigin = input.origin.trim() || 'Home Base';
      const dayCount = Math.max(1, Math.min(14, Math.round(input.dayCount || 3)));
      const endDate = input.endDate?.trim() || computeEndDateFromStart(input.startDate, dayCount);
      const customBaseDays =
        input.customBaseDays && input.customBaseDays.length > 0
          ? input.customBaseDays
          : input.preset === 'kutch'
            ? TRIP_DAYS
            : createStarterTripDays({
                origin: cleanOrigin,
                destination: cleanDest,
                startDate: input.startDate,
                dayCount,
                preset: input.preset,
              });

      const newId = `trip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const nowIso = new Date().toISOString();
      const meta: TripMeta = {
        id: newId,
        title: input.title.trim() || `${cleanDest} Trip`,
        destination: cleanDest,
        origin: cleanOrigin,
        startDate: input.startDate,
        endDate,
        status: input.status,
        preset: input.preset,
        crewSummary: input.crewSummary.trim() || 'Travel Crew',
        ...(input.vehicleSummary ? { vehicleSummary: input.vehicleSummary.trim() } : {}),
        updatedAt: nowIso,
      };

      const seededConfig: TripConfig = {
        ...EMPTY_TRIP_CONFIG,
        meta,
        customBaseDays,
        journeyStatus: {
          isStarted: input.status === 'active' || input.status === 'completed',
          startedAt: input.status !== 'planning' ? nowIso : undefined,
          isFinished: input.status === 'completed',
          finishedAt: input.status === 'completed' ? nowIso : undefined,
        },
      };

      const keys = getTripStorageKeys(newId);
      writeLocalJson(keys.tripConfig, seededConfig);
      writeLocalJson(keys.drivers, buildDefaultDriverMap(customBaseDays));
      writeLocalJson(keys.checked, {});
      writeLocalJson(keys.customItems, []);
      writeLocalJson(keys.notes, {});
      writeLocalJson(keys.crossedStops, {});
      writeLocalJson(keys.customStops, []);
      writeLocalJson(keys.reviews, []);
      writeLocalJson(keys.expenses, []);
      writeLocalJson(keys.gallery, []);

      if (user) {
        await tripFirestoreRepo.createTripWorkspace(user, {
          id: newId,
          title: meta.title,
          destination: meta.destination,
          origin: meta.origin,
          startDate: meta.startDate,
          endDate: meta.endDate,
          status: meta.status,
          preset: meta.preset,
          crewSummary: meta.crewSummary,
          customBaseDays,
        });
        setActiveTripId(newId);
      } else {
        setLocalTrips((prev) => [meta, ...prev.filter((t) => t.id !== newId)]);
        setLocalSelectedTripId(newId);
      }

      return newId;
    },
    [user],
  );

  const updateTripMeta = useCallback(
    async (tripId: string, updates: Partial<TripMeta>) => {
      const nowIso = new Date().toISOString();
      setLocalTrips((prev) =>
        prev.map((t) => (t.id === tripId ? { ...t, ...updates, updatedAt: nowIso } : t)),
      );
      if (workspaceMeta && workspaceMeta.tripId === tripId) {
        setWorkspaceMeta({
          ...workspaceMeta,
          ...(updates.title !== undefined ? { title: updates.title } : {}),
          ...(updates.destination !== undefined ? { destination: updates.destination } : {}),
          ...(updates.origin !== undefined ? { origin: updates.origin } : {}),
          ...(updates.startDate !== undefined ? { startDate: updates.startDate } : {}),
          ...(updates.endDate !== undefined ? { endDate: updates.endDate } : {}),
          ...(updates.status !== undefined ? { tripStatus: updates.status } : {}),
          ...(updates.crewSummary !== undefined ? { crewSummary: updates.crewSummary } : {}),
          updatedAt: nowIso,
        });
      }
      if (user) {
        await tripFirestoreRepo.updateTripMetaFields(tripId, {
          ...(updates.title !== undefined ? { title: updates.title } : {}),
          ...(updates.destination !== undefined ? { destination: updates.destination } : {}),
          ...(updates.origin !== undefined ? { origin: updates.origin } : {}),
          ...(updates.startDate !== undefined ? { startDate: updates.startDate } : {}),
          ...(updates.endDate !== undefined ? { endDate: updates.endDate } : {}),
          ...(updates.status !== undefined ? { tripStatus: updates.status } : {}),
          ...(updates.crewSummary !== undefined ? { crewSummary: updates.crewSummary } : {}),
        });
      }
    },
    [user, workspaceMeta],
  );

  const deleteTripWorkspace = useCallback(
    async (tripId: string) => {
      if (tripId === SHARED_FAMILY_TRIP_ID) return;
      const fallbackId =
        availableTrips.find((t) => t.id !== tripId)?.id ?? SHARED_FAMILY_TRIP_ID;
      if (user) {
        if (activeTripId === tripId) {
          setActiveTripId(fallbackId);
          void upsertUserProfile(user, fallbackId).catch(() => {});
        }
        await tripFirestoreRepo.deleteTripWorkspace(tripId);
      } else {
        setLocalTrips((prev) => prev.filter((t) => t.id !== tripId));
        if (localSelectedTripId === tripId) {
          setLocalSelectedTripId(fallbackId);
        }
      }
    },
    [activeTripId, availableTrips, localSelectedTripId, user],
  );

  const upcomingPosts = useMemo<UpcomingTripPost[]>(() => {
    if (user) return cloudUpcomingPosts;
    return localUpcomingPosts;
  }, [cloudUpcomingPosts, localUpcomingPosts, user]);

  const createUpcomingPost = useCallback(
    async (input: CreateUpcomingPostInput): Promise<UpcomingTripPost> => {
      const nowIso = new Date().toISOString();
      const postId = `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const post: UpcomingTripPost = {
        id: postId,
        authorUid: user?.uid || 'local-traveler',
        authorName: user?.displayName || user?.email?.split('@')[0] || 'Travel Planner',
        ...(user?.photoURL ? { authorPhotoURL: user.photoURL } : {}),
        title: input.title.trim().slice(0, 160),
        destination: input.destination.trim().slice(0, 140),
        ...(input.origin?.trim() ? { origin: input.origin.trim().slice(0, 140) } : {}),
        ...(input.startDate ? { startDate: input.startDate.slice(0, 40) } : {}),
        ...(input.endDate ? { endDate: input.endDate.slice(0, 40) } : {}),
        durationDays: Math.max(1, Math.min(30, Math.round(input.durationDays || 1))),
        ...(input.estimatedBudget?.trim()
          ? { estimatedBudget: input.estimatedBudget.trim().slice(0, 80) }
          : {}),
        summary: input.summary.trim().slice(0, 1000),
        highlights: input.highlights
          .map((h) => h.trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 12),
        openToJoin: input.openToJoin,
        visibility: input.visibility,
        ...(input.linkedTripId ? { linkedTripId: input.linkedTripId } : {}),
        rsvpGoingCount: 1,
        rsvpInterestedCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (user) {
        await tripFirestoreRepo.createUpcomingPost(post);
      } else {
        setLocalUpcomingPosts((prev) => [post, ...prev]);
      }

      const authorRsvp: UpcomingPostRsvp = {
        uid: user?.uid || 'local-traveler',
        postId,
        userName: post.authorName,
        status: 'going',
        note: 'Organizer',
        updatedAt: nowIso,
      };
      setMyUpcomingRsvps((prev) => ({ ...prev, [postId]: authorRsvp }));
      if (user) {
        void tripFirestoreRepo.setUpcomingPostRsvp(postId, authorRsvp, {
          goingCount: 1,
          interestedCount: 0,
        });
      }

      return post;
    },
    [user],
  );

  const updateUpcomingPost = useCallback(
    async (postId: string, updates: Partial<UpcomingTripPost>) => {
      if (user) {
        await tripFirestoreRepo.updateUpcomingPost(postId, updates);
      } else {
        setLocalUpcomingPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p,
          ),
        );
      }
    },
    [user],
  );

  const deleteUpcomingPost = useCallback(
    async (postId: string) => {
      if (user) {
        await tripFirestoreRepo.deleteUpcomingPost(postId);
      } else {
        setLocalUpcomingPosts((prev) => prev.filter((p) => p.id !== postId));
      }
    },
    [user],
  );

  const rsvpToUpcomingPost = useCallback(
    async (postId: string, status: UpcomingRsvpStatus, note?: string) => {
      const targetPost = upcomingPosts.find((p) => p.id === postId);
      if (!targetPost) return;
      const prevRsvp = myUpcomingRsvps[postId];
      const nowIso = new Date().toISOString();

      let goingDelta = 0;
      let interestedDelta = 0;
      if (prevRsvp?.status === 'going') goingDelta -= 1;
      if (prevRsvp?.status === 'interested') interestedDelta -= 1;
      if (status === 'going') goingDelta += 1;
      if (status === 'interested') interestedDelta += 1;

      const nextGoing = Math.max(0, (targetPost.rsvpGoingCount ?? 0) + goingDelta);
      const nextInterested = Math.max(0, (targetPost.rsvpInterestedCount ?? 0) + interestedDelta);

      const nextRsvp: UpcomingPostRsvp = {
        uid: user?.uid || 'local-traveler',
        postId,
        userName: user?.displayName || user?.email?.split('@')[0] || 'Traveler',
        status,
        ...(note?.trim() ? { note: note.trim().slice(0, 240) } : {}),
        updatedAt: nowIso,
      };

      setMyUpcomingRsvps((prev) => ({ ...prev, [postId]: nextRsvp }));

      if (user) {
        await tripFirestoreRepo.setUpcomingPostRsvp(postId, nextRsvp, {
          goingCount: nextGoing,
          interestedCount: nextInterested,
        });
      } else {
        setLocalUpcomingPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  rsvpGoingCount: nextGoing,
                  rsvpInterestedCount: nextInterested,
                  updatedAt: nowIso,
                }
              : p,
          ),
        );
      }
    },
    [myUpcomingRsvps, upcomingPosts, user],
  );

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    await signOutUser();
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        activeTripId,
        selectedTripId,
        workspaceMeta,
        setWorkspaceMeta,
        availableTrips,
        activeTripMeta,
        isKutchTrip,
        switchTrip,
        createTripWorkspace,
        updateTripMeta,
        deleteTripWorkspace,
        upcomingPosts,
        myUpcomingRsvps,
        createUpcomingPost,
        updateUpcomingPost,
        deleteUpcomingPost,
        rsvpToUpcomingPost,
        authError,
        signingIn,
        handleSignIn,
        handleSignOut,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebaseAuth() {
  return useContext(FirebaseContext);
}
