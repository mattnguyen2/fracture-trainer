import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isUnder, MODES, NAV_LINKS, SIDEBAR_LINKS, streakPill } from "@/lib/nav";
import { SHELL_PAGES } from "@/lib/offline";

describe("menu", () => {
  it("links to screens that exist and work offline", () => {
    expect(NAV_LINKS.map((l) => l.label)).toEqual(["Home", "3D Identifier", "Progress", "Settings", "Credits"]);
    for (const { href } of NAV_LINKS) {
      expect(existsSync(`src/app${href === "/" ? "" : href}/page.tsx`), href).toBe(true);
      expect(SHELL_PAGES).toContain(href);
    }
  });

  it("has its button on every screen it links to", () => {
    for (const f of ["HomeScreen", "dashboard/Dashboard", "settings/SettingsPanel", "attribution/page", "anatomy/page"]) {
      expect(readFileSync(`src/app/${f}.tsx`, "utf8"), f).toContain("<TopBar>");
    }
  });
});

describe("desktop sidebar", () => {
  it("has every mode and every menu screen once", () => {
    const hrefs = SIDEBAR_LINKS.flat().map((l) => l.href);
    expect(new Set(hrefs)).toEqual(new Set([...MODES, ...NAV_LINKS].map((l) => l.href)));
    expect(hrefs).toHaveLength(new Set(hrefs).size);
    for (const href of hrefs) expect(SHELL_PAGES).toContain(href);
  });

  it("lights one entry on every screen", () => {
    const lit = (path: string) => SIDEBAR_LINKS.flat().filter((l) => isUnder(path, l.href)).map((l) => l.href);
    expect(lit("/learn")).toEqual(["/"]);
    expect(lit("/browse/case/ankle-weber-001")).toEqual(["/browse"]);
    for (const p of SHELL_PAGES) expect(lit(p), p).toHaveLength(1);
  });
});

describe("app icon", () => {
  const svg = readFileSync("public/icons/icon.svg", "utf8");
  it("uses the app's own colors only", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const token = (name: string) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6});`))![1];
    expect(new Set(svg.match(/#[0-9a-f]{3,8}\b/gi))).toEqual(new Set(["canvas", "primary", "accent"].map(token)));
    expect(svg).not.toContain("<text");
  });

  it("ships at every promised size", () => {
    const width = (f: string) => readFileSync(`public/icons/${f}.png`).readUInt32BE(16);
    expect(["icon-192", "icon-512", "icon-maskable-512", "apple-touch-icon"].map(width)).toEqual([192, 512, 512, 180]);
    const ico = readFileSync("src/app/favicon.ico");
    expect([0, 1, 2].map((i) => ico.readUInt8(6 + 16 * i))).toEqual([48, 32, 16]);
  });
});

describe("streak pill", () => {
  it("shows the count, with a cue only until today's set is done", () => {
    expect(streakPill(12, true)).toEqual({ label: "12-day streak", cue: null });
    expect(streakPill(12, false)).toEqual({ label: "12-day streak", cue: "resets 12 am ET" });
  });

  it("invites a start instead of showing a zero", () => {
    expect(streakPill(0, false)).toEqual({ label: "Start your streak", cue: null });
  });
});
