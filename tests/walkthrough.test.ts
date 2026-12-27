import { readFileSync } from "node:fs";
// Walkthrough mode (specs/walkthrough.md): pilot content, validator rules (explanation everywhere,
// tier-honest options, cited and graded claims, no em dashes, reveal-only images), flow under each
// setting, hard stop fail state, SRS weaker-of-two, separate progress, offline.
/* eslint-disable @typescript-eslint/no-explicit-any -- tests mutate walkthroughs into deliberately invalid shapes */

import { describe, expect, it } from "vitest";
import { loadCases, loadWalkthroughs } from "@/lib/content";
import { withDecideMode, type DecideMode } from "@/lib/field";
import { filmsFor } from "@/lib/films";
import { SHELL_PAGES } from "@/lib/offline";
import { buildDailySet } from "@/lib/scheduler";
import { emptyProgress, exportProgress, parseImport, parseProgress } from "@/lib/storage";
import {
  askedTracks,
  capabilitiesAt,
  caseQuestion,
  filmsVisibleAt,
  imagingIndex,
  initWalk,
  isQuestionStep,
  keyOf,
  MODELED_CAPABILITIES,
  recordWalkthrough,
  stepsFor,
  TIER_CAPABILITIES,
  validateWalkthrough,
  walkContrastLine,
  walkReducer,
  walkResult,
  walkSchedulerCorrect,
  walkthroughHref,
  walkthroughStrings,
  type Step,
  type WFlowState,
  type Walkthrough,
} from "@/lib/walkthrough";
import { walkthroughCoverage } from "@/lib/validateCases";
import { GET as swScript } from "@/app/sw.js/route";

const cases = loadCases();
const caseMap = new Map(cases.map((c) => [c.id, c]));
const walks = loadWalkthroughs();
const byId = new Map(walks.map((w) => [w.id, w]));
const gustilo = byId.get("gustilo-health-post")!;
const radius = byId.get("distal-radius-standard")!;
const ankle = byId.get("ankle-ottawa-mixed")!;
const MODES: DecideMode[] = ["standard", "field", "paired"];
const TODAY = "2026-12-20";

const clone = (w: Walkthrough): any => JSON.parse(JSON.stringify(w));
const errorsOf = (w: any) => validateWalkthrough(w as Walkthrough, caseMap);

/** Answer every question step with the key (or `pick` per step type) and finish. */
function play(w: Walkthrough, mode: DecideMode, pick: (s: Step, key: number) => number = (_, k) => k): WFlowState {
  const c = caseMap.get(w.caseId)!;
  let st = initWalk(w, mode);
  for (let guard = 0; guard < 50 && st.phase === "step"; guard++) {
    const s = st.steps[st.pos];
    if (isQuestionStep(s)) st = walkReducer(st, { type: "answer", authoredIndex: pick(s, keyOf(c, s)) });
    st = walkReducer(st, { type: "continue" });
  }
  return st;
}
const wrongOf = (key: number) => (key === 0 ? 1 : 0);

