// Walkthrough hub: which patient is offered, picking a case up part way, and titles that give nothing away.
import { describe, expect, it } from "vitest";
import { loadCases, loadWalkthroughs } from "@/lib/content";
import { emptyProgress, exportProgress, parseImport, parseProgress } from "@/lib/storage";
import type { CaseProgress, Progress, WalkRun } from "@/lib/types";
import { initWalk, isQuestionStep, keyOf, nextUp, recordWalkthrough, resumeWalk, stepsFor, walkReducer, walkResult } from "@/lib/walkthrough";

const walks = loadWalkthroughs();
const ids = walks.map((w) => w.id);
const cases = loadCases();
const w = walks.find((x) => x.id === "gustilo-health-post")!;
const c = cases.find((x) => x.id === w.caseId)!;
const steps = (id: string, mode: "standard" | "field" | "paired") => stepsFor(walks.find((x) => x.id === id)!, mode).length;
const done = (over: Partial<CaseProgress> = {}): CaseProgress => ({
  attempts: 1, correctCount: 1, lastCorrect: true, confidence: null, intervalDays: 3, dueDate: "2026-12-23", lastSeen: "2026-12-20", certainStreak: 0, confidentWrong: false, ...over,
});
const all = (over: Record<string, Partial<CaseProgress>> = {}): Progress => ({ ...emptyProgress(), walkthroughs: Object.fromEntries(ids.map((id) => [id, done(over[id])])) });

/** The run as the screen saves it after `n` answered or passed steps. */
function runAfter(n: number): WalkRun {
  let s = initWalk(w, "paired");
  for (let i = 0; i < n; i++) {
    const step = s.steps[s.pos];
    if (isQuestionStep(step)) s = walkReducer(s, { type: "answer", authoredIndex: keyOf(c, step) });
    s = walkReducer(s, { type: "continue" });
  }
  return { id: w.id, setting: "paired", pos: s.pos, answers: s.answers, examined: [1, 0] };
}

describe("next up", () => {
  it("starts with the first patient, then the first one not done", () => {
    expect(nextUp(ids, emptyProgress(), steps)).toEqual({ kind: "start", id: ids[0] });
    expect(nextUp(ids, { ...emptyProgress(), walkthroughs: { [ids[0]]: done({ lastCorrect: false }) } }, steps)).toEqual({ kind: "start", id: ids[1] });
  });

  it("puts a case left part way first, unless it no longer fits", () => {
    const run = runAfter(3);
    expect(nextUp(ids, { ...all(), walkthroughRun: run }, steps)).toEqual({ kind: "resume", id: w.id });
    expect(nextUp(ids, { ...emptyProgress(), walkthroughRun: { ...run, id: "gone" } }, steps)?.kind).toBe("start");
    expect(nextUp(ids, { ...emptyProgress(), walkthroughRun: { ...run, answers: [null] } }, steps)?.kind).toBe("start");
  });

  it("reviews the weakest once all are done", () => {
    expect(nextUp(ids, all({ [ids[4]]: { lastCorrect: false, correctCount: 0 } }), steps)).toEqual({ kind: "review", id: ids[4] });
    expect(nextUp(ids, all({ [ids[2]]: { attempts: 4, correctCount: 1 } }), steps)).toEqual({ kind: "review", id: ids[2] });
    expect(nextUp(ids, all({ [ids[6]]: { lastSeen: "2026-11-01" } }), steps)).toEqual({ kind: "review", id: ids[6] });
  });
});

describe("picking a case up", () => {
  it("comes back to the same step with the same answers, at every step of every patient", () => {
    const n = initWalk(w, "paired").steps.length;
    for (let i = 1; i < n; i++) {
      const run = runAfter(i);
      const back = resumeWalk(w, c, run);
      expect(back).toMatchObject({ pos: run.pos, answers: run.answers, phase: "step", failed: false });
    }
  });

  it("starts over when the run does not fit", () => {
    const run = runAfter(4);
    expect(resumeWalk(w, c, { ...run, pos: 99 })).toBeNull();
    expect(resumeWalk(w, c, { ...run, answers: run.answers.slice(1) })).toBeNull();
    expect(resumeWalk(w, c, { ...run, answers: run.answers.map((a) => (a === null ? null : 40)) })).toBeNull();
    // Skipped question.
    expect(resumeWalk(w, c, { ...run, answers: run.answers.map(() => null) })).toBeNull();
    // A missed hard stop ends the case, so nobody can be past one.
    const hs = initWalk(w, "paired").steps.findIndex((s) => s.type === "hardStop");
    const key = keyOf(c, initWalk(w, "paired").steps[hs]);
    expect(resumeWalk(w, c, { ...run, answers: run.answers.map((a, i) => (i === hs ? (key === 0 ? 1 : 0) : a)) })).toBeNull();
  });

  it("survives storage and export, drops junk, and goes when the case is finished", () => {
    const run = runAfter(3);
    const p: Progress = { ...emptyProgress(), walkthroughRun: run };
    expect(parseProgress(JSON.stringify(p)).walkthroughRun).toEqual(run);
    const back = parseImport(exportProgress(p, "2026-12-20T00:00:00Z"), new Set());
    expect(back.ok && back.progress.walkthroughRun).toEqual(run);
    for (const junk of [5, {}, { ...run, pos: -1 }, { ...run, setting: "x" }, { ...run, answers: ["a"] }]) {
      expect(parseProgress(JSON.stringify({ ...p, walkthroughRun: junk })).walkthroughRun).toBeUndefined();
    }
    const result = walkResult(initWalk(w, "paired"), c);
    expect(recordWalkthrough(p, w.id, result, "2026-12-20").walkthroughRun).toBeUndefined();
    expect(recordWalkthrough(p, "another", result, "2026-12-20").walkthroughRun).toEqual(run);
  });
});

it("titles name the patient, never the injury", () => {
  for (const x of walks) {
    const linked = cases.find((y) => y.id === x.caseId)!;
    expect(x.title).not.toMatch(/fracture|broken|dislocat|open\b/i);
    for (const word of linked.classificationSystem.split(/[\s-]+/).filter((t) => t.length > 3)) expect(x.title.toLowerCase()).not.toContain(word.toLowerCase());
  }
});
