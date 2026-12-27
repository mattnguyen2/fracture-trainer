import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DURATION } from "@/lib/motionTokens";
import {
  BRO_ALL_PATIENTS,
  BRO_DONE_TODAY,
  BRO_FIRST_CASE,
  BRO_IDLE,
  BRO_REST_DAY,
  BRO_SET_COMPLETE,
  FAST_CORRECT_MS,
  answerTime,
  fastCorrectMs,
  revealReaction,
} from "@/lib/mascot";

describe("mascot reactions", () => {
  it("idles on home with a bone shoulder press and Ready?", () => {
    expect(BRO_IDLE).toEqual({ pose: "press", line: "Ready?" });
  });

  it("correct at normal speed: thumbs up, Nice.", () => {
    expect(revealReaction([true, true, true], 12000)).toEqual({ pose: "thumbs", line: "Nice." });
    expect(revealReaction([true, true, true], FAST_CORRECT_MS)).toMatchObject({ pose: "thumbs" }); // 5 s is not under 5 s
    expect(revealReaction([true, true, true], null)).toMatchObject({ pose: "thumbs" }); // unknown timing never celebrates
  });

  it("correct in under 5 seconds: jump, ANCEF!, screen shake", () => {
    expect(revealReaction([true, true, true], 4999)).toEqual({ pose: "jump", line: "ANCEF!", screenShake: true });
    expect(revealReaction([false, true, true], 3000).pose).toBe("jump"); // locate is warm-up, same rule as scoring
  });

  it("wrong (classify or decide) is a facepalm, however fast", () => {
    expect(revealReaction([true, false, true], 2000)).toEqual({ pose: "facepalm", line: "Bro..." });
    expect(revealReaction([true, true, false], 20000).pose).toBe("facepalm");
  });

  it("set complete and streak milestone: deadlift, Gains secured.", () => {
    expect(BRO_SET_COMPLETE).toEqual({ pose: "deadlift", line: "Gains secured." });
  });
});

describe("answer timing", () => {
  it("sums the three question screens and rejects incomplete or bad timings", () => {
    expect(answerTime([1000, 1500, 2000])).toBe(4500);
    expect(answerTime([1000, 1500])).toBeNull();
    expect(answerTime([1000, Number.NaN, 2000])).toBeNull();
    expect(answerTime([1000, -5, 2000])).toBeNull();
    const holey: number[] = [];
    holey[0] = 1000;
    holey[2] = 2000;
    expect(answerTime(holey)).toBeNull();
  });
});

describe("Mixed (paired) cases: four question screens", () => {
  it("times all four screens (it used to return null, so a paired case could never be fast)", () => {
    expect(answerTime([1000, 1500, 2000, 1000], 4)).toBe(5500);
    expect(answerTime([1000, 1500, 2000], 4)).toBeNull();
    expect(answerTime([1000, 1500, 2000, 1000])).toBeNull(); // a 3-question case never takes 4 timings
  });

  it("gets the same pace per screen: 4/3 of the 5 s budget", () => {
    expect(fastCorrectMs(3)).toBe(FAST_CORRECT_MS);
    expect(fastCorrectMs(4)).toBeCloseTo(6666.67, 1);
    expect(revealReaction([true, true, true], answerTime([1500, 1500, 1500, 1500], 4), 4)).toMatchObject({ pose: "jump", screenShake: true });
    expect(revealReaction([true, true, true], 6700, 4).pose).toBe("thumbs");
    expect(revealReaction([true, true, true], 5500).pose).toBe("thumbs"); // 3 screens keep the 5 s rule
  });

  it("a paired miss is still a facepalm, however fast", () => {
    // schedulerCorrect in paired mode folds a field miss into Q3
    expect(revealReaction([true, true, false], 2000, 4).pose).toBe("facepalm");
  });
});

describe("mascot copy and assets", () => {
  it("has no em dashes in any line", () => {
    const lines = [
      BRO_IDLE,
      BRO_SET_COMPLETE,
      BRO_DONE_TODAY,
      BRO_REST_DAY,
      BRO_FIRST_CASE,
      BRO_ALL_PATIENTS,
      revealReaction([true, true, true], 1000),
      revealReaction([true, true, true], 9000),
      revealReaction([true, false, false], 1000),
    ].map((r) => r.line);
    for (const l of lines) expect(l).not.toContain("\u2014");
  });

  it("is inline SVG only (nothing extra to cache offline) and respects reduced motion", () => {
    const tsx = readFileSync("src/components/Bro.tsx", "utf8");
    expect(tsx).toContain("<svg");
    expect(tsx).not.toMatch(/<img|https?:\/\/|\.webp|\.png/);
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.bro,\s*\.bro \*\s*\{\s*animation: none !important;/);
    const animations = [...css.matchAll(/animation: (bro-[a-z-]+)[^;]*;/g)].map((m) => m[0]);
    expect(animations.length).toBeGreaterThanOrEqual(8);
    for (const a of animations) expect(a).toContain("infinite"); // every pose loops while on screen
    // the reveal shake plays once (src/lib/motion.ts), and it is brief
    expect(DURATION.shake).toBeLessThanOrEqual(0.5);
  });
});
