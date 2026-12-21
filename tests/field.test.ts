// Field Setting layer (specs/underserved-field-setting.md Phase 1): toggle off/on, field-only
// accuracy, validator rejections, storage, offline.
/* eslint-disable @typescript-eslint/no-explicit-any -- tests mutate cases into deliberately invalid shapes */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAttribution } from "@/lib/attribution";
import { loadCases, loadCaseSummaries, loadPacks } from "@/lib/content";
import { summarize, type CaseSummary, type PackSummary } from "@/lib/dashboard";
import {
  answerKey,
  askedQuestions,
  cosmeticReasons,
  decideQuestion,
  isFieldSettingOn,
  recordFieldAttempt,
  standardCounts,
  usesField,
  withFieldSetting,
} from "@/lib/field";
import { flowReducer, initFlow, type FlowAction, type FlowState } from "@/lib/learnFlow";
import { precacheUrls, SHELL_PAGES } from "@/lib/offline";
import { accuracyByType, recordAttempt } from "@/lib/scheduler";
import { emptyProgress, exportProgress, parseImport, parseProgress } from "@/lib/storage";
import type { Case } from "@/lib/types";
import { fieldVariantCases, validatePacks, type PackFile, type ValidationContext } from "@/lib/validateCases";

const ROOT = join(__dirname, "..");
const CASES_DIR = join(ROOT, "content/cases");
const schema = JSON.parse(readFileSync(join(CASES_DIR, "case.schema.json"), "utf8"));
const packs: PackFile[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .map((f) => ({ name: f.replace(/\.json$/, ""), data: JSON.parse(readFileSync(join(CASES_DIR, f), "utf8")) }));
const ctx: ValidationContext = {
  schema,
  attribution: parseAttribution(readFileSync(join(ROOT, "ATTRIBUTION.md"), "utf8")),
  manifestPacks: loadPacks().map((p) => p.id),
  publicFileExists: (src) => existsSync(join(ROOT, "public", src)),
};

const cases = loadCases();
const byId = new Map(cases.map((c) => [c.id, c]));
const ankle = byId.get("ankle-weber-001")!;
const noVariant = byId.get("ankle-weber-002")!;
const TODAY = "2026-12-20";

describe("field variants in content", () => {
  it("Phase 1 ships exactly the first three variants: Gustilo, ankle/Ottawa, distal radius", () => {
    expect(fieldVariantCases(packs).sort()).toEqual(["ankle-weber-001", "distal-radius-001", "open-fracture-gustilo-001"]);
  });

  describe("Gustilo antibiotic timing: as early as feasible, no fixed 1-hour threshold (Asad 2026)", () => {
    const ASAD = "43066384";
    const HOUR_RULE = /within (1|one|an) hour|ideally within 1 hour|within 60 min/i;
    const gustiloCases = cases.filter((c) => c.pack === "open-fracture-gustilo");
    const gustiloBrowse = JSON.parse(readFileSync(join(ROOT, "content/browse/gustilo-anderson.json"), "utf8"));

    it("covers every case in the pack and the Browse page", () => {
      expect(gustiloCases.map((c) => c.id)).toEqual(["open-fracture-gustilo-001", "open-fracture-gustilo-002", "open-fracture-gustilo-003"]);
      expect(gustiloBrowse.pack).toBe("open-fracture-gustilo");
    });

    it("no Gustilo case or Browse text states a 1-hour antibiotic threshold", () => {
      for (const c of gustiloCases) expect(JSON.stringify(c), c.id).not.toMatch(HOUR_RULE);
      expect(JSON.stringify(gustiloBrowse)).not.toMatch(HOUR_RULE);
    });

    it("every Gustilo text that teaches antibiotic timing cites Asad 2026", () => {
      const items = [...gustiloCases.map((c) => ({ id: c.id, data: c as unknown })), { id: "browse/gustilo-anderson", data: gustiloBrowse }];
      const teaching = items.filter((i) => /as early as feasible/i.test(JSON.stringify(i.data)));
      expect(teaching.map((i) => i.id)).toEqual(["open-fracture-gustilo-001", "open-fracture-gustilo-002", "browse/gustilo-anderson"]);
      for (const i of teaching) {
        const sources = (i.data as { sources: { url: string }[] }).sources;
        expect(sources.some((src) => src.url.includes(ASAD)), i.id).toBe(true);
      }
    });

    it("gustilo-001 key and pearl carry the softened wording", () => {
      const g = byId.get("open-fracture-gustilo-001")!;
      expect(g.questions[2].options[g.questions[2].correctIndex]).toMatch(/as early as feasible/);
      expect(g.reveal.pearl).toMatch(/as early as feasible/);
    });
  });

  it("every variant source carries a PMID or DOI", () => {
    for (const c of cases.filter((x) => x.fieldVariant)) {
      for (const s of c.fieldVariant!.sources) expect(s.pmid || s.doi, `${c.id}: ${s.label}`).toBeTruthy();
    }
  });

  it("every variant teaches a different decision from its standard Q3", () => {
    for (const c of cases.filter((x) => x.fieldVariant)) expect(cosmeticReasons(c), c.id).toEqual([]);
  });

  it("no variant's key gives itself away by length (within 10 characters of the longest distractor)", () => {
    for (const c of cases.filter((x) => x.fieldVariant)) {
      const v = c.fieldVariant!;
      const longestDistractor = Math.max(...v.options.filter((_, i) => i !== v.correctIndex).map((o) => o.length));
      expect(v.options[v.correctIndex].length, c.id).toBeLessThanOrEqual(longestDistractor + 10);
    }
  });
});

describe("toggle", () => {
  it("is off by default, including for stored progress from before the layer", () => {
    expect(isFieldSettingOn(emptyProgress())).toBe(false);
    expect(isFieldSettingOn(parseProgress(JSON.stringify({ version: 1, cases: {}, settings: {} })))).toBe(false);
  });

  it("is stored in progress.settings and survives a reload", () => {
    const on = withFieldSetting(emptyProgress(), true);
    expect(isFieldSettingOn(parseProgress(JSON.stringify(on)))).toBe(true);
    expect(isFieldSettingOn(withFieldSetting(on, false))).toBe(false);
  });
});

describe("toggle off: core Learn flow unchanged", () => {
  it("asks the standard Q1, Q2, Q3 even for a case with a variant", () => {
    expect(usesField(ankle, false)).toBe(false);
    expect(askedQuestions(ankle, false)).toEqual(ankle.questions);
    expect(answerKey(ankle, false)).toEqual(ankle.questions.map((q) => q.correctIndex));
  });

  it("scores and records against the standard key, not marked field", () => {
    const key = (id: string, field: boolean) => answerKey(byId.get(id)!, field);
    const std = ankle.questions.map((q) => q.correctIndex);
    let s = flowReducer(initFlow([ankle.id]), { type: "begin", field: usesField(ankle, false) }, key);
    for (const a of std) s = [{ type: "answer", authoredIndex: a }, { type: "continue" }].reduce((st, x) => flowReducer(st, x as FlowAction, key), s);
    s = flowReducer(flowReducer(s, { type: "continue" }, key), { type: "confidence", confidence: "certain" }, key);
    expect(s.records[0]).toMatchObject({ field: false, correct: [true, true, true] });
  });
});

describe("toggle on", () => {
  const key = (id: string, field: boolean) => answerKey(byId.get(id)!, field);
  const play = (c: Case, field: boolean, answers: number[]): FlowState => {
    let s = flowReducer(initFlow([c.id]), { type: "begin", field: usesField(c, field) }, key);
    for (const a of answers) s = flowReducer(flowReducer(s, { type: "answer", authoredIndex: a }, key), { type: "continue" }, key);
    return flowReducer(flowReducer(s, { type: "continue" }, key), { type: "confidence", confidence: "fairly-sure" }, key);
  };

  it("swaps only Q3 for the field variant; Q1 and Q2 are identical", () => {
    const asked = askedQuestions(ankle, true);
    expect(asked[0]).toBe(ankle.questions[0]);
    expect(asked[1]).toBe(ankle.questions[1]);
    expect(asked[2].prompt).toBe(ankle.fieldVariant!.stem);
    expect(asked[2].options).toBe(ankle.fieldVariant!.options);
    expect(decideQuestion(ankle, true).kind).toBe("decide");
  });

  it("scores Q3 against the field key and marks the record as field", () => {
    const v = ankle.fieldVariant!;
    const s = play(ankle, true, [ankle.questions[0].correctIndex, ankle.questions[1].correctIndex, v.correctIndex]);
    expect(s.records[0]).toMatchObject({ field: true, correct: [true, true, true] });
    // The standard Q3 key is not the field key here, so answering it counts as wrong.
    const wrong = play(ankle, true, [0, ankle.questions[1].correctIndex, (v.correctIndex + 1) % 4]);
    expect(wrong.records[0].correct[2]).toBe(false);
  });

  it("a case without a variant keeps the standard questions", () => {
    expect(usesField(noVariant, true)).toBe(false);
    const s = play(noVariant, true, noVariant.questions.map((q) => q.correctIndex));
    expect(s.records[0]).toMatchObject({ field: false, correct: [true, true, true] });
  });

  it("the field flag is fixed at begin and resets for the next case", () => {
    let s = flowReducer(initFlow([ankle.id, noVariant.id]), { type: "begin", field: true }, key);
    expect(s.field).toBe(true);
    for (let i = 0; i < 3; i++) s = flowReducer(flowReducer(s, { type: "answer", authoredIndex: 0 }, key), { type: "continue" }, key);
    s = flowReducer(flowReducer(s, { type: "continue" }, key), { type: "confidence", confidence: "guessed" }, key);
    expect([s.phase, s.field]).toEqual(["film", false]);
  });
});

describe("field accuracy is tracked separately", () => {
  const PACKS: PackSummary[] = [
    { id: "ankle", title: "Ankle", system: "Danis-Weber" },
    { id: "radius", title: "Distal radius", system: "Colles / Smith" },
  ];
  const CASES: CaseSummary[] = [
    { id: "a1", pack: "ankle", fractureType: "ankle", difficulty: 1, teaser: "a1.", hasField: true },
    { id: "a2", pack: "ankle", fractureType: "ankle", difficulty: 1, teaser: "a2." },
    { id: "r1", pack: "radius", fractureType: "radius", difficulty: 1, teaser: "r1.", hasField: true },
  ];
  const attempt = (p: ReturnType<typeof emptyProgress>, id: string, ok: boolean, field: boolean, day = TODAY) => {
    const correct: [boolean, boolean, boolean] = [true, ok, ok];
    let next = recordAttempt(p, id, { correct, confidence: "fairly-sure" }, day);
    if (field) next = recordFieldAttempt(next, id, correct);
    return next;
  };

  it("field attempts are counted in progress.field and kept out of standard counts", () => {
    let p = attempt(emptyProgress(), "a1", true, false, "2026-12-01");
    p = attempt(p, "a1", false, true, "2026-12-05");
    expect(p.cases.a1.attempts).toBe(2); // the scheduler saw both
    expect(p.field!.a1).toEqual({ attempts: 1, correctCount: 0 });
    expect(standardCounts(p, "a1")).toEqual({ attempts: 1, correctCount: 1 });
    expect(accuracyByType(CASES, p).ankle).toMatchObject({ attempts: 1, correct: 1 });
  });

  it("the dashboard shows standard and field accuracy apart, with its own weakest type", () => {
    let p = emptyProgress();
    p = attempt(p, "a2", true, false, "2026-12-01");
    p = attempt(p, "a1", true, true, "2026-12-02");
    p = attempt(p, "r1", false, true, "2026-12-03");
    const s = summarize(CASES, PACKS, p, TODAY);
    expect(s.totalAttempts).toBe(1);
    expect(s.overallAccuracy).toBe(1);
    expect(s.byType.find((r) => r.fractureType === "radius")!.attempts).toBe(0);
    expect(s.field.variants).toBe(2);
    expect([s.field.attempts, s.field.correct]).toEqual([2, 1]);
    expect(s.field.byType.map((r) => [r.fractureType, r.attempts, r.correct])).toEqual([
      ["ankle", 1, 1],
      ["radius", 1, 0],
    ]);
    expect(s.field.weakest?.fractureType).toBe("radius");
    expect(s.field.accuracy).toBeNull(); // below the 5-attempt minimum, same rule as standard rows
  });

  it("with no field attempts the field summary is empty and the standard numbers are unchanged", () => {
    const p = attempt(emptyProgress(), "a1", true, false);
    const s = summarize(CASES, PACKS, p, TODAY);
    expect([s.field.attempts, s.field.weakest]).toEqual([0, null]);
    expect(s.totalAttempts).toBe(1);
  });

  it("real content: the three variant cases are flagged for the dashboard", () => {
    expect(loadCaseSummaries().filter((c) => c.hasField).map((c) => c.id).sort()).toEqual([
      "ankle-weber-001",
      "distal-radius-001",
      "open-fracture-gustilo-001",
    ]);
  });
});

describe("storage", () => {
  it("migrate keeps valid field counts and drops malformed ones", () => {
    const p = parseProgress(
      JSON.stringify({
        version: 1,
        cases: {},
        field: { a: { attempts: 2, correctCount: 1 }, b: { attempts: 1 }, c: { attempts: 1, correctCount: 3 } },
        settings: { fieldSetting: true },
      }),
    );
    expect(p.field).toEqual({ a: { attempts: 2, correctCount: 1 } });
    expect(isFieldSettingOn(p)).toBe(true);
  });

  it("export then import round-trips field counts and the toggle, dropping unknown cases", () => {
    let p = withFieldSetting(emptyProgress(), true);
    p = recordFieldAttempt(recordAttempt(p, ankle.id, { correct: [true, true, true], confidence: "certain" }, TODAY), ankle.id, [true, true, true]);
    p = { ...p, field: { ...p.field, gone: { attempts: 1, correctCount: 1 } } };
    const r = parseImport(exportProgress(p, "2026-12-20T00:00:00Z"), new Set([ankle.id]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.progress.field).toEqual({ [ankle.id]: { attempts: 1, correctCount: 1 } });
    expect(isFieldSettingOn(r.progress)).toBe(true);
  });
});

describe("offline", () => {
  it("Learn, Settings and Dashboard are shell pages, so the toggle and Field notes work offline", () => {
    for (const page of ["/learn", "/settings", "/dashboard"]) expect(SHELL_PAGES).toContain(page);
  });

  it("field variants are content rendered into the Learn page: no extra files to fetch", () => {
    const stripped = cases.map((c) => {
      const copy = structuredClone(c);
      delete copy.fieldVariant;
      return copy;
    });
    expect(precacheUrls(cases, () => true)).toEqual(precacheUrls(stripped, () => true));
    // The Learn page gets whole cases from loadCases(), so the variants ship inside it.
    expect(cases.filter((c) => c.fieldVariant)).toHaveLength(3);
  });

  it("field source links are external citations, never precached", () => {
    const urls = precacheUrls(cases, () => true);
    for (const c of cases.filter((x) => x.fieldVariant)) {
      for (const s of c.fieldVariant!.sources) {
        expect(s.url.startsWith("https://")).toBe(true);
        expect(urls).not.toContain(s.url);
      }
    }
  });
});

describe("validator rejections", () => {
  const pack = packs.find((p) => p.name === "ankle-weber")!;
  const mutate = (fn: (v: any, c: any) => void): string => {
    const data = structuredClone(pack.data) as any[];
    const c = data.find((x) => x.id === "ankle-weber-001");
    fn(c.fieldVariant, c);
    return validatePacks([...packs.filter((p) => p !== pack), { name: pack.name, data }], ctx).join("\n");
  };

  it("baseline: real content is valid", () => expect(mutate(() => {})).toBe(""));

  it("no sources", () => expect(mutate((v) => (v.sources = []))).toMatch(/fieldVariant\/sources/));
  it("source with neither PMID nor DOI", () =>
    expect(mutate((v) => v.sources.push({ label: "A blog", url: "https://example.com" }))).toMatch(/fieldVariant\/sources\/5/));
  it("malformed PMID", () => expect(mutate((v) => (v.sources[0].pmid = "PMID12"))).toMatch(/pmid/));
  it("malformed DOI", () => expect(mutate((v) => (v.sources[0].doi = "doi:10.1/x"))).toMatch(/doi/));
  it("evidenceSource outside the sources list", () =>
    expect(mutate((v) => (v.fieldNotes.evidenceSource = 9))).toMatch(/evidenceSource 9 is not one of its 5 sources/));
  it("em dash in a field note", () =>
    expect(mutate((v) => (v.fieldNotes.changes = "Film costs a trip \u2014 exam decides"))).toMatch(/em dash/));
  it("em dash in an option", () => expect(mutate((v) => (v.options[1] = "No \u2014 walk it off"))).toMatch(/em dash/));
  it("missing evidence grade", () => expect(mutate((v) => delete v.evidenceGrade)).toMatch(/evidenceGrade/));
  it("evidence grade outside A-D", () => expect(mutate((v) => (v.evidenceGrade = "E"))).toMatch(/evidenceGrade/));
  it("setting constraints not explicit", () => expect(mutate((v) => (v.constraints = []))).toMatch(/constraints/));
  it("unknown constraint tag", () => expect(mutate((v) => (v.constraints = ["vibes"]))).toMatch(/constraints/));
  it("missing transfer trigger", () => expect(mutate((v) => delete v.fieldNotes.transferTrigger)).toMatch(/transferTrigger/));

  it("cosmetic: the field key is the standard Q3 key", () =>
    expect(
      mutate((v, c) => {
        v.options[v.correctIndex] = c.questions[2].options[c.questions[2].correctIndex];
      }),
    ).toMatch(/cosmetic: its key is the standard Q3 key/));

  it("cosmetic: the field key only rewords the standard key", () =>
    expect(
      mutate((v) => {
        v.options[v.correctIndex] = "A walking boot, weight-bearing as tolerated, and follow-up";
      }),
    ).toMatch(/cosmetic: its key reuses the standard Q3 key's wording/));

  it("cosmetic: same options as the standard Q3, reordered", () =>
    expect(
      mutate((v, c) => {
        v.options = [...c.questions[2].options].reverse();
        v.correctIndex = 3 - c.questions[2].correctIndex;
      }),
    ).toMatch(/cosmetic: its options are the standard Q3 options/));

  it("cosmetic: copied explanation", () =>
    expect(mutate((v, c) => (v.explanation = c.questions[2].explanation))).toMatch(/cosmetic: its explanation/));
});
