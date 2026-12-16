import type { Project } from '@/types/database';

const DATE_ONLY_PATTERN = /^(\d{4}-\d{2}-\d{2})$/;
const MIDNIGHT_UTC_PATTERN = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.000)?(?:Z|\+00:00)$/;

/**
 * Converts a YYYY-MM-DD date input into end-of-day WIB (+07:00) ISO string
 * so deadlines stay open through 23:59:59 on the selected calendar day.
 */
export function toDeadlineEndOfDayIso(dateInput: string | null | undefined): string | null {
  const trimmed = dateInput?.trim();
  if (!trimmed) return null;
  const dateOnlyMatch = DATE_ONLY_PATTERN.exec(trimmed);
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[1]}T23:59:59+07:00`;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/**
 * Parses a project's application_deadline into epoch milliseconds.
 * Date-only values and legacy midnight-UTC values (from `<input type="date">`)
 * are normalized to 23:59:59+07:00 of that calendar day.
 */
export function parseProjectDeadlineMs(deadline?: string | null): number | null {
  const trimmed = deadline?.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = DATE_ONLY_PATTERN.exec(trimmed);
  if (dateOnlyMatch) {
    const ms = new Date(`${dateOnlyMatch[1]}T23:59:59+07:00`).getTime();
    return Number.isNaN(ms) ? null : ms;
  }

  const midnightUtcMatch = MIDNIGHT_UTC_PATTERN.exec(trimmed);
  if (midnightUtcMatch) {
    const ms = new Date(`${midnightUtcMatch[1]}T23:59:59+07:00`).getTime();
    return Number.isNaN(ms) ? null : ms;
  }

  const ms = new Date(trimmed).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Returns true when a project or poster has an application_deadline that has
 * already passed. Projects without a deadline never auto-expire.
 */
export function isProjectExpired(
  project: Pick<Project, 'application_deadline'>,
  nowMs = Date.now()
): boolean {
  const deadlineMs = parseProjectDeadlineMs(project.application_deadline);
  if (deadlineMs === null) return false;
  return deadlineMs < nowMs;
}

/**
 * Formats a deadline consistently in Asia/Jakarta (WIB) so calendar dates
 * never shift by a day across timezones.
 */
export function formatProjectDeadline(
  deadline: string | null | undefined,
  locale: string
): string | null {
  const ms = parseProjectDeadlineMs(deadline);
  if (ms === null) return null;
  return new Date(ms).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}
