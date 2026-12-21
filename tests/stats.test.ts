// Private /stats: shut without a password, token never leaves the server, nothing saved offline.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { pageViewOnly } from "@/lib/analytics";
import { precacheUrls, swStrategy } from "@/lib/offline";
import { buildReport, STATS_DAYS, statsRange } from "@/lib/stats";
import { configProblems, fetchReport, makeSession, MIN_PASSWORD, passwordOk, readConfig, SESSION_SECONDS, sessionOk, type StatsConfig } from "@/lib/statsServer";

const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "src");
const c: StatsConfig = { token: "tok_secret", password: "correct horse battery", projectId: "prj_x", teamId: "team_x" };
const NOW = new Date("2026-12-21T22:30:00Z");

describe("gate", () => {
  it("stays shut unless token, project and a long enough password are set", () => {
    const env = { STATS_VERCEL_TOKEN: "t", STATS_PASSWORD: "x".repeat(MIN_PASSWORD), STATS_VERCEL_PROJECT_ID: "p" };
    expect(readConfig(env)).toMatchObject({ token: "t", projectId: "p" });
    for (const k of Object.keys(env)) expect(readConfig({ ...env, [k]: undefined }), k).toBeNull();
    expect(readConfig({ ...env, STATS_PASSWORD: "x".repeat(MIN_PASSWORD - 1) })).toBeNull();
  });

  it("logs which variable is wrong and why, never a value or its length", () => {
    const env = { STATS_VERCEL_TOKEN: "tok_CANARY", STATS_PASSWORD: "CANARY", STATS_VERCEL_PROJECT_ID: "prj_CANARY" };
    expect(configProblems(env)).toEqual(["STATS_PASSWORD is shorter than 16 characters"]);
    expect(configProblems({ ...env, STATS_VERCEL_TOKEN: " ", STATS_PASSWORD: undefined, STATS_VERCEL_PROJECT_ID: "" })).toEqual([
      "STATS_VERCEL_TOKEN is blank", "STATS_PASSWORD is not set", "STATS_VERCEL_PROJECT_ID is blank",
    ]);
    expect(configProblems(env).join()).not.toContain("CANARY");
  });

  it("ignores whitespace pasted around a value, and a blank project ID falls back to Vercel's own", () => {
    const env = { STATS_VERCEL_TOKEN: "t\n", STATS_PASSWORD: ` ${"x".repeat(MIN_PASSWORD)}\n`, STATS_VERCEL_PROJECT_ID: "", VERCEL_PROJECT_ID: "p" };
    expect(readConfig(env)).toEqual({ token: "t", password: "x".repeat(MIN_PASSWORD), projectId: "p", teamId: undefined });
    expect(readConfig({ ...env, STATS_PASSWORD: "x".repeat(MIN_PASSWORD - 1) + " " })).toBeNull();
  });

  it("accepts only the exact password", () => {
    expect(passwordOk(c.password, c)).toBe(true);
    for (const bad of ["", "correct horse batter", c.password + " ", null, undefined, 1, { a: 1 }, "x".repeat(300)]) expect(passwordOk(bad, c)).toBe(false);
  });

  it("sessions expire, cannot be edited, and die when the password or token changes", () => {
    const now = NOW.getTime();
    const s = makeSession(c, now);
    expect(sessionOk(s, c, now)).toBe(true);
    expect(sessionOk(s, c, now + SESSION_SECONDS * 1000)).toBe(false);
    const [exp, mac] = s.split(".");
    expect(sessionOk(`${Number(exp) + 999}.${mac}`, c, now)).toBe(false);
    expect(sessionOk(s, { ...c, password: "another long password" }, now)).toBe(false);
    expect(sessionOk(s, { ...c, token: "other" }, now)).toBe(false);
    for (const bad of [undefined, "", "x", `${exp}.`, "9999999999." + "0".repeat(64)]) expect(sessionOk(bad, c, now)).toBe(false);
    expect(s).not.toContain(c.token);
  });
});

