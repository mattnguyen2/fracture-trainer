// Field Setting layer and Paired Decide (specs/underserved-field-setting.md, specs/paired-decide.md):
// modes, question order, contrast line, SRS weaker-of-two, separate tracks, storage, offline,
// validator rejections.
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
  caseMode,
  contrastLine,
  cosmeticReasons,
  decideModeOf,
  isFieldQuestion,
  orderIndex,
  recordTracks,
  schedulerCorrect,
  standardCounts,
  stepLabel,
  withDecideMode,
  type DecideMode,
} from "@/lib/field";
import { flowReducer, initFlow, type FlowState } from "@/lib/learnFlow";
import { precacheUrls, SHELL_PAGES } from "@/lib/offline";
import { accuracyByType, recordAttempt, scheduleCase } from "@/lib/scheduler";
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
  it("ships exactly Phase 1, waves 1 to 3 and the 2026-12-29 cases", () => {
    expect(fieldVariantCases(packs).sort()).toEqual([
      "ankle-weber-001",
      "clavicle-allman-001", "clavicle-allman-002", "clavicle-allman-003", "clavicle-allman-004",
      "distal-radius-001",
      "femoral-neck-garden-001", "femoral-neck-garden-002", "femoral-neck-garden-003",
      "galeazzi-001",
      "hip-intertrochanteric-001", "hip-intertrochanteric-002", "hip-intertrochanteric-003", "hip-intertrochanteric-004",
      "humeral-shaft-001", "jones-001", "monteggia-001",
      "open-fracture-gustilo-001", "open-fracture-gustilo-002", "open-fracture-gustilo-003",
      "proximal-humerus-neer-001", "proximal-humerus-neer-002", "proximal-humerus-neer-003",
      "salter-harris-001", "salter-harris-002", "salter-harris-003",
      "scaphoid-001", "scaphoid-002", "scaphoid-003",
      "supracondylar-humerus-001",
      "tibial-plateau-schatzker-001", "tibial-plateau-schatzker-002", "tibial-plateau-schatzker-003", "tibial-plateau-schatzker-004",
    ]);
  });

  describe("wave 2 batch (Schatzker, intertrochanteric, scaphoid, Salter-Harris, Gustilo 002/003)", () => {
    const WAVE2_PACKS = ["tibial-plateau-schatzker", "hip-intertrochanteric", "scaphoid", "salter-harris", "open-fracture-gustilo"];
    const wave2 = cases.filter((c) => c.fieldVariant && WAVE2_PACKS.includes(c.pack) && c.id !== "open-fracture-gustilo-001");

    it("covers every case in those packs", () => {
      expect(wave2).toHaveLength(16);
      for (const c of cases.filter((x) => WAVE2_PACKS.includes(x.pack))) expect(c.fieldVariant, c.id).toBeDefined();
    });

    it("every setting opens with an explicit capability tier", () => {
      for (const c of wave2) expect(c.fieldVariant!.setting, c.id).toMatch(/^(Health post|District hospital|Regional hospital|Field hospital)\b[^:]*:/);
    });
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

  it("gustilo-001 says its cefazolin stock is unusual (specs/capability-tiers.md: not a clinic default)", () => {
    expect(byId.get("open-fracture-gustilo-001")!.fieldVariant!.setting).toMatch(/unusually well stocked: it has IV cefazolin/);
  });

  it("hip-002 does not mark a sliding hip screw wrong, since trials of A2 fractures disagree", () => {
    const decide = byId.get("hip-intertrochanteric-002")!.questions[2];
    expect(decide.options.join(" ")).not.toMatch(/sliding hip screw/i);
    expect(decide.explanation).toMatch(/not proven essential/);
  });

  it("clavicle-004 says its film is from a boy with an extra rib and venous congestion, in every decide mode", () => {
    const c = byId.get("clavicle-allman-004")!;
    for (const mode of ["standard", "field", "paired"] as DecideMode[]) {
      const shown = askedQuestions(c, mode).map((q) => q.explanation).join(" ");
      expect(shown, mode).toMatch(/cervical\) rib/);
      expect(shown, mode).toMatch(/venous congestion/);
    }
  });

  it("every variant source carries a PMID or DOI", () => {
    for (const c of cases.filter((x) => x.fieldVariant)) {
      for (const s of c.fieldVariant!.sources) expect(s.pmid || s.doi, `${c.id}: ${s.label}`).toBeTruthy();
    }
  });

  it("every variant teaches a different decision from its standard Q3", () => {
    for (const c of cases.filter((x) => x.fieldVariant)) expect(cosmeticReasons(c), c.id).toEqual([]);
  });
});

