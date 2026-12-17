/** Parses "HH:MM" 24-hour string into minutes since midnight. */
export function parse24hMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return 0;
  const h = Math.max(0, Math.min(23, Number.parseInt(m[1], 10)));
  const min = Math.max(0, Math.min(59, Number.parseInt(m[2], 10)));
  return h * 60 + min;
}

/** Formats minutes since midnight into readable 12-hour string like "1:45 PM". */
export function formatMinutes12h(totalMin: number): string {
  const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** Formats a "HH:MM" 24-hour string directly into 12-hour string like "1:45 PM". */
export function format24hAs12h(hhmm: string): string {
  return formatMinutes12h(parse24hMinutes(hhmm));
}