describe("report", () => {
  const day = (d: string, v: number) => ({ timestamp: `${d}T00:00:00.000Z`, visitors: v, pageviews: v * 2 });
  const raw = {
    totals: { data: { visitors: 3, pageviews: 6 } },
    days: { data: [day("2026-11-21", 9), day("2026-11-22", 0), day("2026-12-21", 3), day("2026-12-22", 0)] },
    pages: { data: [{ requestPath: "/learn", visitors: 1, pageviews: 1, projectName: "hidden" }, { requestPath: "/", visitors: 2, pageviews: 5 }] },
    referrers: { data: [{ referrerHostname: "", visitors: 3, pageviews: 6 }] },
  };

  it("covers 30 UTC days including today", () => {
    expect(statsRange(NOW)).toEqual({ since: "2026-11-22T00:00:00.000Z", until: "2026-12-22T00:00:00.000Z" });
    expect(STATS_DAYS).toBe(30);
  });

  it("trims extra days, sorts by views, names blank referrers, copies only what is shown", () => {
    const r = buildReport(raw, NOW);
    expect(r.days.map((d) => d.day)).toEqual(["2026-11-22", "2026-12-21"]);
    expect(r.pages.map((p) => p.label)).toEqual(["/", "/learn"]);
    expect(r.referrers[0].label).toBe("Direct or unknown");
    expect(JSON.stringify(r)).not.toContain("hidden");
    expect(() => buildReport({ ...raw, pages: { error: "x" } }, NOW)).toThrow();
  });

  it("sends the token only to api.vercel.com, in a header, and leaks nothing on failure", async () => {
    const bodies = [raw.totals, raw.days, raw.pages, raw.referrers];
    const ok = vi.fn(async (...a: Parameters<typeof fetch>) => {
      const by = new URL(String(a[0])).searchParams.get("by");
      return Response.json(bodies[[null, "day", "requestPath", "referrerHostname"].indexOf(by)]);
    });
    expect(await fetchReport(c, NOW, ok)).toEqual(buildReport(raw, NOW));
    expect(ok).toHaveBeenCalledTimes(4);
    for (const [url, init] of ok.mock.calls) {
      expect(new URL(String(url)).origin).toBe("https://api.vercel.com");
      expect(String(url)).not.toContain(c.token);
      expect(new Headers(init!.headers).get("authorization")).toBe(`Bearer ${c.token}`);
    }
    const fail = async () => new Response(`team_x ${c.token}`, { status: 403 });
    await expect(fetchReport(c, NOW, fail)).rejects.toThrow(/^Web Analytics API answered 403$/);
  });
});

describe("the token never reaches the browser", () => {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f));
  const read = (f: string) => readFileSync(join(SRC, f), "utf8");
  it("only the API route imports the server module, and only it names the variables", () => {
    expect(files.filter((f) => /from "[^"]*statsServer"/.test(read(f)))).toEqual([join("app", "api", "stats", "route.ts")]);
    expect(files.filter((f) => /STATS_(VERCEL|PASSWORD)/.test(read(f)))).toEqual([join("lib", "statsServer.ts")]);
    expect(read(join("app", "api", "stats", "route.ts"))).not.toContain("use client");
    for (const f of files) expect(read(f), f).not.toMatch(/NEXT_PUBLIC_\w*(TOKEN|PASSWORD|STATS)/);
    expect(readFileSync(join(ROOT, "next.config.ts"), "utf8")).not.toMatch(/STATS_/);
  });

  it(".env.example holds names, not values", () => {
    for (const line of readFileSync(join(ROOT, ".env.example"), "utf8").split("\n")) expect(line).toMatch(/^(#.*|[A-Z_]+=)?$/);
  });
});

describe("private", () => {
  it("is never saved offline, counted, or linked", () => {
    const origin = "https://ft.example";
    for (const [path, mode] of [["/stats", "navigate"], ["/api/stats", "cors"]]) {
      expect(swStrategy({ method: "GET", mode, url: origin + path, origin, rsc: false })).toBe("passthrough");
    }
    expect(precacheUrls([], existsSync)).not.toContain("/stats");
    expect(pageViewOnly({ type: "pageview", url: `${origin}/stats` })).toBeNull();
    const linked = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && /href="\/stats/.test(readFileSync(join(SRC, f), "utf8")));
    expect(linked).toEqual([]);
  });
});
