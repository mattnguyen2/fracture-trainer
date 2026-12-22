import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clampView, FIT, MAX_SCALE, zoomAbout } from "@/lib/filmZoom";
import { flowProgress, flowReducer, initFlow, type FlowAction } from "@/lib/learnFlow";

const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
const read = (f: string) => readFileSync(`src/${f}`, "utf8");
const src = read("lib/motion.ts");

describe("motion", () => {
  it("keeps GSAP in one module, without ScrollTrigger or other plugins", () => {
    const importers = files.filter((f) => /from "(gsap|@gsap\/)/.test(read(f)));
    expect(importers).toEqual(["lib/motion.ts"]);
    expect(src).not.toMatch(/from "gsap\//);
  });

  it("starts every tween inside the reduced-motion check", () => {
    const hooks = src.split("useGSAP(\n").slice(1).map((h) => h.split("\nexport function")[0]);
    expect(hooks.length).toBe(11);
    for (const h of hooks) {
      const guard = h.indexOf("matchMedia().add(MOTION_OK");
      const tween = h.search(/\.(from|to|fromTo)\(|\.timeline\(|\brise\(/);
      expect(guard).toBeGreaterThan(-1);
      expect(tween).toBeGreaterThan(guard);
    }
    expect(src).toContain('MOTION_OK = "(prefers-reduced-motion: no-preference)"');
    // Film zoom starts from a tap, not a render, so it checks for itself.
    expect(src).toMatch(/if \(motionOK\(\)\) \{\s*gsap\.to\(/);
  });

  it("animates opacity and transforms only, so layout never moves", () => {
    const tweens = src.replace(/Object\.assign\(ghost\.style, \{.*\}\);/, ""); // the ghost's fixed box, set once
    expect(tweens).not.toMatch(/\b(height|width|margin|padding|top|left|autoAlpha|visibility): /);
  });

  it("states both ends of every entrance, so an interrupted one cannot end half faded", () => {
    expect(src).not.toMatch(/\b(gsap|tl)\.from\(|^\s*\.from\(/m);
  });

  it("animates nothing in CSS but transforms and opacity", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const m of css.matchAll(/transition: ([a-z-]+)/g)) expect(m[1]).toBe("scale");
    for (const k of css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)) {
      for (const d of k[1].matchAll(/([a-z-]+):/g)) expect(["transform", "translate", "opacity"]).toContain(d[1]);
    }
    for (const f of files) expect(read(f), f).not.toMatch(/\btransition-(colors|all|shadow)\b|"transition /);
  });

  it("clears the pause timers when a screen is left, so an old tap cannot move it later", () => {
    for (const f of ["app/learn/LearnSession.tsx", "app/rounds/RoundsSession.tsx"]) expect(read(f), f).toContain("clearTimeout(beat.current)");
  });

  it("never tweens perspective, which would warp a flipping card and then drop its transform", () => {
    for (const from of src.matchAll(/\.from\([^;]*/g)) expect(from[0]).not.toContain("transformPerspective");
  });

  it("never grades an answer in Rounds", () => {
    expect(read("app/rounds/RoundsSession.tsx")).toMatch(/<AnswerOptions .*correct=\{null\}/);
  });
});

describe("film zoom", () => {
  const film = { w: 300, h: 300 };
  const frame = { w: 358, h: 300 };

  it("holds the point under the fingers still", () => {
    const at = { x: 40, y: -30 };
    const v = zoomAbout(FIT, 3, at, film, frame);
    expect((at.x - v.x) / v.scale).toBeCloseTo(at.x);
    expect((at.y - v.y) / v.scale).toBeCloseTo(at.y);
  });

  it("stays between fit and the maximum, and comes back centered", () => {
    const deep = zoomAbout(FIT, 100, { x: 100, y: 100 }, film, frame);
    expect(deep.scale).toBe(MAX_SCALE);
    expect(zoomAbout(deep, 0.001, { x: 100, y: 100 }, film, frame)).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it("cannot be dragged out of its frame", () => {
    expect(clampView({ scale: 2, x: 9999, y: -9999 }, film, frame)).toEqual({ scale: 2, x: 121, y: -150 });
  });
});

describe("set progress", () => {
  const key = () => [0, 0, 0, 0];
  for (const mode of ["standard", "paired"] as const) {
    it(`only moves forward, and is full only at the summary (${mode})`, () => {
      let s = initFlow(["a", "b"]);
      const seen = [flowProgress(s)];
      const go = (a: FlowAction) => {
        s = flowReducer(s, a, key);
        seen.push(flowProgress(s));
      };
      for (let i = 0; i < 2; i++) {
        go({ type: "begin", mode });
        for (let q = 0; q < s.answers.length; q++) {
          go({ type: "answer", authoredIndex: 0 });
          go({ type: "continue" });
        }
        go({ type: "continue" });
        go({ type: "confidence", confidence: "certain" });
      }
      expect(seen[0]).toBe(0);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(seen.filter((p) => p === 1)).toHaveLength(1);
      expect(seen.at(-1)).toBe(1);
    });
  }
});
