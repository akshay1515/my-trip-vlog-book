import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFirebaseAuth } from '../context/FirebaseContext';
import {
  createBlankOrganizerBook,
  createKutchSeedBook,
  type NewTripSeedPayload,
} from '../data/kutchOrganizerSeed';
import { formatFirestoreErrorMessage } from '../firebase';
import {
  deleteOrganizerBookFromCloud,
  fetchSharedBookByToken,
  publishSharedOrganizerBook,
  saveOrganizerBookToCloud,
  subscribeUserOrganizerBooks,
  type SharedBookSnapshotRecord,
} from '../infrastructure/firebase/organizerBookCloudRepository';
import type {
  BookExpenseItem,
  BookFoodSpot,
  BookItineraryDay,
  BookItineraryStop,
  BookJournalEntry,
  BookLifecycleStatus,
  BookPackingItem,
  BookPermitItem,
  BookShoppingItem,
  BookStayItem,
  BookTransportItem,
  BudgetCategoryKey,
  OrganizerTripBook,
  PackingGroupName,
  RoutePin,
  StopStatus,
} from '../types/organizerBook';

const STORAGE_KEY = 'mykutchtrip_organizer_books_v2';

export function deriveBookStatus(trip: OrganizerTripBook): BookLifecycleStatus {
  if (trip.status === 'completed' || trip.status === 'active' || trip.status === 'planning') {
    return trip.status;
  }
  const today = new Date();
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(`${trip.startDate}T00:00:00`);
  const end = new Date(`${trip.endDate}T00:00:00`);
  if (!Number.isNaN(end.getTime()) && end.getTime() < todayDay.getTime()) {
    return 'completed';
  }
  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
    if (start.getTime() <= todayDay.getTime() && end.getTime() >= todayDay.getTime()) {
      return 'active';
    }
  }
  return 'planning';
}

interface StoredOrganizerState {
  activeTripId: string;
  trips: OrganizerTripBook[];
}

function normalizeLegacyTrip(trip: OrganizerTripBook): OrganizerTripBook {
  const seed = createKutchSeedBook();
  return {
    ...seed,
    ...trip,
    sunriseTime: trip.sunriseTime || seed.sunriseTime,
    sunsetTime: trip.sunsetTime || seed.sunsetTime,
    rannUtsavNote: trip.rannUtsavNote || seed.rannUtsavNote,
    permits: (trip.permits || []).map((p) => ({
      ...p,
      permitDate: p.permitDate || trip.startDate,
      idReminderChecked: p.idReminderChecked ?? true,
    })),
    plannedBudgets: {
      Stay: trip.plannedBudgets?.Stay ?? 28000,
      Transport: trip.plannedBudgets?.Transport ?? 17500,
      'Permits & Entry': trip.plannedBudgets?.['Permits & Entry'] ?? 2500,
      Food: trip.plannedBudgets?.Food ?? 9000,
      'Handicraft Shopping':
        trip.plannedBudgets?.['Handicraft Shopping'] ??
        (trip.plannedBudgets as Record<string, number> | undefined)?.Shopping ??
        8000,
    },
  };
}

function loadInitialState(): StoredOrganizerState {
  const seed = createKutchSeedBook();
  if (typeof window === 'undefined') {
    return { activeTripId: seed.id, trips: [seed] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { activeTripId: seed.id, trips: [seed] };
    }
    const parsed = JSON.parse(raw) as Partial<StoredOrganizerState>;
    const trips =
      Array.isArray(parsed.trips) && parsed.trips.length > 0
        ? parsed.trips.map(normalizeLegacyTrip)
        : [seed];
    const activeTripId =
      typeof parsed.activeTripId === 'string' && trips.some((t) => t.id === parsed.activeTripId)
        ? parsed.activeTripId
        : trips[0].id;
    return { activeTripId, trips };
  } catch {
    return { activeTripId: seed.id, trips: [seed] };
  }
}