describe("decide mode setting", () => {
  it("defaults to paired, including for progress stored before modes existed", () => {
    expect(decideModeOf(emptyProgress())).toBe("paired");
    expect(decideModeOf(parseProgress(JSON.stringify({ version: 1, cases: {}, settings: {} })))).toBe("paired");
  });

  it("the old Field setting toggle, if it was on, becomes field mode", () => {
    expect(decideModeOf(parseProgress(JSON.stringify({ version: 1, cases: {}, settings: { fieldSetting: true } })))).toBe("field");
    expect(decideModeOf(parseProgress(JSON.stringify({ version: 1, cases: {}, settings: { fieldSetting: false } })))).toBe("paired");
  });

  it("is stored in progress.settings, survives a reload, and drops the old toggle key", () => {
    for (const m of ["standard", "paired", "field"] as DecideMode[]) {
      const p = withDecideMode({ ...emptyProgress(), settings: { fieldSetting: true } }, m);
      expect(p.settings.fieldSetting).toBeUndefined();
      expect(decideModeOf(parseProgress(JSON.stringify(p)))).toBe(m);
    }
  });

  it("garbage in settings falls back to paired", () => {
    expect(decideModeOf({ ...emptyProgress(), settings: { decideMode: "both" } })).toBe("paired");
  });
});

describe("modes and question order", () => {
  it("standard: Q1, Q2, standard Q3, exactly the core flow", () => {
    expect(askedQuestions(ankle, "standard")).toEqual(ankle.questions);
    expect(answerKey(ankle, "standard")).toEqual(ankle.questions.map((q) => q.correctIndex));
  });

  it("paired: Q1, Q2, standard Q3a, then field Q3b, in that fixed order", () => {
    const q = askedQuestions(ankle, "paired");
    expect(q).toHaveLength(4);
    expect(q.slice(0, 3)).toEqual(ankle.questions);
    expect(q[3].prompt).toBe(ankle.fieldVariant!.stem);
    expect(q[3].options).toBe(ankle.fieldVariant!.options);
    expect([isFieldQuestion("paired", 2), isFieldQuestion("paired", 3)]).toEqual([false, true]);
    expect([stepLabel("paired", 2), stepLabel("paired", 3)]).toEqual(["Decide (standard clinical)", "Decide (rural)"]);
    expect([orderIndex("paired", 2), orderIndex("paired", 3)]).toEqual([2, 3]);
  });

  it("field: Q1, Q2, field Q3 only", () => {
    const q = askedQuestions(ankle, "field");
    expect(q).toHaveLength(3);
    expect(q[2].prompt).toBe(ankle.fieldVariant!.stem);
    expect([isFieldQuestion("field", 2), orderIndex("field", 2), stepLabel("field", 2)]).toEqual([true, 3, "Decide (rural)"]);
  });

  it("a case without a variant is standard in every mode", () => {
    for (const m of ["standard", "paired", "field"] as DecideMode[]) {
      expect(caseMode(noVariant, m)).toBe("standard");
      expect(askedQuestions(noVariant, m)).toEqual(noVariant.questions);
    }
  });
});

describe("learn flow in each mode", () => {
  const key = (id: string, mode: DecideMode) => answerKey(byId.get(id)!, mode);
  /** Answer, tap confidence (ignored everywhere but Classify), continue. */
  const step = (s: FlowState, a: number): FlowState =>
    ([{ type: "answer", authoredIndex: a }, { type: "confidence", confidence: "fairly-sure" }, { type: "continue" }] as const).reduce(
      (st, action) => flowReducer(st, action, key),
      s,
    );
  const play = (c: Case, mode: DecideMode, answers: number[]): FlowState => {
    let s = flowReducer(initFlow([c.id]), { type: "begin", mode: caseMode(c, mode) }, key);
    for (const a of answers) s = step(s, a);
    expect(s.phase).toBe("reveal");
    return flowReducer(s, { type: "continue" }, key);
  };
  const std = ankle.questions.map((q) => q.correctIndex);
  const fieldKey = ankle.fieldVariant!.correctIndex;

  it("standard: three questions, scored on the standard key", () => {
    const s = play(ankle, "standard", std);
    expect(s.records[0]).toMatchObject({ mode: "standard", correct: [true, true, true] });
  });

  it("paired: four questions, one confidence tap on Classify; both decide answers scored", () => {
    const s = play(ankle, "paired", [...std, fieldKey]);
    expect(s.records[0]).toMatchObject({ mode: "paired", correct: [true, true, true, true] });
  });

  it("paired: the reveal waits for Q3b", () => {
    let s = flowReducer(initFlow([ankle.id]), { type: "begin", mode: "paired" }, key);
    for (const a of std) s = step(s, a);
    expect([s.phase, s.qIndex]).toEqual(["question", 3]);
  });

  it("field: Q3 scored against the field key", () => {
    const s = play(ankle, "field", [std[0], std[1], fieldKey]);
    expect(s.records[0]).toMatchObject({ mode: "field", correct: [true, true, true] });
  });

  it("the mode is fixed at begin and resets for the next case", () => {
    let s = flowReducer(initFlow([ankle.id, noVariant.id]), { type: "begin", mode: "paired" }, key);
    for (let i = 0; i < 4; i++) s = step(s, 0);
    s = flowReducer(s, { type: "continue" }, key);
    expect([s.phase, s.mode, s.answers.length]).toEqual(["film", "standard", 3]);
  });
});

