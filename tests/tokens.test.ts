import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");
const names = (kind: string) => [...css.matchAll(new RegExp(`--${kind}-([a-z0-9]+):`, "g"))].map((m) => m[1]);
const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));

describe("design tokens", () => {
  it("has one locked type scale", () => {
    expect(css).toContain("--text-*: initial;");
    const sizes = names("text");
    expect(sizes).toEqual(["xs", "sm", "base", "lg", "xl", "2xl", "3xl"]);
    for (const f of files) {
      const s = readFileSync(`src/${f}`, "utf8");
      for (const m of s.matchAll(/\btext-(\d?(?:xs|sm|base|lg|xl))\b/g)) expect(sizes, f).toContain(m[1]);
      expect(s, f).not.toMatch(/\btext-\[[\d.]+(px|r?em)/);
      // Labels are sentence case: size and weight carry them.
      expect(s, f).not.toMatch(/\buppercase\b|\btracking-(wide|wider|widest)\b/);
    }
  });

  it("has one set of corners", () => {
    expect(css).toContain("--radius-*: initial;");
    const allowed = [...names("radius"), "full"];
    for (const f of files) {
      for (const m of readFileSync(`src/${f}`, "utf8").matchAll(/(?<=[\s"`:])rounded(?:-(?:[tblrse]{1,2}))?(?:-([a-z0-9[\]]+))?(?=[\s"`])/g)) {
        expect(allowed, `${f}: ${m[0]}`).toContain(m[1]);
      }
    }
  });
});
