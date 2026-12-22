import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
const read = (f: string) => readFileSync(`src/${f}`, "utf8");

describe("motion", () => {
  it("keeps GSAP in one module, without ScrollTrigger or other plugins", () => {
    const importers = files.filter((f) => /from "(gsap|@gsap\/)/.test(read(f)));
    expect(importers).toEqual(["lib/motion.ts"]);
    expect(read("lib/motion.ts")).not.toMatch(/from "gsap\//);
  });

  it("starts every tween inside the reduced-motion check", () => {
    const src = read("lib/motion.ts");
    const hooks = src.split("useGSAP(\n").slice(1);
    expect(hooks.length).toBe(3);
    for (const h of hooks) {
      const guard = h.indexOf("matchMedia().add(MOTION_OK");
      const tween = h.search(/\.(from|to|fromTo)\(|\.timeline\(/);
      expect(guard).toBeGreaterThan(-1);
      expect(tween).toBeGreaterThan(guard);
    }
    expect(src).toContain('MOTION_OK = "(prefers-reduced-motion: no-preference)"');
  });

  it("animates opacity and transforms only, so layout never moves", () => {
    expect(read("lib/motion.ts")).not.toMatch(/\b(height|width|margin|padding|top|left|autoAlpha|visibility):/);
  });
});
