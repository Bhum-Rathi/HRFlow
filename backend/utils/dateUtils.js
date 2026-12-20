import env from '../config/env.js';

/**
 * Formats a JS Date as a YYYY-MM-DD key in the configured application timezone
 * (defaults to APP_TIMEZONE, e.g., Asia/Kolkata).
 * Used for Attendance uniqueness so daily check-ins never drift across timezones.
 */
export const getDateKey = (date = new Date(), timeZone = env.appTimezone) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  return `${year}-${month}-${day}`;
};

/**
 * Parses a YYYY-MM-DD string strictly into a UTC midnight Date object,
 * returning null for malformed or calendar-invalid dates (e.g., 2025-02-30).
 */
export const parseDateOnly = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return null;
  }

  const [year, month, day] = value.trim().split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
};

/**
 * Inclusive calendar day count between two UTC midnight Date objects.
 */
export const countInclusiveDays = (startDate, endDate) => {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((endDate.getTime() - startDate.getTime()) / msPerDay) + 1;
};

/**
 * Checks whether two date ranges [startA, endA] and [startB, endB] overlap inclusively.
 */
export const rangesOverlap = (startA, endA, startB, endB) =>
  startA.getTime() <= endB.getTime() && endA.getTime() >= startB.getTime();
