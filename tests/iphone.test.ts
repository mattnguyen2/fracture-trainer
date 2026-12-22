import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isDoubleTap, throwSpeed } from "@/lib/filmZoom";

const css = readFileSync("src/app/globals.css", "utf8");
const screens = (readdirSync("src", { recursive: true }) as string[])
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => [f, readFileSync(`src/${f}`, "utf8")] as const);

describe("iPhone", () => {
  it("draws to the edges and pads every safe area", () => {
    expect(readFileSync("src/app/layout.tsx", "utf8")).toContain('viewportFit: "cover"');
    for (const side of ["top", "left", "right"]) expect(css).toContain(`padding-${side}: env(safe-area-inset-${side})`);
    expect(readFileSync("src/components/Disclaimer.tsx", "utf8")).toContain("env(safe-area-inset-bottom)");
  });

  it("lets a swipe that starts on a film scroll the page, until the film is zoomed", () => {
    expect(css).toMatch(/\.film-frame \{\s*touch-action: pan-y;/);
    expect(css).toMatch(/\.film-frame\[data-zoomed\] \{\s*touch-action: none;/);
  });

  it("sizes films so they do not jump as Safari's toolbar moves, and uses no blur", () => {
    for (const [f, s] of screens) {
      expect(s, f).not.toMatch(/max-h-\[\d+d?vh\]/);
      expect(s, f).not.toMatch(/\bblur-|backdrop-/);
    }
  });

  it("keeps every disclosure row at least 44px tall", () => {
    for (const [f, s] of screens) for (const m of s.matchAll(/<summary className="([^"]*)"/g)) expect(m[1], f).toContain("min-h-11");
  });

  it("keeps hover effects off touch screens", () => {
    const hover = css.indexOf(":hover");
    expect(hover).toBeGreaterThan(css.indexOf("@media (hover: hover) and (pointer: fine)"));
  });
});

describe("film gestures", () => {
  it("tells a double tap from two separate taps", () => {
    const a = { x: 100, y: 100, t: 0 };
    expect(isDoubleTap(a, { x: 110, y: 95, t: 250 })).toBe(true);
    expect(isDoubleTap(a, { x: 110, y: 95, t: 400 })).toBe(false);
    expect(isDoubleTap(a, { x: 180, y: 100, t: 200 })).toBe(false);
    expect(isDoubleTap(null, a)).toBe(false);
  });

  it("throws at finger speed, and not at all after a pause", () => {
    const trail = [{ x: 0, y: 0, t: 0 }, { x: 40, y: -20, t: 80 }];
    expect(throwSpeed(trail, 90)).toEqual({ x: 0.5, y: -0.25 });
    expect(throwSpeed(trail, 200)).toEqual({ x: 0, y: 0 });
    expect(throwSpeed([], 0)).toEqual({ x: 0, y: 0 });
  });
});