describe("pilot content", () => {
  it("ships the 3 pilots and the 6 scale-up walkthroughs in order, reusing existing films", () => {
    expect(walks.map((w) => [w.id, w.density, w.caseId])).toEqual([
      ["gustilo-health-post", "sparse", "open-fracture-gustilo-001"],
      ["distal-radius-standard", "rich", "distal-radius-001"],
      ["ankle-ottawa-mixed", "moderate", "ankle-weber-001"],
      ["garden-walker-mixed", "sparse", "femoral-neck-garden-001"],
      ["scaphoid-snuffbox-mixed", "moderate", "scaphoid-001"],
      ["schatzker-height-mixed", "rich", "tibial-plateau-schatzker-003"],
      ["hip-apixaban-mixed", "rich", "hip-intertrochanteric-002"],
      ["salter-harris-skateboard-mixed", "moderate", "salter-harris-001"],
      ["clavicle-handlebars-mixed", "sparse", "clavicle-allman-001"],
    ]);
    for (const w of walks) expect(filmsFor(caseMap.get(w.caseId)!).every((f) => !f.pending && !f.noFilm), w.id).toBe(true);
  });

  it("every walkthrough passes the validator", () => {
    for (const w of walks) expect(validateWalkthrough(w, caseMap), w.id).toEqual([]);
  });

  it("Gustilo is rural at a health post with a delayed film; distal radius is standard; ankle has both tracks", () => {
    expect(gustilo.steps[0]).toMatchObject({ type: "presentation", tier: "health-post" });
    expect(gustilo.steps.find((s) => s.type === "imaging")).toMatchObject({ mode: "delayed-film" });
    expect(askedTracks(gustilo, "standard")).toEqual(["field"]);
    expect(askedTracks(radius, "field")).toEqual(["standard"]);
    expect(askedTracks(ankle, "paired")).toEqual(["standard", "field"]);
  });

  it("the Gustilo pilot has a compartment syndrome hard stop", () => {
    const hs = gustilo.steps.find((s) => s.type === "hardStop");
    expect(hs?.type === "hardStop" && hs.fail.title).toMatch(/compartment syndrome/i);
  });
});

const SCALE_UP = walks.slice(3);

describe("scale-up batch (femoral neck, scaphoid, plateau, intertrochanteric, physeal, clavicle)", () => {
  it("every one has both tracks, so each setting asks what it says", () => {
    for (const w of SCALE_UP) {
      expect(askedTracks(w, "standard"), w.id).toEqual(["standard"]);
      expect(askedTracks(w, "field"), w.id).toEqual(["field"]);
      expect(askedTracks(w, "paired"), w.id).toEqual(["standard", "field"]);
      expect(walkContrastLine(w), w.id).toMatch(/Rural: /);
    }
  });

  it("a health post presentation gets its film only after the trip", () => {
    for (const w of SCALE_UP) {
      const pres = w.steps[0];
      if (pres.type !== "presentation" || pres.tier !== "health-post") continue;
      expect(w.steps.find((s) => s.type === "imaging"), w.id).toMatchObject({ mode: "delayed-film" });
    }
  });

  it("no oxygen, traction or immune globulin is offered at a health post (specs/capability-tiers.md)", () => {
    for (const w of SCALE_UP) {
      for (const s of w.steps) {
        if ((s.type !== "gate" && s.type !== "manage" && s.type !== "hardStop") || s.tier !== "health-post") continue;
        for (const o of s.question.options) expect(o.text, w.id).not.toMatch(/oxygen|traction|immune globulin|cast\b/i);
      }
    }
  });

  it("the plateau walkthrough stops on a missed compartment syndrome, under every setting", () => {
    const w = byId.get("schatzker-height-mixed")!;
    for (const mode of MODES) {
      const end = play(w, mode, (s, k) => (s.type === "hardStop" ? wrongOf(k) : k));
      expect(end.failed, mode).toBe(true);
      expect(walkResult(end, caseMap.get(w.caseId)!).manage, mode).not.toMatchObject({ standard: true });
    }
  });
});

describe("explanation after every question, every setting", () => {
  for (const w of walks) {
    for (const mode of MODES) {
      it(`${w.id} (${mode})`, () => {
        const c = caseMap.get(w.caseId)!;
        const qs = stepsFor(w, mode).filter(isQuestionStep);
        expect(qs.length).toBeGreaterThanOrEqual(4);
        for (const s of qs) {
          const cq = caseQuestion(c, s);
          if (cq) {
            expect(cq.explanation.trim().length).toBeGreaterThan(20);
            continue;
          }
          if (s.type !== "gate" && s.type !== "manage" && s.type !== "hardStop") throw new Error("unexpected step");
          expect(s.question.explanation.trim().length).toBeGreaterThan(20);
          for (const o of s.question.options) expect(o.why.trim().length, o.text).toBeGreaterThan(20);
          expect(s.question.claims.length).toBeGreaterThan(0);
          for (const cl of s.question.claims) {
            expect(["A", "B", "C", "D"]).toContain(cl.grade);
            const src = w.sources[cl.source];
            expect(src?.pmid || src?.doi, cl.text).toBeTruthy();
          }
        }
      });
    }
  }

  it("no em dash in any walkthrough string", () => {
    for (const w of walks) for (const s of walkthroughStrings(w)) expect(s, w.id).not.toContain("\u2014");
  });
});

