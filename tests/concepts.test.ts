import { describe, expect, it } from "vitest";
import { conceptsOf, dueReviews, nextConceptInterval, recordConcepts } from "@/lib/concepts";
import { loadCases } from "@/lib/content";
import { summarize } from "@/lib/dashboard";
import { addDays } from "@/lib/dates";
import { buildDailySet, MAX_DAILY_REVIEWS, planDailySet, recordAttempt } from "@/lib/scheduler";
import { emptyProgress, exportProgress, migrate, parseImport } from "@/lib/storage";
import type { CaseProgress, Confidence, Progress } from "@/lib/types";

const TODAY = "2026-12-19";
const day = (n: number) => addDays(TODAY, n);
const CASES = ["ankle", "hip", "wrist", "knee", "clavicle"].flatMap((t) => [1, 2, 3].map((n) => ({ id: `${t}-${n}`, fractureType: t })));

/** One finished case, as saveReveal records it. */
function play(p: Progress, id: string, classify: boolean, decide: boolean, today: string, confidence: Confidence | null = "fairly-sure", cases = CASES): Progress {
  const result = { correct: [true, classify, decide] as [boolean, boolean, boolean], confidence };
  return recordAttempt(recordConcepts(cases, p, id, result, today), id, result, today);
}

function old(over: Partial<CaseProgress>): CaseProgress {
  return { attempts: 1, correctCount: 0, lastCorrect: false, confidence: "fairly-sure", intervalDays: 1, dueDate: day(1), lastSeen: TODAY, certainStreak: 0, confidentWrong: false, ...over };
}

describe("recordConcepts: only what was missed is scheduled", () => {
  it("a miss schedules that skill for tomorrow, and nothing else", () => {
    expect(play(emptyProgress(), "ankle-1", false, true, TODAY).concepts).toEqual({ "ankle:classify": { intervalDays: 1, dueDate: day(1), lastCase: "ankle-1" } });
    expect(Object.keys(play(emptyProgress(), "ankle-1", true, false, TODAY).concepts!)).toEqual(["ankle:decide"]);
    expect(Object.keys(play(emptyProgress(), "ankle-1", false, false, TODAY).concepts!)).toEqual(["ankle:classify", "ankle:decide"]);
  });

  it("all right schedules nothing; a guessed Classify comes back in 2 days", () => {
    expect(play(emptyProgress(), "ankle-1", true, true, TODAY).concepts).toEqual({});
    expect(play(emptyProgress(), "ankle-1", true, true, TODAY, "guessed").concepts).toEqual({ "ankle:classify": { intervalDays: 2, dueDate: day(2), lastCase: "ankle-1" } });
  });

  it("intervals expand 1, 3, 7, 14, 30 across different films, and hold at 30", () => {
    let p = play(emptyProgress(), "ankle-1", false, true, TODAY);
    const gaps: number[] = [];
    const films: string[] = [];
    for (let i = 0; i < 5; i++) {
      const due = p.concepts!["ankle:classify"].dueDate;
      const [film] = dueReviews(CASES, p, due);
      films.push(film.id);
      p = play(p, film.id, true, true, due);
      gaps.push(p.concepts!["ankle:classify"].intervalDays);
    }
    expect(gaps).toEqual([3, 7, 14, 30, 30]);
    films.forEach((f, i) => expect(f).not.toBe(i === 0 ? "ankle-1" : films[i - 1]));
    expect(new Set(films).size).toBe(3);
    expect(nextConceptInterval(2)).toBe(3);
  });

  it("a miss resets to tomorrow from any rung", () => {
    const p = { ...emptyProgress(), concepts: { "ankle:decide": { intervalDays: 30, dueDate: day(20), lastCase: "ankle-1" } } };
    expect(play(p, "ankle-2", true, false, TODAY).concepts!["ankle:decide"]).toEqual({ intervalDays: 1, dueDate: day(1), lastCase: "ankle-2" });
  });

  it("a right answer before the due date does not stretch the interval", () => {
    const p = play(emptyProgress(), "ankle-1", false, true, TODAY);
    expect(play(p, "ankle-2", true, true, TODAY).concepts).toEqual(p.concepts);
  });
});

