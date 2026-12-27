import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clampView, FIT, MAX_SCALE, zoomAbout } from "@/lib/filmZoom";
import { DURATION, EASE_OUT, PRESS_SCALE, SPRING } from "@/lib/motionTokens";
import { CLASSIFY, flowProgress, flowReducer, initFlow, type FlowAction } from "@/lib/learnFlow";

const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
const read = (f: string) => readFileSync(`src/${f}`, "utf8");
const src = read("lib/motion.ts");

describe("motion", () => {
  it("runs on Motion alone", () => {
    expect(readFileSync("package.json", "utf8")).not.toMatch(/gsap/i);
    for (const f of files) expect(read(f), f).not.toMatch(/gsap/i);
    const importers = files.filter((f) => /from "(motion|framer-motion)|import\("(motion|framer-motion)/.test(read(f)));
    expect(importers).toEqual(["lib/motion.ts"]);
    // Under 40 kB gz in all: the browser-engine animate() and the value driver, never the m components or the full animate().
    expect(src).toContain('import { animateValue, spring } from "motion";');
    expect(src).toContain('import { animate } from "motion/mini";');
  });

  it("starts nothing without the reduced-motion check", () => {
    expect(src).toContain('MOTION_OK = "(prefers-reduced-motion: no-preference)"');
    const code = src.replace(/typeof animate/g, "");
    // Elements move through play(), which checks first. The opening card's ghost is the one other call, made after the check.
    expect(code.match(/\banimate\(/g)).toHaveLength(2);
    expect(code).toMatch(/function play\([^\n]*\n  if \(!motionOK\(\)\) return/);
    expect(code).toMatch(/swipedAt < 1000 \|\| !motionOK\(\)\) return;[\s\S]*openSurface\(/);
    // The score and the film.
    expect(code.match(/\banimateValue\(/g)).toHaveLength(2);
    expect(code).toMatch(/value <= 0 \|\| !motionOK\(\)\) return;/);
    expect(code).toMatch(/if \(motionOK\(\)\) \{[^}]*animateValue\(/);
  });

  it("brings the previous case in from the left", () => {
    expect(read("app/browse/case/[id]/StudyCase.tsx")).toMatch(/href=\{studyHref\(position\.prev\)\}\s*onNavigate=\{\(\) => goBackTo\(studyHref\(position\.prev!\)\)\}/);
    expect(src).toMatch(/back \|\| depth\(pathname\) < depth\(from\) \? -NEXT_SHIFT : NEXT_SHIFT/);
  });

  it("holds the agreed tokens, and the stylesheet's press matches them", () => {
    expect([PRESS_SCALE, DURATION.press, DURATION.feedback, DURATION.next]).toEqual([0.97, 0.12, 0.18, 0.22]);
    expect(SPRING.badge).toMatchObject({ stiffness: 320, damping: 28 });
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toContain(`transition: scale ${DURATION.press * 1000}ms cubic-bezier(${EASE_OUT.join(", ")});`);
    expect(css).toContain(`scale: ${PRESS_SCALE};`);
  });

  it("keeps the feedback sheet to half a phone screen, with only its reason scrolling", () => {
    const sheet = read("components/Motion.tsx").match(/data-sheet[\s\S]*?\{action\}/)![0];
    expect(sheet).toContain("max-h-[max(50svh,14rem)] flex-col");
    expect(sheet.match(/overflow-y-auto/g)).toHaveLength(1);
    expect(sheet).toMatch(/shrink-0 flex-col">\{action\}/);
  });

  it("does not flash placeholders on a fast load", () => {
    expect(read("components/Skeleton.tsx")).toContain("`skeleton ");
    expect(readFileSync("src/app/globals.css", "utf8").match(/skeleton-in 200ms linear 250ms both/g)).toHaveLength(2);
  });

  it("gives every card and button press feedback", () => {
    for (const f of files) {
      const s = read(f);
      // Up to the next tag: the element's own class, if it is written in place.
      for (const m of s.matchAll(/<(?:button|Link|label)\b(?:(?!<\w)[\s\S])*?className=(?:"|\{`)([^\n]*)/g)) {
        if (m[1].includes("rounded")) expect(m[1], f).toMatch(/^press /);
      }
    }
  });

  it("animates opacity and transforms only, so layout never moves, and states both ends", () => {
    const calls = [...src.matchAll(/\b(?:play|animate)\([\w.]+, \{(.*?)\}, (?:\{|pace)/g)].map((m) => m[1]);
    expect(calls.length).toBe((src.match(/\b(?:play|animate)\((?!el: Element|el, keyframes)/g) ?? []).length);
    for (const c of calls) {
      const props = [...c.matchAll(/(?:^|, | )(\w+): (?=(\S+))/g)];
      expect(props.length, c).toBeGreaterThan(0);
      for (const [, name, value] of props) {
        expect(["opacity", "transform", "translate"], c).toContain(name);
        // A list of keyframes, never a lone end.
        expect(value, c).toMatch(/^(\[|open|shake|steps)/);
      }
    }
  });

  it("animates nothing in CSS but transforms and opacity", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const m of css.matchAll(/transition: ([a-z-]+)/g)) expect(m[1]).toBe("scale");
    for (const k of css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)) {
      for (const d of k[1].matchAll(/([a-z-]+):/g)) expect(["transform", "translate", "opacity"]).toContain(d[1]);
    }
    for (const f of files) expect(read(f), f).not.toMatch(/\btransition-(colors|all|shadow)\b|"transition /);
  });

  it("clears the pause timer when Rounds is left, so an old tap cannot move it later", () => {
    expect(read("app/rounds/RoundsSession.tsx")).toContain("clearTimeout(beat.current)");
    expect(read("app/learn/LearnSession.tsx")).not.toContain("setTimeout"); // Learn has no pause to clear
  });

  it("holds perspective still while a card flips, or it would warp", () => {
    expect([...src.matchAll(/perspective\((\d+)px\)/g)].map((m) => m[1])).toEqual(["900", "900"]);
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
          if (q === CLASSIFY) go({ type: "confidence", confidence: "certain" });
          go({ type: "continue" });
        }
        go({ type: "continue" });
      }
      expect(seen[0]).toBe(0);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(seen.filter((p) => p === 1)).toHaveLength(1);
      expect(seen.at(-1)).toBe(1);
    });
  }
});