describe("tier honesty", () => {
  it("no health-post option offers X-ray, CT, MRI or any capability a health post lacks", () => {
    for (const w of walks) {
      for (const s of w.steps) {
        if ((s.type !== "gate" && s.type !== "manage" && s.type !== "hardStop") || s.tier !== "health-post") continue;
        for (const o of s.question.options) {
          for (const cap of o.requires ?? []) expect(capabilitiesAt(w, s), `${w.id}: ${o.text}`).toContain(cap);
          expect(o.text, w.id).not.toMatch(/\b(CT|MRI)\b/);
        }
      }
    }
    expect(TIER_CAPABILITIES["health-post"]).not.toContain("xray");
    expect(TIER_CAPABILITIES["health-post"]).not.toContain("ct");
  });

  it("defaults hold only supported cells of specs/capability-tiers.md; modeled ones must be stipulated", () => {
    expect(TIER_CAPABILITIES["health-post"]).not.toContain("parenteral-antibiotics");
    expect(TIER_CAPABILITIES.district).not.toContain("operating-room");
    expect(TIER_CAPABILITIES.district).toContain("plaster");
    for (const cap of ["ct", "orthopedist", "internal-fixation"] as const) {
      expect(TIER_CAPABILITIES.regional).not.toContain(cap);
      expect(MODELED_CAPABILITIES.regional).toContain(cap);
      expect(TIER_CAPABILITIES.standard).toContain(cap);
    }
    for (const tier of Object.keys(TIER_CAPABILITIES) as (keyof typeof TIER_CAPABILITIES)[]) {
      for (const cap of MODELED_CAPABILITIES[tier]) expect(TIER_CAPABILITIES[tier], tier).not.toContain(cap);
    }
  });

  it("the Gustilo health post says it is unusually well stocked, and fails without it", () => {
    const line = (w: any) => w.steps[0].tierLine as string;
    expect(line(gustilo)).toMatch(/unusually well stocked: it also has IV cefazolin/);
    const plain = clone(gustilo);
    plain.steps[0].tierLine = line(plain).replace("unusually well stocked", "well stocked");
    expect(errorsOf(plain).join("\n")).toMatch(/must say this health post is unusually well stocked/);
    const bare = clone(gustilo);
    delete bare.steps[0].stipulates;
    expect(errorsOf(bare).join("\n")).toMatch(/needs parenteral-antibiotics, which a Health post does not have/);
  });

  it("rejects a stipulation the tierLine does not state, or denies", () => {
    const silent = clone(byId.get("garden-walker-mixed")!);
    const manage = silent.steps.find((s: any) => s.type === "manage" && s.track === "field");
    manage.tierLine = "District hospital: X-ray only.";
    expect(errorsOf(silent).join("\n")).toMatch(/stipulates traction but its tierLine does not say so/);
    manage.tierLine = "District hospital: X-ray, no skin traction.";
    expect(errorsOf(silent).join("\n")).toMatch(/stipulates traction but its tierLine does not say so/);
  });

  it("a regional hospital can fix a fracture only if its tierLine says it has the implants", () => {
    const w = clone(byId.get("garden-walker-mixed")!);
    const manage = w.steps.find((s: any) => s.type === "manage" && s.track === "field");
    manage.tier = "regional";
    manage.question.options[0].requires = ["operating-room", "internal-fixation"];
    manage.stipulates = [];
    manage.tierLine = "Regional hospital: X-ray and an operating room.";
    expect(errorsOf(w).join("\n")).toMatch(/needs internal-fixation, which a Regional hospital does not have/);
    manage.stipulates = ["internal-fixation"];
    expect(errorsOf(w).join("\n")).toMatch(/stipulates internal-fixation but its tierLine does not say so/);
    manage.tierLine = "Regional hospital: X-ray, an operating room and hip screws in stock.";
    expect(errorsOf(w).join("\n")).not.toMatch(/internal-fixation/);
  });

  it("rejects stipulating something unsupported at the tier", () => {
    const w = clone(gustilo);
    w.steps[0].stipulates.push("ct", "tetanus-immune-globulin");
    const e = errorsOf(w).join("\n");
    expect(e).toMatch(/ct cannot be stipulated at a Health post/);
    expect(e).toMatch(/tetanus-immune-globulin cannot be stipulated at a Health post/);
  });

  it("catches a capability named in the option text even when requires omits it", () => {
    for (const [text, cap] of [
      ["Give tetanus immune globulin now", "tetanus-immune-globulin"],
      ["High-flow oxygen by mask", "oxygen"],
      ["Skin traction for the night", "traction"],
      ["Full plaster cast", "plaster"],
      ["Morphine by mouth", "opioid"],
    ]) {
      const w = clone(gustilo);
      w.steps[1].question.options[2] = { ...w.steps[1].question.options[2], text, requires: [] };
      expect(errorsOf(w).join("\n"), text).toContain(`uses ${cap}, which a Health post does not have`);
    }
  });

  it("the correct option is never the longest in the three pilots", () => {
    for (const id of ["gustilo-health-post", "distal-radius-standard", "ankle-ottawa-mixed"]) {
      for (const s of byId.get(id)!.steps) {
        if (!("question" in s)) continue;
        const { options, correctIndex } = s.question;
        const others = options.filter((_, i) => i !== correctIndex).map((o) => o.text.length);
        expect(options[correctIndex].text.length, `${id}: ${options[correctIndex].text}`).toBeLessThan(Math.max(...others));
      }
    }
  });

  it("rejects an imaging option at a health post", () => {
    const w = clone(gustilo);
    w.steps[1].question.options[3].text = "Get a CT scan here first";
    expect(errorsOf(w).join("\n")).toMatch(/offers imaging at a Health post/);
  });

  it("rejects an option needing a capability the tier lacks", () => {
    const w = clone(gustilo);
    w.steps[1].question.options[2].requires = ["ct"];
    expect(errorsOf(w).join("\n")).toMatch(/needs ct, which a Health post does not have/);
  });

  it("allows imaging only as a trip or transfer at a health post", () => {
    const w = clone(gustilo);
    w.steps[2].question.options[2].text = "Send him to the district hospital for an X-ray first";
    w.steps[2].question.options[2].requires = ["transfer"];
    expect(errorsOf(w)).toEqual([]);
  });

  it("rejects an on-site film at a health post", () => {
    const w = clone(gustilo);
    w.steps.find((s: Step) => s.type === "imaging").mode = "film";
    expect(errorsOf(w).join("\n")).toMatch(/has no X-ray/);
  });
});

