import { useCallback, useEffect, useState } from 'react';
import type { CustomBreakCategory } from '../../types/trip';

export function formatCountdownTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function useBreakTimer(initialMinutes = 45) {
  const [presetMinutes, setPresetMinutes] = useState(initialMinutes);
  const [activeTimerId, setActiveTimerId] = useState<string>(`builtin-${initialMinutes}`);
  const [activeTimerLabel, setActiveTimerLabel] = useState<string | null>(null);
  const [activeTimerCategory, setActiveTimerCategory] = useState<CustomBreakCategory>('break');
  const [secondsLeft, setSecondsLeft] = useState(initialMinutes * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const timeout = window.setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0);
        setTimerRunning(false);
      } else {
        setSecondsLeft((prev) => prev - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [timerRunning, secondsLeft]);

  const loadTimer = useCallback(
    (
      mins: number,
      options?: {
        id?: string;
        label?: string | null;
        category?: CustomBreakCategory;
        autoStart?: boolean;
      },
    ) => {
      const safeMins = Math.max(1, Math.min(240, Math.round(mins)));
      setPresetMinutes(safeMins);
      setSecondsLeft(safeMins * 60);
      setActiveTimerId(options?.id ?? `builtin-${safeMins}`);
      setActiveTimerLabel(options?.label ?? null);
      setActiveTimerCategory(options?.category ?? 'break');
      setTimerRunning(Boolean(options?.autoStart));
    },
    [],
  );

  const selectPreset = useCallback(
    (mins: number) => {
      loadTimer(mins, { id: `builtin-${mins}`, label: null, category: 'break', autoStart: false });
    },
    [loadTimer],
  );

  const toggleRunning = useCallback(() => {
    setTimerRunning((r) => !r);
  }, []);

  return {
    presetMinutes,
    activeTimerId,
    activeTimerLabel,
    activeTimerCategory,
    secondsLeft,
    timerRunning,
    loadTimer,
    selectPreset,
    toggleRunning,
  };
}
