import { describe, expect, it } from "vitest";
import {
  buildDailySet,
  planDailySet,
  currentStreak,
  isDoneToday,
  nextLadderInterval,
  recordAttempt,
  scheduleCase,
  updateStreak,
  interleaveByType,
  weakestType,
} from "@/lib/scheduler";
import { loadCases } from "@/lib/content";
import { addDays } from "@/lib/dates";
import { emptyProgress } from "@/lib/storage";
import type { CaseProgress, CaseResult, Confidence, Progress } from "@/lib/types";

const TODAY = "2026-12-19";
const C: Confidence[] = ["guessed", "fairly-sure", "certain"];
const r = (q1: boolean, q2: boolean, q3: boolean, confidence: Confidence): CaseResult => ({
  correct: [q1, q2, q3],
  confidence,
});

describe("scheduleCase: every correctness x confidence combination (new case)", () => {
  // Expected interval for a never-seen case.
  // Case is "correct" when Q2 and Q3 are right. Confident-and-wrong = Classify (Q2)
  // wrong with fairly sure / certain; Locate and Decide never count.
  const rows: Array<[boolean, boolean, boolean, Confidence, number, boolean]> = [];
  for (const q1 of [true, false])
    for (const q2 of [true, false])
      for (const q3 of [true, false])
        for (const conf of C) {
          const core = q2 && q3;
          const confidentWrong = !q2 && conf !== "guessed";
          let interval: number;
          if (!core) interval = 1;
          else if (conf === "guessed") interval = 2;
          else interval = 3; // fairly sure or 1st certain: first ladder rung above "guessed"
          rows.push([q1, q2, q3, conf, interval, confidentWrong]);
        }

  it("covers all 24 combinations", () => expect(rows).toHaveLength(24));

  it.each(rows)("Q1=%s Q2=%s Q3=%s %s -> %i day(s), confidentWrong=%s", (q1, q2, q3, conf, interval, cw) => {
    const next = scheduleCase(undefined, r(q1, q2, q3, conf), TODAY);
    expect(next.intervalDays).toBe(interval);
    expect(next.confidentWrong).toBe(cw);
    expect(next.lastCorrect).toBe(q2 && q3);
    expect(next.attempts).toBe(1);
    expect(next.correctCount).toBe(q2 && q3 ? 1 : 0);
    expect(next.lastSeen).toBe(TODAY);
    expect(next.confidence).toBe(conf);
  });

  it("spot checks from the spec", () => {
    expect(scheduleCase(undefined, r(true, false, true, "guessed"), TODAY).dueDate).toBe("2026-12-20"); // wrong -> tomorrow
    expect(scheduleCase(undefined, r(true, true, false, "certain"), TODAY).dueDate).toBe("2026-12-20"); // wrong decide -> tomorrow
    expect(scheduleCase(undefined, r(true, true, true, "guessed"), TODAY).dueDate).toBe("2026-12-21"); // correct guessed -> 2 days
  });
});

function prog(over: Partial<CaseProgress>): CaseProgress {
  return {
    attempts: 3,
    correctCount: 2,
    lastCorrect: true,
    confidence: "fairly-sure",
    intervalDays: 3,
    dueDate: TODAY,
    lastSeen: "2026-12-16",
    certainStreak: 0,
    confidentWrong: false,
    ...over,
  };
}

const missed = (over: Partial<CaseProgress>) => prog({ lastCorrect: false, intervalDays: 1, ...over });

describe("confidence on Classify: the four combinations, from a 7-day interval", () => {
  it.each([
    ["confident and wrong", false, "certain", 1, true],
    ["unsure and wrong", false, "guessed", 1, false],
    ["confident and right", true, "certain", 14, false],
    ["unsure and right", true, "guessed", 2, false],
  ] as const)("%s", (_, classify, confidence, interval, danger) => {
    const p = scheduleCase(prog({ intervalDays: 7 }), r(true, classify, true, confidence), TODAY);
    expect([p.intervalDays, p.confidentWrong, p.confidence]).toEqual([interval, danger, confidence]);
  });

  it("a wrong Decide still comes back tomorrow, but is not confident and wrong", () => {
    expect(scheduleCase(prog({ intervalDays: 7 }), r(true, true, false, "certain"), TODAY)).toMatchObject({ intervalDays: 1, confidentWrong: false });
  });

  it("unrecorded confidence follows the normal ladder: not low, not certain", () => {
    expect(scheduleCase(prog({ intervalDays: 7, certainStreak: 2 }), { correct: [true, true, true], confidence: null }, TODAY)).toMatchObject({
      intervalDays: 14,
      certainStreak: 0,
      confidence: null,
      confidentWrong: false,
    });
    expect(scheduleCase(undefined, { correct: [true, false, true], confidence: null }, TODAY)).toMatchObject({ intervalDays: 1, confidentWrong: false });
  });
});

