/**
 * Utility functions for Pakistan Standard Time (PKT, UTC+5) date formatting.
 * Enforces consistency for daily task uniqueness @@unique([userId, taskId, completedDate]).
 */

/**
 * Returns today's date formatted as "YYYY-MM-DD" in Asia/Karachi (PKT, UTC+5).
 * @param date Optional date to format, defaults to now.
 */
export function getPKTDateString(date: Date = new Date()): string {
  // Use Intl.DateTimeFormat with Asia/Karachi timezone
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/**
 * Helper to add days to a Date object.
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
