// Launch gate, run with `npm run check:launch` (skipped in `npm test`).
// Fails while any case still uses a placeholder image marker, and lists them. Deliberate no-film
// cases (image.noFilm, e.g. radiographs read as normal) pass only if listed in NO_FILM_ALLOWLIST,
// so a new one needs an explicit, reviewed entry here.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StructureCard, StructureList } from "@/components/AnatomyParts";
import { ModelNotes } from "@/components/ModelNotes";
import { hubFor, isGated, isUnreviewed, LAYER_GROUPS, nameOptions, openingGroups, shownIds, validateRegion } from "@/lib/anatomy";
import { loadAnatomy, loadCases, loadCredits, loadWalkthroughs } from "@/lib/content";
import { noFilmCases, pendingImageCases, STEP2_LEGACY_PACKS, step2Report, walkthroughCoverage, type PackFile } from "@/lib/validateCases";

/** Reviewed no-film cases: the question screen shows a text panel instead of a film. */
export const NO_FILM_ALLOWLIST = ["salter-harris-003"];

const CASES_DIR = join(__dirname, "../content/cases");
const packs: PackFile[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .map((f) => ({ name: f.replace(/\.json$/, ""), data: JSON.parse(readFileSync(join(CASES_DIR, f), "utf8")) }));

type Noted = Parameters<typeof ModelNotes>[0]["region"];
const notesOf = (r: Noted) => renderToStaticMarkup(createElement(ModelNotes, { region: r })).replaceAll("&#x27;", "'");
/** Every label taken off the region pages must be on the credits page. */
function checkNotes(r: Noted) {
  const html = notesOf(r);
  if (r.donor) expect(html).toMatch(/Source-checked · Not expert-reviewed/);
  else for (const s of r.structures.filter(isUnreviewed)) expect(html).toContain(s.name);
  const variant = r.donor?.variant;
  for (const t of [r.donor?.label, variant?.label, variant?.note, r.limits, ...Object.values(r.layerFiles ?? {}).map((f) => f.limits)]) if (t) expect(html).toContain(t);
  for (const s of r.structures) {
    for (const t of [s.tierReason, s.tierCEdge, s.tierCZone, s.variant?.label, s.variant?.note, s.holdsTierC, s.ghost?.card, s.ghost?.label]) if (t) expect(html, s.id).toContain(t);
    if (s.drawn) expect(html).toContain(`${s.name}:</span> Drawn`);
  }
}

describe.skipIf(!process.env.LAUNCH_CHECK)("launch readiness", () => {
  it("no case ships with a placeholder image", () => {
    const pending = pendingImageCases(packs);
    expect(pending, `Images pending license check:\n  ${pending.join("\n  ")}`).toEqual([]);
  });

  // Parts no expert has checked may ship. Only whole bones among them are quizzed (Mathew, 2026-12-26). Review status, donor, tiers and variants are on the credits page only (Mathew, 2026-12-25).
  // Both hubs, so what waits behind the phone gate is ready before it opens.
  const every = new Map([...loadAnatomy(hubFor(false)), ...loadAnatomy(hubFor(true))].map((r) => [r.region, r]));
  describe.each([...every])("3D region: %s", (_, r) => {
    const gated = r.structures.filter(isUnreviewed);

    it("gates every nerve, vessel and small ligament without a named expert", () => {
      expect(validateRegion(r)).toEqual([]);
      const uncertified = r.structures.filter((s) => (s.layer === "nerve" || s.layer === "artery" || s.expertGate) && !s.certified);
      expect(gated).toEqual(uncertified);
    });

    it("says nothing about review, donor, tier or variant in its cards, its list or its note", () => {
      const cards = r.structures.map((s) => renderToStaticMarkup(createElement(StructureCard, { s, region: r })));
      const list = renderToStaticMarkup(createElement(StructureList, { region: r, selected: null, onSelect: () => {} }));
      expect(cards.join("").length).toBeGreaterThan(0);
      // Source links name the dataset, so only the words are checked.
      expect([...cards, list, r.note, ...Object.values(r.layerFiles ?? {}).flatMap((f) => [f.note, loadCredits()[f.attributionId]])].join("\n")).not.toMatch(/review|source-checked|expert|donor|variant|drawn|uncertain|explore only|tier\b/i);
    });

    it("says all of it on the credits page", () => checkNotes(r));

    it("keeps unchecked soft tissue out of the games: not asked, not an option, not on screen", () => {
      const ids = new Set(gated.filter(isGated).map((s) => s.id));
      expect(r.quiz.filter((q) => ids.has(q.target))).toEqual([]);
      for (const q of r.quiz) expect(nameOptions(r, q.target, Math.random).filter((o) => ids.has(o.id))).toEqual([]);
      const all = new Set(LAYER_GROUPS.map((g) => g.id));
      expect([...shownIds(r, all, true)].filter((id) => ids.has(id))).toEqual([]);
    });

    it("opens with nerves and vessels off", () => {
      const shown = shownIds(r, openingGroups(r), false);
      expect(r.structures.filter((s) => (s.layer === "nerve" || s.layer === "artery") && shown.has(s.id))).toEqual([]);
    });

    it("never claims a review that has not happened", () => {
      expect(notesOf(r) + r.note).not.toMatch(/has been reviewed|reviewed teaching model|validated|anatomically exact/i);
    });
  });

  it("every new or rewritten pack passes the Step 2 fail rules", () => {
    const fails = step2Report(packs.filter((p) => !STEP2_LEGACY_PACKS.includes(p.name))).filter((f) => f.level === "fail");
    expect(fails.map((f) => `${f.where}: [${f.rule}] ${f.message}`)).toEqual([]);
  });

  it("every walkthrough passes the Step 2 rules", () => {
    const cases = loadCases();
    expect(loadWalkthroughs().flatMap((w) => walkthroughCoverage(w, cases.find((c) => c.id === w.caseId)!).errors)).toEqual([]);
  });

  it("every no-film case is on the reviewed allowlist", () => {
    expect(noFilmCases(packs).sort()).toEqual([...NO_FILM_ALLOWLIST].sort());
  });
});