describe("paired reveal contrast line", () => {
  it("states same injury, different setting, both keys, and why", () => {
    for (const c of cases.filter((x) => x.fieldVariant)) {
      const line = contrastLine(c)!;
      const q = c.questions[2];
      const v = c.fieldVariant!;
      if (v.sameAnswerReason) continue; // worded differently, tested below
      expect(line).toMatch(/^Same injury, different setting, different right answer\./);
      expect(line).toContain(`Standard clinical: ${q.options[q.correctIndex]}.`);
      expect(line).toContain(`Rural: ${v.options[v.correctIndex]}.`);
      expect(line).toMatch(/ Because [a-z]/);
      expect(line).not.toContain("\u2014");
      expect(line).not.toMatch(/\.\.$/);
    }
  });

  it("a same-answer pair says the answer is the same, names it once, and gives the written reason", () => {
    const c = structuredClone(ankle);
    const key = c.questions[2].options[c.questions[2].correctIndex];
    c.fieldVariant!.options[c.fieldVariant!.correctIndex] = key;
    c.fieldVariant!.sameAnswerReason = "The boot is on the clinic shelf.";
    expect(contrastLine(c)).toBe(
      `Same injury, different setting, same right answer. Standard clinical and rural: ${key}. Because the boot is on the clinic shelf.`,
    );
  });

  it("is null for a case with no field variant", () => expect(contrastLine(noVariant)).toBeNull());
});

describe("SRS uses the weaker of the two decide results", () => {
  it("paired: Q3 counts as right only when both decide answers are right", () => {
    expect(schedulerCorrect("paired", [true, true, true, true])).toEqual([true, true, true]);
    expect(schedulerCorrect("paired", [true, true, true, false])).toEqual([true, true, false]);
    expect(schedulerCorrect("paired", [true, true, false, true])).toEqual([true, true, false]);
    expect(schedulerCorrect("standard", [true, true, false])).toEqual([true, true, false]);
    expect(schedulerCorrect("field", [true, false, true])).toEqual([true, false, true]);
  });

  it("a field miss in paired mode brings the case back tomorrow, like any miss", () => {
    const fieldMiss = scheduleCase(undefined, { correct: schedulerCorrect("paired", [true, true, true, false]), confidence: "certain" }, TODAY);
    const bothRight = scheduleCase(undefined, { correct: schedulerCorrect("paired", [true, true, true, true]), confidence: "certain" }, TODAY);
    expect(fieldMiss.dueDate).toBe("2026-12-21");
    expect(fieldMiss.lastCorrect).toBe(false);
    expect(bothRight.dueDate > fieldMiss.dueDate).toBe(true);
  });
});

