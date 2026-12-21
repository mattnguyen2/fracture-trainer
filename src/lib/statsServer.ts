// Server only: password check, session cookie and the Web Analytics API call for /stats.
// Imported by src/app/api/stats/route.ts and nothing else (tests/stats.test.ts holds that).
// Nothing here is ever NEXT_PUBLIC_, returned, or logged.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { buildReport, STATS_ROWS, statsRange, type StatsReport } from "./stats";

export const SESSION_COOKIE = "ft_stats";
export const SESSION_SECONDS = 12 * 60 * 60;
/** Long enough that guessing over the network is hopeless even from many addresses (src/lib/loginLimit.ts locks each one). */
export const MIN_PASSWORD = 16;

export interface StatsConfig { token: string; password: string; projectId: string; teamId?: string }

type Env = Record<string, string | undefined>;

/** Trimmed, because a pasted value often brings a space or line break with it. */
const value = (env: Env, name: string) => env[name]?.trim() ?? "";
const projectOf = (env: Env) => value(env, "STATS_VERCEL_PROJECT_ID") || value(env, "VERCEL_PROJECT_ID");

/** Why /stats is shut, for the server log only: variable names and reasons, never a value or its length. */
export function configProblems(env: Env): string[] {
  const gone = (name: string) => `${name} is ${env[name] === undefined ? "not set" : "blank"}`;
  const problems: string[] = [];
  if (!value(env, "STATS_VERCEL_TOKEN")) problems.push(gone("STATS_VERCEL_TOKEN"));
  if (!value(env, "STATS_PASSWORD")) problems.push(gone("STATS_PASSWORD"));
  else if (value(env, "STATS_PASSWORD").length < MIN_PASSWORD) problems.push(`STATS_PASSWORD is shorter than ${MIN_PASSWORD} characters`);
  if (!projectOf(env)) problems.push(gone("STATS_VERCEL_PROJECT_ID"));
  return problems;
}

/** Null (and /stats stays shut) unless everything is set and the password is long enough. */
export function readConfig(env: Env): StatsConfig | null {
  if (configProblems(env).length) return null;
  return {
    token: value(env, "STATS_VERCEL_TOKEN"),
    password: value(env, "STATS_PASSWORD"),
    projectId: projectOf(env),
    teamId: value(env, "STATS_VERCEL_TEAM_ID") || undefined,
  };
}

const sha = (s: string) => createHash("sha256").update(s).digest();
/** Hashing first makes the lengths equal, so the comparison time says nothing. */
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

export const passwordOk = (given: unknown, c: StatsConfig) => typeof given === "string" && given.length <= 256 && same(given, c.password);

/** Signed with the token and the password, so changing either one signs everyone out. */
const sign = (expires: string, c: StatsConfig) =>
  createHmac("sha256", sha(JSON.stringify(["ft-stats-session", c.token, c.password]))).update(expires).digest("hex");

export function makeSession(c: StatsConfig, nowMs: number): string {
  const expires = String(Math.floor(nowMs / 1000) + SESSION_SECONDS);
  return `${expires}.${sign(expires, c)}`;
}

export function sessionOk(value: string | undefined, c: StatsConfig, nowMs: number): boolean {
  const m = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(value ?? "");
  return !!m && same(m[2], sign(m[1], c)) && Number(m[1]) > nowMs / 1000;
}

const API = "https://api.vercel.com/v1/query/web-analytics/visits";

export async function fetchReport(c: StatsConfig, now: Date, fetcher: typeof fetch = fetch): Promise<StatsReport> {
  const get = async (path: "count" | "aggregate", extra: Record<string, string> = {}) => {
    const q = new URLSearchParams({ projectId: c.projectId, ...(c.teamId && { teamId: c.teamId }), ...statsRange(now), ...extra });
    const res = await fetcher(`${API}/${path}?${q}`, {
      headers: { Authorization: `Bearer ${c.token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    // Status only: the body could name the account.
    if (!res.ok) throw new Error(`Web Analytics API answered ${res.status}`);
    return res.json();
  };
  const limit = String(STATS_ROWS);
  const [totals, days, pages, referrers] = await Promise.all([
    get("count"),
    get("aggregate", { by: "day" }),
    get("aggregate", { by: "requestPath", limit }),
    get("aggregate", { by: "referrerHostname", limit }),
  ]);
  return buildReport({ totals, days, pages, referrers }, now);
}
