/** Months are "YYYY-MM" strings; dates are "YYYY-MM-DD" strings in local time. */

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const pad = (n: number) => String(n).padStart(2, "0");

export function isValidMonth(value: unknown): value is string {
  return typeof value === "string" && MONTH_PATTERN.test(value);
}

export function today(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function currentMonth(now = new Date()): string {
  return today(now).slice(0, 7);
}

/** Adds `delta` months to a "YYYY-MM" month. */
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m - 1 + delta, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** Inclusive start and exclusive end dates for a month, for range queries. */
export function monthRange(month: string): { start: string; end: string } {
  return { start: `${month}-01`, end: `${shiftMonth(month, 1)}-01` };
}

export function formatMonth(month: string, style: "long" | "short" = "long"): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString("en-US", {
    month: style,
    year: style === "long" ? "numeric" : "2-digit",
  });
}

export function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Days in the month, and how many of them have elapsed as of `now` (for pacing). */
export function monthProgress(month: string, now = new Date()): { days: number; elapsed: number } {
  const [year, m] = month.split("-").map(Number);
  const days = new Date(year, m, 0).getDate();
  const current = currentMonth(now);
  if (month < current) return { days, elapsed: days };
  if (month > current) return { days, elapsed: 0 };
  return { days, elapsed: now.getDate() };
}
