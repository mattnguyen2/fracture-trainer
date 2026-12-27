// Step 2 format rules (adopted 2026-12-25): one clean fixture, then one break per rule. Also prints the
// report for live packs: `npx vitest run tests/step2Rules.test.ts`, with STEP2_DETAIL=1 for every finding.
/* eslint-disable @typescript-eslint/no-explicit-any -- tests mutate cases into deliberately invalid shapes */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NO_FRACTURE } from "@/lib/mixedPack";
import {
  LEAD_INS, MIXED_CLASSIFY_PROMPT, MIXED_LOCATE_PROMPT, STEP2_LEGACY_PACKS, STEP2_RULES, step2Findings, step2Report, validatePacks,
  type PackFile, type Step2Rule, type ValidationContext,
} from "@/lib/validateCases";

const CASES_DIR = join(__dirname, "../content/cases");
const read = (f: string) => JSON.parse(readFileSync(join(CASES_DIR, f), "utf8"));
const schema = read("case.schema.json");
const packs: PackFile[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .map((f) => ({ name: f.replace(/\.json$/, ""), data: read(f) }));

const question = (kind: string, prompt: string, options: string[], correctIndex: number) => ({
  kind, prompt, options, correctIndex, explanation: "Because.",
  distractors: options.filter((_, i) => i !== correctIndex).map((option) => ({ option, error: "Misreads the level", category: kind === "decide" ? "fit" : "location", why: "The level does not fit." })),
});

function fixture(id = "new-1"): any {
  return {
    id, pack: "new", fractureType: "ankle", classificationSystem: "Danis-Weber", difficulty: 2,
    history:
      "A 27-year-old woman is brought to the emergency department 2 hours after rolling her left ankle on a trail. " +
      "Her pulse is 88/min, respirations are 16/min, and blood pressure is 124/78 mm Hg. She has swelling over the outer ankle and limps. " +
      "The skin is closed, dorsalis pedis pulse is 2+, and sensation is intact. Mortise and lateral radiographs are shown.",
    keyInfo: ["Mortise and lateral radiographs"],
    image: { src: "/images/new.webp", alt: "Mortise view", views: [], attributionId: "placeholder-do-not-ship" },
    questions: [
      question("locate", "Which structure is fractured?", ["Calcaneus", "Cuboid bone", "Distal fibula", "Distal tibia", "Talar dome"], 2),
      question("classify", "Which classification best applies?", ["Maisonneuve", "Pilon type", "Weber A", "Weber B", "Weber C"], 3),
      question("decide", "Which of the following is the most appropriate next step in management?",
        ["CT of the foot", "Long leg cast", "Screw fixation", "Stress views", "Walking boot"], 3),
    ],
    reveal: {
      annotations: [], pearl: "Test the medial side.", attendingTip: "Stress it before you book it.",
      scienceCard: { mechanism: "a", stability: "b", bloodSupply: "c", healing: "d", missRisk: "e" },
    },
    tags: ["trauma", "homogeneous-options"],
    sources: [{ label: "Source", url: "https://example.org" }],
  };
}
const broken = (fn: (c: any) => void) => {
  const c = fixture();
  fn(c);
  return c;
};
const rulesOf = (c: any) => new Set(step2Findings("new", [c]).map((f) => f.rule));
const setOption = (c: any, q: number, i: number, text: string) => {
  const old = c.questions[q].options[i];
  c.questions[q].options[i] = text;
  for (const d of c.questions[q].distractors) if (d.option === old) d.option = text;
};
const ctx = (over: Partial<ValidationContext> = {}): ValidationContext => ({
  schema, attribution: [], manifestPacks: ["new"], publicFileExists: () => true, ...over,
});

const BREAKS: [Step2Rule, string, (c: any) => void][] = [
  ["opener", "no sex", (c) => (c.history = c.history.replace("woman", "runner"))],
  ["opener", "age in the second sentence", (c) => (c.history = `She fell. ${c.history}`)],
  ["timeline", "no time", (c) => (c.history = c.history.replace("2 hours after", "after"))],
  ["timeline", "only an old booster", (c) => (c.history = c.history.replace("2 hours after", "after") + " Her booster was 7 years ago.")],
  ["setting", "no care setting", (c) => (c.history = c.history.replace("brought to the emergency department", "seen at home"))],
  ["vitals", "no blood pressure", (c) => (c.history = c.history.replace("124/78", "normal"))],
  ["vitals", "a pedal pulse is not a heart rate", (c) => (c.history = c.history.replace("pulse is 88/min", "face is calm"))],
  ["lead-in-approved", "own wording", (c) => (c.questions[2].prompt = "What now?")],
  ["lead-in-question-mark", "no question mark", (c) => (c.questions[2].prompt = "The next step is")],
  ["lead-in-single-task", "two tasks", (c) => (c.questions[2].prompt = "Stability and next step?")],
  ["negative-stem", "EXCEPT", (c) => (c.questions[2].prompt = "All are correct EXCEPT which?")],
  ["negative-stem", "least", (c) => (c.questions[2].prompt = "Which is least appropriate?")],
  ["negative-stem", "NOT in the history", (c) => (c.history += " She does NOT smoke.")],
  ["five-options", "four options", (c) => c.questions[0].options.pop()],
  ...["Always cast", "Never cast", "All views", "None", "Boot only"].map((o): [Step2Rule, string, (c: any) => void] =>
    ["absolutes", o, (c) => setOption(c, 2, 0, o)]),
  ["all-none-of-above", "none of the above", (c) => setOption(c, 2, 0, "None of the above")],
  ["distractor-rationale", "missing", (c) => delete c.questions[2].distractors],
  ["distractor-rationale", "blank why", (c) => (c.questions[2].distractors[0].why = " ")],
  ["error-category", "missing", (c) => delete c.questions[2].distractors[0].category],
  ["error-category", "a film mistake on a plan question", (c) => (c.questions[2].distractors[0].category = "location")],
  ["distractor-rationale", "names no real option", (c) => (c.questions[2].distractors[0].option = "Brace")],
  ["key-info", "missing", (c) => delete c.keyInfo],
  ["key-info", "not in the history", (c) => (c.keyInfo = ["proximal fibula pain"])],
  ["attending-tip", "missing", (c) => delete c.reveal.attendingTip],
  ["attending-tip-length", "41 words", (c) => (c.reveal.attendingTip = Array(41).fill("word").join(" "))],
  ["em-dash", "in a source label", (c) => (c.sources[0].label = "A \u2014 B")],
  ["stem-length", "short tier, too long", (c) => (c.history += " Filler".repeat(80))],
  ["stem-length", "extraction tier, too short", (c) => (c.lengthTier = "extraction")],
  ["neurovascular", "no sensation", (c) => (c.history = c.history.replace("sensation is intact", "she is calm"))],
  ["homogeneity", "not tagged", (c) => (c.tags = ["trauma"])],
  ["longest-option", "long distractor", (c) => setOption(c, 2, 4, "Walking boot worn for a full twelve weeks")],
  ["vague-frequency", "usually", (c) => setOption(c, 2, 4, "Usually a boot")],
  ["option-order", "out of order", (c) => ([c.questions[2].options[0], c.questions[2].options[1]] = ["Long leg cast", "CT of the foot"])],
  ["cue-word", "key repeats a history word", (c) => setOption(c, 2, 3, "Skin swelling care")],
  ["double-option", "two actions", (c) => setOption(c, 2, 4, "Walking boot and CT")],
  ["demographics", "no relevance tag", (c) => (c.history = c.history.replace("old woman", "old Hispanic woman"))],
];

describe("Step 2 rules", () => {
  it("a correct case has no findings and passes the validator", () => {
    expect(step2Findings("new", [fixture()])).toEqual([]);
    expect(validatePacks([{ name: "new", data: [fixture()] }], ctx())).toEqual([]);
  });

  it.each(BREAKS)("%s: %s", (rule, _, fn) => expect(rulesOf(broken(fn))).toContain(rule));

  it("every rule has a break above, or its own test", () => {
    const tested = new Set<string>([...BREAKS.map(([r]) => r), "key-longest-share"]);
    expect(Object.keys(STEP2_RULES).filter((r) => !tested.has(r))).toEqual([]);
  });

  it("every fail rule blocks a new pack, and no warn rule does", () => {
    for (const [rule, label, fn] of BREAKS) {
      const errors = validatePacks([{ name: "new", data: [broken(fn)] }], ctx()).join("\n");
      if (STEP2_RULES[rule] === "fail") expect(errors, `${rule}: ${label}`).toContain(`[${rule}]`);
      else expect(errors, `${rule}: ${label}`).toBe("");
    }
  });

  it("key-longest-share: over 40% of a pack's questions", () => {
    const longKey = (n: number) => broken((c) => {
      for (const q of c.questions.slice(0, n)) q.options = q.options.map((_: string, i: number) => (i === q.correctIndex ? "Longer" : "abcde"[i]));
    });
    expect(rulesOf(longKey(1))).not.toContain("key-longest-share");
    expect(rulesOf(longKey(2))).toContain("key-longest-share");
  });

  it("mixed-pack prompts and the \"No fracture visible\" option pass", () =>
    expect(step2Findings("new", [broken((c) => {
      c.questions[0].prompt = MIXED_LOCATE_PROMPT;
      c.questions[1].prompt = MIXED_CLASSIFY_PROMPT;
      ["Maisonneuve", "Weber A", "Weber B", "Weber C", NO_FRACTURE].forEach((o, i) => setOption(c, 1, i, o));
      c.questions[1].distractors = c.questions[1].options.filter((_: string, i: number) => i !== 3).map((option: string) => ({ option, error: "e", category: "pattern", why: "w" }));
    })]).filter((f) => f.rule !== "longest-option")).toEqual([]));

  it("vitals are asked for only on a trauma tag", () =>
    expect(rulesOf(broken((c) => ((c.tags = []), (c.history = c.history.replace("124/78", "normal")))))).not.toContain("vitals"));
  it("the relevance tag and the non-limb tag silence their warnings", () => {
    expect(rulesOf(broken((c) => (c.tags.push("demographics-relevant"), (c.history = c.history.replace("old woman", "old Hispanic woman")))))).not.toContain("demographics");
    expect(rulesOf(broken((c) => (c.tags.push("non-limb"), (c.history = c.history.replace("sensation is intact", "she is calm")))))).not.toContain("neurovascular");
  });
  it("numeric order may fall; ORIF is one action", () => {
    const rules = rulesOf(broken((c) => {
      ["12 weeks", "10 weeks", "8 weeks", "6 weeks", "4 weeks"].forEach((o, i) => setOption(c, 1, i, o));
      setOption(c, 2, 2, "Open reduction and internal fixation");
    }));
    expect(rules).not.toContain("double-option");
    expect(step2Findings("new", [broken((c) => ["12 weeks", "10 weeks", "8 weeks", "6 weeks", "4 weeks"].forEach((o, i) => setOption(c, 1, i, o)))]).map((f) => f.rule)).not.toContain("option-order");
  });

  it("the rural question follows the option rules too", () => {
    const rural = structuredClone((packs.flatMap((p) => p.data as any[]).find((c) => c.id === "ankle-weber-001")).fieldVariant);
    rural.options = rural.options.slice(0, 4);
    const messages = step2Findings("new", [broken((c) => (c.fieldVariant = rural))]).filter((f) => f.rule === "five-options").map((f) => f.message);
    expect(messages).toEqual(["rural has 4 options; needs exactly 5"]);
  });
});

describe("approved lead-ins", () => {
  // Spelled out so that adding or rewording a lead-in fails here until it is approved.
  const APPROVED = [
    "Which of the following is the most appropriate next step in management?",
    "Which of the following is the most likely diagnosis?",
    "Which of the following is the most appropriate next step in diagnosis?",
    "Which of the following is the strongest risk factor for this injury?",
    "Which of the following laboratory findings is most likely in this patient?",
  ];
  const SHIPPED = [
    "Which structure is fractured?",
    "Which structure is injured?",
    "Which of the following best describes the injury?",
    "Given the exam, which structure needs the closest look?",
    "Which classification best applies?",
    "Which classification best applies to this injury?",
    "Which classification best fits this film?",
    "Which of the following is the most appropriate immediate next step in management?",
    "Which of the following is the most appropriate definitive management?",
  ];
  const withPrompt = (prompt: string) => broken((c) => (c.questions[2].prompt = prompt));

  it("the list is exactly the five approved plus the shipped ones", () => expect([...LEAD_INS].sort()).toEqual([...APPROVED, ...SHIPPED].sort()));
  it.each([...APPROVED, ...SHIPPED])("passes: %s", (prompt) => expect(step2Findings("new", [withPrompt(prompt)])).toEqual([]));
  it.each([
    "Which of the following best describes the injury shown?",
    "The radiograph most likely shows a fracture of which structure?",
    "Which of the following is the most appropriate initial management?",
  ])("removed, now blocked: %s", (prompt) =>
    expect(validatePacks([{ name: "new", data: [withPrompt(prompt)] }], ctx()).join("\n")).toContain("[lead-in-approved]"));
});

describe("the per-pack flag", () => {
  const bad = () => [{ name: "new", data: [broken((c) => { for (const k of ["keyInfo"]) delete c[k]; delete c.reveal.attendingTip; for (const q of c.questions) { delete q.distractors; q.options.pop(); } })] }];
  it("legacy packs are reported, not blocked", () => {
    expect(validatePacks(bad(), ctx({ step2Legacy: ["new"] }))).toEqual([]);
    expect(step2Report(bad()).some((f) => f.level === "fail")).toBe(true);
  });
  it("the same pack is blocked once it is off the list", () => expect(validatePacks(bad(), ctx()).join("\n")).toMatch(/\[key-info\]/));
  it("the list names only real packs", () => expect(STEP2_LEGACY_PACKS.filter((n) => !packs.some((p) => p.name === n))).toEqual([]));
});

it("report: live packs (findings do not fail here)", () => {
  const report = step2Report(packs);
  const rows = (Object.keys(STEP2_RULES) as Step2Rule[]).map((rule) => {
    const hits = report.filter((f) => f.rule === rule);
    const unit = rule === "key-longest-share" ? `${hits.length} packs` : `${new Set(hits.map((f) => f.caseId)).size} cases`;
    return `${STEP2_RULES[rule]}  ${rule.padEnd(22)} ${unit.padStart(9)}  ${String(hits.length).padStart(4)} findings`;
  });
  const detail = report.filter((f) => process.env.STEP2_DETAIL || !STEP2_LEGACY_PACKS.some((n) => f.where.startsWith(`${n}.json`)));
  console.info(["Step 2 format report", ...rows, ...detail.map((f) => `${f.level} ${f.where}: [${f.rule}] ${f.message}`)].join("\n"));
  expect(rows).toHaveLength(Object.keys(STEP2_RULES).length);
});
