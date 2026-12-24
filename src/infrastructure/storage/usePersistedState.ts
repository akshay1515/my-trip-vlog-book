import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { readLocalJson, writeLocalJson } from './localJsonStorage';

/**
 * React state hook backed by JSON localStorage persistence.
 * Automatically switches storage cleanly when `storageKey` changes across trips
 * without ever writing the prior trip's state into the new trip's key.
 */
export function usePersistedState<T>(
  storageKey: string,
  fallback: T | (() => T),
  mergeStored?: (stored: T, baseFallback: T) => T,
): [T, Dispatch<SetStateAction<T>>] {
  const loadForKey = useCallback(
    (key: string): T => {
      const baseFallback =
        typeof fallback === 'function' ? (fallback as () => T)() : fallback;
      const stored = readLocalJson<T>(key, baseFallback);
      return mergeStored ? mergeStored(stored, baseFallback) : stored;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const prevKeyRef = useRef(storageKey);
  const [state, setState] = useState<T>(() => loadForKey(storageKey));

  if (prevKeyRef.current !== storageKey) {
    prevKeyRef.current = storageKey;
    setState(loadForKey(storageKey));
  }

  useEffect(() => {
    if (prevKeyRef.current !== storageKey) return;
    writeLocalJson(storageKey, state);
  }, [storageKey, state]);

  return [state, setState];
}
