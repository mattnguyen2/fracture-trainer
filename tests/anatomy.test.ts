// 3D anatomy (specs/anatomy-3d.md): content, model files, budgets and quiz logic.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  LAYERS,
  MAX_ALL_MODELS_BYTES,
  MAX_MODEL_BYTES,
  MAX_TRIANGLES,
  nameOptions,
  regionForPack,
  resolveTap,
  tapFinds,
  validateRegion,
  type AnatomyLayer,
  type AnatomyRegion,
} from "@/lib/anatomy";
import { loadAnatomy, loadAttribution, loadCredits, loadPacks } from "@/lib/content";

const ROOT = join(__dirname, "..");
const PUBLIC = join(ROOT, "public");
const regions = loadAnatomy();
const clone = (r: AnatomyRegion): AnatomyRegion => structuredClone(r);

interface Gltf {
  nodes: { mesh?: number; extras?: { source: string; structure: string } }[];
  meshes: { primitives: { indices: number; material?: number }[] }[];
  accessors: { count: number }[];
  images?: unknown[];
  textures?: unknown[];
  materials?: unknown[];
}

/** The JSON chunk of a .glb file. */
function readGlb(src: string): Gltf {
  const b = readFileSync(join(PUBLIC, src));
  expect(b.toString("ascii", 0, 4)).toBe("glTF");
  return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
}

describe("content/anatomy", () => {
  it("every region passes the content checks", () => {
    expect(regions.length).toBeGreaterThan(0);
    expect(regions.flatMap(validateRegion)).toEqual([]);
  });

  it("the pack index, region files and packs.json agree", () => {
    const files = readdirSync(join(ROOT, "content/anatomy")).filter((f) => f !== "index.json");
    expect(files.sort()).toEqual(regions.map((r) => `${r.region}.json`).sort());
    const known = loadPacks().map((p) => p.id);
    for (const r of regions) {
      for (const p of r.packs) {
        expect(known).toContain(p);
        expect(regionForPack(p)).toBe(r.region);
      }
    }
  });

  it("packs without a model have no 3D button", () => {
    expect(regionForPack("clavicle-allman")).toBeNull();
    expect(regionForPack("toString")).toBeNull();
  });
});

