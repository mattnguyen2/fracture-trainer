import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The mesh stays outside the repo. This checks what tools/own-model recorded about it.
const read = (f: string) => JSON.parse(readFileSync(`tools/own-model/${f}`, "utf8"));
const made = read("provenance/own-rib-cartilage.json");
const body = read("rib-cartilage-body.json");
const ids = Array.from({ length: 10 }, (_, i) => `cartilage${i + 1}`);

describe("rib cartilage", () => {
  it("has ten closed pieces that cut into nothing on the right side", () => {
    expect(made.bones.map((b: { id: string }) => b.id)).toEqual(ids);
    expect(made.qa.fails).toEqual([]);
    expect(body.right.overlaps).toEqual({});
  });

  it("holds both parts of the sternum", () => {
    expect(made.qa.sternum.floating).toBe(false);
    expect(made.qa.sternum.heldBy).toEqual(ids.slice(0, 7));
  });

  it("calls a piece traced only at two thirds on both sources, and marks every other piece Tier C", () => {
    for (const id of ids) {
      const v = made.qa.visibility[id];
      const traced = Math.min(v.ctSeenPct, v.photoSeenPct) >= 200 / 3;
      expect(v.call).toBe(traced ? "traced" : "drawn");
      expect(id in made.tierC).toBe(!traced);
    }
  });

  it("fits the light body's triangle limit with both sides drawn", () => {
    expect(body.light.bodyWith).toBe(body.light.bodyNow + body.light.bothSidesTriangles);
    expect(body.light.bodyWith).toBeLessThan(40_000);
  });
});