export function useOrganizerBook() {
  const { authReady, user } = useFirebaseAuth();
  const [store, setStore] = useState<StoredOrganizerState>(() => loadInitialState());
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [sharedPreview, setSharedPreview] = useState<SharedBookSnapshotRecord | null>(null);
  const [sharedPreviewLoading, setSharedPreviewLoading] = useState(false);
  const [sharedPreviewError, setSharedPreviewError] = useState<string | null>(null);

  const lastSyncedSignatureRef = useRef<Record<string, string>>({});
  const skipCloudSyncIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (err) {
      console.warn('Unable to save organizer book to localStorage:', err);
    }
  }, [store]);

  // Detect ?shareBook=<token> share link on load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('shareBook')?.trim();
    if (!token) return;

    let cancelled = false;
    setSharedPreviewLoading(true);
    setSharedPreviewError(null);
    fetchSharedBookByToken(token)
      .then((record) => {
        if (cancelled) return;
        if (!record) {
          setSharedPreviewError('Shared trip book link was not found or has expired.');
        } else {
          setSharedPreview(record);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setSharedPreviewError(formatFirestoreErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setSharedPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Subscribe to cloud organizerBooks when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setCloudSyncStatus('local');
      setCloudSyncError(null);
      return;
    }

    setCloudSyncStatus('syncing');
    const unsubscribe = subscribeUserOrganizerBooks(user, {
      onData: (cloudRecords) => {
        setCloudSyncStatus('synced');
        setCloudSyncError(null);
        if (cloudRecords.length === 0) return;

        setStore((prev) => {
          const mergedById = new Map<string, OrganizerTripBook>();
          for (const localBook of prev.trips) {
            mergedById.set(localBook.id, localBook);
          }

          let changed = false;
          for (const rec of cloudRecords) {
            const incoming = normalizeLegacyTrip({
              ...rec.bookData,
              id: rec.id,
              status: rec.status,
              shareToken: rec.shareToken ?? rec.bookData.shareToken,
              ownerUid: rec.ownerUid,
              updatedAt: rec.updatedAt || rec.bookData.updatedAt,
            });
            lastSyncedSignatureRef.current[incoming.id] = `${incoming.updatedAt}:${incoming.days.length}:${incoming.stays.length}:${incoming.expenses.length}:${incoming.journalEntries.length}`;

            const existing = mergedById.get(incoming.id);
            if (!existing || incoming.updatedAt > existing.updatedAt) {
              skipCloudSyncIdsRef.current.add(incoming.id);
              mergedById.set(incoming.id, incoming);
              changed = true;
            }
          }

          if (!changed) return prev;
          const nextTrips = Array.from(mergedById.values()).sort((a, b) =>
            (b.updatedAt || '').localeCompare(a.updatedAt || ''),
          );
          return {
            activeTripId: prev.activeTripId,
            trips: nextTrips,
          };
        });
      },
      onError: (err) => {
        setCloudSyncStatus('error');
        setCloudSyncError(formatFirestoreErrorMessage(err));
      },
    });

    return () => unsubscribe();
  }, [authReady, user]);

  const activeTrip = useMemo(
    () => store.trips.find((t) => t.id === store.activeTripId) ?? store.trips[0],
    [store],
  );

  // Debounced cloud sync for active trip mutations (never runs during onSnapshot imports)
  useEffect(() => {
    if (!authReady || !user || !activeTrip) return;

    if (skipCloudSyncIdsRef.current.has(activeTrip.id)) {
      skipCloudSyncIdsRef.current.delete(activeTrip.id);
      return;
    }

    const sig = `${activeTrip.updatedAt}:${activeTrip.days.length}:${activeTrip.stays.length}:${activeTrip.expenses.length}:${activeTrip.journalEntries.length}:${activeTrip.packingList.length}:${activeTrip.title}:${activeTrip.status || ''}`;
    if (lastSyncedSignatureRef.current[activeTrip.id] === sig) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCloudSyncStatus('syncing');
      saveOrganizerBookToCloud(user, activeTrip, deriveBookStatus(activeTrip))
        .then(() => {
          lastSyncedSignatureRef.current[activeTrip.id] = sig;
          setCloudSyncStatus('synced');
          setCloudSyncError(null);
        })
        .catch((err) => {
          setCloudSyncStatus('error');
          setCloudSyncError(formatFirestoreErrorMessage(err));
        });
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [authReady, user, activeTrip]);

  const updateActiveTrip = useCallback(
    (updater: (trip: OrganizerTripBook) => OrganizerTripBook) => {
      setStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) =>
          trip.id === prev.activeTripId
            ? { ...updater(trip), updatedAt: new Date().toISOString() }
            : trip,
        ),
      }));
    },
    [],
  );

  const switchTrip = useCallback((tripId: string) => {
    setStore((prev) =>
      prev.trips.some((t) => t.id === tripId) ? { ...prev, activeTripId: tripId } : prev,
    );
  }, []);

  const createTrip = useCallback(
    (params: NewTripSeedPayload) => {
      const next = createBlankOrganizerBook(params);
      setStore((prev) => ({
        activeTripId: next.id,
        trips: [next, ...prev.trips],
      }));
      return next.id;
    },
    [],
  );

  const setBookStatus = useCallback(
    (tripId: string, status: BookLifecycleStatus) => {
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId ? { ...t, status, updatedAt: now } : t,
        ),
      }));
      if (user) {
        const target = store.trips.find((t) => t.id === tripId);
        if (target) {
          void saveOrganizerBookToCloud(user, { ...target, status, updatedAt: now }, status).catch(
            (err) => setCloudSyncError(formatFirestoreErrorMessage(err)),
          );
        }
      }
    },
    [store.trips, user],
  );

  const syncAllToCloud = useCallback(async () => {
    if (!user) return;
    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    try {
      await Promise.all(
        store.trips.map((t) => saveOrganizerBookToCloud(user, t, deriveBookStatus(t))),
      );
      setCloudSyncStatus('synced');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncError(formatFirestoreErrorMessage(err));
    }
  }, [store.trips, user]);

  const publishBookShareLink = useCallback(
    async (tripId: string): Promise<{ shareToken: string; shareUrl: string }> => {
      if (!user) {
        throw new Error('Sign in with Google to generate a cloud share link.');
      }
      const target = store.trips.find((t) => t.id === tripId);
      if (!target) {
        throw new Error('Trip book not found.');
      }
      const result = await publishSharedOrganizerBook(user, target, deriveBookStatus(target));
      setStore((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId
            ? { ...t, shareToken: result.shareToken, updatedAt: new Date().toISOString() }
            : t,
        ),
      }));
      return result;
    },
    [store.trips, user],
  );

  const importSharedBook = useCallback(() => {
    if (!sharedPreview) return null;
    const now = new Date().toISOString();
    const clonedId = `trip-shared-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const imported: OrganizerTripBook = normalizeLegacyTrip({
      ...sharedPreview.bookData,
      id: clonedId,
      shareToken: undefined,
      ownerUid: user?.uid,
      status: 'planning',
      sharedFromName: sharedPreview.sharedByName,
      updatedAt: now,
    });
    setStore((prev) => ({
      activeTripId: clonedId,
      trips: [imported, ...prev.trips],
    }));
    setSharedPreview(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('shareBook');
      window.history.replaceState({}, '', url.toString());
    }
    return clonedId;
  }, [sharedPreview, user?.uid]);

  const dismissSharedPreview = useCallback(() => {
    setSharedPreview(null);
    setSharedPreviewError(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('shareBook');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const resetKutchSample = useCallback(() => {
    const fresh = createKutchSeedBook();
    setStore((prev) => {
      const exists = prev.trips.some((t) => t.id === fresh.id);
      return {
        activeTripId: fresh.id,
        trips: exists
          ? prev.trips.map((t) => (t.id === fresh.id ? fresh : t))
          : [fresh, ...prev.trips],
      };
    });
  }, []);

  const deleteTrip = useCallback(
    (tripId: string) => {
      setStore((prev) => {
        if (prev.trips.length <= 1) return prev;
        const filtered = prev.trips.filter((t) => t.id !== tripId);
        const nextActive =
          prev.activeTripId === tripId ? filtered[0].id : prev.activeTripId;
        return { activeTripId: nextActive, trips: filtered };
      });
      if (user) {
        void deleteOrganizerBookFromCloud(tripId).catch(() => {});
      }
    },
    [user],
  );

  const updateTripFields = useCallback(
    (
      patch: Partial<
        Pick<
          OrganizerTripBook,
          | 'title'
          | 'subtitle'
          | 'region'
          | 'startDate'
          | 'endDate'
          | 'travelerCount'
          | 'travelerSummary'
          | 'seasonNote'
          | 'sunriseTime'
          | 'sunsetTime'
          | 'rannUtsavNote'
          | 'budgetTrackingEnabled'
        >
      >,
    ) => {
      updateActiveTrip((trip) => ({ ...trip, ...patch }));
    },
    [updateActiveTrip],
  );

  const setSourcePin = useCallback(
    (pin: RoutePin) => {
      updateActiveTrip((trip) => ({ ...trip, sourcePin: { ...pin, id: 'pin-source' } }));
    },
    [updateActiveTrip],
  );

  const setDestinationPin = useCallback(
    (pin: RoutePin) => {
      updateActiveTrip((trip) => ({
        ...trip,
        destinationPin: { ...pin, id: 'pin-destination' },
      }));
    },
    [updateActiveTrip],
  );

  const addIntermediatePin = useCallback(
    (pin: Omit<RoutePin, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        intermediatePins: [
          ...trip.intermediatePins,
          { ...pin, id: `pin-mid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
        ],
      }));
    },
    [updateActiveTrip],
  );

  const updateIntermediatePin = useCallback(
    (pinId: string, patch: Partial<RoutePin>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        intermediatePins: trip.intermediatePins.map((p) =>
          p.id === pinId ? { ...p, ...patch } : p,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const removeIntermediatePin = useCallback(
    (pinId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        intermediatePins: trip.intermediatePins.filter((p) => p.id !== pinId),
      }));
    },
    [updateActiveTrip],
  );

  const addDay = useCallback(() => {
    updateActiveTrip((trip) => {
      const nextNum = trip.days.length + 1;
      const newDay: BookItineraryDay = {
        dayNumber: nextNum,
        dateLabel: `Day ${nextNum}`,
        title: `New Chapter — Day ${nextNum}`,
        summary: 'Custom day added to itinerary.',
        stops: [],
      };
      return { ...trip, days: [...trip.days, newDay] };
    });
  }, [updateActiveTrip]);

  const addStopToDay = useCallback(
    (dayNumber: number, stop: Omit<BookItineraryStop, 'id'>) => {
      updateActiveTrip((trip) => {
        let days = [...trip.days];
        while (days.length < dayNumber) {
          const n = days.length + 1;
          days.push({
            dayNumber: n,
            dateLabel: `Day ${n}`,
            title: `Chapter — Day ${n}`,
            summary: '',
            stops: [],
          });
        }
        const newStop: BookItineraryStop = {
          ...stop,
          id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        days = days.map((d) =>
          d.dayNumber === dayNumber ? { ...d, stops: [...d.stops, newStop] } : d,
        );
        return { ...trip, days };
      });
    },
    [updateActiveTrip],
  );

  const replaceDayWithAiStops = useCallback(
    (dayNumber: number, dayTitle: string, stops: Array<Omit<BookItineraryStop, 'id'>>) => {
      updateActiveTrip((trip) => {
        let days = [...trip.days];
        while (days.length < dayNumber) {
          const n = days.length + 1;
          days.push({
            dayNumber: n,
            dateLabel: `Day ${n}`,
            title: `Chapter — Day ${n}`,
            summary: '',
            stops: [],
          });
        }
        const builtStops: BookItineraryStop[] = stops.map((s, idx) => ({
          ...s,
          id: `stop-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        }));
        days = days.map((d) =>
          d.dayNumber === dayNumber
            ? { ...d, title: dayTitle || d.title, stops: builtStops }
            : d,
        );
        return { ...trip, days };
      });
    },
    [updateActiveTrip],
  );

  const updateStop = useCallback(
    (dayNumber: number, stopId: string, patch: Partial<BookItineraryStop>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((d) =>
          d.dayNumber === dayNumber
            ? {
                ...d,
                stops: d.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)),
              }
            : d,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const cycleStopStatus = useCallback(
    (dayNumber: number, stopId: string) => {
      const nextStatus: Record<StopStatus, StopStatus> = {
        Planned: 'Booked',
        Booked: 'Visited',
        Visited: 'Planned',
      };
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((d) =>
          d.dayNumber === dayNumber
            ? {
                ...d,
                stops: d.stops.map((s) =>
                  s.id === stopId ? { ...s, status: nextStatus[s.status] } : s,
                ),
              }
            : d,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const moveStop = useCallback(
    (dayNumber: number, stopId: string, direction: 'up' | 'down') => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((d) => {
          if (d.dayNumber !== dayNumber) return d;
          const idx = d.stops.findIndex((s) => s.id === stopId);
          if (idx === -1) return d;
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= d.stops.length) return d;
          const next = [...d.stops];
          const [moved] = next.splice(idx, 1);
          next.splice(targetIdx, 0, moved);
          return { ...d, stops: next };
        }),
      }));
    },
    [updateActiveTrip],
  );

  const deleteStop = useCallback(
    (dayNumber: number, stopId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((d) =>
          d.dayNumber === dayNumber
            ? { ...d, stops: d.stops.filter((s) => s.id !== stopId) }
            : d,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const addStay = useCallback(
    (stay: Omit<BookStayItem, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        stays: [...trip.stays, { ...stay, id: `stay-${Date.now()}` }],
      }));
    },
    [updateActiveTrip],
  );

  const toggleStayStatus = useCallback(
    (stayId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        stays: trip.stays.map((s) =>
          s.id === stayId
            ? { ...s, status: s.status === 'Confirmed' ? 'Pending' : 'Confirmed' }
            : s,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const updateStay = useCallback(
    (stayId: string, patch: Partial<BookStayItem>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        stays: trip.stays.map((s) => (s.id === stayId ? { ...s, ...patch } : s)),
      }));
    },
    [updateActiveTrip],
  );

  const deleteStay = useCallback(
    (stayId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        stays: trip.stays.filter((s) => s.id !== stayId),
      }));
    },
    [updateActiveTrip],
  );

  const addTransport = useCallback(
    (item: Omit<BookTransportItem, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        transports: [...trip.transports, { ...item, id: `tr-${Date.now()}` }],
      }));
    },
    [updateActiveTrip],
  );

  const updateTransport = useCallback(
    (id: string, patch: Partial<BookTransportItem>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        transports: trip.transports.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    [updateActiveTrip],
  );

  const deleteTransport = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        transports: trip.transports.filter((t) => t.id !== id),
      }));
    },
    [updateActiveTrip],
  );

  const addPermit = useCallback(
    (permit: Omit<BookPermitItem, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        permits: [...trip.permits, { ...permit, id: `perm-${Date.now()}` }],
      }));
    },
    [updateActiveTrip],
  );

  const updatePermit = useCallback(
    (permitId: string, patch: Partial<BookPermitItem>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        permits: trip.permits.map((p) => (p.id === permitId ? { ...p, ...patch } : p)),
      }));
    },
    [updateActiveTrip],
  );

  const cyclePermitStatus = useCallback(
    (permitId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        permits: trip.permits.map((p) => {
          if (p.id !== permitId) return p;
          const next =
            p.status === 'Pending'
              ? 'Ready'
              : p.status === 'Ready'
                ? 'Not Needed'
                : 'Pending';
          return { ...p, status: next };
        }),
      }));
    },
    [updateActiveTrip],
  );

  const deletePermit = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        permits: trip.permits.filter((p) => p.id !== id),
      }));
    },
    [updateActiveTrip],
  );

  const setPlannedBudget = useCallback(
    (category: BudgetCategoryKey, amount: number) => {
      updateActiveTrip((trip) => ({
        ...trip,
        plannedBudgets: {
          ...trip.plannedBudgets,
          [category]: Math.max(0, Math.round(amount || 0)),
        },
      }));
    },
    [updateActiveTrip],
  );

  const addExpense = useCallback(
    (expense: Omit<BookExpenseItem, 'id' | 'createdAt'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        expenses: [
          {
            ...expense,
            id: `exp-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...trip.expenses,
        ],
      }));
    },
    [updateActiveTrip],
  );

  const deleteExpense = useCallback(
    (expenseId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        expenses: trip.expenses.filter((e) => e.id !== expenseId),
      }));
    },
    [updateActiveTrip],
  );

  const togglePackingItem = useCallback(
    (itemId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: trip.packingList.map((i) =>
          i.id === itemId ? { ...i, packed: !i.packed } : i,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const addPackingItem = useCallback(
    (group: PackingGroupName, label: string, note?: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: [
          ...trip.packingList,
          {
            id: `pack-${Date.now()}`,
            group,
            label: label.trim(),
            packed: false,
            note: note?.trim() || undefined,
          },
        ],
      }));
    },
    [updateActiveTrip],
  );

  const deletePackingItem = useCallback(
    (itemId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: trip.packingList.filter((i) => i.id !== itemId),
      }));
    },
    [updateActiveTrip],
  );

  const addJournalEntry = useCallback(
    (entry: Omit<BookJournalEntry, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        journalEntries: [{ ...entry, id: `j-${Date.now()}` }, ...trip.journalEntries],
      }));
    },
    [updateActiveTrip],
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        journalEntries: trip.journalEntries.filter((j) => j.id !== id),
      }));
    },
    [updateActiveTrip],
  );

  const addFoodSpot = useCallback(
    (spot: Omit<BookFoodSpot, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        foodSpots: [...trip.foodSpots, { ...spot, id: `food-${Date.now()}` }],
      }));
    },
    [updateActiveTrip],
  );

  const toggleFoodTried = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        foodSpots: trip.foodSpots.map((f) =>
          f.id === id ? { ...f, tried: !f.tried } : f,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const deleteFoodSpot = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        foodSpots: trip.foodSpots.filter((f) => f.id !== id),
      }));
    },
    [updateActiveTrip],
  );

  const addShoppingItem = useCallback(
    (item: Omit<BookShoppingItem, 'id'>) => {
      updateActiveTrip((trip) => ({
        ...trip,
        shoppingList: [...trip.shoppingList, { ...item, id: `shop-${Date.now()}` }],
      }));
    },
    [updateActiveTrip],
  );

  const toggleShoppingBought = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        shoppingList: trip.shoppingList.map((s) =>
          s.id === id ? { ...s, bought: !s.bought } : s,
        ),
      }));
    },
    [updateActiveTrip],
  );

  const deleteShoppingItem = useCallback(
    (id: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        shoppingList: trip.shoppingList.filter((s) => s.id !== id),
      }));
    },
    [updateActiveTrip],
  );

  const addPackingItemsBatch = useCallback(
    (items: Array<{ group: PackingGroupName; label: string; note?: string }>) => {
      updateActiveTrip((trip) => {
        const existing = new Set(trip.packingList.map((i) => i.label.toLowerCase().trim()));
        const additions: BookPackingItem[] = [];
        items.forEach((item, idx) => {
          const cleanLabel = item.label.trim();
          if (!cleanLabel || existing.has(cleanLabel.toLowerCase())) return;
          existing.add(cleanLabel.toLowerCase());
          additions.push({
            id: `pack-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            group: item.group,
            label: cleanLabel,
            packed: false,
            note: item.note?.trim() || undefined,
          });
        });
        return {
          ...trip,
          packingList: [...trip.packingList, ...additions],
        };
      });
    },
    [updateActiveTrip],
  );

  const addFoodSpotsBatch = useCallback(
    (spots: Array<Omit<BookFoodSpot, 'id'>>) => {
      updateActiveTrip((trip) => {
        const existing = new Set(trip.foodSpots.map((f) => f.name.toLowerCase().trim()));
        const additions: BookFoodSpot[] = [];
        spots.forEach((spot, idx) => {
          const cleanName = spot.name.trim();
          if (!cleanName || existing.has(cleanName.toLowerCase())) return;
          existing.add(cleanName.toLowerCase());
          additions.push({
            ...spot,
            name: cleanName,
            id: `food-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          });
        });
        return {
          ...trip,
          foodSpots: [...trip.foodSpots, ...additions],
        };
      });
    },
    [updateActiveTrip],
  );

  return {
    trips: store.trips,
    activeTrip,
    cloudSyncStatus,
    cloudSyncError,
    sharedPreview,
    sharedPreviewLoading,
    sharedPreviewError,
    switchTrip,
    createTrip,
    setBookStatus,
    syncAllToCloud,
    publishBookShareLink,
    importSharedBook,
    dismissSharedPreview,
    resetKutchSample,
    deleteTrip,
    updateTripFields,
    setSourcePin,
    setDestinationPin,
    addIntermediatePin,
    updateIntermediatePin,
    removeIntermediatePin,
    addDay,
    addStopToDay,
    replaceDayWithAiStops,
    updateStop,
    cycleStopStatus,
    moveStop,
    deleteStop,
    addStay,
    updateStay,
    toggleStayStatus,
    deleteStay,
    addTransport,
    updateTransport,
    deleteTransport,
    addPermit,
    updatePermit,
    cyclePermitStatus,
    deletePermit,
    setPlannedBudget,
    addExpense,
    deleteExpense,
    togglePackingItem,
    addPackingItem,
    addPackingItemsBatch,
    deletePackingItem,
    addJournalEntry,
    deleteJournalEntry,
    addFoodSpot,
    addFoodSpotsBatch,
    toggleFoodTried,
    deleteFoodSpot,
    addShoppingItem,
    toggleShoppingBought,
    deleteShoppingItem,
  };
}
