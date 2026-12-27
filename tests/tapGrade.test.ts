import { describe, expect, it } from "vitest";
import { loadCases } from "@/lib/content";
import { filmsFor } from "@/lib/films";
import { flowReducer, initFlow } from "@/lib/learnFlow";
import { NO_FRACTURE } from "@/lib/mixedPack";
import { chooseOnFilm, gradeTap, stepMarker, tapMode, tapResult, type FilmChoice, type FilmTap } from "@/lib/tapGrade";
import type { Annotation, Case } from "@/lib/types";

const view = (label: string, attributionId = "attr-0001") => ({ label, src: `/images/${label}.webp`, alt: label, attributionId });
const films = (pins: Annotation[], views = [view("AP"), view("lateral")]) =>
  filmsFor({ image: { ...views[0], views }, reveal: { annotations: pins } } as unknown as Case);
const at = (x: number, y: number, over: Partial<FilmTap> = {}): FilmTap => ({ src: "/images/AP.webp", x, y, ratio: 1, ...over });
const pin: Annotation = { x: 0.5, y: 0.5, label: "Fracture line", kind: "target" };

describe("tap grading", () => {
  it("has nothing to grade without a target on a film that can be shown", () => {
    expect(gradeTap(films([pin], [view("AP", "placeholder-do-not-ship")]), at(0.5, 0.5))).toBeNull();
    expect(gradeTap(films([]), at(0.5, 0.5))).toBeNull();
  });

  it.each(["normal", "landmark", undefined] as const)("a %s pin is never graded", (kind) => {
    const other: Annotation = { x: 0.2, y: 0.2, label: "Cortex unbroken", kind, radius: 0.3 };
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
    expect(tapResult(f, { answer: at(0.5, 0.5), confidence: "guessed" }, false)!.lines[0]).toContain("pin 1 on the lateral view");
  });

  it("says the distance, and corrects a confident miss", () => {
    const f = films([pin]);
    const miss = tapResult(f, { answer: at(0.9, 0.5), confidence: "certain" }, false)!;
    expect(miss).toMatchObject({ heading: "Your tap", right: false, title: "Off target", filmIndex: 0 });
    expect(miss.lines).toEqual(["Your tap was 40% of the film's width from pin 1: Fracture line. Up to 10% counts."]);
    expect(miss.confidence).toMatch(/^You were certain\. Find what misled you/);
    expect(tapResult(f, { answer: at(0.5, 0.5), confidence: "certain" }, false)).toMatchObject({ right: true, title: "On target", confidence: "You were certain." });
  });

  it("is locked at begin, kept to the reveal and gone for the next case", () => {
    const tap = { answer: at(0.5, 0.5), confidence: "certain" as const };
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

const CLASSIFY = ["Weber A", "Weber B", NO_FRACTURE];
/** A case keyed on `key`, in a pack that offers "No fracture visible" unless `offered` is cut short. */
const caseOf = (key: string, pins: Annotation[], offered = CLASSIFY, views = [view("AP")]): Case =>
  ({ image: { ...views[0], views }, reveal: { annotations: pins }, questions: [{}, { options: offered, correctIndex: offered.indexOf(key) }, {}] }) as unknown as Case;
const checked: Annotation = { x: 0.3, y: 0.3, label: "Fibula edge unbroken", kind: "normal" };

describe("the tap step is on or off for a whole pack", () => {
  const broken = caseOf("Weber A", [pin]);
  const clear = caseOf(NO_FRACTURE, [checked]);

  it("a mixed pack asks on every case, with the No fracture answer", () => expect(tapMode([broken, clear, broken])).toBe("tap-or-none"));
  it("one broken case without a target turns it off for the pack", () => {
    expect(tapMode([broken, clear, caseOf("Weber B", [checked])])).toBe("off");
    expect(tapMode([broken, clear, caseOf("Weber B", [{ ...pin, kind: undefined }])])).toBe("off");
  });
  it("a film that cannot be shown turns it off, broken or normal", () => {
    const pending = [view("AP", "placeholder-do-not-ship")];
    expect(tapMode([broken, clear, caseOf("Weber B", [pin], CLASSIFY, pending)])).toBe("off");
    expect(tapMode([broken, caseOf(NO_FRACTURE, [checked], CLASSIFY, pending)])).toBe("off");
  });
  it("a pack without normal films needs a target on every case, and never offers No fracture", () => {
    const plain = (pins: Annotation[]) => caseOf("Weber A", pins, CLASSIFY.slice(0, 2));
    expect(tapMode([plain([pin]), plain([pin])])).toBe("tap");
    expect(tapMode([plain([pin]), plain([])])).toBe("off"); // scaphoid-001 shows no fracture: asking only its neighbours would say so
  });
  it("is off on every live pack until pins are confirmed", () => {
    const live = loadCases();
    for (const id of new Set(live.map((c) => c.pack))) expect(tapMode(live.filter((c) => c.pack === id)), id).toBe("off");
  });
});

describe("choosing on the film: the last choice wins", () => {
  const start: FilmChoice = { now: null, before: null };
  const play = (...steps: Parameters<typeof chooseOnFilm>[1][]) => steps.reduce(chooseOnFilm, start).now;
  const [a, b] = [at(0.1, 0.1), at(0.9, 0.9)];

  it("tap, No fracture, tap", () => {
    expect(play(a, "no-fracture")).toBe("no-fracture");
    expect(play(a, "no-fracture", b)).toBe(b);
  });
  it("a double tap to zoom keeps the answer it started from", () => {
    expect(play(a, null)).toBeNull();
    expect(play(a, b, a)).toBe(a);
    expect(play("no-fracture", a, null)).toBe("no-fracture");
    expect(play("no-fracture", null)).toBe("no-fracture"); // both taps beside the film
  });
});

describe("the reveal names a miss and a false alarm", () => {
  const none = { answer: "no-fracture", confidence: "certain" } as const;
  const tapped = (x: number, y: number) => ({ answer: at(x, y), confidence: "guessed" }) as const;

  it("broken film called clear", () => {
    const r = tapResult(films([checked, { ...pin, view: "lateral" }]), none, false)!;
    expect(r).toMatchObject({ heading: "Your first read", right: false, title: "Missed fracture", filmIndex: 1, grade: { pinIndex: 0, percent: null } });
    expect(r.lines).toEqual(["You called this film clear. Look at pin 1 on the lateral view: Fracture line."]);
    expect(r.confidence).toContain("Find what misled you");
    expect(tapResult(films([checked, pin], [view("AP")]), none, false)!.lines[0]).toBe("You called this film clear. Look at pin 2: Fracture line.");
    expect(tapResult(films([checked]), none, false)).toBeNull();
  });
  it("normal film called clear", () =>
    expect(tapResult(films([checked]), none, true)).toMatchObject({ right: true, title: "Right, no fracture visible", grade: null, confidence: "You were certain." }));
  it("a tap on a normal film, near a pin or not", () => {
    const near = tapResult(films([checked]), tapped(0.32, 0.3), true)!;
    expect(near).toMatchObject({ heading: "Your tap", right: false, title: "False alarm", filmIndex: 0, grade: null });
    expect(near.lines[0]).toBe("You marked pin 1: Fibula edge unbroken. Nothing is broken there.");
    expect(tapResult(films([checked]), tapped(0.8, 0.8), true)!.lines[0]).toMatch(/^No fracture is visible where you tapped/);
  });
  it("every normal film says that a clear film does not clear the patient", () => {
    for (const t of [none, tapped(0.3, 0.3), tapped(0.9, 0.9)]) expect(tapResult(films([checked]), t, true)!.lines).toContain("A clear film does not clear the patient.");
  });
});