describe("dueReviews: which film", () => {
  it("prefers an unseen film, then the longest unseen, and the missed film only when it is the only one", () => {
    let p = play(emptyProgress(), "ankle-2", true, true, day(-9));
    p = play(p, "ankle-1", false, true, TODAY);
    expect(dueReviews(CASES, p, day(1)).map((c) => c.id)).toEqual(["ankle-3"]);
    p = { ...p, cases: { ...p.cases, "ankle-3": old({ lastSeen: day(-5) }) } };
    expect(dueReviews(CASES, p, day(1)).map((c) => c.id)).toEqual(["ankle-2"]);
    expect(dueReviews(CASES.slice(0, 1), p, day(1)).map((c) => c.id)).toEqual(["ankle-1"]);
  });

  describe("mixed pack: the first review after a wrong Classify stays on the kind of film missed", () => {
    /** Ankles 1 to 3 are broken, 4 to 6 normal. The normals come first, so order alone would pick one. */
    const MIXED = [4, 5, 6, 1, 2, 3].map((n) => ({ id: `ankle-${n}`, fractureType: "ankle", normal: n > 3 || undefined }));
    const miss = (id: string) => play(emptyProgress(), id, false, true, TODAY, "certain", MIXED);
    const next = (p: Progress, d: number, cases = MIXED) => dueReviews(cases, p, day(d)).map((c) => c.id);

    it("a missed fracture comes back on a broken film, a false alarm on a normal one", () => {
      expect(next(miss("ankle-1"), 1)).toEqual(["ankle-2"]);
      expect(dueReviews([...MIXED].reverse(), miss("ankle-4"), day(1)).map((c) => c.id)).toEqual(["ankle-6"]);
    });
    it("still the kind missed when the review comes late, or is missed again", () => {
      expect(next(miss("ankle-1"), 9)).toEqual(["ankle-2"]);
      expect(next(play(miss("ankle-1"), "ankle-2", false, true, day(1), "certain", MIXED), 2)).toEqual(["ankle-3"]);
    });
    it("after one right answer either kind can come", () =>
      expect(next(play(miss("ankle-1"), "ankle-2", true, true, day(1), "certain", MIXED), 4)).toEqual(["ankle-4"]));
    it("a wrong Decide alone, or a guess, does not hold the kind", () => {
      expect(next(play(emptyProgress(), "ankle-1", true, false, TODAY, "certain", MIXED), 1)).toEqual(["ankle-4"]);
      expect(next(play(emptyProgress(), "ankle-1", true, true, TODAY, "guessed", MIXED), 2)).toEqual(["ankle-4"]);
    });
    it("repeats the only film of its kind, and uses the other kind when none is left", () => {
      const one = MIXED.filter((c) => c.normal || c.id === "ankle-1");
      expect(next(miss("ankle-1"), 1, one)).toEqual(["ankle-1"]);
      const p = miss("ankle-1");
      p.cases["ankle-1"].lastSeen = day(1);
      expect(next(p, 1, one)).toEqual(["ankle-4"]);
    });
    it("Home plans the same set as Learn", () => {
      const p = miss("ankle-1");
      const summaries = MIXED.map((c) => ({ ...c, pack: "ankle", difficulty: 1 as const, teaser: "" }));
      expect(planDailySet(summaries, p, day(1))).toEqual(planDailySet(MIXED, p, day(1)));
    });
  });

  it("one film covers both skills of a type", () => {
    const p = play(emptyProgress(), "ankle-1", false, false, TODAY);
    expect(dueReviews(CASES, p, day(1))).toHaveLength(1);
  });

  it("never a case already seen today", () => {
    const p = { ...emptyProgress(), cases: { "ankle-1": old({ lastSeen: TODAY, dueDate: TODAY }) } };
    expect(dueReviews(CASES.slice(0, 1), p, TODAY)).toEqual([]);
  });
});

describe("daily set: at most 3 reviews of 5", () => {
  const types = ["ankle", "hip", "wrist", "knee", "clavicle"];

  it("five missed types: 3 reviews and 2 new today, the other 2 types tomorrow", () => {
    let p = types.reduce((acc, t) => play(acc, `${t}-1`, false, true, TODAY), emptyProgress());
    const first = planDailySet(CASES, p, day(1));
    expect([first.reviews.length, first.fresh.length]).toEqual([MAX_DAILY_REVIEWS, 2]);
    const s = summarize(CASES.map((c) => ({ ...c, pack: c.fractureType, difficulty: 1, teaser: "" })), [], p, day(1));
    expect([s.dueToday, s.today.reviews, s.today.fresh]).toEqual([5, 3, 2]);
    const reviewed = first.reviews.map((id) => id.split("-")[0]);
    for (const id of first.reviews) p = play(p, id, true, true, day(1));
    expect(planDailySet(CASES, p, day(2)).reviews.map((id) => id.split("-")[0]).sort()).toEqual(types.filter((t) => !reviewed.includes(t)).sort());
  });

  it("with every case seen the cap still holds and the top-up fills the set", () => {
    const p = CASES.reduce((acc, c) => play(acc, c.id, false, false, TODAY), emptyProgress());
    const { reviews, fresh, topUp } = planDailySet(CASES, p, day(1));
    expect([reviews.length, fresh.length, topUp.length]).toEqual([MAX_DAILY_REVIEWS, 0, 2]);
  });

  it("confident and wrong goes first among reviews due the same day", () => {
    let p = types.reduce((acc, t) => play(acc, `${t}-1`, t !== "knee", false, TODAY, "certain"), emptyProgress());
    expect(buildDailySet(CASES, p, day(1))[0]).toMatch(/^knee/);
    p = { ...p, concepts: { ...p.concepts, "hip:decide": { ...p.concepts!["hip:decide"], dueDate: day(-3) } } };
    expect(buildDailySet(CASES, p, day(1))[0]).toMatch(/^hip/); // older due date still wins
  });

  it("real content, 60 days of mixed answers: never over 3 reviews, always 5 cases, no case twice in a set", () => {
    const real = loadCases();
    let p = emptyProgress();
    let n = 0;
    for (let d = 0; d < 60; d++) {
      const { reviews, fresh, topUp } = planDailySet(real, p, day(d));
      const set = [...reviews, ...fresh, ...topUp];
      expect(reviews.length).toBeLessThanOrEqual(3);
      expect(set).toHaveLength(5);
      expect(new Set(set).size).toBe(5);
      for (const id of set) p = play(p, id, ++n % 3 !== 0, n % 4 !== 0, day(d), "fairly-sure", real);
    }
    expect(Object.keys(p.cases)).toHaveLength(real.length);
  });
});

