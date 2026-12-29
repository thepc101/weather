import type { TimeFormat } from '../types/weather';

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Parses an Open-Meteo local timestamp ("2026-12-29T14:30") into a Date whose
 * UTC fields equal the location's wall-clock fields. Formatting it with
 * `timeZone: 'UTC'` then preserves the target city's local time everywhere.
 */
export function parseLocal(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(iso);
  if (!match) return new Date(Number.NaN);
  const [, year, month, day, hour = '0', minute = '0', second = '0'] = match;
  return new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second)),
  );
}

function parseDateOnly(date: string): Date {
  return parseLocal(`${date.slice(0, 10)}T00:00`);
}

export function formatTime(iso: string, format: TimeFormat, compact = false): string {
  const date = parseLocal(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours = date.getUTCHours();
  const minutes = pad(date.getUTCMinutes());
  if (format === '24h') return `${pad(hours)}:${minutes}`;
  const period = hours < 12 ? 'AM' : 'PM';
  const hour12 = hours % 12 || 12;
  return compact ? `${hour12}:${minutes}${period}` : `${hour12}:${minutes} ${period}`;
}

export function formatHour(iso: string, format: TimeFormat): string {
  const date = parseLocal(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours = date.getUTCHours();
  if (format === '24h') return String(hours);
  const period = hours < 12 ? 'AM' : 'PM';
  return `${hours % 12 || 12}${period}`;
}

export function formatWeekday(date: string, style: 'short' | 'long' = 'short'): string {
  const parsed = parseDateOnly(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { weekday: style, timeZone: 'UTC' }).format(parsed);
}

export function formatFullDate(date: string): string {
  const parsed = parseDateOnly(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function formatShortDate(date: string): string {
  const parsed = parseDateOnly(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function dayOfMonth(date: string): string {
  const parsed = parseDateOnly(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return String(parsed.getUTCDate());
}

export function formatLocalNow(
  timeZone: string,
  format: TimeFormat,
  instant: Date = new Date(),
): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: format === '12h' ? 'numeric' : '2-digit',
      minute: '2-digit',
      hour12: format === '12h',
      hourCycle: format === '12h' ? 'h12' : 'h23',
    }).format(instant);
  } catch {
    return '';
  }
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}

export function daylightProgress(nowIso: string, sunrise: string, sunset: string): number {
  const now = parseLocal(nowIso).getTime();
  const rise = parseLocal(sunrise).getTime();
  const set = parseLocal(sunset).getTime();
  if (!Number.isFinite(now) || !Number.isFinite(rise) || !Number.isFinite(set) || set <= rise) {
    return 0;
  }
  return Math.min(1, Math.max(0, (now - rise) / (set - rise)));
}

export function daylightMinutes(sunrise: string, sunset: string): number {
  const rise = parseLocal(sunrise).getTime();
  const set = parseLocal(sunset).getTime();
  if (!Number.isFinite(rise) || !Number.isFinite(set) || set <= rise) return 0;
  return Math.round((set - rise) / 60000);
}

/** Returns minutes since local midnight for a local ISO timestamp. */
export function minutesSinceMidnight(iso: string): number {
  const date = parseLocal(iso);
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

/** Formats a Unix seconds timestamp in a target IANA timezone. */
export function formatUnixTime(
  unixSeconds: number,
  timeZone: string,
  format: TimeFormat,
  options: { weekday?: boolean } = {},
): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      ...(options.weekday ? { weekday: 'short' } : {}),
      hour: format === '12h' ? 'numeric' : '2-digit',
      minute: '2-digit',
      hour12: format === '12h',
      hourCycle: format === '12h' ? 'h12' : 'h23',
    }).format(new Date(unixSeconds * 1000));
  } catch {
    return '';
  }
}

/** Formats a Unix seconds timestamp as a full local date in a timezone. */
export function formatUnixDate(unixSeconds: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(unixSeconds * 1000));
  } catch {
    return '';
  }
}
