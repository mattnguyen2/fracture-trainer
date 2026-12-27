// Normal-film pack rules (specs/content-batch-next.md section 6, DECISIONS.md 2026-12-25): one passing
// and at least one broken fixture per rule. The pack is made up; no live pack is mixed yet. Rule 11 is
// in field.test.ts.
/* eslint-disable @typescript-eslint/no-explicit-any -- tests mutate cases into deliberately invalid shapes */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AttributionRow } from "@/lib/attribution";
import { isMixedPack, NO_FRACTURE } from "@/lib/mixedPack";
import type { Case } from "@/lib/types";
import {
  MIXED_CLASSIFY_PROMPT,
  MIXED_LOCATE_PROMPT,
  validatePacks,
  type ValidationContext,
} from "@/lib/validateCases";

const CASES_DIR = join(__dirname, "../content/cases");
const read = (f: string) => JSON.parse(readFileSync(join(CASES_DIR, f), "utf8"));
const schema = read("case.schema.json");
const live: Case[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .flatMap(read);
const garden = live.filter((c) => c.pack === "femoral-neck-garden");
const liveRural = live.find((c) => c.id === "ankle-weber-001")!.fieldVariant!;
const rural = { ...liveRural, options: [...liveRural.options.slice(0, 4), "Rest and ice at home"] };

const READERS = "Reader A, radiologist; Reader B, medical student";
const CLASSIFY = ["Weber A", "Weber B", "Weber C", "Maisonneuve injury", NO_FRACTURE];

function fixtureCase(id: string, normal: boolean): any {
  const image = { src: `/images/${id}.webp`, alt: "Mortise view, left ankle", views: [], attributionId: `attr-${id.replace("-", "")}` };
  return {
    id, pack: "mix", fractureType: "ankle", classificationSystem: "Danis-Weber", difficulty: 2,
    history: "A 27-year-old woman rolled her left ankle. It is tender and swollen, sensation is reduced, and pulses are intact. Oxygen saturation is normal. Mortise and lateral radiographs are shown.",
    image,
    questions: [
      {
        kind: "locate", prompt: MIXED_LOCATE_PROMPT, correctIndex: 0,
        options: ["Distal fibula", "Medial malleolus", "Talar dome", "Base of the fifth metatarsal", "Proximal fibula"],
        explanation: "Tenderness is greatest over the outer ankle, so start there.",
      },
      { kind: "classify", prompt: MIXED_CLASSIFY_PROMPT, options: [...CLASSIFY], correctIndex: normal ? 4 : 1, explanation: "Because." },
      { kind: "decide", prompt: "Next step?", options: ["Brace", "Cast", "CT", "Fixation", "MRI"], correctIndex: 0, explanation: "Because." },
    ],
    reveal: {
      annotations: [0.4, 0.6].map((x) => ({ x, y: 0.5, label: "Fibula cortex", ...(normal && { kind: "normal" }) })),
      scienceCard: { mechanism: "a", stability: "b", bloodSupply: "c", healing: "d", missRisk: "e" },
      pearl: "Trace the fibula.",
    },
    tags: [],
    sources: [{ label: "Source", url: "https://example.org" }],
  };
}

/** 1 = normal, 0 = broken. The normals take turns being cleared and not cleared. */
const packOf = (pattern: number[]): any[] => {
  let normals = 0;
  return pattern.map((n, i) => {
    const c = fixtureCase(`mix-${i + 1}`, n === 1);
    if (n) c.tags = [normals++ % 2 ? "not-cleared" : "cleared"];
    return c;
  });
};
/** Six cases, none with a rural version. */
const mixedPack = () => packOf([0, 0, 1, 0, 1, 0]);

/** One case of a pack without normal films, in the older four-option format. */
const unmixed = (options: string[], id = "mix-1"): any => {
  const c = fixtureCase(id, false);
  c.questions[0].options.length = 4;
  c.questions[1].options = options;
  c.questions[2].options.length = 4;
  return c;
};

function errorsFor(cases: any[], reviewer: Record<string, string> = {}): string {
  const films = new Map<string, string>(cases.filter((c) => c.image.src).map((c) => [c.image.attributionId, c.image.src]));
  const attribution = [...films].map(([attributionId, src]) => ({ attributionId, file: src, files: [src], reviewer: reviewer[attributionId] ?? READERS }) as AttributionRow);
  const ctx: ValidationContext = { schema, attribution, manifestPacks: ["mix"], publicFileExists: () => true, step2Legacy: ["mix"] };
  return validatePacks([{ name: "mix", data: cases }], ctx).join("\n");
}
const broken = (fn: (cases: any[]) => void): string => {
  const cases = mixedPack();
  fn(cases);
  return errorsFor(cases);
};

describe("a correct mixed pack", () => {
  it("passes every rule", () => {
    expect(isMixedPack(mixedPack())).toBe(true);
    expect(errorsFor(mixedPack())).toBe("");
  });

  it("no live pack is mixed or deepened yet", () => {
    for (const pack of new Set(live.map((c) => c.pack))) {
      const cases = live.filter((c) => c.pack === pack);
      expect(isMixedPack(cases), pack).toBe(false);
      expect(cases.length, pack).toBeLessThanOrEqual(3); // wave 3 packs open with one case
    }
  });

  it("mixed-pack rules skip a pack that does not offer the option", () => {
    const cases = ["mix-1", "mix-2"].map((id) => {
      const c = unmixed(CLASSIFY.slice(0, 4), id);
      c.questions[0].prompt = "Which structure is fractured?";
      c.image.alt = "Ankle with a displaced fracture";
      return c;
    });
    expect(errorsFor(cases, { "attr-mix1": "TBD" })).toBe("");
  });
});

describe("rules 1 to 3: the option cannot leak the answer", () => {
  it("1: a case without the option", () =>
    expect(broken((p) => (p[1].questions[1].options = CLASSIFY.slice(0, 4)))).toMatch(/mix-2\): Classify must offer "No fracture visible"/));

  it("2: option order may differ", () =>
    expect(broken((p) => ((p[1].questions[1].options = [...CLASSIFY].reverse()), (p[1].questions[1].correctIndex = 3)))).toBe(""));
  it("2: a different option set", () =>
    expect(broken((p) => (p[1].questions[1].options[2] = "Syndesmotic sprain"))).toMatch(/missing \[Weber C\], extra \[Syndesmotic sprain\]/));
  it("2: a different Classify prompt", () =>
    expect(broken((p) => (p[1].questions[1].prompt = "Which Weber type?"))).toMatch(/mix-2\): Classify prompt must be/));

  it.each(["No fracture", "No visible fracture", "Fracture not seen", "no fracture visible"])("3: %s is not the approved wording", (o) => {
    expect(errorsFor([unmixed([...CLASSIFY.slice(0, 3), o])])).toContain(`Classify option "${o}" must read exactly "No fracture visible"`);
  });
  it("3: 'normal' alone is allowed (distal-radius-003)", () => {
    expect(errorsFor([unmixed([...CLASSIFY.slice(0, 3), "Normal post-reduction alignment"])])).toBe("");
  });
});

