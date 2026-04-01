/**
 * Get today's date as "YYYY-MM-DD".
 */
export function getTodayString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Check if a date string is today.
 */
export function isToday(dateStr: string): boolean {
  return dateStr === getTodayString();
}

/**
 * Check if a date string is in the past.
 */
export function isPast(dateStr: string): boolean {
  return dateStr < getTodayString();
}

/**
 * Get the Monday of the current week as "YYYY-MM-DD".
 */
export function getWeekStart(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

/**
 * Get 7 day strings starting from a given date.
 */
export function getWeekDays(startDate: string): string[] {
  const days: string[] = [];
  const start = new Date(startDate + "T00:00:00");
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

/**
 * Format a date string for display.
 */
export function formatDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  }
): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", options);
}

/**
 * Get short day name from date string.
 */
export function getShortDay(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

/**
 * Get tomorrow's date as "YYYY-MM-DD".
 */
export function getTomorrowString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Get a date string N days from now.
 */
export function getDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Get the date string for a year ago.
 */
export function getOneYearAgo(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}
