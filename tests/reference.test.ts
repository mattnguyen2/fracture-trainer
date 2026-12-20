// Content gate for Browse reference pages (content/browse/*.json, rules in content/browse/README.md)
// and Compare pairs (content/compare-pairs.json).

import { describe, expect, it } from "vitest";
import { loadCases, loadComparePairs, loadPacks, loadReferenceFiles } from "@/lib/content";
import { precacheUrls } from "@/lib/offline";
import {
  answerPositions,
  correctIndex,
  humanizeKey,
  validateComparePairs,
  validateReferences,
  type ComparePair,
  type ReferenceSystem,
} from "@/lib/reference";

const cases = loadCases();
const refs = loadReferenceFiles();
const pairs = loadComparePairs();

describe("content/browse reference systems", () => {
  it("all pass the README rules and match the case content", () => {
    const errors = validateReferences(refs, cases);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  it("one reference per pack", () => {
    expect(refs.map((r) => r.data.pack).sort()).toEqual(loadPacks().map((p) => p.id).sort());
  });

  const broken = (fn: (r: ReferenceSystem) => void) => {
    const copy = structuredClone(refs[0]);
    fn(copy.data);
    return validateReferences([copy, ...refs.slice(1)], cases).join("\n");
  };

  it("fails loudly on broken content", () => {
    expect(broken((r) => (r.slug = "other"))).toMatch(/must match the file name/);
    expect(broken((r) => (r.criteriaTable.rows[0].sourceLabels = [r.sources[0].label]))).toMatch(/at least 2 sourceLabels/);
    expect(broken((r) => (r.criteriaTable.rows[0].sourceLabels = ["Made up", "Also made up"]))).toMatch(/unknown source/);
    expect(broken((r) => delete (r.criteriaTable.rows[0] as Record<string, unknown>)[r.criteriaTable.columns[1].key])).toMatch(
      /no value for column/,
    );
    expect(broken((r) => (r.exampleCaseIds = ["nope-001"]))).toMatch(/does not exist/);
    expect(broken((r) => (r.pitfalls = ["A \u2014 B"]))).toMatch(/em dash/);
    expect(broken((r) => (r.sources[0].url = "http://insecure.example"))).toMatch(/https/);
  });

  it("'case' can never be a system slug (it is the study-page route)", () => {
    const copy = structuredClone(refs[0]);
    copy.fileSlug = "case";
    copy.data.slug = "case";
    expect(validateReferences([copy], cases).join("\n")).toMatch(/not a usable route/);
  });

  it("humanizes keyFacts keys", () => {
    expect(humanizeKey("medialClearSpace")).toBe("Medial clear space");
    expect(humanizeKey("greaterTuberosityException")).toBe("Greater tuberosity exception");
  });
});

describe("content/compare-pairs.json", () => {
  it("all pairs pass and only use cases with licensed films", () => {
    const errors = validateComparePairs(pairs, cases);
    expect(errors, errors.join("\n")).toEqual([]);
    expect(pairs.length).toBeGreaterThan(0);
  });

  const broken = (fn: (p: ComparePair) => void) => {
    const copy = structuredClone(pairs);
    fn(copy[0]);
    return validateComparePairs(copy, cases).join("\n");
  };

  it("fails loudly on broken pairs", () => {
    expect(broken((p) => (p.correctCaseId = "not-in-pair"))).toMatch(/correctCaseId/);
    expect(broken((p) => (p.options = ["Only one"] as never))).toMatch(/exactly two options/);
    expect(broken((p) => (p.caseIds = [p.caseIds[0], p.caseIds[0]]))).toMatch(/two different caseIds/);
    expect(broken((p) => (p.caseIds = [p.caseIds[0], "missing-case"]))).toMatch(/does not exist/);
    expect(broken((p) => (p.prompt = "Which \u2014 one?"))).toMatch(/em dash/);
    expect(broken((p) => (p.id = pairs[1].id))).toMatch(/duplicate id/);
  });

  it("options map to films by position; the answer index follows authored order", () => {
    for (const p of pairs) expect(p.caseIds[correctIndex(p)]).toBe(p.correctCaseId);
  });

  it("reports where the answer sits (authors can rebalance; explanations name films by position)", () => {
    const pos = answerPositions(pairs);
    console.info(`Compare answers: first film ${pos.first}, second film ${pos.second}`);
    expect(pos.first + pos.second).toBe(pairs.length);
  });
});

describe("offline", () => {
  it("precaches every reference page, the Compare list and every pair", () => {
    const urls = precacheUrls(cases, () => true, [
      ...refs.map((r) => `/browse/${r.data.slug}`),
      ...pairs.map((p) => `/compare/${p.id}`),
    ]);
    expect(urls).toContain("/compare");
    for (const r of refs) expect(urls).toContain(`/browse/${r.data.slug}`);
    for (const p of pairs) expect(urls).toContain(`/compare/${p.id}`);
  });
});
