import { describe, expect, it } from 'vitest';
import {
  daylightProgress,
  formatDuration,
  formatFullDate,
  formatHour,
  formatLocalNow,
  formatTime,
  formatWeekday,
  parseLocal,
} from './time';

describe('local wall-clock time helpers', () => {
  it('parses local ISO strings without applying the machine timezone', () => {
    const date = parseLocal('2026-12-29T14:30');
    expect(date.getUTCFullYear()).toBe(2026);
    expect(date.getUTCMonth()).toBe(11);
    expect(date.getUTCDate()).toBe(29);
    expect(date.getUTCHours()).toBe(14);
    expect(date.getUTCMinutes()).toBe(30);
  });

  it('formats 12-hour and 24-hour times', () => {
    expect(formatTime('2026-12-29T07:08', '12h')).toBe('7:08 AM');
    expect(formatTime('2026-12-29T07:08', '12h', true)).toBe('7:08AM');
    expect(formatTime('2026-12-29T00:05', '12h')).toBe('12:05 AM');
    expect(formatTime('2026-12-29T12:00', '12h')).toBe('12:00 PM');
    expect(formatTime('2026-12-29T19:08', '24h')).toBe('19:08');
    expect(formatTime('2026-12-29T07:08', '24h')).toBe('07:08');
  });

  it('formats compact hour labels', () => {
    expect(formatHour('2026-12-29T15:00', '12h')).toBe('3PM');
    expect(formatHour('2026-12-29T00:00', '12h')).toBe('12AM');
    expect(formatHour('2026-12-29T12:00', '12h')).toBe('12PM');
    expect(formatHour('2026-12-29T15:00', '24h')).toBe('15');
    expect(formatHour('2026-12-29T00:00', '24h')).toBe('0');
  });

  it('formats weekdays and full dates from calendar dates', () => {
    expect(formatWeekday('2026-12-29')).toBe('Tue');
    expect(formatWeekday('2026-12-29', 'long')).toBe('Tuesday');
    expect(formatFullDate('2026-12-29')).toBe('Tuesday, December 29, 2026');
  });

  it('formats the current time in a target timezone', () => {
    const instant = new Date('2026-12-29T22:30:00Z');
    expect(formatLocalNow('America/Los_Angeles', '12h', instant)).toBe('2:30 PM');
    expect(formatLocalNow('Asia/Tokyo', '24h', instant)).toBe('07:30');
  });

  it('formats daylight durations', () => {
    expect(formatDuration(560)).toBe('9 hr 20 min');
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(1440)).toBe('24 hr');
    expect(formatDuration(0)).toBe('0 min');
  });

  it('computes clamped daylight progress', () => {
    expect(daylightProgress('2026-12-29T06:00', '2026-12-29T07:08', '2026-12-29T16:28')).toBe(0);
    expect(daylightProgress('2026-12-29T11:48', '2026-12-29T07:08', '2026-12-29T16:28')).toBeCloseTo(0.5, 1);
    expect(daylightProgress('2026-12-29T20:00', '2026-12-29T07:08', '2026-12-29T16:28')).toBe(1);
    expect(daylightProgress('2026-12-29T11:00', '2026-12-29T07:00', '2026-12-29T07:00')).toBe(0);
  });
});