describe("scheduleCase: progressions", () => {
  it("fairly sure walks the ladder 1 -> 3 -> 7 -> 14 and holds at 14", () => {
    expect(nextLadderInterval(0)).toBe(3);
    expect(nextLadderInterval(1)).toBe(3);
    expect(nextLadderInterval(2)).toBe(3);
    expect(nextLadderInterval(3)).toBe(7);
    expect(nextLadderInterval(7)).toBe(14);
    expect(nextLadderInterval(14)).toBe(14);
    expect(nextLadderInterval(30)).toBe(14);

    let p: CaseProgress | undefined = scheduleCase(undefined, r(true, false, true, "fairly-sure"), TODAY);
    expect(p.intervalDays).toBe(1);
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) {
      p = scheduleCase(p, r(true, true, true, "fairly-sure"), TODAY);
      seen.push(p.intervalDays);
    }
    expect(seen).toEqual([3, 7, 14, 14]);
  });

  it("retire path: 3rd consecutive correct + certain -> 30 days, and stays there", () => {
    let p = scheduleCase(undefined, r(true, true, true, "certain"), TODAY);
    expect([p.intervalDays, p.certainStreak]).toEqual([3, 1]);
    p = scheduleCase(p, r(true, true, true, "certain"), TODAY);
    expect([p.intervalDays, p.certainStreak]).toEqual([7, 2]);
    p = scheduleCase(p, r(true, true, true, "certain"), TODAY);
    expect([p.intervalDays, p.certainStreak]).toEqual([30, 3]);
    expect(p.dueDate).toBe("2027-01-18");
    p = scheduleCase(p, r(true, true, true, "certain"), TODAY);
    expect(p.intervalDays).toBe(30);
  });

  it("a non-certain answer breaks the certain streak", () => {
    for (const conf of ["guessed", "fairly-sure"] as const) {
      const p = scheduleCase(prog({ certainStreak: 2, intervalDays: 7 }), r(true, true, true, conf), TODAY);
      expect(p.certainStreak).toBe(0);
      const after = scheduleCase(p, r(true, true, true, "certain"), TODAY);
      expect(after.certainStreak).toBe(1);
      expect(after.intervalDays).not.toBe(30);
    }
  });

  it("wrong resets interval and streak, even from retirement", () => {
    const p = scheduleCase(prog({ intervalDays: 30, certainStreak: 5 }), r(true, false, false, "certain"), TODAY);
    expect(p.intervalDays).toBe(1);
    expect(p.certainStreak).toBe(0);
    expect(p.confidentWrong).toBe(true);
  });

  it("guessed correct is always 2 days, even from a long interval", () => {
    expect(scheduleCase(prog({ intervalDays: 14 }), r(true, true, true, "guessed"), TODAY).intervalDays).toBe(2);
  });

  it("fairly sure on a retired case drops to 14 days", () => {
    expect(scheduleCase(prog({ intervalDays: 30 }), r(true, true, true, "fairly-sure"), TODAY).intervalDays).toBe(14);
  });

  it("accumulates attempts and correctCount", () => {
    const p = scheduleCase(prog({ attempts: 3, correctCount: 2 }), r(false, true, true, "guessed"), TODAY);
    expect([p.attempts, p.correctCount]).toEqual([4, 3]);
    const q = scheduleCase(p, r(true, false, true, "guessed"), TODAY);
    expect([q.attempts, q.correctCount]).toEqual([5, 3]);
  });

  it("due dates cross month and year boundaries", () => {
    expect(scheduleCase(prog({ intervalDays: 7 }), r(true, true, true, "fairly-sure"), "2026-12-25").dueDate).toBe(
      "2027-01-08",
    );
  });
});

const CASES = [
  { id: "dr-1", fractureType: "distal-radius" },
  { id: "dr-2", fractureType: "distal-radius" },
  { id: "an-1", fractureType: "ankle" },
  { id: "an-2", fractureType: "ankle" },
  { id: "fn-1", fractureType: "femoral-neck" },
  { id: "fn-2", fractureType: "femoral-neck" },
  { id: "ph-1", fractureType: "proximal-humerus" },
  { id: "cl-1", fractureType: "clavicle" },
];

