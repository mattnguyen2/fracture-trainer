// Launch gate, run with `npm run check:launch` (skipped in `npm test`).
// Fails while any case still uses the placeholder-do-not-ship image marker, and lists them.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pendingImageCases, type PackFile } from "@/lib/validateCases";

const CASES_DIR = join(__dirname, "../content/cases");
const packs: PackFile[] = readdirSync(CASES_DIR)
  .filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"))
  .map((f) => ({ name: f.replace(/\.json$/, ""), data: JSON.parse(readFileSync(join(CASES_DIR, f), "utf8")) }));

describe.skipIf(!process.env.LAUNCH_CHECK)("launch readiness", () => {
  it("no case ships with a placeholder image", () => {
    const pending = pendingImageCases(packs);
    expect(pending, `Images pending license check:\n  ${pending.join("\n  ")}`).toEqual([]);
  });
});