describe("rule 4: nothing reads the film before Classify", () => {
  it.each(["a fracture", "nondisplaced bone", "a dislocation", "closed reduction", "Radiographs show a line"])("history: %s", (text) =>
    expect(broken((p) => (p[0].history = `She fell. ${text}.`))).toMatch(/history reads the film before Classify is answered/));

  const WIDE = ["fractured", "normal", "abnormal", "intact", "split", "depressed", "widened", "impacted", "step-off"];
  it.each(WIDE)("alt text and Locate explanation: %s", (word) => {
    expect(broken((p) => (p[0].image.alt = `Ankle, ${word}`))).toContain(`alt text reads the film before Classify is answered: "${word}"`);
    expect(broken((p) => (p[0].questions[0].explanation = `It is ${word}.`))).toContain(`Locate explanation reads the film before Classify is answered: "${word}"`);
  });

  it("alt text on a second view", () =>
    expect(
      broken((p) => {
        const { src, attributionId } = p[0].image;
        p[0].image.views = [{ label: "AP", src, alt: "AP view, widened mortise", attributionId }];
      }),
    ).toMatch(/alt text reads the film/));

  it("'splint' and 'reduced' are not film findings", () =>
    expect(broken((p) => (p[0].questions[0].explanation = "Sensation is reduced under the splint."))).toBe(""));
});