describe("progress saved before concepts", () => {
  const stored = {
    version: 1,
    streak: { count: 4, lastDay: day(-1) },
    cases: {
      "ankle-1": old({ confidentWrong: true }), // classify missed
      "hip-1": old({ confidence: "certain" }), // sure and not confident-wrong: decide missed
      "wrist-1": old({ confidence: "guessed" }), // unknown which
      "knee-1": old({ attempts: 3, correctCount: 2, lastCorrect: true, intervalDays: 7, dueDate: day(6) }), // missed earlier
      "clavicle-1": old({ correctCount: 1, lastCorrect: true, intervalDays: 14, dueDate: day(9) }), // never missed
      "clavicle-2": old({ correctCount: 1, lastCorrect: true, confidence: "guessed", intervalDays: 2, dueDate: day(2) }),
    },
    settings: { decideMode: "standard" },
  };
  const expected = {
    "ankle:classify": [1, day(1)],
    "hip:decide": [1, day(1)],
    "wrist:classify": [1, day(1)],
    "wrist:decide": [1, day(1)],
    "knee:classify": [7, day(6)],
    "knee:decide": [7, day(6)],
    "clavicle:classify": [2, day(2)],
  };
  const brief = (p: Progress) => Object.fromEntries(Object.entries(conceptsOf(CASES, p)).map(([k, v]) => [k, [v.intervalDays, v.dueDate]]));

  it("missed and guessed cases become concepts with the same interval and due date", () => {
    const p = migrate(stored);
    expect(p.concepts).toBeUndefined();
    expect(brief(p)).toEqual(expected);
    expect(p).toMatchObject({ version: 1, streak: stored.streak, cases: stored.cases, settings: stored.settings });
  });

  it("the first save after updating stores them and leaves every other case as it was", () => {
    const next = migrate(JSON.parse(JSON.stringify(play(migrate(stored), "ankle-2", true, true, day(1)))));
    expect(next.concepts!["ankle:classify"]).toEqual({ intervalDays: 3, dueDate: day(4), lastCase: "ankle-2" });
    expect(next.concepts!["knee:decide"].dueDate).toBe(day(6));
    expect(next.cases).toMatchObject(stored.cases);
  });

  it("two missed cases of a type keep the earlier due date", () => {
    const p = migrate({ cases: { "ankle-1": old({ confidentWrong: true, dueDate: day(5) }), "ankle-2": old({ confidentWrong: true, dueDate: day(2) }) } });
    expect(conceptsOf(CASES, p)["ankle:classify"]).toMatchObject({ dueDate: day(2), lastCase: "ankle-2" });
  });

  it("malformed concepts are dropped; an unusable field is rebuilt from the cases", () => {
    const good = { intervalDays: 3, dueDate: day(3), lastCase: "ankle-1" };
    expect(migrate({ ...stored, concepts: { a: good, b: { dueDate: "soon" }, c: null } }).concepts).toEqual({ a: good });
    for (const bad of [null, "x", 3, []]) expect(brief(migrate({ ...stored, concepts: bad }))).toEqual(expected);
  });

  it("export and import keep the schedule, and an old export still imports", () => {
    const known = new Set(CASES.map((c) => c.id));
    const p = play(emptyProgress(), "ankle-1", false, true, TODAY);
    const r = parseImport(exportProgress(p, "2026-12-19T00:00:00Z"), known);
    expect(r.ok && r.progress.concepts).toEqual(p.concepts);
    const o = parseImport(JSON.stringify(stored), known);
    expect(o.ok && brief(o.progress)).toEqual(expected);
  });
});