describe("validator rejections", () => {
  it("missing explanation or option why (no naked right or wrong)", () => {
    const w = clone(radius);
    w.steps[1].question.explanation = " ";
    w.steps[1].question.options[1].why = "";
    const e = errorsOf(w).join("\n");
    expect(e).toMatch(/explanation is empty/);
    expect(e).toMatch(/option 1 has no why/);
  });

  it("missing claims, ungraded claims, or a source without PMID or DOI", () => {
    const w = clone(radius);
    w.steps[1].question.claims = [];
    w.sources[1] = { label: "x", url: "https://example.org" };
    w.steps.find((s: Step) => s.type === "manage").question.claims[0].grade = "E";
    const e = errorsOf(w).join("\n");
    expect(e).toMatch(/needs at least one cited claim/);
    expect(e).toMatch(/needs a PMID or DOI/);
    expect(e).toMatch(/needs a grade A to D/);
  });

  it("em dash anywhere", () => {
    const w = clone(ankle);
    w.summary.pearl = "Ottawa first \u2014 film second";
    expect(errorsOf(w).join("\n")).toMatch(/em dash/);
  });

  it("structure: gate before imaging, locate and classify after it", () => {
    const w = clone(radius);
    const locate = w.steps.findIndex((s: Step) => s.type === "locate");
    const [l] = w.steps.splice(locate, 1);
    w.steps.splice(1, 0, l);
    expect(errorsOf(w).join("\n")).toMatch(/locate must come after the imaging reveal/);
  });

  it("Mixed needs a contrast line, and the rural key must not reword the standard key", () => {
    const w = clone(ankle);
    delete w.summary.contrastBecause;
    const fld = w.steps.find((s: Step) => s.type === "manage" && s.track === "field");
    const std = w.steps.find((s: Step) => s.type === "manage" && s.track === "standard");
    fld.question.options[fld.question.correctIndex].text = std.question.options[std.question.correctIndex].text;
    const e = errorsOf(w).join("\n");
    expect(e).toMatch(/contrastBecause/);
    expect(e).toMatch(/reuses the standard key/);
  });

  it("a hard stop needs its fail state text", () => {
    const w = clone(gustilo);
    w.steps.find((s: Step) => s.type === "hardStop").fail.detail = "";
    expect(errorsOf(w).join("\n")).toMatch(/hard stop needs a fail title and detail/);
  });
});

