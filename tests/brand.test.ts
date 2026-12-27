// The user-facing name is FractureWise (src/lib/brand.ts). Identifiers such as the package
// name, the "ft:v1" storage key and the export tag "fracture-trainer" stay unchanged.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { APP_NAME } from "@/lib/brand";
import { shareText } from "@/lib/rounds";
import { buildServiceWorker } from "@/lib/serviceWorker";
import { EXPORT_APP, exportFileName } from "@/lib/storage";

const SRC = join(__dirname, "../src");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));

describe("brand", () => {
  it("is FractureWise", () => expect(APP_NAME).toBe("FractureWise"));

  it("no old display name or feedback address left in app code", () => {
    for (const f of files(SRC)) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/Fracture (Classification )?Trainer|fracturely/i);
    }
  });

  it("manifest, share card, offline page and export file use the new name", () => {
    const m = manifest();
    expect([m.name, m.short_name]).toEqual(["FractureWise", "FractureWise"]);
    expect(shareText([])).toMatch(/^FractureWise Rounds/);
    expect(buildServiceWorker({ version: "x", precache: [] })).toContain("Offline · FractureWise");
    expect(exportFileName("2026-12-19")).toBe("fracturewise-progress-2026-12-19.json");
  });

  it("keeps the export data tag so older export files still import", () => expect(EXPORT_APP).toBe("fracture-trainer"));
});