function withCases(cases: Record<string, CaseProgress>): Progress {
  return { ...emptyProgress(), cases };
}

const typesOf = (ids: string[]) => new Set(ids.map((id) => CASES.find((c) => c.id === id)!.fractureType));
const DAYS = Array.from({ length: 14 }, (_, i) => addDays(TODAY, i));

describe("buildDailySet", () => {
  it("fresh user gets one new case of each type", () => {
    expect(typesOf(buildDailySet(CASES, emptyProgress(), TODAY)).size).toBe(5);
  });

  it("interleaves types round-robin and keeps order within a type", () => {
    const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
    expect(ids(interleaveByType(CASES))).toEqual(["dr-1", "an-1", "fn-1", "ph-1", "cl-1", "dr-2", "an-2", "fn-2"]);
    expect(ids(interleaveByType(CASES, "ankle")).slice(0, 3)).toEqual(["an-1", "dr-1", "fn-1"]);
    expect(ids(interleaveByType(CASES, "not-a-type"))).toEqual(ids(interleaveByType(CASES)));
    expect(interleaveByType([])).toEqual([]);
  });

  it("with fewer types than slots, the rotation wraps", () => {
    const two = CASES.filter((c) => c.fractureType === "distal-radius" || c.fractureType === "ankle");
    const set = buildDailySet(two, emptyProgress(), TODAY);
    expect([...set].sort()).toEqual(["an-1", "an-2", "dr-1", "dr-2"]);
    expect([typesOf(set.slice(0, 2)).size, typesOf(set.slice(2)).size]).toEqual([2, 2]);
  });

  it("due reviews come first, oldest due first, on another film of the type, then new cases", () => {
    const p = withCases({
      "an-1": missed({ dueDate: "2026-12-18" }),
      "fn-1": missed({ dueDate: "2026-12-10" }),
      "dr-1": missed({ dueDate: "2026-12-25" }), // not due yet
    });
    const set = buildDailySet(CASES, p, TODAY);
    expect(set.slice(0, 2)).toEqual(["fn-2", "an-2"]);
    expect(set).not.toContain("dr-1");
    expect(set).toHaveLength(5);
  });

  it("reviews due on the same date reorder across days, older due dates stay first", () => {
    const p = withCases({
      "ph-1": missed({ dueDate: "2026-12-10" }),
      "cl-1": missed({ dueDate: "2026-12-15" }),
      "dr-2": missed({ dueDate: "2026-12-15" }),
      "an-1": missed({ dueDate: "2026-12-15" }),
    });
    const sets = DAYS.map((d) => buildDailySet(CASES, p, d));
    for (const s of sets) expect(s[0]).toBe("ph-1"); // the only film of its type
    expect(new Set(sets.map((s) => s.slice(1, 3).join())).size).toBeGreaterThan(1);
  });

  it("empty progress over 14 days: the first case varies, no two days in a row share a set, five types each day", () => {
    const real = loadCases();
    const type = new Map(real.map((c) => [c.id, c.fractureType]));
    const sets = DAYS.map((d) => buildDailySet(real, emptyProgress(), d));
    expect(new Set(sets.map((s) => s[0])).size).toBeGreaterThan(5);
    sets.forEach((s, i) => {
      expect(new Set(s.map((id) => type.get(id))).size).toBe(5);
      if (i > 0) expect([...s].sort()).not.toEqual([...sets[i - 1]].sort());
    });
  });

  it("same day and same progress always give the same set", () => {
    const p = withCases({ "an-1": prog({ dueDate: TODAY }), "dr-2": prog({ dueDate: TODAY }) });
    for (const d of DAYS) expect(buildDailySet(CASES, p, d)).toEqual(buildDailySet(CASES, structuredClone(p), d));
  });

  it("new cases from the weakest type are served first, then other types mixed in", () => {
    const p = withCases({
      "dr-1": prog({ attempts: 4, correctCount: 4, dueDate: "2027-02-01" }),
      "fn-1": prog({ attempts: 4, correctCount: 1, dueDate: "2027-02-01" }),
    });
    expect(weakestType(CASES, p)).toBe("femoral-neck");
    for (const d of DAYS) {
      const set = buildDailySet(CASES, p, d);
      expect(set[0]).toBe("fn-2");
      expect(typesOf(set).size).toBe(5);
    }
  });

  it("never serves a case already attempted today", () => {
    const p = withCases({ "an-1": prog({ dueDate: TODAY, lastSeen: TODAY }) });
    expect(buildDailySet(CASES, p, TODAY)).not.toContain("an-1");
    expect(new Set(buildDailySet(CASES, p, TODAY)).size).toBe(buildDailySet(CASES, p, TODAY).length);
  });

  it("with every case seen, the ones seen longest ago fill the set to 5, after the reviews", () => {
    const seen = (lastSeen: string) => prog({ dueDate: "2027-02-01", lastSeen });
    const all = {
      "dr-1": seen("2026-12-09"),
      "dr-2": seen("2026-12-01"),
      "an-1": seen("2026-12-03"),
      "an-2": seen("2026-12-02"),
      "fn-1": seen("2026-12-08"),
      "fn-2": seen("2026-12-04"),
      "ph-1": seen(TODAY), // never twice in one day
      "cl-1": missed({ dueDate: TODAY, lastSeen: "2026-11-01" }),
    };
    expect(planDailySet(CASES, withCases(all), TODAY)).toEqual({ reviews: ["cl-1"], fresh: [], topUp: ["dr-2", "an-2", "an-1", "fn-2"] });
    expect(buildDailySet(CASES, withCases(all), TODAY)).toEqual(["cl-1", "dr-2", "an-2", "an-1", "fn-2"]);
  });

  it("no top-up while new cases can fill the set; the last new cases come before it", () => {
    const seen = (n: number) => withCases(Object.fromEntries(CASES.slice(0, n).map((c) => [c.id, prog({ dueDate: "2027-02-01" })])));
    expect(planDailySet(CASES, seen(3), TODAY).topUp).toEqual([]);
    const { fresh, topUp } = planDailySet(CASES, seen(6), TODAY);
    expect([[...fresh].sort(), topUp.length]).toEqual([["cl-1", "ph-1"], 3]);
  });

  it("after finishing today's set, the same day yields nothing new from that set", () => {
    let p = emptyProgress();
    const set = buildDailySet(CASES.slice(0, 5), p, TODAY);
    for (const id of set) p = recordAttempt(p, id, r(true, false, true, "guessed"), TODAY);
    expect(buildDailySet(CASES.slice(0, 5), p, TODAY)).toEqual([]);
    // All wrong: tomorrow has one review for each of the three types, then the other two cases.
    const { reviews, topUp } = planDailySet(CASES.slice(0, 5), p, "2026-12-20");
    expect(typesOf(reviews)).toEqual(typesOf(CASES.slice(0, 5).map((c) => c.id)));
    expect([reviews.length, topUp.length]).toEqual([3, 2]);
  });
});