describe("reveal-only images never on question screens", () => {
  it("no film before the imaging reveal, under every setting", () => {
    for (const w of walks) {
      for (const mode of MODES) {
        const steps = stepsFor(w, mode);
        const img = imagingIndex(steps);
        expect(img, w.id).toBeGreaterThan(0);
        steps.forEach((s, i) => expect(filmsVisibleAt(steps, i), `${w.id} step ${i} ${s.type}`).toBe(i >= img));
        // The gate always sits before imaging: decided from history, exam and setting.
        expect(steps.findIndex((s) => s.type === "gate")).toBeLessThan(img);
      }
    }
  });

  it("question screens use the case's question films only, never the teaching image", () => {
    for (const w of walks) {
      const c = caseMap.get(w.caseId)!;
      const t = c.reveal.teachingImage;
      if (t) expect(filmsFor(c).map((f) => f.src)).not.toContain(t.src);
    }
  });
});

describe("flow and settings", () => {
  it("Mixed asks standard then rural management; Standard clinical and Rural ask one", () => {
    const manage = (mode: DecideMode) => stepsFor(ankle, mode).filter((s) => s.type === "manage").map((s) => (s as any).track);
    expect(manage("paired")).toEqual(["standard", "field"]);
    expect(manage("standard")).toEqual(["standard"]);
    expect(manage("field")).toEqual(["field"]);
  });

  it("single-track walkthroughs ignore the setting", () => {
    for (const mode of MODES) {
      expect(stepsFor(gustilo, mode)).toEqual(gustilo.steps);
      expect(stepsFor(radius, mode)).toEqual(radius.steps);
    }
  });

  it("answers lock and there is no skipping", () => {
    let st = initWalk(radius, "paired");
    st = walkReducer(st, { type: "continue" }); // presentation -> gate
    expect(st.steps[st.pos].type).toBe("gate");
    expect(walkReducer(st, { type: "continue" })).toBe(st); // unanswered: no skipping
    st = walkReducer(st, { type: "answer", authoredIndex: 2 });
    expect(walkReducer(st, { type: "answer", authoredIndex: 0 }).answers[st.pos]).toBe(2);
    expect(walkReducer(st, { type: "answer", authoredIndex: 0 })).toBe(st);
  });

  it("all keys: every step visited, ends in the summary, nothing failed", () => {
    for (const w of walks) {
      for (const mode of MODES) {
        const end = play(w, mode);
        const r = walkResult(end, caseMap.get(w.caseId)!);
        expect(end.phase).toBe("summary");
        expect(end.failed).toBe(false);
        expect(walkSchedulerCorrect(r), `${w.id} ${mode}`).toEqual([true, true, true]);
      }
    }
  });

  it("hard stop wrong: the case stops there (fail state), later steps are never asked", () => {
    const end = play(gustilo, "paired", (s, k) => (s.type === "hardStop" ? wrongOf(k) : k));
    const r = walkResult(end, caseMap.get(gustilo.caseId)!);
    expect(end.failed).toBe(true);
    const hs = end.steps.findIndex((s) => s.type === "hardStop");
    expect(end.pos).toBe(hs);
    expect(end.answers.slice(hs + 1).every((a) => a === null)).toBe(true);
    expect(r.hardStop).toBe(false);
    expect(walkSchedulerCorrect(r)[2]).toBe(false);
  });

  it("SRS: the weaker of gate and management drives review (Mixed: a rural miss alone counts)", () => {
    const c = caseMap.get(ankle.caseId)!;
    const missField = walkResult(play(ankle, "paired", (s, k) => (s.type === "manage" && s.track === "field" ? wrongOf(k) : k)), c);
    expect(missField.manage).toEqual({ standard: true, field: false });
    expect(walkSchedulerCorrect(missField)[2]).toBe(false);
    const missGate = walkResult(play(ankle, "paired", (s, k) => (s.type === "gate" ? wrongOf(k) : k)), c);
    expect(walkSchedulerCorrect(missGate)[2]).toBe(false);
  });

  it("contrast line names both keys", () => {
    const line = walkContrastLine(ankle)!;
    expect(line).toMatch(/^Same film, different story, different right answer\. Standard clinical: Walking boot/);
    expect(line).toMatch(/Rural: Treat it here/);
    expect(walkContrastLine(radius)).toBeNull();
  });
});

