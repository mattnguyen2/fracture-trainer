import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The next light body (specs/full-skeleton-view.md section 17), in the app only once content/anatomy/index.json records its phone pass. The mesh stays outside the repo; this checks what tools/own-model recorded about it.
const read = (f: string) => JSON.parse(readFileSync(`tools/own-model/${f}`, "utf8"));
const body = read("light-body-next.json");
const released = read("light-body.json");
const lumbar = read("provenance/own-lumbar.json");
interface Loss { meanMm: number; p95Mm: number }
interface LightNode { name: string; triangles: number; bones: string[]; ghost: boolean; mirrored: boolean; label: string; donor: string; tierC: string[]; tierCEdge: string[]; tierCTriangles?: number }
const nodes: LightNode[] = body.nodes;
const V = ["v1", "v2", "v3", "v4", "v5", "v6"];

describe("next light body", () => {
  it("draws under 40,000 triangles", () => {
    const drawn = nodes.reduce((sum, n) => sum + n.triangles, 0);
    expect([body.triangles.drawn, body.file.drawnTriangles]).toEqual([drawn, drawn]);
    expect(drawn).toBeLessThan(40_000);
    expect(body.file.bytes).toBeLessThan(300 * 1024);
  });

  it("holds no male vertebra: each cuts into her or is hidden by decision", () => {
    expect(nodes.some((n) => n.ghost || n.donor !== "Visible Human Female")).toBe(false);
    const cutting = new Set(Object.keys(body.male.cuts).map((k) => k.split("/")[0]));
    expect(body.male.hidden).toHaveLength(24);
    expect(body.male.hidden.filter((b: string) => !cutting.has(b))).toEqual(["c3", "c5", "c6", "c7"]);
    expect(nodes.flatMap((n) => n.bones).filter((b) => body.male.hidden.includes(b))).toEqual([]);
  });

  it("holds V1 to V6 as one part, never named as levels", () => {
    const n = nodes.find((x) => x.name === "lumbar")!;
    expect(n.bones).toEqual(V);
    expect(n.label).toBe("Lower spine, V1 to V6. Levels not settled.");
  });

  it("keeps the hands identical to the released body", () => {
    expect(body.hands).toEqual({ identicalTo: released.file.name, bones: 29 });
    const hands = (b: { nodes: LightNode[] }) => b.nodes.filter((n) => n.name.startsWith("hand")).map((n) => [n.name, n.triangles, n.bones]);
    expect(hands(body)).toEqual(hands(released));
    expect(body.loss["wrist-hand"]).toEqual(released.loss["wrist-hand"]);
  });

  it("thins no region past the mark: 0.05 mm on average, 0.15 mm at the 95th percentile", () => {
    for (const [region, now] of Object.entries<Loss>(released.loss)) {
      if (region === "spine") continue;
      expect(body.loss[region].meanMm - now.meanMm, region).toBeLessThanOrEqual(0.05 + 1e-9);
      expect(body.loss[region].p95Mm - now.p95Mm, region).toBeLessThanOrEqual(0.15 + 1e-9);
    }
  });

  it("splits the Tier C zones off as their own piece, never smaller than the frozen zones", () => {
    const zones = body.tierCZones as Record<string, { triangles: number; areaMm2: number; frozenAreaMm2: number }>;
    expect(Object.keys(zones)).toEqual(V);
    expect(zones.v3.triangles).toBe(0);
    for (const v of V.filter((x) => x !== "v3")) expect(zones[v].areaMm2, v).toBeGreaterThanOrEqual(zones[v].frozenAreaMm2);
    const n = nodes.find((x) => x.name === "lumbar")!;
    expect(n.tierCTriangles).toBe(V.reduce((sum, v) => sum + zones[v].triangles, 0));
    expect(n.tierCEdge).toEqual(["v1", "v2", "v4", "v5", "v6"]);
    expect(body.file.drawCalls).toBe(nodes.length + 1);
  });

  it("keeps the released body's tiers and adds only V1, V2, V4, V5 and V6", () => {
    expect(body.tierC).toEqual(released.tierC);
    expect(body.tierCEdge).toEqual([...released.tierCEdge, "v1", "v2", "v4", "v5", "v6"]);
  });

  it("adds no overlap", () => {
    expect([body.overlaps.left, body.overlaps.leftFromMirroring, body.cartilageTrim.overlaps]).toEqual([{}, 0, {}]);
    for (const plane of ["hip", "chest"]) expect(body.mirror.fullDetailCheck[plane].overlaps).toEqual({});
  });

  it("was built from the frozen files, V1 to V6 included", () => {
    expect(body.frozen).toEqual({ ...released.frozen, [lumbar.file]: lumbar.sha256 });
  });
});

describe("frozen V1 to V6", () => {
  it("V4, V5 and V6 leave no drawn surface beside their joints outside Tier C", () => {
    expect(lumbar.qa.fails).toEqual([]);
    for (const v of ["v4", "v5", "v6"]) {
      expect(lumbar.tierC[v]).toMatch(/side processes and the drawn surface at the bases of the joints/);
      expect(lumbar.zones[`${v}Widened`].rest.drawnMm2, v).toBe(0);
    }
    expect(lumbar.replaces.file).toBe("own-lumbar.9097ad94e0.glb");
  });
});
