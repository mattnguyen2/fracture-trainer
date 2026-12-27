import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");
const token = (name: string) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6});`))![1];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `over` at `alpha` on top of `under`. */
const mix = (over: string, under: string, alpha: number) => rgb(over).map((v, i) => v * alpha + rgb(under)[i] * (1 - alpha));
const luminance = (c: number[]) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("palette", () => {
  it("passes WCAG AA for every text color on every surface", () => {
    for (const text of ["ink", "muted", "primary", "correct", "accent", "danger", "sky"]) {
      for (const under of ["canvas", "surface", "raised"]) {
        // Danger is not used as text on raised surfaces.
        if (text === "danger" && under === "raised") continue;
        expect(contrast(rgb(token(text)), rgb(token(under))), `${text} on ${under}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast(rgb(token("on-primary")), rgb(token("primary")))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(rgb(token("canvas")), rgb(token("accent")))).toBeGreaterThanOrEqual(4.5);
  });

  it("passes on tinted panels too", () => {
    const on = (text: string, tint: string, alpha: number) => contrast(rgb(token(text)), mix(token(tint), token("canvas"), alpha));
    expect(on("danger", "danger", 0.15)).toBeGreaterThanOrEqual(4.5);
    expect(on("ink", "danger", 0.25)).toBeGreaterThanOrEqual(4.5);
    expect(on("accent", "accent", 0.1)).toBeGreaterThanOrEqual(4.5);
    expect(on("correct", "correct", 0.15)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps mint for the button that moves on, and nothing else", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    for (const f of files) {
      const s = readFileSync(`src/${f}`, "utf8");
      expect(s, f).not.toMatch(/\b(text|border|ring|outline|from|to|stroke|fill)-primary\b|bg-primary\//);
      for (const line of s.split("\n").filter((l) => /\bbg-primary\b/.test(l))) expect(line, f).toMatch(/text-on-primary/);
    }
  });

  it("is the only source of color, with true black kept for the film viewer", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    for (const f of files) {
      const s = readFileSync(`src/${f}`, "utf8");
      expect(s, f).not.toMatch(/-(zinc|gray|slate|neutral|amber|emerald|green|red|rose|sky|violet)-\d/);
      if (f !== "components/FilmViewer.tsx") expect(s, f).not.toMatch(/\bbg-black/);
    }
  });

  it("matches the installed app's chrome", () => {
    for (const f of ["src/app/layout.tsx", "src/app/manifest.ts", "src/lib/serviceWorker.ts"]) {
      expect(readFileSync(f, "utf8"), f).toContain(token("canvas"));
      expect(readFileSync(f, "utf8"), f).not.toContain("#09090b");
    }
  });
});
