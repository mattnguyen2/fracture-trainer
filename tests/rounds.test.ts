import { describe, expect, it } from "vitest";
import {
  buildRound,
  initRound,
  parseRevealRequest,
  parseStoredRound,
  revealHref,
  roundQuestions,
  roundReducer,
  shareText,
  summarizeRound,
  type RoundRecord,
  type RoundState,
} from "@/lib/rounds";
import { loadCases } from "@/lib/content";
import { caseMode, DECIDE_MODES } from "@/lib/field";
import type { Case } from "@/lib/types";

function makeCase(id: string, fractureType: string, pending = false): Case {
  return {
    id,
    fractureType,
    image: {
      src: `/images/${id}.webp`,
      alt: id,
      views: [],
      attributionId: pending ? "placeholder-do-not-ship" : "attr-0001",
    },
    reveal: { annotations: [] },
  } as unknown as Case;
}

const TYPES = ["radius", "ankle", "hip", "humerus", "clavicle"];
// 3 cases per type, the third of radius and clavicle pending (like the real starter pack).
const CASES = TYPES.flatMap((t) =>
  [1, 2, 3].map((n) => makeCase(`${t}-${n}`, t, n === 3 && (t === "radius" || t === "clavicle"))),
);
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe("buildRound", () => {
  it("picks 10 distinct licensed cases, 2 per type when 5 types are available", () => {
    for (const seed of [1, 7, 42, 999]) {
      const ids = buildRound(CASES, seeded(seed));
      expect(ids).toHaveLength(10);
      expect(new Set(ids).size).toBe(10);
      expect(ids).not.toContain("radius-3");
      expect(ids).not.toContain("clavicle-3");
      const perType = TYPES.map((t) => ids.filter((id) => id.startsWith(`${t}-`)).length);
      expect(perType).toEqual([2, 2, 2, 2, 2]);
    }
  });

  it("first five cases cover all five types", () => {
    const ids = buildRound(CASES, seeded(3));
    expect(new Set(ids.slice(0, 5).map((id) => id.split("-")[0])).size).toBe(5);
  });

  it("is a shorter round when fewer cases are licensed", () => {
    const few = [makeCase("a-1", "a"), makeCase("b-1", "b"), makeCase("b-2", "b", true)];
    expect(buildRound(few, seeded(5)).sort()).toEqual(["a-1", "b-1"]);
    expect(buildRound([], seeded(5))).toEqual([]);
  });

  it("varies with the rng", () => {
    expect(buildRound(CASES, seeded(1))).not.toEqual(buildRound(CASES, seeded(2)));
  });
});

describe("roundReducer", () => {
  const key = (id: string): [number, number] => (id === "x" ? [1, 2] : [0, 0]);
  const answer = (s: RoundState, i: number, t = 10) => roundReducer(s, { authoredIndex: i, elapsedSeconds: t }, key);

  it("classify then decide per case, records correctness and time, then done", () => {
    let s = initRound(["x", "y"], ["standard", "standard"]);
    s = answer(s, 1);
    expect(s).toMatchObject({ pending: [1], caseIndex: 0, records: [] });
    s = answer(s, 3, 31.6);
    expect(s.records[0]).toEqual({ caseId: "x", mode: "standard", answers: [1, 3], correct: [true, false], seconds: 32 });
    expect(s).toMatchObject({ pending: [], caseIndex: 1, done: false });
    s = answer(answer(s, 0), 0, 50);
    expect(s.done).toBe(true);
    expect(s.records[1]).toMatchObject({ caseId: "y", correct: [true, true], seconds: 50 });
    expect(answer(s, 2)).toBe(s); // finished rounds ignore further taps
  });

  it("the soft timer never locks out: a slow answer still counts", () => {
    const s = answer(answer(initRound(["x"], ["standard"]), 1), 2, 300);
    expect(s.records[0].correct).toEqual([true, true]);
    expect(s.records[0].seconds).toBe(300);
  });

  it("empty round starts done", () => expect(initRound([], []).done).toBe(true));
});

const rec = (caseId: string, c: [boolean, boolean], seconds: number): RoundRecord => ({
  caseId,
  mode: "standard",
  answers: [0, 1],
  correct: c,
  seconds,
});

describe("summary and share card", () => {
  const records = [rec("a", [true, true], 20), rec("b", [true, false], 50), rec("c", [false, false], 47)];

  it("summarizes cases right (both answers), per-skill counts, average and over-45s", () => {
    expect(summarizeRound(records)).toEqual({
      cases: 3,
      casesCorrect: 1,
      classify: { right: 2, asked: 3 },
      standard: { right: 1, asked: 3 },
      rural: { right: 0, asked: 0 },
      avgSeconds: 39,
      overLimit: 2,
    });
    expect(summarizeRound([]).avgSeconds).toBe(0);
  });

  it("share text is spoiler-free, has the score, glyph row, link and disclaimer, no em dashes", () => {
    const text = shareText(records, "https://example.org/rounds");
    expect(text).toContain("1/3 cases right (classify 2/3, decide 1/3)");
    expect(text).toContain("🟩🟨🟥");
    expect(text).toContain("https://example.org/rounds");
    expect(text).toContain("not for clinical use");
    expect(text).not.toMatch(/\ba\b|\bb\b/); // no case ids
    expect(text).not.toContain("\u2014");
  });
});

