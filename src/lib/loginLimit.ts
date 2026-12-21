// Server only: locks an address out of the /stats sign-in after too many wrong passwords.
// Counts live in a shared store (Vercel Runtime Cache) so every server instance sees them, and in
// memory so that parallel guesses, or a store that is down, cannot skip the count on one instance.

import { createHmac } from "node:crypto";

export const MAX_FAILS = 5;
export const LOCK_SECONDS = 60 * 60;

/** `until`: when the count is forgotten, one hour after the latest counted failure. */
interface Tally { fails: number; until: number }

export interface TallyStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: Tally, options: { ttl: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export type Attempt = { result: "ok" } | { result: "wrong" } | { result: "locked"; retryAfter: number };

/** One IPv6 customer usually holds a whole /64, so that is counted as one address. */
function network(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...zeros, ...right].slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

/** A keyed hash, so no address is ever stored. */
export const addressKey = (ip: string | undefined, secret: string) =>
  createHmac("sha256", secret).update(`ft-stats-login:${network(ip ?? "unknown")}`).digest("hex");

const isTally = (x: unknown): x is Tally =>
  typeof x === "object" && x !== null && Number.isFinite((x as Tally).fails) && Number.isFinite((x as Tally).until);

export function makeLoginLimit(store: TallyStore) {
  const memory = new Map<string, Tally>();
  /** The memory count still works if the store does not. */
  const quietly = async <T>(work: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await work();
    } catch {
      console.error("stats: login limit store failed, counting in memory only");
    }
  };

  /** Checks one password. A locked address is refused even with the right one, and does not extend its lock. */
  return async function attempt(key: string, passwordIsRight: boolean, clock: () => number = Date.now): Promise<Attempt> {
    const shared = await quietly(() => store.get(key));

    // No await from here until memory is updated, so parallel requests are counted one by one.
    const now = clock();
    for (const [k, t] of memory) if (t.until <= now) memory.delete(k);
    const known = [memory.get(key), shared].filter(isTally).filter((t) => t.until > now);
    const last = known.sort((a, b) => b.fails - a.fails || b.until - a.until)[0];
    if (last && last.fails >= MAX_FAILS) return { result: "locked", retryAfter: Math.ceil((last.until - now) / 1000) };
    if (passwordIsRight) {
      memory.delete(key);
      if (last) await quietly(() => store.delete(key));
      return { result: "ok" };
    }
    const next = { fails: (last?.fails ?? 0) + 1, until: now + LOCK_SECONDS * 1000 };
    memory.set(key, next);
    await quietly(() => store.set(key, next, { ttl: LOCK_SECONDS }));
    return next.fails >= MAX_FAILS ? { result: "locked", retryAfter: LOCK_SECONDS } : { result: "wrong" };
  };
}
