import { describe, expect, it } from "vitest";
import { loadCases } from "@/lib/content";
import { summarize } from "@/lib/dashboard";
import { ERROR_CATEGORIES, rankErrors, recordErrors, type ErrorCategory } from "@/lib/errors";
import { askedQuestions } from "@/lib/field";
import { emptyProgress, exportProgress, migrate, parseImport } from "@/lib/storage";
import type { Progress, Question } from "@/lib/types";

/** Option 0 is right; the rest carry these categories. */
const q = (...cats: ErrorCategory[]): Question => ({
  kind: "decide", prompt: "?", options: ["key", ...cats.map((c, i) => `${c} ${i}`)], correctIndex: 0, explanation: "",
  distractors: cats.map((category, i) => ({ option: `${category} ${i}`, error: "e", category, why: "w" })),
});
const withErrors = (errors: Progress["errors"]): Progress => ({ ...emptyProgress(), errors });

describe("recordErrors", () => {
  it("counts a category once per question that offers it, and the picked one as picked", () => {
    const p = recordErrors(emptyProgress(), [q("timing", "timing", "fit"), q("fit", "workup")], [2, 0]);
    expect(p.errors).toEqual({ timing: { seen: 1, picked: 1 }, fit: { seen: 2, picked: 0 }, workup: { seen: 1, picked: 0 } });
  });
  it("adds to earlier counts without changing the old object", () => {
    const before = withErrors({ fit: { seen: 3, picked: 1 } });
    expect(recordErrors(before, [q("fit")], [1]).errors).toEqual({ fit: { seen: 4, picked: 2 } });
    expect(before.errors).toEqual({ fit: { seen: 3, picked: 1 } });
  });
  it("leaves progress alone when the question is not tagged", () => {
    const p = emptyProgress();
    expect(recordErrors(p, [{ ...q("fit"), distractors: undefined }], [1])).toBe(p);
  });
  it("counts the rural question of a paired case", () => {
    const c = loadCases().find((x) => x.fieldVariant?.distractors)!;
    const asked = askedQuestions(c, "paired");
    const wrong = asked[3].distractors![0];
    const p = recordErrors(emptyProgress(), asked, [...asked.slice(0, 3).map((x) => x.correctIndex), asked[3].options.indexOf(wrong.option)]);
    expect(rankErrors(p).map((r) => [r.category, r.picked])).toEqual([[wrong.category, 1]]);
  });
});

describe("rankErrors", () => {
  it("ranks by rate, not by count, breaks ties by picks, and puts small samples last", () => {
    const p = withErrors({
      location: { seen: 40, picked: 8 },
      timing: { seen: 10, picked: 4 },
      fit: { seen: 20, picked: 8 },
      workup: { seen: 4, picked: 4 },
      reflex: { seen: 9, picked: 0 },
    });
    expect(rankErrors(p).map((r) => [r.category, r.rate])).toEqual([["fit", 0.4], ["timing", 0.4], ["location", 0.2], ["workup", null]]);
    expect(summarize([], [], p, "2026-12-26").errors).toEqual(rankErrors(p));
  });
  it("is empty for a new learner", () => expect(rankErrors(emptyProgress())).toEqual([]));
});

describe("storage", () => {
  it("survives an export and import", () => {
    const p = withErrors({ fit: { seen: 3, picked: 1 } });
    const back = parseImport(exportProgress(p, "2026-12-26T00:00:00Z"), new Set());
    expect(back.ok && back.progress.errors).toEqual(p.errors);
  });
  it("drops unknown categories and impossible counts", () => {
    const raw = { version: 1, errors: { fit: { seen: 3, picked: 1 }, old: { seen: 1, picked: 1 }, timing: { seen: 1, picked: 2 }, reflex: null } };
    expect(migrate(raw).errors).toEqual({ fit: { seen: 3, picked: 1 } });
    expect(migrate({ version: 1, errors: "x" }).errors).toBeUndefined();
  });
});

it("the live packs use all nine categories", () => {
  const used = new Set(loadCases().flatMap((c) => askedQuestions(c, "paired").flatMap((x) => x.distractors?.map((d) => d.category) ?? [])));
  expect([...used].sort()).toEqual([...ERROR_CATEGORIES].sort());
});
