import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NAV_LINKS, streakPill } from "@/lib/nav";
import { SHELL_PAGES } from "@/lib/offline";

describe("menu", () => {
  it("links to screens that exist and work offline", () => {
    expect(NAV_LINKS.map((l) => l.label)).toEqual(["Home", "Progress", "Settings", "Credits"]);
    for (const { href } of NAV_LINKS) {
      expect(existsSync(`src/app${href === "/" ? "" : href}/page.tsx`), href).toBe(true);
      expect(SHELL_PAGES).toContain(href);
    }
  });

  it("has its button on every screen it links to", () => {
    for (const f of ["HomeScreen", "dashboard/Dashboard", "settings/SettingsPanel", "attribution/page"]) {
      expect(readFileSync(`src/app/${f}.tsx`, "utf8"), f).toContain("<TopBar>");
    }
  });
});

describe("streak pill", () => {
  it("shows the count, with a cue only until today's set is done", () => {
    expect(streakPill(12, true)).toEqual({ label: "12-day streak", cue: null });
    expect(streakPill(12, false)).toEqual({ label: "12-day streak", cue: "keep it going" });
  });

  it("invites a start instead of showing a zero", () => {
    expect(streakPill(0, false)).toEqual({ label: "Start your streak", cue: null });
  });
});