describe("rules 5 to 8: normal cases", () => {
  it("5: a second place to answer, in Locate, Decide or rural", () => {
    expect(broken((p) => (p[0].questions[0].options[3] = "No fracture"))).toMatch(/Locate option "No fracture" gives a second place/);
    expect(broken((p) => (p[0].questions[2].options[3] = "Discharge, film is normal"))).toMatch(/Decide option .* gives a second place/);
    expect(
      broken((p) => {
        p[0].fieldVariant = structuredClone(rural);
        p[0].fieldVariant.options[0] = "Go home, since the film was normal";
      }),
    ).toMatch(/rural option .* gives a second place/);
  });

  it("6: three normals in a row", () =>
    expect(errorsFor(packOf([0, 1, 1, 1, 0, 0]))).toMatch(/more than 2 normal cases in a row, ending at mix-4/));
  it("6: the last case is normal", () =>
    expect(errorsFor(packOf([0, 0, 1, 0, 0, 1]))).toMatch(/the last case \(mix-6\) is normal/));
  it("6: the missing rural version marks the normals", () => {
    const one = (p: any[]) => (p[0].fieldVariant = structuredClone(rural));
    expect(broken(one)).toMatch(/2 normal and 3 fracture cases have no rural version/);
    expect(broken((p) => (one(p), (p[2].fieldVariant = structuredClone(rural))))).toBe("");
  });

  it("7: one normal", () => expect(broken((p) => (p[4].questions[1].correctIndex = 0))).toMatch(/has 1 licensed normal film\(s\); needs at least 2/));
  it("7: two normals on the same film", () =>
    expect(broken((p) => (p[4].image = structuredClone(p[2].image)))).toMatch(/has 1 licensed normal film/));
  it("7: a placeholder film does not count", () =>
    expect(broken((p) => (p[4].image.attributionId = "placeholder-do-not-ship"))).toMatch(/has 1 licensed normal film/));
  it("7: normals are at most half the pack", () => {
    const pack = (pattern: number[]) => errorsFor(packOf(pattern).map((c) => ({ ...c, fieldVariant: structuredClone(rural) })));
    expect(pack([1, 0, 1, 0])).toBe("");
    expect(pack([1, 1, 0, 1, 0])).toMatch(/3 of 5 cases are normal; at most half may be/);
  });

  it("8: a normal with no pin", () => expect(broken((p) => (p[2].reveal.annotations = []))).toMatch(/mix-3\): a normal case needs a real film and at least one pin/));
  it("8: a normal with a target pin", () => expect(broken((p) => (p[2].reveal.annotations[0].kind = "target"))).toMatch(/mix-3\): a normal case cannot have a target pin/));
  it("8: a normal with no film", () =>
    expect(
      broken((p) => {
        p[2].image = { noFilm: { label: "No film", detail: "None" }, alt: "No film shown", views: [] };
        p[2].reveal.annotations = [];
      }),
    ).toMatch(/mix-3\): a normal case needs a real film/));
});

describe("normal cases say what was checked and what it means (specs/normal-packs.md)", () => {
  it("2 to 4 pins of kind normal", () => {
    expect(broken((p) => delete p[2].reveal.annotations[0].kind)).toMatch(/mix-3\): a normal case needs 2 to 4 pins with kind "normal"; found 1/);
    expect(broken((p) => (p[2].reveal.annotations = Array(5).fill(p[2].reveal.annotations[0])))).toMatch(/found 5/);
  });
  it("one tag each, and both kinds in the pack", () => {
    expect(broken((p) => (p[2].tags = []))).toMatch(/mix-3\): a normal case needs exactly one of the tags/);
    expect(broken((p) => (p[2].tags = ["cleared", "not-cleared"]))).toMatch(/mix-3\): a normal case needs exactly one of the tags/);
    expect(broken((p) => (p[4].tags = ["cleared"]))).toMatch(/no normal case is tagged "not-cleared"/);
  });
});

describe("rule 9: qualified reader recorded", () => {
  it.each(["Reader A, orthopaedic surgeon; Reader B, medical student", "Reader A, intern; Reader B, senior resident", "A, orthopedic surgeon; B, radiologist"])("accepts %s", (r) =>
    expect(errorsFor(mixedPack(), { "attr-mix1": r })).toBe(""));

  it.each(["Mathew / faculty TBD", "Reader A, radiologist", "Reader A, radiologist; TBD", "Reader A, radiologist; Reader A, radiologist", "Reader A, intern; Reader B, medical student", ""])(
    "rejects '%s'",
    (r) => expect(errorsFor(mixedPack(), { "attr-mix1": r })).toContain(`attr-mix1 needs two recorded readers, one a radiologist, orthopaedic surgeon or senior resident; found "${r}"`),
  );

  it("covers every film once a pack has more than 3 cases, mixed or not", () => {
    const pack = (n: number) => {
      const cases = Array.from({ length: n }, (_, i) => unmixed(CLASSIFY.slice(0, 4), `mix-${i + 1}`));
      return errorsFor(cases, { "attr-mix1": "Mathew / faculty TBD" });
    };
    expect(pack(3)).toBe("");
    expect(pack(4)).toMatch(/attr-mix1 needs two recorded readers/);
  });
});

