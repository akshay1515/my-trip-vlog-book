import type { Lang, StopKind } from '../../types/trip';

export const STOP_KIND_OPTIONS: StopKind[] = [
  'departure',
  'break',
  'sightseeing',
  'temple',
  'cng',
  'stay',
  'arrival',
];

export function formatCrossedTime(iso: string, lang: Lang): string {
  try {
    return new Date(iso).toLocaleDateString(
      lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
      {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      },
    );
  } catch {
    return '';
  }
}
