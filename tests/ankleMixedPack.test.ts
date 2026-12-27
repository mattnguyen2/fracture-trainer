// Unreleased ankle pack with normal films (content/unreleased/ankle-weber/README.md). The app reads only
// content/cases, so nothing here ships. Full fail-mode validation; only the reader rule may still be open.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAttribution } from "@/lib/attribution";
import { shippedAttributionIds } from "@/lib/films";
import type { Case } from "@/lib/types";
import { isMixedPack, isNormalCase } from "@/lib/mixedPack";
import { validatePacks } from "@/lib/validateCases";

const ROOT = join(__dirname, "..");
const DIR = join(ROOT, "content/unreleased/ankle-weber");
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const pack: Case[] = read(join(DIR, "ankle-weber.json"));
const [spare]: Case[] = read(join(DIR, "spare.json"));

/** BTXRD films are kept out of git until the authors confirm the license, so a fresh clone lacks them. */
const HELD = /^\/images\/ankle-weber-00[67]-/;
const fileExists = (src: string) =>
  HELD.test(src) || existsSync(join(DIR, src.slice(1))) || existsSync(join(ROOT, "public", src));

const errorsFor = (data: Case[]) =>
  validatePacks([{ name: "ankle-weber", data }], {
    schema: read(join(ROOT, "content/cases/case.schema.json")),
    attribution: parseAttribution(readFileSync(join(ROOT, "ATTRIBUTION.md"), "utf8")),
    manifestPacks: ["ankle-weber"],
    publicFileExists: fileExists,
    step2Legacy: [],
  });
const READER = /needs two recorded readers/;

describe("unreleased ankle pack with normal films", () => {
  const withSpare = pack.map((c) => (c.id === "ankle-weber-006" ? spare : c));

  it.each([["as written", pack], ["with the spare in place of 006", withSpare]])("%s: only the reader rule is open", (_, data) => {
    expect(isMixedPack(data)).toBe(true);
    expect(data.filter(isNormalCase)).toHaveLength(3);
    expect(errorsFor(data).filter((e) => !READER.test(e))).toEqual([]);
  });

  it("the healthy left ankle waits for the reveal, so its tab does not mark the case", () => {
    const c = pack.find((x) => x.id === "ankle-weber-003")!;
    expect(c.image.views.map((v) => v.alt).join()).not.toMatch(/left/i);
    expect(c.reveal.teachingImage?.src).toBe("/images/ankle-weber-003-contra.webp");
  });

  // Delete this test when the reads are recorded: the rule then has nothing left to report.
  it("the reader rule still blocks every film", () => {
    expect(errorsFor(pack).filter((e) => READER.test(e))).toHaveLength(shippedAttributionIds(pack).length);
  });
});