describe("progress is device-local and separate from Learn", () => {
  const c = caseMap.get(ankle.caseId)!;
  const result = walkResult(play(ankle, "paired"), c);

  it("records under progress.walkthroughs only", () => {
    const before = withDecideMode(emptyProgress(), "paired");
    const after = recordWalkthrough(before, ankle.id, result, TODAY);
    expect(after.walkthroughs?.[ankle.id]).toMatchObject({ attempts: 1, lastCorrect: true });
    expect(after.cases).toEqual({});
    expect(after.standard).toEqual(before.standard);
    expect(after.field).toEqual(before.field);
    expect(buildDailySet(cases, after, TODAY)).toEqual(buildDailySet(cases, before, TODAY));
  });

  it("a wrong walkthrough comes back tomorrow", () => {
    const bad = walkResult(play(ankle, "paired", (s, k) => (s.type === "gate" ? wrongOf(k) : k)), c);
    const p = recordWalkthrough(emptyProgress(), ankle.id, bad, TODAY);
    expect(p.walkthroughs?.[ankle.id]).toMatchObject({ dueDate: "2026-12-21", lastCorrect: false, confidence: null, confidentWrong: false });
  });

  it("never asks for confidence: Classify is graded at once and the last step opens the summary", () => {
    const steps = initWalk(ankle, "paired").steps;
    let st = { ...initWalk(ankle, "paired"), pos: steps.findIndex((s) => s.type === "classify") };
    st = walkReducer(st, { type: "answer", authoredIndex: 0 });
    expect(walkReducer(st, { type: "answer", authoredIndex: 1 })).toBe(st); // locked by the pick itself
    expect(walkReducer(st, { type: "continue" }).pos).toBe(st.pos + 1);
    expect(readFileSync("src/app/walkthrough/[id]/WalkthroughSession.tsx", "utf8")).not.toMatch(/confidence|how sure/i);
  });

  it("survives storage, export and import", () => {
    const p = recordWalkthrough(emptyProgress(), ankle.id, result, TODAY);
    expect(parseProgress(JSON.stringify(p)).walkthroughs).toEqual(p.walkthroughs);
    const imported = parseImport(exportProgress(p, "2026-12-20T00:00:00Z"), new Set(cases.map((x) => x.id)));
    expect(imported.ok && imported.progress.walkthroughs).toEqual(p.walkthroughs);
  });
});

