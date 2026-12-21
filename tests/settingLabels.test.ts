// Settings labels pass (specs/walkthrough.md "Naming gap"): Standard clinical / Rural / Mixed map onto
// the Paired Decide modes with no logic change; default Mixed; Learn no longer offers the choice mid-case.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { askedQuestions, decideModeOf, DEFAULT_DECIDE_MODE, SETTING_LABEL, SETTING_ORDER, withDecideMode } from "@/lib/field";
import { loadCases } from "@/lib/content";
import { emptyProgress } from "@/lib/storage";

const ROOT = join(__dirname, "..");

describe("setting labels", () => {
  it("Standard clinical = standard, Rural = field, Mixed = paired", () => {
    expect(SETTING_LABEL).toEqual({ standard: "Standard clinical", field: "Rural", paired: "Mixed" });
  });

  it("shows Standard clinical, Rural, Mixed in that order", () => {
    expect(SETTING_ORDER.map((m) => SETTING_LABEL[m])).toEqual(["Standard clinical", "Rural", "Mixed"]);
  });

  it("defaults to Mixed (paired) for a new learner", () => {
    expect(DEFAULT_DECIDE_MODE).toBe("paired");
    expect(SETTING_LABEL[decideModeOf(emptyProgress())]).toBe("Mixed");
  });

  it("the label does not change the questions asked (no logic change)", () => {
    const c = loadCases().find((x) => x.fieldVariant)!;
    const p = withDecideMode(emptyProgress(), "field");
    expect(SETTING_LABEL[decideModeOf(p)]).toBe("Rural");
    expect(askedQuestions(c, "paired")).toHaveLength(4);
    expect(askedQuestions(c, "field")[2].prompt).toBe(c.fieldVariant!.stem);
    expect(askedQuestions(c, "standard")[2]).toBe(c.questions[2]);
  });

  it("is chosen in Settings, not on the Learn case screen", () => {
    const learn = readFileSync(join(ROOT, "src/app/learn/LearnSession.tsx"), "utf8");
    const settings = readFileSync(join(ROOT, "src/app/settings/SettingsPanel.tsx"), "utf8");
    expect(learn).not.toMatch(/<DecideModeSelector/);
    expect(learn).toMatch(/Change in Settings/);
    expect(settings).toMatch(/<DecideModeSelector/);
  });
});
