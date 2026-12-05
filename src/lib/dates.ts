import { TOWN } from '../config';

const tz = TOWN.timeZone;

/** YYYY-MM-DD for an instant, in Ellington's time zone. */
export function dayKey(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: tz });
}

export function todayKey(): string {
  return dayKey(new Date());
}

/** Noon UTC on a YYYY-MM-DD key: safe to do calendar math on. */
export function keyToDate(key: string): Date {
  return new Date(`${key}T12:00:00Z`);
}

export function addDays(key: string, n: number): string {
  const d = keyToDate(key);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function startOfWeek(key: string): string {
  return addDays(key, -keyToDate(key).getUTCDay());
}

export function formatDay(key: string, opts: Intl.DateTimeFormatOptions): string {
  return keyToDate(key).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
}

export function formatTime(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz })
    .replace(':00', '');
}

export function relativeDayLabel(key: string): string {
  const today = todayKey();
  if (key === today) return 'Today';
  if (key === addDays(today, 1)) return 'Tomorrow';
  return formatDay(key, { weekday: 'long' });
}
