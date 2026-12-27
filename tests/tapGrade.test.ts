import { describe, expect, it } from "vitest";
import { filmsFor } from "@/lib/films";
import { flowReducer, initFlow } from "@/lib/learnFlow";
import { canTap, gradeTap, stepMarker, tapLines, type FilmTap } from "@/lib/tapGrade";
import type { Annotation, Case } from "@/lib/types";

const view = (label: string, attributionId = "attr-0001") => ({ label, src: `/images/${label}.webp`, alt: label, attributionId });
const films = (pins: Annotation[], views = [view("AP"), view("lateral")]) =>
  filmsFor({ image: { ...views[0], views }, reveal: { annotations: pins } } as unknown as Case);
const at = (x: number, y: number, over: Partial<FilmTap> = {}): FilmTap => ({ src: "/images/AP.webp", x, y, ratio: 1, ...over });
const pin: Annotation = { x: 0.5, y: 0.5, label: "Fracture line", kind: "target" };

describe("tap grading", () => {
  it("is offered only when a film that can be shown has a pin", () => {
    expect(canTap(films([]))).toBe(false);
    expect(canTap(films([pin]))).toBe(true);
    expect(canTap(films([pin], [view("AP", "placeholder-do-not-ship")]))).toBe(false);
    expect(gradeTap(films([]), at(0.5, 0.5))).toBeNull();
  });

  it.each(["normal", "landmark", undefined] as const)("a %s pin is never graded", (kind) => {
    const other: Annotation = { x: 0.2, y: 0.2, label: "Cortex unbroken", kind, radius: 0.3 };
    expect(canTap(films([other]))).toBe(false);
    expect(gradeTap(films([other]), at(0.2, 0.2))).toBeNull();
    // Beside a target: a tap right on it misses, and is measured to the target under its own number.
    expect(gradeTap(films([other, pin]), at(0.2, 0.2))).toEqual({ hit: false, filmIndex: 0, pinIndex: 1, percent: 42, tolerance: 10 });
    // On another view: that view has nothing to grade.
    expect(gradeTap(films([other, { ...pin, view: "lateral" }]), at(0.2, 0.2))).toMatchObject({ hit: false, percent: null, filmIndex: 1, pinIndex: 0 });
  });

  it("arrow keys move the marker the same distance each way, and stay on the film", () => {
    expect(stepMarker({ x: 0.5, y: 0.5 }, "ArrowRight", 2)).toEqual({ x: 0.52, y: 0.5 });
    expect(stepMarker({ x: 0.5, y: 0.5 }, "ArrowUp", 2)).toEqual({ x: 0.5, y: 0.49 });
    expect(stepMarker({ x: 0, y: 1 }, "ArrowLeft", 1)).toEqual({ x: 0, y: 1 });
    expect(stepMarker({ x: 0, y: 1 }, "ArrowDown", 1)).toEqual({ x: 0, y: 1 });
    expect(stepMarker({ x: 0.5, y: 0.5 }, "Tab", 1)).toBeNull();
  });

  it("counts up to the tolerance and not past it", () => {
    expect(gradeTap(films([pin]), at(0.6, 0.5))).toMatchObject({ hit: true, percent: 10, tolerance: 10 });
    expect(gradeTap(films([pin]), at(0.61, 0.5))).toMatchObject({ hit: false, percent: 11 });
  });

  it("measures up and down in film widths too", () => {
    expect(gradeTap(films([pin]), at(0.5, 0.58, { ratio: 2 }))).toMatchObject({ hit: false, percent: 16 });
    expect(gradeTap(films([pin]), at(0.5, 0.65, { ratio: 0.5 }))).toMatchObject({ hit: true, percent: 8 });
  });

  it("uses a pin's own radius, and the pin the tap fits best", () => {
    const wide = { ...pin, x: 0.2, radius: 0.25 };
    expect(gradeTap(films([pin, wide]), at(0.38, 0.5))).toMatchObject({ hit: true, pinIndex: 1, percent: 18, tolerance: 25 });
    expect(gradeTap(films([pin, wide]), at(0.5, 0.52))).toMatchObject({ hit: true, pinIndex: 0 });
  });

  it("a tap on a view with no pin misses and points to the view that has one", () => {
    const f = films([{ ...pin, view: "lateral" }]);
    const g = gradeTap(f, at(0.5, 0.5))!;
    expect(g).toMatchObject({ hit: false, percent: null, filmIndex: 1, pinIndex: 0 });
    expect(tapLines(f, g, "guessed").distance).toContain("pin 1 on the lateral view");
  });

  it("says the distance, and corrects a confident miss", () => {
    const f = films([pin]);
    const miss = tapLines(f, gradeTap(f, at(0.9, 0.5))!, "certain");
    expect(miss.distance).toBe("Your tap was 40% of the film's width from pin 1: Fracture line. Up to 10% counts.");
    expect(miss.confidence).toMatch(/^You were certain\. Find what misled you/);
    expect(tapLines(f, gradeTap(f, at(0.5, 0.5))!, "certain")).toMatchObject({ confidence: "You were certain." });
  });

  it("is locked at begin, kept to the reveal and gone for the next case", () => {
    const tap = { ...at(0.5, 0.5), confidence: "certain" as const };
    const key = () => [0, 0, 0];
    let s = flowReducer(initFlow(["a", "b"]), { type: "begin", tap }, key);
    for (let q = 0; q < 3; q++) {
      s = flowReducer(s, { type: "answer", authoredIndex: 0 }, key);
      s = flowReducer(s, { type: "confidence", confidence: "guessed" }, key);
      s = flowReducer(s, { type: "continue" }, key);
    }
    expect(s).toMatchObject({ phase: "reveal", tap });
    expect(s.records[0].confidence).toBe("guessed");
    s = flowReducer(s, { type: "continue" }, key);
    expect(s).toMatchObject({ phase: "film", tap: null });
    expect(flowReducer(s, { type: "begin" }, key).tap).toBeNull();
  });
});
