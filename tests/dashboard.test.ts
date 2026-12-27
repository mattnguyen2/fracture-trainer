import { describe, expect, it } from "vitest";
import {
  MIN_ATTEMPTS_FOR_PERCENT,
  parseReviewIds,
  reviewHref,
  summarize,
  teaserOf,
  type CaseSummary,
  type PackSummary,
} from "@/lib/dashboard";
import { loadCases, loadCaseSummaries, loadPacks } from "@/lib/content";
import { recordAttempt } from "@/lib/scheduler";
import { emptyProgress } from "@/lib/storage";
import type { CaseProgress, Progress } from "@/lib/types";

const TODAY = "2026-12-19";

const PACKS: PackSummary[] = [
  { id: "radius", title: "Distal radius", system: "Colles / Smith" },
  { id: "ankle", title: "Ankle", system: "Danis-Weber" },
  { id: "hip", title: "Femoral neck", system: "Garden" },
];
const mk = (id: string, pack: string, fractureType: string): CaseSummary => ({
  id,
  pack,
  fractureType,
  difficulty: 1,
  teaser: `${id} teaser.`,
});
const CASES: CaseSummary[] = [
  mk("r1", "radius", "distal-radius"),
  mk("r2", "radius", "distal-radius"),
  mk("a1", "ankle", "ankle"),
  mk("a2", "ankle", "ankle"),
  mk("h1", "hip", "femoral-neck"),
  mk("h2", "hip", "femoral-neck"),
];

function cp(over: Partial<CaseProgress>): CaseProgress {
  return {
    attempts: 1,
    correctCount: 1,
    lastCorrect: true,
    confidence: "fairly-sure",
    intervalDays: 3,
    dueDate: "2026-12-22",
    lastSeen: "2026-12-19",
    certainStreak: 0,
    confidentWrong: false,
    ...over,
  };
}
const withCases = (cases: Record<string, CaseProgress>, streak = { count: 0, lastDay: null as string | null }): Progress => ({
  ...emptyProgress(),
  streak,
  cases,
});

describe("summarize: fresh user", () => {
  const s = summarize(CASES, PACKS, emptyProgress(), TODAY);

  it("zeroes everywhere, every type listed in pack order with no percentage", () => {
    expect(s).toMatchObject({ day: TODAY, streak: 0, casesSeen: 0, totalCases: 6, totalAttempts: 0, overallAccuracy: null, dueToday: 0 });
    expect(s.byType.map((r) => [r.label, r.attempts, r.accuracy])).toEqual([
      ["Distal radius", 0, null],
      ["Ankle", 0, null],
      ["Femoral neck", 0, null],
    ]);
    expect(s.weakest).toBeNull();
    expect(s.dangerZone).toEqual([]);
  });

  it("today's set: not done, all new, mixed across types", () => {
    expect(s.today).toMatchObject({ done: false, reviews: 0, fresh: 5 });
    const types = s.today.caseIds.map((id) => CASES.find((c) => c.id === id)!.fractureType);
    expect(new Set(types.slice(0, 3)).size).toBe(3);
    expect(s.today.leadType).toBe(types[0]);
  });

  it("pack progress starts at 0 seen", () => {
    expect(s.packs.map((p) => [p.id, p.seen, p.total])).toEqual([
      ["radius", 0, 2],
      ["ankle", 0, 2],
      ["hip", 0, 2],
    ]);
  });
});