describe("streak", () => {
  it("starts at 1, increments on consecutive days, ignores repeats, restarts after a gap", () => {
    let s = updateStreak({ count: 0, lastDay: null }, "2026-12-19");
    expect(s).toEqual({ count: 1, lastDay: "2026-12-19" });
    s = updateStreak(s, "2026-12-19");
    expect(s.count).toBe(1);
    s = updateStreak(s, "2026-12-20");
    expect(s.count).toBe(2);
    s = updateStreak(s, "2026-12-31");
    expect(s).toEqual({ count: 1, lastDay: "2026-12-31" });
    s = updateStreak(s, "2027-01-01");
    expect(s.count).toBe(2);
  });

  it("displays as 0 once a day is missed", () => {
    const s = { count: 4, lastDay: "2026-12-17" };
    expect(currentStreak(s, "2026-12-17")).toBe(4);
    expect(currentStreak(s, "2026-12-18")).toBe(4);
    expect(currentStreak(s, "2026-12-19")).toBe(0);
    expect(currentStreak({ count: 0, lastDay: null }, TODAY)).toBe(0);
  });

  it("keeps a streak saved on a device date one day ahead of Eastern, without counting it twice", () => {
    const s = { count: 4, lastDay: "2026-12-30" };
    expect(currentStreak(s, "2026-12-29")).toBe(4);
    expect(isDoneToday(s, "2026-12-29")).toBe(true);
    expect(updateStreak(s, "2026-12-29")).toBe(s);
    expect(updateStreak(s, "2026-12-31").count).toBe(5);
    // Further ahead is a wrong clock, not a time zone.
    expect(currentStreak({ count: 4, lastDay: "2027-01-05" }, "2026-12-29")).toBe(0);
  });
});
