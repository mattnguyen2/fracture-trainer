import { describe, expect, it } from "vitest";
import { addDays, daysBetween } from "@/lib/dates";
import { CLASSIFY, confidenceNote, flowReducer, initFlow, isSettled, type FlowAction, type FlowState } from "@/lib/learnFlow";
import { scoreCase } from "@/lib/scoring";
import { permutation } from "@/lib/shuffle";
import { migrate, parseProgress } from "@/lib/storage";

describe("dates", () => {
  it("adds days across month, year and leap boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09"); // US DST change day
    expect(daysBetween("2026-12-19", "2027-01-18")).toBe(30);
  });
});

describe("scoreCase", () => {
  it("weights classify and decide over locate", () => {
    expect(scoreCase([true, true, true])).toEqual({ points: 5, max: 5 });
    expect(scoreCase([true, false, false]).points).toBe(1);
    expect(scoreCase([false, true, true]).points).toBe(4);
    expect(scoreCase([false, false, false]).points).toBe(0);
  });
});

describe("permutation", () => {
  it("is a permutation of 0..n-1 and deterministic for a given rng", () => {
    const seq = [0.9, 0.1, 0.5];
    const rng = () => seq.shift() ?? 0;
    const p = permutation(4, rng);
    expect([...p].sort()).toEqual([0, 1, 2, 3]);
    let i = 0;
    const rng2 = () => [0.9, 0.1, 0.5][i++] ?? 0;
    expect(permutation(4, rng2)).toEqual(p);
  });
});

describe("storage migration", () => {
  it("returns empty progress for missing or corrupt data", () => {
    expect(parseProgress(null).cases).toEqual({});
    expect(parseProgress("{not json").cases).toEqual({});
    expect(migrate({ version: 99, cases: { a: {} } }).cases).toEqual({});
  });

  it("fills fields added after the spec's minimal shape", () => {
    const p = migrate({
      streak: { count: 2, lastDay: "2026-12-18" },
      cases: { a: { attempts: 2, lastCorrect: true, confidence: "certain", intervalDays: 3, dueDate: "2026-12-21" } },
    });
    expect(p.version).toBe(1);
    expect(p.streak).toEqual({ count: 2, lastDay: "2026-12-18" });
    expect(p.cases.a).toMatchObject({ correctCount: 1, certainStreak: 0, confidentWrong: false });
  });

  it("loads progress saved before the confidence tap moved: missing confidence stays unrecorded, never guessed", () => {
    const old = { attempts: 1, lastCorrect: true, intervalDays: 3, dueDate: "2026-12-21" };
    const p = parseProgress(JSON.stringify({ cases: { none: old, odd: { ...old, confidence: "very" }, kept: { ...old, confidence: "certain" } } }));
    expect(p.cases.none).toMatchObject({ confidence: null, confidentWrong: false, dueDate: "2026-12-21", intervalDays: 3 });
    expect(p.cases.odd.confidence).toBeNull();
    expect(p.cases.kept.confidence).toBe("certain");
    expect(migrate(JSON.parse(JSON.stringify(p)))).toEqual(p); // and round-trips
  });

  it("drops case entries without a valid due date", () => {
    expect(migrate({ cases: { a: { attempts: 1 }, b: { dueDate: "tomorrow" } } }).cases).toEqual({});
  });
});

