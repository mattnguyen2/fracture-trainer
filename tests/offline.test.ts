import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCases } from "@/lib/content";
import { precacheUrls, SHELL_ASSETS, SHELL_PAGES, swStrategy, type RequestInfo } from "@/lib/offline";
import { buildServiceWorker } from "@/lib/serviceWorker";
import type { Case } from "@/lib/types";

function makeCase(src: string, views: string[] = [], id = src.replace(/\W/g, "")): Case {
  return {
    id,
    image: {
      src,
      alt: "x",
      attributionId: "attr-0001",
      views: views.map((v) => ({ label: v, src: v, alt: v, attributionId: "attr-0001" })),
    },
    reveal: { annotations: [], scienceCard: {} as never, pearl: "" },
  } as unknown as Case;
}

describe("precacheUrls", () => {
  it("lists shell pages, shell assets, every existing film once, then every Browse study page", () => {
    const cases = [
      makeCase("/images/a.webp", ["/images/a.webp", "/images/a-lat.webp"], "case-1"),
      makeCase("/images/a.webp", [], "case-2"),
    ];
    expect(precacheUrls(cases, () => true)).toEqual([
      ...SHELL_PAGES,
      ...SHELL_ASSETS,
      "/images/a.webp",
      "/images/a-lat.webp",
      "/browse/case/case-1",
      "/browse/case/case-2",
    ]);
  });

  it("skips films with no file yet (pending license check)", () => {
    const cases = [makeCase("/images/here.webp"), makeCase("/images/missing.webp")];
    const urls = precacheUrls(cases, (p) => p === "/images/here.webp");
    expect(urls).toContain("/images/here.webp");
    expect(urls).not.toContain("/images/missing.webp");
  });

  it("every shell asset exists in public/ or is generated", () => {
    for (const a of SHELL_ASSETS) {
      if (a === "/manifest.webmanifest" || a === "/favicon.ico") continue; // src/app/manifest.ts, src/app/favicon.ico
      expect(existsSync(join(__dirname, "../public", a)), a).toBe(true);
    }
  });

  it("real content: the daily-set pages and Learn are always saved", () => {
    const urls = precacheUrls(loadCases(), (p) => existsSync(join(__dirname, "../public", p)));
    expect(urls).toEqual(expect.arrayContaining(["/", "/learn", "/rounds", "/browse", "/settings", "/attribution"]));
    // Browse works offline for every case, including ones whose film is still pending.
    for (const c of loadCases()) expect(urls).toContain(`/browse/case/${c.id}`);
  });
});

describe("swStrategy", () => {
  const origin = "https://ft.example";
  const req = (over: Partial<RequestInfo>): RequestInfo => ({
    method: "GET",
    mode: "no-cors",
    url: `${origin}/`,
    origin,
    rsc: false,
    ...over,
  });

  it("page loads are network-first with a saved fallback", () => {
    expect(swStrategy(req({ mode: "navigate", url: `${origin}/learn` }))).toBe("page");
  });

  it("build files and films are cache-first", () => {
    expect(swStrategy(req({ url: `${origin}/_next/static/chunks/abc.js` }))).toBe("cache-first");
    expect(swStrategy(req({ url: `${origin}/images/ankle-weber-001.webp` }))).toBe("cache-first");
  });

  it("RSC navigation data is never cached (header or _rsc query)", () => {
    expect(swStrategy(req({ url: `${origin}/learn`, rsc: true }))).toBe("passthrough");
    expect(swStrategy(req({ url: `${origin}/learn?_rsc=1x2y` }))).toBe("passthrough");
  });

  it("ignores non-GET, cross-origin, the worker itself and other /_next requests", () => {
    expect(swStrategy(req({ method: "POST" }))).toBe("passthrough");
    expect(swStrategy(req({ url: "https://cdn.other.example/x.png" }))).toBe("passthrough");
    expect(swStrategy(req({ url: `${origin}/sw.js` }))).toBe("passthrough");
    expect(swStrategy(req({ url: `${origin}/_next/image?url=x` }))).toBe("passthrough");
  });

  it("other same-origin files are network-first", () => {
    expect(swStrategy(req({ url: `${origin}/manifest.webmanifest` }))).toBe("network-first");
    expect(swStrategy(req({ url: `${origin}/icons/icon-192.png` }))).toBe("network-first");
  });
});

describe("buildServiceWorker", () => {
  const script = buildServiceWorker({ version: "abc123", precache: ["/", "/learn", "/images/a.webp"] });

  it("is valid JavaScript", () => {
    expect(() => new Function(script)).not.toThrow();
  });

  it("names the cache by version and embeds the precache list", () => {
    expect(script).toContain('const VERSION = "abc123"');
    expect(script).toContain('["/","/learn","/images/a.webp"]');
  });

  it("the offline fallback page carries the disclaimer", () => {
    expect(script).toContain("Educational tool built by a medical student. Not for clinical use.");
  });

  it("inlined strategy behaves like the module export", () => {
    const fn = new Function(`${script.match(/const swStrategy = ([\s\S]*?);\n\n/)![1]}; return swStrategy;`)();
    const r: RequestInfo = { method: "GET", mode: "navigate", url: "https://a.b/learn", origin: "https://a.b", rsc: false };
    expect(fn(r)).toBe("page");
  });
});
