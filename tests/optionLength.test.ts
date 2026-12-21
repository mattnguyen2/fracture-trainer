// Answer length must not give the answer away. Covers every Learn question: locate, classify,
// decide, and the Rural decide variant.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Case } from "../src/lib/types";

const DIR = join(__dirname, "..", "content", "cases");
const cases: Case[] = readdirSync(DIR)
  .filter((f) => f.endsWith(".json") && f !== "case.schema.json")
  .flatMap((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")) as Case[]);

/** The key may be at most this many characters longer than the longest distractor. */
const MAX_OVER = 10;
/** With four options, chance is 25%. Neither "pick the longest" nor "pick the shortest" may beat this. */
const MAX_SHARE = 0.3;

interface Row { id: string; key: number; others: number[] }
const row = (id: string, options: readonly string[], correctIndex: number): Row => ({
  id,
  key: options[correctIndex].length,
  others: options.filter((_, i) => i !== correctIndex).map((o) => o.length),
});

const groups: Record<string, Row[]> = { locate: [], classify: [], decide: [], rural: [] };
for (const c of cases) {
  for (const q of c.questions) groups[q.kind].push(row(c.id, q.options, q.correctIndex));
  if (c.fieldVariant) groups.rural.push(row(c.id, c.fieldVariant.options, c.fieldVariant.correctIndex));
}

describe("answer length does not give the answer away", () => {
  it("covers every case", () => {
    expect(cases.length).toBeGreaterThanOrEqual(30);
    for (const kind of ["locate", "classify", "decide"]) expect(groups[kind], kind).toHaveLength(cases.length);
    expect(groups.rural).toHaveLength(cases.filter((c) => c.fieldVariant).length);
  });

  for (const [kind, rows] of Object.entries(groups)) {
    it(`${kind}: the key is within ${MAX_OVER} characters of the longest distractor`, () => {
      const over = rows.filter((r) => r.key > Math.max(...r.others) + MAX_OVER).map((r) => r.id);
      expect(over).toEqual([]);
    });

    it(`${kind}: the key is the longest, or the shortest, no more often than about chance`, () => {
      const longest = rows.filter((r) => r.key > Math.max(...r.others)).map((r) => r.id);
      const shortest = rows.filter((r) => r.key < Math.min(...r.others)).map((r) => r.id);
      expect(longest.length / rows.length, `key longest: ${longest.join(", ")}`).toBeLessThanOrEqual(MAX_SHARE);
      expect(shortest.length / rows.length, `key shortest: ${shortest.join(", ")}`).toBeLessThanOrEqual(MAX_SHARE);
    });
  }
});