describe.each(regions.map((r) => [r.region, r] as const))("model file: %s", (_, r) => {
  const gltf = readGlb(r.model.src);
  const meshNodes = gltf.nodes.filter((n) => n.mesh !== undefined);

  it("holds exactly the meshes the JSON names, tagged with the right structure", () => {
    const expected = [...r.structures.flatMap((s) => (s.nodes ?? []).map((n) => [n, s.id])), ...r.context.map((n) => [n, ""])];
    expect(meshNodes.map((n) => [n.extras!.source, n.extras!.structure]).sort()).toEqual(expected.sort());
  });

  it("contains no texture, image or material (some source textures are non-commercial)", () => {
    expect([gltf.images, gltf.textures, gltf.materials]).toEqual([undefined, undefined, undefined]);
  });

  it("is within budget, and its size and triangle count are recorded correctly", () => {
    const bytes = statSync(join(PUBLIC, r.model.src)).size;
    const tris = meshNodes.flatMap((n) => gltf.meshes[n.mesh!].primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    expect(bytes).toBeLessThanOrEqual(MAX_MODEL_BYTES);
    expect(tris).toBeLessThanOrEqual(MAX_TRIANGLES);
    expect([r.model.bytes, r.model.triangles]).toEqual([bytes, tris]);
  });

  it("the model and the still picture share one credited ATTRIBUTION.md row", () => {
    const row = loadAttribution().find((a) => a.attributionId === r.model.attributionId);
    expect(row?.files).toEqual([r.model.src, r.fallbackImage.src]);
    expect(row?.license).toBe("CC BY-SA 4.0");
    expect(loadCredits()[r.model.attributionId]).toMatch(/Z-Anatomy.*BodyParts3D/);
    expect(existsSync(join(PUBLIC, r.fallbackImage.src))).toBe(true);
  });
});

describe("public/models", () => {
  it("has no leftover files and stays within the total budget", () => {
    const files = readdirSync(join(PUBLIC, "models"));
    expect(files.map((f) => `/models/${f}`).sort()).toEqual(regions.map((r) => r.model.src).sort());
    expect(files.reduce((n, f) => n + statSync(join(PUBLIC, "models", f)).size, 0)).toBeLessThanOrEqual(MAX_ALL_MODELS_BYTES);
  });
});

describe("validateRegion catches", () => {
  const broken = (change: (r: AnatomyRegion) => void) => {
    const r = clone(regions[0]);
    change(r);
    return validateRegion(r).join("\n");
  };
  it("a structure with no source", () => expect(broken((r) => (r.structures[0].sources = []))).toMatch(/has no source/));
  it("a source label that does not exist", () => expect(broken((r) => (r.structures[0].sources = ["nope"]))).toMatch(/unknown source/));
  it("an unknown view", () => expect(broken((r) => (r.structures[0].view = "top"))).toMatch(/unknown view/));
  it("a mesh used by two structures", () => expect(broken((r) => (r.structures[1].nodes = r.structures[0].nodes))).toMatch(/used twice/));
  it("a quiz target that does not exist", () => expect(broken((r) => (r.quiz[0].target = "nope"))).toMatch(/does not exist/));
  it("a landmark without a position", () =>
    expect(broken((r) => delete r.structures.find((s) => s.layer === "landmark")!.position)).toMatch(/position/));
});

describe("taps", () => {
  const layer = (id: string): AnatomyLayer => (id === "nerve" ? "nerve" : id === "lig" ? "ligament" : "bone");
  const at = (...hits: [string, number][]) => hits.map(([id, px]) => ({ id, px }));
  it("a nerve just beside the finger wins over the bone under it", () =>
    expect(resolveTap(at(["tibia", 0], ["nerve", 8]), layer)).toBe("nerve"));
  it("a nerve further off does not steal a tap on a bone", () =>
    expect(resolveTap(at(["tibia", 0], ["nerve", 16]), layer)).toBe("tibia"));
  it("a ligament beside the finger never steals a tap on a bone", () =>
    expect(resolveTap(at(["tibia", 0], ["lig", 8]), layer)).toBe("tibia"));
  it("a tap just off the edge takes the nearest structure, and empty space is nothing", () => {
    expect(resolveTap(at(["lig", 16], ["tibia", 22]), layer)).toBe("lig");
    expect(resolveTap([], layer)).toBeNull();
  });

  const get = (id: string) => regions[0].structures.find((s) => s.id === id)!;
  it("Find it forgives a fingertip on a nerve, a little on a ligament, nothing on a bone", () => {
    expect(tapFinds(get("sural-nerve"), at(["calcaneus", 0], ["sural-nerve", 22]))).toBe(true);
    expect(tapFinds(get("atfl"), at(["talus", 0], ["atfl", 8]))).toBe(true);
    expect(tapFinds(get("atfl"), at(["talus", 0], ["atfl", 16]))).toBe(false);
    expect(tapFinds(get("fibula"), at(["tibia", 0], ["fibula", 8]))).toBe(false);
    expect(tapFinds(get("fibula"), at(["fibula", 0]))).toBe(true);
  });
});

describe("nameOptions", () => {
  it("gives the target and 3 different structures from its layer", () => {
    for (const s of regions[0].structures) {
      for (const seed of [0, 0.3, 0.6, 0.999]) {
        const o = nameOptions(regions[0], s.id, () => seed);
        expect(o).toHaveLength(4);
        expect(new Set(o.map((x) => x.id)).size).toBe(4);
        expect(o.map((x) => x.id)).toContain(s.id);
        expect(o.every((x) => x.layer === s.layer)).toBe(true);
      }
    }
  });
  it("covers every layer", () => expect(new Set(regions[0].structures.map((s) => s.layer)).size).toBe(LAYERS.length));
});