describe("learn flow", () => {
  const key = (): number[] => [0, 1, 2];
  const run = (s: FlowState, ...actions: FlowAction[]) => actions.reduce((st, a) => flowReducer(st, a, key), s);

  it("walks FILM -> Q1 -> Q2 + confidence -> Q3 -> REVEAL -> next FILM -> SUMMARY", () => {
    let s = initFlow(["a", "b"]);
    expect(s.phase).toBe("film");
    s = run(s, { type: "begin" });
    expect([s.phase, s.qIndex]).toEqual(["question", 0]);
    s = run(s, { type: "answer", authoredIndex: 0 }, { type: "continue" });
    expect(s.qIndex).toBe(1);
    s = run(s, { type: "answer", authoredIndex: 3 }, { type: "confidence", confidence: "fairly-sure" }, { type: "continue" });
    s = run(s, { type: "answer", authoredIndex: 2 }, { type: "continue" });
    expect(s.phase).toBe("reveal");
    s = run(s, { type: "continue" });
    expect([s.phase, s.caseIndex]).toEqual(["film", 1]);
    expect(s.records[0]).toEqual({
      caseId: "a",
      answers: [0, 3, 2],
      correct: [true, false, true],
      confidence: "fairly-sure",
      mode: "standard",
    });
    s = run(
      s,
      { type: "begin" },
      { type: "answer", authoredIndex: 0 },
      { type: "continue" },
      { type: "answer", authoredIndex: 1 },
      { type: "confidence", confidence: "certain" },
      { type: "continue" },
      { type: "answer", authoredIndex: 2 },
      { type: "continue" },
      { type: "continue" },
    );
    expect(s.phase).toBe("summary");
    expect(s.records.map((x) => x.correct)).toEqual([
      [true, false, true],
      [true, true, true],
    ]);
  });

  it("locks the first answer and refuses to continue unanswered", () => {
    let s = run(initFlow(["a"]), { type: "begin" });
    expect(run(s, { type: "continue" })).toBe(s);
    s = run(s, { type: "answer", authoredIndex: 2 }, { type: "answer", authoredIndex: 0 });
    expect(s.answers[0]).toBe(2);
  });

  it("ignores actions in the wrong phase", () => {
    const s = initFlow(["a"]);
    expect(run(s, { type: "answer", authoredIndex: 1 })).toBe(s);
    expect(run(s, { type: "confidence", confidence: "certain" })).toBe(s);
  });

  it("an empty set goes straight to summary", () => {
    expect(initFlow([]).phase).toBe("summary");
  });
});

describe("confidence tap", () => {
  const key = (): number[] => [0, 1, 2, 3];
  const run = (s: FlowState, ...actions: FlowAction[]) => actions.reduce((st, a) => flowReducer(st, a, key), s);
  const sure: FlowAction = { type: "confidence", confidence: "certain" };
  const pick = (i: number): FlowAction => ({ type: "answer", authoredIndex: i });
  const next: FlowAction = { type: "continue" };

  it("Classify: the pick can change until the tap, then both lock; no feedback and no moving on before it", () => {
    let s = run(initFlow(["a"]), { type: "begin" }, pick(0), next);
    expect(s.qIndex).toBe(CLASSIFY);
    expect(run(s, sure)).toBe(s); // nothing picked yet
    s = run(s, pick(3));
    expect(isSettled(s)).toBe(false);
    expect(run(s, next)).toBe(s);
    s = run(s, pick(1));
    expect(s.answers[CLASSIFY]).toBe(1);
    s = run(s, sure);
    expect([isSettled(s), s.confidence]).toEqual([true, "certain"]);
    expect(run(s, pick(2))).toBe(s);
    expect(run(s, { type: "confidence", confidence: "guessed" })).toBe(s);
  });

  it.each(["standard", "field", "paired"] as const)("only Classify asks (%s)", (mode) => {
    let s = run(initFlow(["a"]), { type: "begin", mode });
    const asked: number[] = [];
    while (s.phase === "question") {
      s = run(s, pick(0));
      if (!isSettled(s)) {
        asked.push(s.qIndex);
        s = run(s, { type: "confidence", confidence: "guessed" });
      } else expect(run(s, sure)).toBe(s);
      s = run(s, next);
    }
    expect(asked).toEqual([CLASSIFY]);
    expect(s.phase).toBe("reveal");
    expect(run(s, sure)).toBe(s);
    expect(run(s, next).records[0].confidence).toBe("guessed");
  });

  it("does not carry over to the next case", () => {
    const s = run(initFlow(["a", "b"]), { type: "begin" }, pick(0), next, pick(1), sure, next, pick(2), next, next);
    expect([s.phase, s.caseIndex, s.confidence]).toEqual(["film", 1, null]);
  });

  it("speaks up only for sure-and-wrong and guessed-and-right", () => {
    expect(confidenceNote(false, "certain", "Weber B")).toMatch(/^You were certain, but the answer is: Weber B\./);
    expect(confidenceNote(false, "fairly-sure", "Weber B")).toMatch(/^You were fairly sure, but/);
    expect(confidenceNote(true, "guessed", "Weber B")).toMatch(/^You guessed right\./);
    expect(confidenceNote(false, "guessed", "Weber B")).toBeNull();
    expect(confidenceNote(true, "certain", "Weber B")).toBeNull();
    expect(confidenceNote(true, "fairly-sure", "Weber B")).toBeNull();
    for (const right of [true, false])
      for (const c of ["guessed", "fairly-sure", "certain"] as const) expect(confidenceNote(right, c, "Weber B") ?? "").not.toContain("\u2014");
  });
});
