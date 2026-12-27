import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { keyMove } from "@/lib/caseKeys";

const none = { options: 0, confidence: false, views: 0 };

describe("case keyboard", () => {
  it("answers with a number, and only one that is on screen", () => {
    expect(keyMove("1", { ...none, options: 5 })).toEqual({ kind: "option", index: 0 });
    expect(keyMove("5", { ...none, options: 5 })).toEqual({ kind: "option", index: 4 });
    expect(keyMove("5", { ...none, options: 4 })).toBeNull();
    expect(keyMove("1", none)).toBeNull();
  });

  it("moves through answers, then the confidence buttons, and leaves scrolling alone otherwise", () => {
    expect(keyMove("ArrowDown", { ...none, options: 4 })).toEqual({ kind: "step", group: "options", by: 1 });
    expect(keyMove("ArrowDown", none)).toBeNull();
    expect(keyMove("ArrowUp", { options: 4, confidence: true, views: 2 })).toEqual({ kind: "step", group: "confidence", by: -1 });
  });

  it("switches the film's view sideways", () => {
    expect(keyMove("ArrowRight", { ...none, options: 4, views: 2 })).toEqual({ kind: "step", group: "views", by: 1 });
    expect(keyMove("ArrowRight", { ...none, options: 4, views: 1 })).toBeNull();
  });

  it("moves on with Enter, and ignores letters", () => {
    expect(keyMove("Enter", none)).toEqual({ kind: "go" });
    expect(keyMove("a", { ...none, options: 5 })).toBeNull();
  });

  it("finds its buttons on every case screen", () => {
    const read = (f: string) => readFileSync(`src/${f}`, "utf8");
    expect(read("components/AnswerOptions.tsx")).toContain("data-option={id}");
    expect(read("app/learn/LearnSession.tsx")).toContain("data-confidence");
    for (const f of ["app/learn/LearnSession", "app/walkthrough/[id]/WalkthroughSession", "app/rounds/RoundsSession", "app/compare/[id]/ComparePairView", "app/browse/case/[id]/StudyCase", "components/CaseReveal"]) {
      expect(read(`${f}.tsx`), f).toContain("data-go");
    }
  });
});
