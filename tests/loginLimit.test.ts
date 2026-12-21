// /stats sign-in: 5 wrong passwords lock the address for an hour, on the server.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { addressKey, LOCK_SECONDS, makeLoginLimit, MAX_FAILS, type TallyStore } from "@/lib/loginLimit";
import { lockedMessage } from "@/lib/stats";

const HOUR = LOCK_SECONDS * 1000;

function fakeStore() {
  const data = new Map<string, unknown>();
  const store: TallyStore = {
    get: async (k) => data.get(k) ?? null,
    set: async (k, v) => void data.set(k, v),
    delete: async (k) => void data.delete(k),
  };
  return { data, store };
}

describe("login limit", () => {
  it("is 5 tries and 1 hour", () => expect([MAX_FAILS, LOCK_SECONDS]).toEqual([5, 3600]));

  it("locks on the fifth failure, refuses the right password, and opens after exactly an hour", async () => {
    const attempt = makeLoginLimit(fakeStore().store);
    for (let i = 0; i < 4; i++) expect(await attempt("a", false, () => 0)).toEqual({ result: "wrong" });
    expect(await attempt("a", false, () => 0)).toEqual({ result: "locked", retryAfter: 3600 });
    // A try during the lock does not extend it.
    expect(await attempt("a", false, () => HOUR / 2)).toEqual({ result: "locked", retryAfter: 1800 });
    expect(await attempt("a", true, () => HOUR - 1)).toEqual({ result: "locked", retryAfter: 1 });
    expect(await attempt("a", true, () => HOUR)).toEqual({ result: "ok" });
  });

  it("locks one address, not the others", async () => {
    const attempt = makeLoginLimit(fakeStore().store);
    for (let i = 0; i < 5; i++) await attempt("a", false, () => 0);
    expect(await attempt("b", true, () => 0)).toEqual({ result: "ok" });
  });

  it("a successful sign-in clears the count", async () => {
    const attempt = makeLoginLimit(fakeStore().store);
    for (let i = 0; i < 4; i++) await attempt("a", false, () => 0);
    await attempt("a", true, () => 0);
    for (let i = 0; i < 4; i++) expect((await attempt("a", false, () => 0)).result).toBe("wrong");
  });

  it("holds across server instances", async () => {
    const { store } = fakeStore();
    for (let i = 0; i < 5; i++) await makeLoginLimit(store)("a", false, () => 0);
    expect((await makeLoginLimit(store)("a", true, () => 0)).result).toBe("locked");
  });

  it("counts parallel guesses one by one", async () => {
    const attempt = makeLoginLimit(fakeStore().store);
    const results = await Promise.all(Array.from({ length: 20 }, () => attempt("a", false, () => 0)));
    expect(results.filter((r) => r.result === "wrong")).toHaveLength(4);
  });

  it("still locks when the store is down or returns junk", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const down = async () => Promise.reject(new Error("down"));
    const junk = { ...fakeStore().store, get: async () => ({ fails: "x" }) };
    for (const store of [{ get: down, set: down, delete: down }, junk]) {
      const attempt = makeLoginLimit(store);
      for (let i = 0; i < 5; i++) await attempt("a", false, () => 0);
      expect((await attempt("a", true, () => 0)).result).toBe("locked");
    }
    log.mockRestore();
  });

  it("keys hide the address and treat an IPv6 /64 as one", () => {
    const key = (ip?: string) => addressKey(ip, "s");
    expect(key("203.0.113.7")).toMatch(/^[0-9a-f]{64}$/);
    expect(key("203.0.113.7")).not.toBe(key("203.0.113.8"));
    expect(key("203.0.113.7")).not.toBe(addressKey("203.0.113.7", "other"));
    expect(key("2001:db8:1:2::1")).toBe(key("2001:0db8:1:2:aaaa:bbbb:cccc:dddd"));
    expect(key("2001:db8::1")).toBe(key("2001:db8:0:0:9::"));
    expect(key("2001:db8:1:2::1")).not.toBe(key("2001:db8:1:3::1"));
    expect(key("::ffff:203.0.113.7")).not.toBe(key("::ffff:203.0.113.8"));
  });

  it("says to try again later, and for how long when known", () => {
    expect(lockedMessage("3600")).toBe("Too many wrong passwords. Try again later, in about 60 minutes.");
    expect(lockedMessage("5")).toBe("Too many wrong passwords. Try again later, in about 1 minute.");
    expect(lockedMessage(null)).toBe("Too many wrong passwords. Try again later.");
  });
});

describe("POST /api/stats", () => {
  const PASSWORD = "correct horse battery";
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("STATS_VERCEL_TOKEN", "tok");
    vi.stubEnv("STATS_PASSWORD", PASSWORD);
    vi.stubEnv("STATS_VERCEL_PROJECT_ID", "prj");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("answers 429 with Retry-After from the fifth wrong password, and gives no cookie even for the right one", async () => {
    const { POST } = await import("@/app/api/stats/route");
    const signIn = async (password: string, ip: string) => {
      const res = POST(new NextRequest("https://ft.example/api/stats", { method: "POST", headers: { "x-real-ip": ip }, body: JSON.stringify({ password }) }));
      await vi.advanceTimersByTimeAsync(500);
      return res;
    };
    for (let i = 0; i < 4; i++) expect((await signIn("nope", "203.0.113.7")).status).toBe(401);
    expect((await signIn("nope", "203.0.113.7")).status).toBe(429);
    const locked = await signIn(PASSWORD, "203.0.113.7");
    expect(locked.status).toBe(429);
    expect(Number(locked.headers.get("Retry-After"))).toBeGreaterThan(3500);
    expect(locked.headers.get("set-cookie")).toBeNull();
    expect((await signIn(PASSWORD, "203.0.113.8")).status).toBe(200);
    vi.setSystemTime(Date.now() + HOUR);
    expect((await signIn(PASSWORD, "203.0.113.7")).status).toBe(200);
  });
});
