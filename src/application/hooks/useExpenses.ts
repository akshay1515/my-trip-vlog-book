import { useCallback, useMemo } from 'react';
import {
  tripSyncGateway,
  type ServerMemoriesPayload,
} from '../../infrastructure/api/tripSyncGateway';
import { tripFirestoreRepo } from '../../infrastructure/firebase/tripFirestoreRepository';
import { usePersistedState } from '../../infrastructure/storage/usePersistedState';
import type { ExpenseCategory, ExpensePayer, TripExpenseItem } from '../../types/trip';
import {
  getTripStorageKeys,
  type AddTripExpenseInput,
  type SyncController,
} from '../tripStorageTypes';

export interface TripExpenseSummary {
  totalSpend: number;
  fuelSpend: number;
  tollSpend: number;
  foodSpend: number;
  staySpend: number;
  ticketsAndOtherSpend: number;
  totalCngKg: number;
  byCategory: Record<ExpenseCategory, number>;
  byPayer: Record<ExpensePayer, number>;
  byDay: Record<number, number>;
}

/**
 * Manages actual trip expenses (fuel, tolls, food, stays, tickets)
 * synced across phones via Firestore or offline/local fallback scoped by trip.
 */
export function useExpenses(sync: SyncController) {
  const keys = useMemo(() => getTripStorageKeys(sync.storageScopeKey), [sync.storageScopeKey]);
  const [expenses, setExpenses] = usePersistedState<TripExpenseItem[]>(
    keys.expenses,
    [],
  );

  const { activeTripId, bumpRevision, setSyncStatus } = sync;

  const addExpense = useCallback(
    async (input: AddTripExpenseInput): Promise<TripExpenseItem> => {
      const cleanTitle = input.title.trim().slice(0, 140);
      const cleanAmount = Math.max(0.01, Math.min(500000, Math.round(input.amount * 100) / 100));
      const cleanDay = Math.max(1, Math.min(30, Math.round(input.dayNumber || 1)));
      const cleanStopLabel = input.stopLabel?.trim().slice(0, 140);
      const cleanCngKg =
        typeof input.cngKg === 'number' && Number.isFinite(input.cngKg) && input.cngKg >= 0
          ? Math.min(60, Math.round(input.cngKg * 100) / 100)
          : undefined;
      const cleanOdo =
        typeof input.odometerKm === 'number' &&
        Number.isFinite(input.odometerKm) &&
        input.odometerKm >= 0
          ? Math.min(999999, Math.round(input.odometerKm))
          : undefined;

      const localDraft: TripExpenseItem = {
        id: crypto.randomUUID(),
        category: input.category,
        amount: cleanAmount,
        title: cleanTitle,
        dayNumber: cleanDay,
        paidBy: input.paidBy,
        ...(cleanStopLabel ? { stopLabel: cleanStopLabel } : {}),
        ...(cleanCngKg !== undefined ? { cngKg: cleanCngKg } : {}),
        ...(cleanOdo !== undefined ? { odometerKm: cleanOdo } : {}),
        createdAt: new Date().toISOString(),
      };

      if (activeTripId) {
        setExpenses((prev) => [localDraft, ...prev.filter((e) => e.id !== localDraft.id)]);
        await tripFirestoreRepo.createExpense(activeTripId, localDraft);
        bumpRevision();
        return localDraft;
      }

      setExpenses((prev) => [localDraft, ...prev.filter((e) => e.id !== localDraft.id)]);
      try {
        const serverCreated = await tripSyncGateway.createExpense({
          category: input.category,
          amount: cleanAmount,
          title: cleanTitle,
          dayNumber: cleanDay,
          paidBy: input.paidBy,
          ...(cleanStopLabel ? { stopLabel: cleanStopLabel } : {}),
          ...(cleanCngKg !== undefined ? { cngKg: cleanCngKg } : {}),
          ...(cleanOdo !== undefined ? { odometerKm: cleanOdo } : {}),
        });
        setExpenses((prev) => [
          serverCreated,
          ...prev.filter((e) => e.id !== localDraft.id && e.id !== serverCreated.id),
        ]);
        bumpRevision();
        return serverCreated;
      } catch {
        setSyncStatus('offline');
        return localDraft;
      }
    },
    [activeTripId, bumpRevision, setExpenses, setSyncStatus],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      setExpenses((prev) => prev.filter((item) => item.id !== id));
      if (activeTripId) {
        await tripFirestoreRepo.deleteExpense(activeTripId, id).catch(() => {});
        return;
      }
      await tripSyncGateway.deleteExpense(id).catch(() => {
        // Keep optimistic deletion in offline/local mode
      });
    },
    [activeTripId, setExpenses],
  );

  const hydrateExpenses = useCallback(
    (data: ServerMemoriesPayload, isAuthoritativeCloud = false) => {
      if (Array.isArray(data.expenses)) {
        setExpenses((prev) => {
          if (isAuthoritativeCloud || data.expenses!.length > 0 || prev.length === 0) {
            return data.expenses!;
          }
          return prev;
        });
      }
    },
    [setExpenses],
  );

  const expenseSummary = useMemo<TripExpenseSummary>(() => {
    const byCategory: Record<ExpenseCategory, number> = {
      cng: 0,
      petrol: 0,
      toll: 0,
      food: 0,
      stay: 0,
      tickets: 0,
      other: 0,
    };
    const byPayer: Record<ExpensePayer, number> = {
      me: 0,
      wife: 0,
      fil: 0,
      mil: 0,
      shared: 0,
    };
    const byDay: Record<number, number> = {};

    let totalSpend = 0;
    let totalCngKg = 0;

    for (const item of expenses) {
      const amt = Number(item.amount) || 0;
      totalSpend += amt;
      byCategory[item.category] = (byCategory[item.category] ?? 0) + amt;
      byPayer[item.paidBy] = (byPayer[item.paidBy] ?? 0) + amt;
      if (item.dayNumber >= 1 && item.dayNumber <= 30) {
        byDay[item.dayNumber] = (byDay[item.dayNumber] ?? 0) + amt;
      }
      if (item.category === 'cng' && typeof item.cngKg === 'number') {
        totalCngKg += item.cngKg;
      }
    }

    return {
      totalSpend: Math.round(totalSpend),
      fuelSpend: Math.round(byCategory.cng + byCategory.petrol),
      tollSpend: Math.round(byCategory.toll),
      foodSpend: Math.round(byCategory.food),
      staySpend: Math.round(byCategory.stay),
      ticketsAndOtherSpend: Math.round(byCategory.tickets + byCategory.other),
      totalCngKg: Number(totalCngKg.toFixed(1)),
      byCategory,
      byPayer,
      byDay,
    };
  }, [expenses]);

  return {
    expenses,
    expenseSummary,
    addExpense,
    deleteExpense,
    hydrateExpenses,
  };
}