describe("offline", () => {
  it("the Walkthrough list is an app shell page", () => {
    expect(SHELL_PAGES).toContain("/walkthrough");
  });

  it("the service worker precaches every walkthrough page and its films", async () => {
    const script = await swScript().text();
    for (const w of walks) {
      expect(script).toContain(JSON.stringify(walkthroughHref(w.id)).slice(1, -1));
      for (const f of filmsFor(caseMap.get(w.caseId)!)) expect(script).toContain(f.src);
    }
  });
});

describe("Step 2 format", () => {
  const coverage = (w: any) => walkthroughCoverage(w as Walkthrough, caseMap.get(w.caseId)!);
  const pres = (w: any) => w.steps[0];

  it("coverage report: every walkthrough passes", () => {
    const rows = walks.map(coverage);
    const mark = (ok: boolean) => (ok ? "yes" : "no").padEnd(6);
    console.info([
      `${"Walkthrough Step 2 coverage".padEnd(32)}prec. abcs  pmh   meds  exam  n/v   lead-ins  talk  5 opts`,
      ...rows.map((r) => {
        const abcs = r.trauma || r.nodes.abcs ? mark(r.nodes.abcs) : "n/a".padEnd(6);
        const { pmh, meds, exam, neurovascular } = r.nodes;
        return `${r.id.padEnd(32)}${mark(r.preceptor)}${abcs}${[pmh, meds, exam, neurovascular].map(mark).join("")}${`${r.leadIns}/${r.questions}`.padEnd(10)}${String(r.conversational).padEnd(6)}${r.fiveOptions}/${r.questions}`;
      }),
    ].join("\n"));
    expect(rows.flatMap((r) => r.errors)).toEqual([]);
  });

  it("ABCs come first in every walkthrough on a trauma case", () => {
    const trauma = walks.filter((w) => caseMap.get(w.caseId)!.tags.includes("trauma"));
    expect(trauma.length).toBeGreaterThan(0);
    for (const w of trauma) expect(pres(w).facts[0].node, w.id).toBe("abcs");
  });

  const BREAKS: [string, (w: any) => void][] = [
    ["preceptor", (w) => (pres(w).headline = "He fell off a skateboard.")],
    ["node-missing", (w) => (pres(w).examine = pres(w).examine.filter((f: any) => f.node !== "meds"))],
    ["node-missing", (w) => pres(w).facts.shift()],
    ["node-order", (w) => pres(w).examine.reverse()],
    ["abcs-first", (w) => pres(w).facts.reverse()],
    ["abcs-vitals", (w) => (pres(w).facts[0].text = "Vitals normal.")],
    ["neurovascular", (w) => (pres(w).examine.at(-1).text = "Fingers move.")],
    ["lead-in", (w) => (w.steps[1].question.prompt = "What now?")],
    ["lead-in", (w) => (w.steps[1].question.conversational = true)],
    ["five-options", (w) => w.steps[1].question.options.pop()],
    ["five-options", (w) => w.steps[1].question.options.push(clone(w).steps[1].question.options[4])],
    ["distractor-error", (w) => (w.steps[1].question.options[2].error = " ")],
    ["distractor-error", (w) => (w.steps[1].question.options[0].error = "Named on the key")],
    ["error-category", (w) => delete w.steps[1].question.options[2].category],
    ["error-category", (w) => (w.steps[1].question.options[2].category = "location")],
  ];
  it.each(BREAKS)("%s is caught", (rule, fn) => {
    const w = clone(gustilo);
    fn(w);
    expect(coverage(w).errors.join("\n")).toContain(`[${rule}]`);
  });
});
