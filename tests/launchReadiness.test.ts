// Launch gate, run with `npm run check:launch` (skipped in `npm test`).
// Fails while any case still uses a placeholder image marker, and lists them. Deliberate no-film
// cases (image.noFilm, e.g. radiographs read as normal) pass only if listed in NO_FILM_ALLOWLIST,
// so a new one needs an explicit, reviewed entry here.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadAnatomy } from "@/lib/content";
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

  it("every 3D model has been checked by an anatomy reviewer", () => {
    const pending = loadAnatomy().filter((r) => r.reviewStatus !== "reviewed").map((r) => r.region);
    expect(pending, `3D regions waiting for a reviewer (specs/anatomy-3d.md section 8):\n  ${pending.join("\n  ")}`).toEqual([]);
  });

  it("every no-film case is on the reviewed allowlist", () => {
    expect(noFilmCases(packs).sort()).toEqual([...NO_FILM_ALLOWLIST].sort());
  });
});
