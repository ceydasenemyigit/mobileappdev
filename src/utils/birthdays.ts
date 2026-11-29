import type { Birthday } from '@/types';

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function formatShortBirthdayDate(month: number, day: number): string {
  const mLabel = SHORT_MONTH_NAMES[month - 1] ?? 'Jan';
  return `${mLabel} ${day}`;
}

function clampDayForYear(year: number, month: number, day: number): number {
  const maxDay = new Date(year, month, 0).getDate();
  return Math.min(day, maxDay);
}

/**
 * Returns the number of calendar days from today (local time) until the next occurrence
 * of `(month, day)`. Returns `0` if the birthday is today.
 */
export function getDaysUntilBirthday(
  month: number,
  day: number,
  referenceDate: Date = new Date()
): number {
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const currentYear = todayStart.getFullYear();

  const thisYearDay = clampDayForYear(currentYear, month, day);
  let target = new Date(currentYear, month - 1, thisYearDay);

  if (target.getTime() < todayStart.getTime()) {
    const nextYear = currentYear + 1;
    const nextYearDay = clampDayForYear(nextYear, month, day);
    target = new Date(nextYear, month - 1, nextYearDay);
  }

  return Math.round((target.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
}

export function getNextUpcomingBirthday(
  birthdays: Birthday[],
  referenceDate: Date = new Date()
): { birthday: Birthday; daysUntil: number } | null {
  if (birthdays.length === 0) {
    return null;
  }

  let best: { birthday: Birthday; daysUntil: number } | null = null;
  for (const b of birthdays) {
    const daysUntil = getDaysUntilBirthday(b.birth_month, b.birth_day, referenceDate);
    if (!best || daysUntil < best.daysUntil) {
      best = { birthday: b, daysUntil };
    }
  }
  return best;
}
