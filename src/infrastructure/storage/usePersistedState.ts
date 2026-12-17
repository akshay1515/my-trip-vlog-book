import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { readLocalJson, writeLocalJson } from './localJsonStorage';

/**
 * React state hook backed by JSON localStorage persistence.
 * Optional `mergeStored` normalizes legacy/partial persisted payloads on initial load.
 */
export function usePersistedState<T>(
  storageKey: string,
  fallback: T | (() => T),
  mergeStored?: (stored: T, baseFallback: T) => T,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const baseFallback =
      typeof fallback === 'function' ? (fallback as () => T)() : fallback;
    const stored = readLocalJson<T>(storageKey, baseFallback);
    return mergeStored ? mergeStored(stored, baseFallback) : stored;
  });

  useEffect(() => {
    writeLocalJson(storageKey, state);
  }, [storageKey, state]);

  return [state, setState];
}
