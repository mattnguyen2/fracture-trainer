import { deriveStandardTrack } from "@/lib/field";
import { describe, expect, it } from "vitest";
import { browseHref, browseItems, caseStatus, parsePackFilter, studyHref } from "@/lib/browse";
import { isPlaceholderAttribution } from "@/lib/attribution";
import { loadCases, loadPacks } from "@/lib/content";
import {
  emptyProgress,
  EXPORT_APP,
  exportFileName,
  exportProgress,
  MAX_IMPORT_BYTES,
  parseImport,
  STORAGE_KEY,
} from "@/lib/storage";
import type { CaseProgress, Progress } from "@/lib/types";

const cp = (over: Partial<CaseProgress> = {}): CaseProgress => ({
  attempts: 2,
  correctCount: 1,
  lastCorrect: true,
  confidence: "fairly-sure",
  intervalDays: 3,
  dueDate: "2026-12-22",
  lastSeen: "2026-12-19",
  certainStreak: 0,
  confidentWrong: false,
  ...over,
});

const withCases = (cases: Record<string, CaseProgress>): Progress => ({ ...emptyProgress(), cases });

describe("browse", () => {
  const cases = loadCases();
  const packIds = loadPacks().map((p) => p.id);

  it("lists every case in pack order, filters by pack", () => {
    const all = browseItems(cases, emptyProgress(), null);
    expect(all.map((i) => i.id)).toEqual(cases.map((c) => c.id));
    const ankle = browseItems(cases, emptyProgress(), "ankle-weber");
    expect(ankle.length).toBeGreaterThan(0);
    expect(ankle.every((i) => i.pack === "ankle-weber")).toBe(true);
  });

  it("list items never name the classification (spoiler-free teasers)", () => {
    for (const item of browseItems(cases, emptyProgress(), null)) {
      const c = cases.find((x) => x.id === item.id)!;
      const key = c.questions[1].options[c.questions[1].correctIndex];
      expect(item.teaser.toLowerCase(), item.id).not.toContain(key.toLowerCase());
    }
  });

  it("flags cases still waiting on a licensed image", () => {
    const pending = browseItems(cases, emptyProgress(), null).filter((i) => i.pendingImage).map((i) => i.id);
    const placeholders = cases
      .filter((c) => !c.image.noFilm && [c.image.attributionId, ...c.image.views.map((v) => v.attributionId)].some(isPlaceholderAttribution))
      .map((c) => c.id);
    expect(pending.sort()).toEqual(placeholders.sort());
  });

  it("status: new, right, wrong, danger (confident and wrong wins)", () => {
    const p = withCases({
      r: cp(),
      w: cp({ lastCorrect: false }),
      d: cp({ lastCorrect: false, confidentWrong: true }),
      z: cp({ attempts: 0 }),
    });
    expect(["n", "r", "w", "d", "z"].map((id) => caseStatus(id, p))).toEqual(["new", "right", "wrong", "danger", "new"]);
  });

  it("pack filter in the URL: known packs only; hrefs round-trip", () => {
    expect(parsePackFilter("?pack=ankle-weber", packIds)).toBe("ankle-weber");
    expect(parsePackFilter("?pack=nope", packIds)).toBeNull();
    expect(parsePackFilter("", packIds)).toBeNull();
    expect(parsePackFilter(browseHref("ankle-weber").slice("/browse".length), packIds)).toBe("ankle-weber");
    expect(browseHref(null)).toBe("/browse");
    expect(studyHref("ankle-weber-002")).toBe("/browse/case/ankle-weber-002");
  });
});

describe("progress export / import", () => {
  const known = new Set(["a", "b"]);
  // Current shape: progress as stored since Paired Decide carries the standard decide track.
  const base: Progress = { version: 1, streak: { count: 4, lastDay: "2026-12-19" }, cases: { a: cp() }, settings: {} };
  const progress: Progress = { ...base, standard: deriveStandardTrack(base) };

  it("export round-trips through import unchanged", () => {
    const text = exportProgress(progress, "2026-12-19T10:00:00.000Z");
    const parsed = JSON.parse(text);
    expect(parsed).toMatchObject({ app: EXPORT_APP, format: 1, storageKey: STORAGE_KEY });
    expect(parseImport(text, known)).toEqual({ ok: true, progress, cases: 1, dropped: 0 });
  });

  it("accepts a bare stored ft:v1 value too", () => {
    const r = parseImport(JSON.stringify(progress), known);
    expect(r.ok && r.progress).toEqual(progress);
  });

  it("drops unknown cases and malformed entries, and reports how many", () => {
    const text = JSON.stringify({ ...progress, cases: { a: cp(), gone: cp(), b: { dueDate: "not a date" } } });
    const r = parseImport(text, known);
    expect(r).toMatchObject({ ok: true, cases: 1, dropped: 2 });
    expect(r.ok && Object.keys(r.progress.cases)).toEqual(["a"]);
  });

  it("rejects junk with a plain-English reason, never throws", () => {
    const bad = [
      ["not json", /not valid JSON/],
      ["[1,2]", /does not look like/],
      ["42", /does not look like/],
      ['{"hello":"world"}', /does not look like/],
      [JSON.stringify({ app: "other-app", progress }), /different app/],
      [JSON.stringify({ ...progress, version: 2 }), /newer version/],
      ["x".repeat(MAX_IMPORT_BYTES + 1), /too large/],
    ] as const;
    for (const [text, msg] of bad) {
      const r = parseImport(text, known);
      expect(r.ok, text.slice(0, 20)).toBe(false);
      if (!r.ok) expect(r.error).toMatch(msg);
    }
  });

  it("export file name carries the day", () => {
    expect(exportFileName("2026-12-19")).toBe("fracturewise-progress-2026-12-19.json");
  });
});
