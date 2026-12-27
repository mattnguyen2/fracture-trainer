import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flowReducer, initFlow, saveReveal, type FlowAction, type FlowState } from "@/lib/learnFlow";
import { STORAGE_KEY, emptyProgress, onStorageProblem, readProgress, storageProblem, writeProgress } from "@/lib/storage";

const TODAY = "2026-12-19";
const key = () => [0, 1, 2];
const CASES = ["a", "b"].map((id) => ({ id, fractureType: id }));
const step = (s: FlowState, ...actions: FlowAction[]) => actions.reduce((st, a) => flowReducer(st, a, key), s);
/** Film to open reveal, everything right. */
const toReveal = (s: FlowState) =>
  step(
    s,
    { type: "begin" },
    { type: "answer", authoredIndex: 0 },
    { type: "continue" },
    { type: "answer", authoredIndex: 1 },
    { type: "confidence", confidence: "certain" },
    { type: "continue" },
    { type: "answer", authoredIndex: 2 },
    { type: "continue" },
  );

let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal("window", {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
  });
  writeProgress(emptyProgress()); // clears any problem left by the test before
});
afterEach(() => vi.unstubAllGlobals());

describe("a case is saved when its reveal opens", () => {
  it("survives closing the app on the reveal, without streak credit for an unfinished set", () => {
    const flow = toReveal(initFlow(["a", "b"]));
    expect(flow.phase).toBe("reveal");
    writeProgress(saveReveal(CASES, readProgress(), flow, TODAY, true));
    const reopened = readProgress();
    expect(reopened.cases.a).toMatchObject({ attempts: 1, lastCorrect: true, lastSeen: TODAY, confidence: "certain" });
    expect(reopened.streak).toEqual({ count: 0, lastDay: null });
  });

  it("Continue from the reveal records nothing more", () => {
    const flow = toReveal(initFlow(["a", "b"]));
    expect(step(flow, { type: "continue" }).records).toEqual(flow.records);
  });

  it("the last case of a daily set earns the streak; a one-tap review does not", () => {
    const flow = toReveal(step(toReveal(initFlow(["a", "b"])), { type: "continue" }));
    expect(saveReveal(CASES, emptyProgress(), flow, TODAY, true).streak).toEqual({ count: 1, lastDay: TODAY });
    expect(saveReveal(CASES, emptyProgress(), flow, TODAY, false).streak.count).toBe(0);
  });
});

describe("storage failures are reported", () => {
  const fail = () => {
    throw new Error("QuotaExceededError");
  };

  it("nothing stored yet is not a problem", () => {
    store.clear();
    expect(readProgress()).toEqual(emptyProgress());
    expect(storageProblem()).toBeNull();
  });

  it("a failed write returns false and warns until a write works", () => {
    const heard = vi.fn();
    const stop = onStorageProblem(heard);
    const setItem = window.localStorage.setItem;
    window.localStorage.setItem = fail;
    expect(writeProgress(emptyProgress())).toBe(false);
    expect(storageProblem()).toBe("save");
    readProgress(); // reading still works, but the unsaved answers are still unsaved
    expect(storageProblem()).toBe("save");
    window.localStorage.setItem = setItem;
    expect(writeProgress(emptyProgress())).toBe(true);
    expect(storageProblem()).toBeNull();
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
  });

  it.each(["{not json", "42", "[]", "null", '{"version":2,"cases":{}}'])("corrupt or unknown data %s: empty progress, and a warning", (raw) => {
    store.set(STORAGE_KEY, raw);
    expect(readProgress().cases).toEqual({});
    expect(storageProblem()).toBe("load");
  });

  it("blocked storage: empty progress, and a warning", () => {
    window.localStorage.getItem = fail;
    expect(readProgress().cases).toEqual({});
    expect(storageProblem()).toBe("load");
  });
});
