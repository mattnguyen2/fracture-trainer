import { describe, expect, it } from "vitest";
import { addDays, daysBetween } from "@/lib/dates";
import { flowReducer, initFlow, type FlowAction, type FlowState } from "@/lib/learnFlow";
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

  it("drops case entries without a valid due date", () => {
    expect(migrate({ cases: { a: { attempts: 1 }, b: { dueDate: "tomorrow" } } }).cases).toEqual({});
  });
});

describe("learn flow", () => {
  const key = (): [number, number, number] => [0, 1, 2];
  const run = (s: FlowState, ...actions: FlowAction[]) => actions.reduce((st, a) => flowReducer(st, a, key), s);

  it("walks FILM -> Q1 -> Q2 -> Q3 -> REVEAL -> CONFIDENCE -> next FILM -> SUMMARY", () => {
    let s = initFlow(["a", "b"]);
    expect(s.phase).toBe("film");
    s = run(s, { type: "begin" });
    expect([s.phase, s.qIndex]).toEqual(["question", 0]);
    s = run(s, { type: "answer", authoredIndex: 0 }, { type: "continue" });
    expect(s.qIndex).toBe(1);
    s = run(s, { type: "answer", authoredIndex: 3 }, { type: "continue" });
    s = run(s, { type: "answer", authoredIndex: 2 }, { type: "continue" });
    expect(s.phase).toBe("reveal");
    s = run(s, { type: "continue" });
    expect(s.phase).toBe("confidence");
    s = run(s, { type: "confidence", confidence: "fairly-sure" });
    expect([s.phase, s.caseIndex]).toEqual(["film", 1]);
    expect(s.records[0]).toEqual({
      caseId: "a",
      answers: [0, 3, 2],
      correct: [true, false, true],
      confidence: "fairly-sure",
      field: false,
    });
    s = run(
      s,
      { type: "begin" },
      { type: "answer", authoredIndex: 0 },
      { type: "continue" },
      { type: "answer", authoredIndex: 1 },
      { type: "continue" },
      { type: "answer", authoredIndex: 2 },
      { type: "continue" },
      { type: "continue" },
      { type: "confidence", confidence: "certain" },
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
