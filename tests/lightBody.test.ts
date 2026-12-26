import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The mesh itself stays outside the repo. This checks the numbers tools/own-model/light.py recorded about it.
const read = (f: string) => JSON.parse(readFileSync(`tools/own-model/${f}`, "utf8"));
const body = read("light-body.json");
interface LightNode { name: string; target: string; triangles: number; label: string; side?: string; mirrored: boolean; ghost: boolean; plane?: string; bones: string[]; tierC: string[]; tierCEdge: string[] }
const nodes: LightNode[] = body.nodes;
const left = nodes.filter((n) => n.mirrored);

describe("light body", () => {
  it("opens under 40,000 triangles, counting the mirrored side and the ghost", () => {
    const drawn = nodes.reduce((sum, n) => sum + n.triangles, 0);
    expect(drawn).toBe(body.triangles.drawn);
    expect(drawn).toBeLessThan(40_000);
    expect(body.file.bytes).toBeLessThan(300 * 1024);
  });

  it("hides C3 and every ghost vertebra that cuts into any of her bones", () => {
    const cutting = new Set(Object.keys(body.ghost.cuts).map((k) => k.split("/")[0]));
    expect(cutting.has("c3")).toBe(false); // hidden by decision, not because it cuts
    expect([...body.ghost.hidden].sort()).toEqual([...cutting, "c3"].sort());
    expect(body.ghost.lightCrossings).toEqual({});
    const ghost = nodes.filter((n) => n.ghost);
    expect(ghost).toHaveLength(1);
    expect(ghost[0].bones).toEqual(["c5", "c6", "c7", "t12", "l1", "l2", "l3", "l4"]);
    expect(ghost[0].bones.filter((b) => body.ghost.hidden.includes(b))).toEqual([]);
    expect(ghost[0].label).toBe("Male spine, see-through. Vertebrae hidden where they do not fit her body.");
  });

  it("labels every mirrored bone and never mirrors the ghost, the skull or the real left hip bone", () => {
    expect(left.map((n) => n.target).sort()).toEqual(["clavicle", "femur", "fibula", "foot", "hand", "humerus", "patella", "radius", "rib-cartilage", "ribs", "scapula", "tibia", "ulna"]);
    for (const n of left) {
      expect(n.label).toContain("Mirrored from the right");
      expect(n.side).toBe("left");
    }
    expect(nodes.find((n) => n.name === "hip-bone-left")?.mirrored).toBe(false);
  });

  it("mirrors by a pure reflection", () => {
    for (const plane of ["hip", "chest"]) {
      const m: number[] = body.mirror[plane].matrix;
      const c = [0, 4, 8].map((i) => m.slice(i, i + 3));
      const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
      c.forEach((a, i) => c.forEach((b, j) => expect(dot(a, b)).toBeCloseTo(i === j ? 1 : 0, 6)));
      const det = dot(c[0], [c[1][1] * c[2][2] - c[1][2] * c[2][1], c[1][2] * c[2][0] - c[1][0] * c[2][2], c[1][0] * c[2][1] - c[1][1] * c[2][0]]);
      expect(det).toBeCloseTo(-1, 6);
    }
  });

  it("adds no overlap by mirroring", () => {
    expect(body.overlaps.leftFromMirroring).toBe(0);
    expect(body.overlaps.left).toEqual({});
    for (const plane of ["hip", "chest"]) expect(body.mirror.fullDetailCheck[plane].overlaps).toEqual({});
  });

  it("trims the left rib cartilage clear of the sternum and the midline, and holds the sternum on both sides", () => {
    const t = body.cartilageTrim;
    expect(Object.keys(t.trimmed)).toEqual([1, 3, 4, 5, 6, 7, 8].map((n) => `cartilage${n}`));
    expect(t.untouched).toEqual(["cartilage2", "cartilage9", "cartilage10"]);
    expect(t.overlaps).toEqual({});
    expect(t.nearestToMidlineMm).toBeGreaterThan(0);
    for (const gap of Object.values<number>(t.sternumGapMm)) {
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(1);
    }
    const cartilage = nodes.filter((n) => n.target === "rib-cartilage");
    expect(cartilage.map((n) => n.name)).toEqual(["rib-cartilage", "rib-cartilage-left"]);
    for (const n of cartilage) expect(n.bones).toHaveLength(10);
  });

  it("keeps every Tier C bone Tier C, on both sides", () => {
    // specs/full-skeleton-view.md section 5. Removing a bone here must be deliberate.
    const whole = ["t5", "t6", "rib11", "third-toe-middle-phalanx", "third-toe-distal-phalanx", "fourth-toe-middle-phalanx", "fourth-toe-distal-phalanx",
      "ethmoid", "lacrimal-right", "lacrimal-left", "concha-right", "concha-left", "vomer", "cartilage1", "cartilage4", "cartilage6", "cartilage7", "cartilage8", "cartilage9", "cartilage10"];
    const edge = ["trapezoid", "metacarpal-2", "finger-5-middle-phalanx", "finger-5-distal-phalanx", "palatine-right", "palatine-left"];
    for (const n of nodes) {
      expect(n.tierC).toEqual(n.bones.filter((b) => whole.includes(b)));
      expect(n.tierCEdge).toEqual(n.bones.filter((b) => edge.includes(b)));
    }
    const all = nodes.flatMap((n) => n.bones);
    const trimmed = ["t5", "t6"]; // hidden with the ghost trim, still Tier C in the Spine region
    for (const b of trimmed) expect(body.ghost.hidden).toContain(b);
    for (const b of [...whole, ...edge]) expect(all.includes(b)).toBe(!trimmed.includes(b));
  });

  it("was built from the frozen files", () => {
    const regions = ["ankle", "hindfoot", "forefoot", "leg", "patella", "thigh-knee", "pelvis-hip", "shoulder-arm", "elbow-forearm", "wrist-hand", "ribs-sternum", "rib-cartilage", "skull", "spine"];
    const want = Object.fromEntries(regions.map((r) => read(`provenance/own-${r}.json`)).map((m) => [m.file, m.sha256]));
    expect(body.frozen).toEqual(want);
  });
});