describe("standard and field accuracy are tracked separately", () => {
  const PACKS: PackSummary[] = [
    { id: "ankle", title: "Ankle", system: "Danis-Weber" },
    { id: "radius", title: "Distal radius", system: "Colles / Smith" },
  ];
  const CASES: CaseSummary[] = [
    { id: "a1", pack: "ankle", fractureType: "ankle", difficulty: 1, teaser: "a1.", hasField: true },
    { id: "a2", pack: "ankle", fractureType: "ankle", difficulty: 1, teaser: "a2." },
    { id: "r1", pack: "radius", fractureType: "radius", difficulty: 1, teaser: "r1.", hasField: true },
  ];
  const attempt = (p: ReturnType<typeof emptyProgress>, id: string, mode: DecideMode, correct: boolean[], day = TODAY) =>
    recordTracks(recordAttempt(p, id, { correct: schedulerCorrect(mode, correct), confidence: "fairly-sure" }, day), id, mode, correct);

  it("paired attempts count once on each track, each with its own decide result", () => {
    const p = attempt(emptyProgress(), "a1", "paired", [true, true, true, false]);
    expect(p.standard!.a1).toEqual({ attempts: 1, correctCount: 1 });
    expect(p.field!.a1).toEqual({ attempts: 1, correctCount: 0 });
    expect(p.cases.a1).toMatchObject({ attempts: 1, correctCount: 0 }); // scheduler: weaker of two
  });

  it("standard and field-only attempts touch only their own track", () => {
    let p = attempt(emptyProgress(), "a1", "standard", [true, true, true], "2026-12-01");
    p = attempt(p, "a1", "field", [true, true, false], "2026-12-05");
    expect(p.standard!.a1).toEqual({ attempts: 1, correctCount: 1 });
    expect(p.field!.a1).toEqual({ attempts: 1, correctCount: 0 });
    expect(standardCounts(p, "a1")).toEqual({ attempts: 1, correctCount: 1 });
    expect(accuracyByType(CASES, p).ankle).toMatchObject({ attempts: 1, correct: 1 });
  });

  it("the dashboard shows each track with its own weakest type", () => {
    let p = emptyProgress();
    p = attempt(p, "a2", "standard", [true, true, true], "2026-12-01");
    p = attempt(p, "a1", "paired", [true, true, false, true], "2026-12-02");
    p = attempt(p, "r1", "paired", [true, true, true, false], "2026-12-03");
    const s = summarize(CASES, PACKS, p, TODAY);
    expect([s.totalAttempts, s.overallAccuracy]).toEqual([3, 2 / 3]);
    expect(s.weakest?.fractureType).toBe("ankle");
    expect([s.field.attempts, s.field.correct]).toEqual([2, 1]);
    expect(s.field.weakest?.fractureType).toBe("radius");
    expect(s.field.accuracy).toBeNull(); // below the 5-attempt minimum, same rule as standard rows
  });

  it("older data with no stored standard track derives it once: all attempts minus field attempts", () => {
    const old = {
      version: 1,
      cases: { a1: { attempts: 3, correctCount: 2, dueDate: "2026-12-21" } },
      field: { a1: { attempts: 1, correctCount: 0 } },
      settings: {},
    };
    const p = parseProgress(JSON.stringify(old));
    expect(p.standard).toEqual({ a1: { attempts: 2, correctCount: 2 } });
    const next = attempt(p, "a1", "paired", [true, true, true, true]);
    expect(next.standard!.a1).toEqual({ attempts: 3, correctCount: 3 });
    expect(next.field!.a1).toEqual({ attempts: 2, correctCount: 1 });
  });

  it("real content: the variant cases are flagged for the dashboard", () => {
    const flagged = loadCaseSummaries().filter((c) => c.hasField).map((c) => c.id);
    expect(flagged.sort()).toEqual(fieldVariantCases(packs).sort());
  });
});

