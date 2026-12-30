// Calendar-day helpers on "YYYY-MM-DD" strings. All arithmetic is done in UTC so
// daylight-saving changes never shift a day. "Today" is always passed in, never read here.

const DAY_MS = 86_400_000;

function toUtcMs(day: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) throw new Error(`Invalid day string: ${day}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return fromUtcMs(toUtcMs(day) + n * DAY_MS);
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

const EASTERN = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/**
 * The app's day for a given instant: the date in New York, wherever the user is, so the daily set, reviews
 * and streak turn over at midnight Eastern for everyone. Call only from event handlers or effects.
 */
export function easternDay(d: Date): string {
  const part = Object.fromEntries(EASTERN.formatToParts(d).map((p) => [p.type, p.value]));
  return `${part.year}-${part.month}-${part.day}`;
}

/** The date on the user's own clock, for naming files only. The app's day is easternDay. */
export function localDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