describe("review links into the Learn reveal", () => {
  const known = new Set(["ankle-weber-002"]);

  it("round-trips the case and answers; locate is not asked", () => {
    const href = revealHref({ caseId: "ankle-weber-002", mode: "standard", answers: [3, 0], correct: [false, true], seconds: 9 });
    expect(href).toBe("/learn?reveal=ankle-weber-002&m=standard&a=3,0");
    expect(parseRevealRequest(href.slice("/learn".length), known)).toEqual({
      caseId: "ankle-weber-002",
      mode: "standard",
      answers: [null, 3, 0],
    });
  });

  it("unknown case is ignored; junk answers become null", () => {
    expect(parseRevealRequest("?reveal=nope&a=1,2", known)).toBeNull();
    expect(parseRevealRequest("?a=1,2", known)).toBeNull();
    expect(parseRevealRequest("?reveal=ankle-weber-002&a=x", known)?.answers).toEqual([null, null, null]);
  });
});

describe("parseStoredRound", () => {
  const known = new Set(["a", "b"]);
  it("accepts a valid stored round and rejects malformed or stale data", () => {
    const good = [rec("a", [true, false], 12)];
    expect(parseStoredRound(JSON.stringify(good), known)).toEqual(good);
    expect(parseStoredRound(null, known)).toBeNull();
    expect(parseStoredRound("{", known)).toBeNull();
    expect(parseStoredRound("[]", known)).toBeNull();
    expect(parseStoredRound(JSON.stringify([rec("zzz", [true, true], 1)]), known)).toBeNull();
    expect(parseStoredRound(JSON.stringify([{ ...good[0], answers: [1] }]), known)).toBeNull();
  });
});

describe("setting: Standard clinical / Rural / Mixed", () => {
  const cases = loadCases();
  const withRural = cases.find((c) => c.fieldVariant)!;
  const mixed: RoundRecord = { caseId: "a", mode: "paired", answers: [1, 2, 3], correct: [true, true, false], seconds: 40 };
  const rural: RoundRecord = { caseId: "b", mode: "field", answers: [0, 1], correct: [true, true], seconds: 20 };

  it("asks classify, then the decide question(s) of the setting", () => {
    const prompts = (m: (typeof DECIDE_MODES)[number]) => roundQuestions(withRural, m).map((q) => q.prompt);
    const [, classify, decide] = withRural.questions.map((q) => q.prompt);
    const stem = withRural.fieldVariant!.stem;
    expect(prompts("standard")).toEqual([classify, decide]);
    expect(prompts("field")).toEqual([classify, stem]);
    expect(prompts("paired")).toEqual([classify, decide, stem]);
  });

  it("every live case is playable in every setting, and one without a rural version asks standard", () => {
    for (const c of cases) for (const m of DECIDE_MODES) {
      const mode = caseMode(c, m);
      const qs = roundQuestions(c, mode);
      const key = qs.map((q) => q.correctIndex);
      let s = initRound([c.id], [mode]);
      for (const k of key) s = roundReducer(s, { authoredIndex: k, elapsedSeconds: 5 }, () => key);
      expect(s.done, `${c.id} ${m}`).toBe(true);
      expect(s.records[0]).toMatchObject({ mode, answers: key });
      expect(s.records[0].correct.every(Boolean)).toBe(true);
      expect(parseStoredRound(JSON.stringify(s.records), new Set([c.id]))).toEqual(s.records);
      if (!c.fieldVariant) expect(qs).toEqual(c.questions.slice(1));
    }
  });

  it("a mixed case is right only when all three answers are, and the decides are scored apart", () => {
    const s = summarizeRound([mixed, rural, rec("c", [true, false], 10)]);
    expect(s).toMatchObject({ casesCorrect: 1, classify: { right: 3, asked: 3 }, standard: { right: 1, asked: 2 }, rural: { right: 1, asked: 2 } });
    const text = shareText([mixed, rural]);
    expect(text).toContain("(classify 2/2, standard decide 1/1, rural decide 1/2)");
    expect(text).toContain("🟨🟩");
    expect(shareText([rural])).toContain("(classify 1/1, rural decide 1/1)");
  });

  it("review links carry the mode, so the reveal explains what was asked", () => {
    const known = new Set(["a"]);
    const href = revealHref(mixed);
    expect(href).toBe("/learn?reveal=a&m=paired&a=1,2,3");
    expect(parseRevealRequest(href.slice("/learn".length), known)).toEqual({ caseId: "a", mode: "paired", answers: [null, 1, 2, 3] });
    // Links from before the setting applied have no mode.
    expect(parseRevealRequest("?reveal=a&a=1,2", known)).toEqual({ caseId: "a", mode: "standard", answers: [null, 1, 2] });
    expect(parseRevealRequest("?reveal=a&m=junk&a=1,2", known)?.mode).toBe("standard");
  });

  it("a stored round needs a mode and the matching number of answers", () => {
    const known = new Set(["a"]);
    const bad = [{ ...mixed, mode: undefined }, { ...mixed, mode: "field" }, { ...mixed, answers: [1, 2] }, { ...mixed, correct: [true, true] }];
    for (const b of bad) expect(parseStoredRound(JSON.stringify([b]), known)).toBeNull();
  });
});