describe("storage", () => {
  it("migrate keeps valid track counts and drops malformed ones", () => {
    const p = parseProgress(
      JSON.stringify({
        version: 1,
        cases: {},
        standard: { a: { attempts: 1, correctCount: 1 }, z: { attempts: -1, correctCount: 0 } },
        field: { a: { attempts: 2, correctCount: 1 }, b: { attempts: 1 }, c: { attempts: 1, correctCount: 3 } },
        settings: { decideMode: "field" },
      }),
    );
    expect(p.standard).toEqual({ a: { attempts: 1, correctCount: 1 } });
    expect(p.field).toEqual({ a: { attempts: 2, correctCount: 1 } });
    expect(decideModeOf(p)).toBe("field");
  });

  it("export then import round-trips both tracks and the mode, dropping unknown cases", () => {
    let p = withDecideMode(parseProgress(null), "standard");
    p = recordTracks(
      recordAttempt(p, ankle.id, { correct: [true, true, false], confidence: "certain" }, TODAY),
      ankle.id,
      "paired",
      [true, true, true, false],
    );
    p = { ...p, field: { ...p.field, gone: { attempts: 1, correctCount: 1 } }, standard: { ...p.standard, gone: { attempts: 1, correctCount: 1 } } };
    const r = parseImport(exportProgress(p, "2026-12-20T00:00:00Z"), new Set([ankle.id]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.progress.field).toEqual({ [ankle.id]: { attempts: 1, correctCount: 0 } });
    expect(r.progress.standard).toEqual({ [ankle.id]: { attempts: 1, correctCount: 1 } });
    expect(decideModeOf(r.progress)).toBe("standard");
  });
});

describe("offline", () => {
  it("Learn, Settings and Dashboard are shell pages, so the mode selector, paired questions and Field notes work offline", () => {
    for (const page of ["/learn", "/settings", "/dashboard"]) expect(SHELL_PAGES).toContain(page);
  });

  it("field variants are content rendered into the Learn page: no extra files to fetch", () => {
    const stripped = cases.map((c) => {
      const copy = structuredClone(c);
      delete copy.fieldVariant;
      return copy;
    });
    expect(precacheUrls(cases, () => true)).toEqual(precacheUrls(stripped, () => true));
    // The Learn page gets whole cases from loadCases(), so the variants (and the contrast line
    // built from them) ship inside it.
    expect(cases.filter((c) => c.fieldVariant).length).toBeGreaterThanOrEqual(3);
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
  const nSources = (pack.data as any[]).find((x) => x.id === "ankle-weber-001").fieldVariant.sources.length;
  const mutate = (fn: (v: any, c: any) => void): string => {
    const data = structuredClone(pack.data) as any[];
    const c = data.find((x) => x.id === "ankle-weber-001");
    fn(c.fieldVariant, c);
    return validatePacks([...packs.filter((p) => p !== pack), { name: pack.name, data }], ctx).join("\n");
  };

  it("baseline: real content is valid", () => expect(mutate(() => {})).toBe(""));

  it("no sources", () => expect(mutate((v) => (v.sources = []))).toMatch(/fieldVariant\/sources/));
  it("source with neither PMID nor DOI", () =>
    expect(mutate((v) => v.sources.push({ label: "A blog", url: "https://example.com" }))).toMatch(new RegExp(`fieldVariant/sources/${nSources}:`)));
  it("malformed PMID", () => expect(mutate((v) => (v.sources[0].pmid = "PMID12"))).toMatch(/pmid/));
  it("malformed DOI", () => expect(mutate((v) => (v.sources[0].doi = "doi:10.1/x"))).toMatch(/doi/));
  it("evidenceSource outside the sources list", () =>
    expect(mutate((v) => (v.fieldNotes.evidenceSource = 9))).toMatch(new RegExp(`evidenceSource 9 is not one of its ${nSources} sources`)));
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

  describe("same-answer pair (sameAnswerReason, pack rule 11)", () => {
    const marked = (fn: (v: any, c: any) => void = () => {}) =>
      mutate((v, c) => {
        v.options[v.correctIndex] = c.questions[2].options[c.questions[2].correctIndex];
        v.sameAnswerReason = "The boot is on the clinic shelf, so distance changes nothing.";
        fn(v, c);
      });

    it("a marked pair with the standard key word for word is valid", () => expect(marked()).toBe(""));
    it("the unmarked error says how to mark it", () =>
      expect(marked((v) => delete v.sameAnswerReason)).toMatch(/standard Q3 key; use a different decision, or add sameAnswerReason/));
    it("a reworded key", () =>
      expect(marked((v) => (v.options[v.correctIndex] = v.options[v.correctIndex].toLowerCase()))).toMatch(/not the standard Q3 key word for word/));
    it("a different key", () => expect(mutate((v) => (v.sameAnswerReason = "Distance changes nothing."))).toMatch(/not the standard Q3 key word for word/));
    it("copied options are still rejected", () =>
      expect(marked((v, c) => ((v.options = [...c.questions[2].options]), (v.correctIndex = c.questions[2].correctIndex)))).toMatch(/cosmetic: its options/));
    it("a copied explanation is still rejected", () =>
      expect(marked((v, c) => (v.explanation = c.questions[2].explanation))).toMatch(/cosmetic: its explanation/));
    it("a reason that repeats either explanation, or a sentence of it", () => {
      expect(marked((v, c) => (v.sameAnswerReason = c.questions[2].explanation))).toMatch(/not repeat an explanation/);
      expect(marked((v) => (v.sameAnswerReason = v.explanation.split(". ")[0]))).toMatch(/not repeat an explanation/);
    });
    it("an empty reason", () => expect(marked((v) => (v.sameAnswerReason = ""))).toMatch(/sameAnswerReason/));
    it("an em dash in the reason", () => expect(marked((v) => (v.sameAnswerReason = "Shelf stock \u2014 no trip"))).toMatch(/em dash/));
  });
});
