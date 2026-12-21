// Shapes for the private /stats page. Pure: no secrets, no network (that is src/lib/statsServer.ts).

export const STATS_DAYS = 30;
export const STATS_ROWS = 10;

export interface Count { pageviews: number; visitors: number }
export interface StatsReport {
  /** UTC days, oldest first, YYYY-MM-DD. */
  days: ({ day: string } & Count)[];
  totals: Count;
  pages: ({ label: string } & Count)[];
  referrers: ({ label: string } & Count)[];
}

/** The last STATS_DAYS UTC days. Ends at the next midnight: the API cuts a long range to whole days, which would drop today. */
export function statsRange(now: Date): { since: string; until: string } {
  const midnight = (offset: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString();
  return { since: midnight(1 - STATS_DAYS), until: midnight(1) };
}

/** Shown when the server refuses a sign-in with 429. */
export function lockedMessage(retryAfter: unknown): string {
  const minutes = Math.ceil(Number(retryAfter) / 60);
  const wait = minutes > 0 && minutes <= 60 ? `, in about ${minutes === 1 ? "1 minute" : `${minutes} minutes`}` : "";
  return `Too many wrong passwords. Try again later${wait}.`;
}

const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const rec = (x: unknown): Record<string, unknown> => (typeof x === "object" && x !== null ? (x as Record<string, unknown>) : {});
const count = (x: unknown): Count => ({ pageviews: num(rec(x).pageviews), visitors: num(rec(x).visitors) });
const rows = (body: unknown): unknown[] => {
  const data = rec(body).data;
  if (!Array.isArray(data)) throw new Error("unexpected Web Analytics response");
  return data;
};

/** Turns the four Web Analytics API responses into the report, copying only the fields shown. */
export function buildReport(raw: { totals: unknown; days: unknown; pages: unknown; referrers: unknown }, now: Date): StatsReport {
  const { since } = statsRange(now);
  const by = (body: unknown, key: string, blank: string) =>
    rows(body)
      .map((r) => ({ label: String(rec(r)[key] ?? "") || blank, ...count(r) }))
      .sort((a, b) => b.pageviews - a.pageviews);
  const totals = rec(raw.totals).data;
  if (typeof totals !== "object" || totals === null) throw new Error("unexpected Web Analytics response");
  return {
    totals: count(totals),
    // The API rounds the range outward, so trim to the days asked for.
    days: rows(raw.days)
      .map((r) => ({ day: String(rec(r).timestamp ?? "").slice(0, 10), ...count(r) }))
      .filter((d) => d.day >= since.slice(0, 10) && d.day <= now.toISOString().slice(0, 10)),
    pages: by(raw.pages, "requestPath", "Unknown page"),
    referrers: by(raw.referrers, "referrerHostname", "Direct or unknown"),
  };
}
