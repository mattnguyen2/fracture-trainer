// Launch gate, run with `npm run check:launch` (skipped in `npm test`).
// Fails while any case still uses a placeholder image marker, and lists them. Deliberate no-film
// cases (image.noFilm, e.g. radiographs read as normal) pass only if listed in NO_FILM_ALLOWLIST,
// so a new one needs an explicit, reviewed entry here.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReviewBanner, StructureCard, StructureList } from "@/components/AnatomyParts";
import { DEFAULT_GROUPS, isUnreviewed, LAYER_GROUPS, nameOptions, shownIds, validateRegion } from "@/lib/anatomy";
import { loadAnatomy, loadPreviewAnatomy } from "@/lib/content";
import { noFilmCases, pendingImageCases, type PackFile } from "@/lib/validateCases";

/** Reviewed no-film cases: the question screen shows a text panel instead of a film. */
export const NO_FILM_ALLOWLIST = ["salter-harris-003"];

const CASES_DIR = join(__dirname, "../content/cases");
const packs: PackFile[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .map((f) => ({ name: f.replace(/\.json$/, ""), data: JSON.parse(readFileSync(join(CASES_DIR, f), "utf8")) }));

describe.skipIf(!process.env.LAUNCH_CHECK)("launch readiness", () => {
  it("no case ships with a placeholder image", () => {
    const pending = pendingImageCases(packs);
    expect(pending, `Images pending license check:\n  ${pending.join("\n  ")}`).toEqual([]);
  });

  // Release rule (Mathew, 2026-12-21): bones first. Parts waiting for an expert may ship, but only marked and unquizzed.
  describe.each([...loadAnatomy(), ...loadPreviewAnatomy()].map((r) => [r.region, r] as const))("3D region: %s", (_, r) => {
    const gated = r.structures.filter(isUnreviewed);
    const count = (html: string) => html.split(">Unreviewed<").length - 1;

    it("gates every nerve, vessel and small ligament without a named expert", () => {
      expect(validateRegion(r)).toEqual([]);
      const uncertified = r.structures.filter((s) => (s.layer === "nerve" || s.layer === "artery" || s.expertGate) && !s.certified);
      expect(gated).toEqual(uncertified);
    });

    it("badges each one in its card and in the list, and nothing else", () => {
      for (const s of r.structures) {
        expect(count(renderToStaticMarkup(createElement(StructureCard, { s, region: r }))), s.id).toBe(isUnreviewed(s) ? 1 : 0);
      }
      expect(count(renderToStaticMarkup(createElement(StructureList, { region: r, selected: null, onSelect: () => {} })))).toBe(gated.length);
    });

    it("keeps them out of the games: not asked, not an option, not on screen", () => {
      const ids = new Set(gated.map((s) => s.id));
      expect(r.quiz.filter((q) => ids.has(q.target))).toEqual([]);
      for (const q of r.quiz) expect(nameOptions(r, q.target, Math.random).filter((o) => ids.has(o.id))).toEqual([]);
      const all = new Set(LAYER_GROUPS.map((g) => g.id));
      expect([...shownIds(r, all, true)].filter((id) => ids.has(id))).toEqual([]);
    });

    it("opens with nerves and vessels off", () => {
      const shown = shownIds(r, DEFAULT_GROUPS, false);
      expect(r.structures.filter((s) => (s.layer === "nerve" || s.layer === "artery") && shown.has(s.id))).toEqual([]);
    });

    it("says it is under review until a review is recorded", () => {
      const banner = renderToStaticMarkup(createElement(ReviewBanner, { region: r }));
      if (r.reviewStatus === "pending") expect(banner).toMatch(/under review/);
      if (r.donor) expect(banner).toMatch(/Source-checked · Not expert-reviewed/);
      expect(banner + r.note).not.toMatch(/has been reviewed|reviewed teaching model|validated|anatomically exact/i);
    });
  });

  it("every no-film case is on the reviewed allowlist", () => {
    expect(noFilmCases(packs).sort()).toEqual([...NO_FILM_ALLOWLIST].sort());
  });
});