describe("rule 10: Locate asks where to look", () => {
  it("another prompt", () => expect(broken((p) => (p[0].questions[0].prompt = "Which structure is fractured?"))).toMatch(/Locate prompt must be/));
  it.each(["Distal fibula below the joint line", "Extra-articular distal ulna only", "Proximal fibula with ankle injury", "Clavicle, middle third", "Displaced distal fibula"])(
    "option with a level or finding: %s",
    (o) => expect(broken((p) => (p[0].questions[0].options[0] = o))).toContain(`Locate option "${o}" must name a structure only`),
  );
  it.each(garden[0].questions[0].options)("femoral-neck-garden-001's option already passes: %s", (o) =>
    expect(broken((p) => (p[0].questions[0].options[0] = o))).toBe(""));
});

describe("rule 12: femoral-neck-garden-003 once its pack is mixed", () => {
  const ID = "femoral-neck-garden-003";
  const rekeyErrors = (cases: Case[]): string[] => {
    const [, classify, decide] = cases.find((c) => c.id === ID)!.questions;
    if (!isMixedPack(cases)) return [];
    const key = classify.options[classify.correctIndex];
    const next = decide.options[decide.correctIndex];
    return [
      ...(key === NO_FRACTURE ? [] : [`${ID}: Classify key must be "${NO_FRACTURE}" once the pack is mixed; found "${key}"`]),
      ...(/\bMRI\b/.test(next) ? [] : [`${ID}: Decide key must keep MRI as the next step; found "${next}"`]),
    ];
  };
  /** The live pack with the option added to every case. */
  const mixed = (rekey: boolean): Case[] => {
    const cases = structuredClone(garden);
    for (const c of cases) c.questions[1].options.push(NO_FRACTURE);
    const classify = cases.find((c) => c.id === ID)!.questions[1];
    if (rekey) classify.correctIndex = classify.options.indexOf(NO_FRACTURE);
    return cases;
  };

  it("live content passes, and does not offer the option while its pack is not mixed", () => {
    expect(rekeyErrors(garden)).toEqual([]);
    if (!garden.some((c) => c.id !== ID && c.questions[1].options.includes(NO_FRACTURE))) {
      expect(garden.find((c) => c.id === ID)!.questions[1].options).not.toContain(NO_FRACTURE);
    }
  });
  it("mixed and rekeyed passes", () => expect(rekeyErrors(mixed(true))).toEqual([]));
  it("mixed but not rekeyed fails", () => expect(rekeyErrors(mixed(false)).join()).toMatch(/found "Unclassifiable until advanced imaging"/));
  it("mixed without MRI fails", () => {
    const cases = mixed(true);
    const decide = cases.find((c) => c.id === ID)!.questions[2];
    decide.correctIndex = decide.options.indexOf("Discharge home with a walker");
    expect(rekeyErrors(cases).join()).toMatch(/must keep MRI as the next step; found "Discharge home with a walker"/);
  });
});

describe("rule 13: option counts and correctIndex", () => {
  it("Classify takes 4 or 5 options, not 3 or 6", () => {
    const withOptions = (options: string[]) => errorsFor([unmixed(options)]);
    expect(withOptions(["A", "B", "C", "D"])).toBe("");
    expect(withOptions(["A", "B", "C", "D", "E"])).toBe("");
    expect(withOptions(["A", "B", "C"])).toMatch(/questions\/1\/options/);
    expect(withOptions(["A", "B", "C", "D", "E", "F"])).toMatch(/questions\/1\/options/);
  });
  it("a mixed pack needs exactly 5 on every question, even one still listed as legacy", () => {
    expect(broken((p) => p[0].questions[0].options.pop())).toMatch(/mix-1\): locate has 4 options/);
    expect(broken((p) => p[0].questions[2].options.pop())).toMatch(/mix-1\): decide has 4 options/);
    expect(broken((p) => (p[0].fieldVariant = { ...structuredClone(rural), options: rural.options.slice(0, 4) }))).toMatch(/mix-1\): rural has 4 options/);
    expect(broken((p) => p[0].questions[2].options.push("Sling"))).toMatch(/questions\/2\/options/);
  });
  it("a legacy pack without normal films stays at 4 outside Classify", () => {
    const c = unmixed(CLASSIFY.slice(0, 4));
    c.questions[0].options.push("Cuboid");
    expect(errorsFor([c])).toMatch(/questions\/0\/options/);
  });
  it("a key past the last option", () => {
    expect(broken((p) => (p[0].questions[1].correctIndex = 5))).toMatch(/mix-1\): classify correctIndex 5 is out of range for 5 options/);
    expect(broken((p) => (p[0].questions[2].correctIndex = 5))).toMatch(/mix-1\): decide correctIndex 5 is out of range for 5 options/);
  });
});
