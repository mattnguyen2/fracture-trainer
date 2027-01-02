import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The next light body (specs/full-skeleton-view.md section 41), in the app only once content/anatomy/index.json records its phone pass.
// The rules both bodies share are in lightBody.test.ts.
const read = (f: string) => JSON.parse(readFileSync(`tools/own-model/${f}`, "utf8"));
const body = read("light-body-next.json");
const passed = read("light-body.json");
const lumbar = read("provenance/own-lumbar.json");
interface Loss { meanMm: number; p95Mm: number }
interface LightNode { name: string; triangles: number; bones: string[]; label: string; tierCTriangles?: number }
const nodes: LightNode[] = body.nodes;
const V = ["v1", "v2", "v3", "v4", "v5", "v6"];
const C = [1, 2, 3, 4, 5, 6, 7].map((n) => `her-c${n}`), T = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `her-t${n}`);
const SPINE = { neck: C, "upper-spine": T.slice(0, 9), lumbar: [...T.slice(9), ...V] };

describe("next light body", () => {
  it("holds her whole spine, C1 to V6, in the three regions that open in detail, and never names V1 to V6 as levels", () => {
    for (const [name, bones] of Object.entries(SPINE)) expect(nodes.find((n) => n.name === name)!.bones, name).toEqual(bones);
    expect(nodes.find((n) => n.name === "lumbar")!.label).toMatch(/Levels of V1 to V6 not settled/);
  });

  it("loses no detail in any region against the body the phone passed, on average and at the 95th percentile", () => {
    expect(Object.keys(body.lossOfBonesItHad).sort()).toEqual(Object.keys(passed.loss).sort());
    for (const [region, was] of Object.entries<Loss>(passed.loss)) {
      expect(body.lossOfBonesItHad[region].meanMm, region).toBeLessThanOrEqual(was.meanMm);
      expect(body.lossOfBonesItHad[region].p95Mm, region).toBeLessThanOrEqual(was.p95Mm);
    }
  });

  it("splits the Tier C zones off as their own piece, never smaller than the frozen zones", () => {
    const zones = body.tierCZones as Record<string, { triangles: number; areaMm2: number; frozenAreaMm2: number }>;
    expect(Object.keys(zones)).toEqual([...C, ...T, ...V]);
    expect(zones.v3.triangles).toBe(0);
    for (const v of Object.keys(zones).filter((x) => x !== "v3")) expect(zones[v].areaMm2, v).toBeGreaterThanOrEqual(zones[v].frozenAreaMm2);
    for (const [name, bones] of Object.entries(SPINE)) expect(nodes.find((n) => n.name === name)!.tierCTriangles, name).toBe(bones.reduce((sum, v) => sum + zones[v].triangles, 0));
    expect(body.file.drawCalls).toBe(nodes.length + 3);
  });

  it("was built from the frozen files in use now, corrected ribs included, and no male one", () => {
    const regions = ["ankle", "hindfoot", "forefoot", "leg", "patella", "thigh-knee", "pelvis-hip", "shoulder-arm", "elbow-forearm", "wrist-hand", "ribs-sternum", "rib-cartilage", "skull", "lumbar", ...[...C, ...T].map((b) => b.slice(4))];
    expect(body.frozen).toEqual(Object.fromEntries(regions.map((r) => read(`provenance/own-${r}.json`)).map((m) => [m.file, m.sha256])));
  });

  it("starts from bones that do not overlap in full detail", () => {
    const whole = read("assembly.json");
    expect(whole.overlaps).toEqual({});
    expect(whole.regions).not.toHaveProperty("spine");
    for (const r of Object.values<{ file: string; sha256: string }>(whole.regions)) expect(body.frozen[r.file]).toBe(r.sha256);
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