describe("summarize: with history", () => {
  it(`shows a type percentage only from ${MIN_ATTEMPTS_FOR_PERCENT} attempts`, () => {
    const four = summarize(CASES, PACKS, withCases({ a1: cp({ attempts: 4, correctCount: 3 }) }), TODAY);
    expect(four.byType.find((r) => r.fractureType === "ankle")).toMatchObject({ attempts: 4, correct: 3, accuracy: null });
    const five = summarize(CASES, PACKS, withCases({ a1: cp({ attempts: 3, correctCount: 2 }), a2: cp({ attempts: 2, correctCount: 2 }) }), TODAY);
    expect(five.byType.find((r) => r.fractureType === "ankle")!.accuracy).toBeCloseTo(0.8);
  });

  it("overall accuracy, totals and cases seen", () => {
    const s = summarize(CASES, PACKS, withCases({ a1: cp({ attempts: 3, correctCount: 1 }), r1: cp({ attempts: 1, correctCount: 1 }) }), TODAY);
    expect(s).toMatchObject({ casesSeen: 2, totalAttempts: 4, overallAccuracy: 0.5 });
    expect(s.packs.find((p) => p.id === "ankle")!.seen).toBe(1);
  });

  it("weakness targeting: weakest type is named and new cases lead with it", () => {
    const p = withCases({
      r1: cp({ attempts: 2, correctCount: 2 }),
      h1: cp({ attempts: 2, correctCount: 0, lastCorrect: false }),
    });
    const s = summarize(CASES, PACKS, p, TODAY);
    expect(s.weakest).toMatchObject({ fractureType: "femoral-neck", label: "Femoral neck" });
    expect(s.today.leadType).toBe("femoral-neck");
    expect(s.today.caseIds[0]).toBe("h2");
  });

  it("weakest type with no new cases left: set leads with another type", () => {
    const p = withCases({
      h1: cp({ correctCount: 0 }),
      h2: cp({ correctCount: 0 }),
      r1: cp({}),
    });
    const s = summarize(CASES, PACKS, p, TODAY);
    expect(s.weakest!.fractureType).toBe("femoral-neck");
    expect(s.today.leadType).not.toBe("femoral-neck");
  });

  it("due count: missed concepts due today or overdue, reviewed on another film", () => {
    const p = withCases({
      r1: cp({ correctCount: 0, lastCorrect: false, dueDate: "2026-12-19", lastSeen: "2026-12-16" }),
      h1: cp({ correctCount: 0, lastCorrect: false, dueDate: "2026-12-10", lastSeen: "2026-12-09" }),
      a1: cp({ correctCount: 0, lastCorrect: false, dueDate: "2026-12-20", lastSeen: "2026-12-19" }),
    });
    const s = summarize(CASES, PACKS, p, TODAY);
    expect(s.dueToday).toBe(2);
    expect(s.today).toMatchObject({ reviews: 2 });
    expect(s.today.caseIds.slice(0, 2)).toEqual(["h2", "r2"]);
  });

  it("today's set is done once the streak records today", () => {
    const s = summarize(CASES, PACKS, withCases({}, { count: 3, lastDay: TODAY }), TODAY);
    expect(s.today.done).toBe(true);
    expect(s.streak).toBe(3);
  });

  it("streak shows 0 once a day is missed", () => {
    expect(summarize(CASES, PACKS, withCases({}, { count: 3, lastDay: "2026-12-17" }), TODAY).streak).toBe(0);
  });

  it("danger zone: confident-and-wrong cases, soonest due first, named without the answer", () => {
    const p = withCases({
      a1: cp({ confidentWrong: true, dueDate: "2026-12-21" }),
      h1: cp({ confidentWrong: true, dueDate: "2026-12-20" }),
      r1: cp({ confidentWrong: false }),
    });
    const s = summarize(CASES, PACKS, p, TODAY);
    expect(s.dangerZone).toEqual([
      { caseId: "h1", packTitle: "Femoral neck", teaser: "h1 teaser.", dueDate: "2026-12-20" },
      { caseId: "a1", packTitle: "Ankle", teaser: "a1 teaser.", dueDate: "2026-12-21" },
    ]);
  });

  it("matches the scheduler end to end: a confident miss lands in the danger zone, due tomorrow", () => {
    const p = recordAttempt(emptyProgress(), "a1", { correct: [true, false, true], confidence: "certain" }, TODAY);
    const s = summarize(CASES, PACKS, p, TODAY);
    expect(s.dangerZone.map((d) => [d.caseId, d.dueDate])).toEqual([["a1", "2026-12-20"]]);
    expect(s.today.caseIds).not.toContain("a1"); // never twice in one day
  });
});

describe("review links", () => {
  const known = new Set(["a1", "h1"]);
  it("round-trip through the URL", () => {
    const href = reviewHref(["a1", "h1"]);
    expect(href).toBe("/learn?review=a1,h1");
    expect(parseReviewIds(href.slice("/learn".length), known)).toEqual(["a1", "h1"]);
  });
  it("drops unknown and duplicate ids; empty when absent", () => {
    expect(parseReviewIds("?review=a1,zzz,a1", known)).toEqual(["a1"]);
    expect(parseReviewIds("", known)).toEqual([]);
    expect(parseReviewIds("?other=1", known)).toEqual([]);
  });
});

describe("teaserOf", () => {
  it("first sentence, capped with an ellipsis", () => {
    expect(teaserOf("A 31-year-old man twisted his ankle. He can bear weight.")).toBe("A 31-year-old man twisted his ankle.");
    const long = teaserOf(`${"word ".repeat(40)}end.`, 30);
    expect(long.length).toBeLessThanOrEqual(30);
    expect(long.endsWith("…")).toBe(true);
  });

  it("cuts between words, never inside one", () => {
    expect(teaserOf("A fall onto an outstretched hand", 17)).toBe("A fall onto an…");
    expect(teaserOf("A fall onto an outstretched hand", 15)).toBe("A fall onto an…");
    expect(teaserOf("Fell, hard, from a ladder", 13)).toBe("Fell, hard…");
    expect(teaserOf("x".repeat(40), 10)).toBe(`${"x".repeat(9)}…`);
    for (const c of loadCases()) {
      const t = teaserOf(c.history);
      expect(t.length, c.id).toBeLessThanOrEqual(90);
      if (t.endsWith("…")) expect(c.history.slice(t.length - 1), c.id).toMatch(/^[\s,;:]/);
    }
  });

  it("real content: teasers never name the classification being tested", () => {
    const systems = loadPacks().flatMap((p) => p.system.split(/\s*\/\s*/));
    for (const c of loadCaseSummaries()) {
      for (const sys of systems) expect(c.teaser.toLowerCase(), c.id).not.toContain(sys.toLowerCase());
      expect(c.teaser.length).toBeLessThanOrEqual(90);
    }
  });
});
