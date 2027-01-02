// 3D anatomy (specs/anatomy-3d.md): content, model files, budgets and quiz logic.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { Mesh, Triangle, Vector3 } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import {
  allRegions,
  groupOf,
  HUB as OPEN_HUB,
  hubFor,
  inGames,
  inSentence,
  isUnreviewed,
  MAX_ALL_MODELS_BYTES,
  MAX_MODEL_BYTES,
  MAX_TRIANGLES,
  MAX_TRIANGLES_DEFAULT,
  modelFiles,
  nameOptions,
  openingGroups,
  PHONE_GATE,
  regionForPack,
  resolveTap,
  shownIds,
  switchFor,
  tapFinds,
  unmirrorTap,
  validateRegion,
  type AnatomyLayer,
  type AnatomyRegion,
} from "@/lib/anatomy";
import { BONE_DESCRIPTIONS, describeBone, SOURCES } from "@/lib/boneDescriptions";
import { loadAnatomy, loadAttribution, loadCredits, loadPacks } from "@/lib/content";

const ROOT = join(__dirname, "..");
const PUBLIC = join(ROOT, "public");
/** The released hub. The one behind the phone gate has its own tests, "behind the phone gate". Both are checked whichever is open. */
const HUB = hubFor(false);
const regions = loadAnatomy(HUB);
const gated = loadAnatomy(hubFor(true));
const every = [...regions, ...gated.filter((r) => !regions.some((x) => x.region === r.region))];
const own = regions.filter((r) => r.donor);
const ankle = regions.find((r) => r.region === "ankle")!;
const readJson = (f: string) => JSON.parse(readFileSync(join(ROOT, f), "utf8"));
/** Parts in the region's first file. Our own ligaments and joint cartilage are in files of their own. */
const inFirstFile = (r: AnatomyRegion) => r.structures.filter((s) => !r.layerFiles?.[groupOf(s.layer)]);
const clone = (r: AnatomyRegion): AnatomyRegion => structuredClone(r);

interface Gltf {
  asset: { copyright?: string };
  nodes: { name: string; mesh?: number; extras?: { source?: string; structure?: string } }[];
  meshes: { primitives: { indices: number; material?: number; extras?: { tier?: string } }[] }[];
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
    expect(every.flatMap(validateRegion)).toEqual([]);
  });

  it("the pack index, region files and packs.json agree", () => {
    const files = readdirSync(join(ROOT, "content/anatomy")).filter((f) => f !== "index.json");
    expect(files.sort()).toEqual(every.map((r) => `${r.region}.json`).sort());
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

describe.each(every.map((r) => [r.region, r] as const))("model file: %s", (_, r) => {
  const gltf = readGlb(r.model.src);
  const meshNodes = gltf.nodes.filter((n) => n.mesh !== undefined);
  const byNode = new Map(inFirstFile(r).flatMap((s) => (s.nodes ?? []).map((n) => [n, s.id])));
  // Our own files are matched by mesh name; the interim model carries the id in its extras.
  const idOf = (n: (typeof meshNodes)[number]) => (r.donor ? (byNode.get(n.name) ?? "") : n.extras!.structure!);

  it("holds exactly the meshes the JSON names, tagged with the right structure", () => {
    const expected = [...inFirstFile(r).flatMap((s) => (s.nodes ?? []).map((n) => [n, s.id])), ...r.context.map((n) => [n, ""])];
    expect(meshNodes.map((n) => [r.donor ? n.name : n.extras!.source, idOf(n)]).sort()).toEqual(expected.sort());
  });

  it("contains no texture, image or material (some source textures are non-commercial)", () => {
    expect([gltf.images, gltf.textures, gltf.materials]).toEqual([undefined, undefined, undefined]);
  });

  it("is within budget, and its size and triangle count are recorded correctly", () => {
    const bytes = statSync(join(PUBLIC, r.model.src)).size;
    const tris = meshNodes.flatMap((n) => gltf.meshes[n.mesh!].primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    if (r.region === "own-skull") expect([bytes, tris]).toEqual([577_628, 120_970]); // the master, over both limits, released by name
    else {
      expect(bytes).toBeLessThanOrEqual(MAX_MODEL_BYTES);
      expect(tris).toBeLessThanOrEqual(MAX_TRIANGLES);
    }
    const shown = shownIds(r, openingGroups(r), false);
    const onOpening = meshNodes.filter((n) => idOf(n) === "" || shown.has(idOf(n)));
    const openingTris = onOpening.flatMap((n) => gltf.meshes[n.mesh!].primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    if (!HEAVY.includes(r.region)) expect(openingTris).toBeLessThanOrEqual(MAX_TRIANGLES_DEFAULT);
    expect([r.model.bytes, r.model.triangles]).toEqual([bytes, tris]);
  });

  it("the model and the still picture share one credited ATTRIBUTION.md row", () => {
    const row = loadAttribution().find((a) => a.attributionId === r.model.attributionId);
    expect(row?.files).toEqual([r.model.src, r.fallbackImage.src]);
    expect(row?.license).toBe(r.donor ? "All rights reserved" : "CC BY-SA 4.0");
    const credit = loadCredits()[r.model.attributionId];
    if (r.donor) expect(credit).toMatch(/Courtesy of the U\.S\. National Library of Medicine.*not reflect the most current/);
    else expect(credit).toMatch(/Z-Anatomy.*BodyParts3D/);
    expect(existsSync(join(PUBLIC, r.fallbackImage.src))).toBe(true);
  });
});

/** Released over the 40,000 opening limit by Mathew after the phone test (specs/phone-frame-rate-test.md section 10). A new one needs its own test.
 * own-foot (51,598) is over it only because Mathew merged two released regions (2026-12-26); heavier ones passed on the phone, this file itself was not timed. */
const HEAVY = ["own-foot", "own-skull", "own-pelvis-hip", "own-wrist-hand", "own-ribs-sternum", "own-spine"];

describe("our own bones", () => {
  const tierC = (key: "tier" | "tierCEdge" | "tierCZone") =>
    own.flatMap((r) => inFirstFile(r).filter((s) => s[key]).map((s) => s.id));

  it("are released: 15 regions, the skeleton first, and no case pack opens one", () => {
    expect(own.map((r) => r.region).sort()).toEqual([
      "own-ankle", "own-body", "own-elbow-forearm", "own-foot", "own-leg", "own-lumbar", "own-neck", "own-pelvis-hip",
      "own-ribs-sternum", "own-shoulder-arm", "own-skull", "own-spine", "own-thigh-knee", "own-upper-spine", "own-wrist-hand",
    ]);
    expect(HUB.hero.region).toBe("own-body");
    for (const r of own) expect(r.packs).toEqual([]);
  });

  it("carry the gate, a donor and an owner on every file and part, and say they wait for a reviewer", () => {
    for (const r of own) {
      expect(readGlb(r.model.src).asset.copyright).toMatch(/Mathew Nguyen.*National Library of Medicine/);
      expect(r.donor?.label).toMatch(/^Donor: one (woman, 59|man, 38)/);
      expect(r.structures.every(isUnreviewed)).toBe(true);
      expect(r.reviewStatus).toBe("pending");
    }
    // The only part shown without a label of its own.
    expect(own.flatMap((r) => r.context)).toEqual(["hyoid"]);
  });

  it("no other model file is ours", () => {
    for (const r of regions.filter((x) => !x.donor)) expect(readGlb(r.model.src).asset.copyright).not.toMatch(/Mathew Nguyen/);
  });

  it("match the frozen files: hash, donor, side and triangles", () => {
    for (const { region } of own.filter((p) => p.region !== "own-body")) {
      const r = readJson(`content/anatomy/${region}.json`);
      const p = readJson(r.frozen.provenance);
      expect([r.frozen.file, r.frozen.sha256]).toEqual([p.file, p.sha256]);
      const more = (r.frozen.with ?? []).map((w: { file: string; sha256: string; provenance: string; only?: string[] }) => {
        const q = readJson(w.provenance);
        expect([w.file, w.sha256]).toEqual([q.file, q.sha256]);
        return { ...q, bones: q.bones.filter((b: { id: string }) => !w.only || w.only.includes(b.id)) };
      });
      expect(more).toHaveLength({ "own-ribs-sternum": 1, "own-thigh-knee": 1, "own-foot": 2, "own-lumbar": 3, "own-upper-spine": 8, "own-neck": 6 }[region] ?? 0);
      expect(p.source.donor).toContain(r.donor.id);
      type Bone = { id: string; node: string; side: string };
      expect(inFirstFile(r).map((s) => s as unknown as AnatomyStructureRow).map((s) => [s.id, s.nodes[0], s.side, s.triangles])).toEqual(
        [p, ...more].flatMap((m) => m.bones.map((b: Bone) => [b.id, b.node, b.side, m.qa.bones[b.id].triangles])),
      );
    }
  });

  it("keep both Tier C lists as decided, and mark four size variants", () => {
    const light = readJson("tools/own-model/light-body-next.json");
    // T5 and T6 are the male ones, in his own region only. A vertebra of hers has a zone instead of an edge.
    expect(tierC("tier").sort()).toEqual([...light.tierC, "t5", "t6"].sort());
    expect([...tierC("tierCEdge"), ...tierC("tierCZone").filter((id) => id !== "lumbar")].sort()).toEqual([...light.tierCEdge].sort());
    const variants = own.flatMap((r) => r.structures.filter((s) => s.variant).map((s) => s.id));
    expect([...new Set(variants)].sort()).toEqual(["calcaneus", "cuboid", "medial-cuneiform", "talus"]);
  });

  it("rib cartilage shows with the bones, never in a game, even once certified", () => {
    for (const id of ["own-body", "own-ribs-sternum"]) {
      const r = clone(own.find((x) => x.region === id)!);
      const cartilage = r.structures.filter((s) => s.layer === "cartilage");
      expect(cartilage).toHaveLength(id === "own-body" ? 2 : 10);
      for (const s of cartilage) {
        expect(shownIds(r, openingGroups(r), false).has(s.id)).toBe(true);
        expect(inGames({ ...s, tier: undefined, certified: { by: "x", date: "x" } })).toBe(false);
      }
      expect(r.note).not.toMatch(/not shown|end in air|not here: rib/i);
    }
  });

  it("every body part opens a released region at its real size, and between them they reach all but the male spine, the neck and the upper spine", () => {
    const opens = own.flatMap((r) => r.structures.flatMap((s) => s.opens ?? []));
    for (const o of opens) expect(own.find((r) => r.region === o.region)?.model.bytes, o.region).toBe(o.bytes);
    expect(own.map((r) => r.region).filter((r) => !opens.some((o) => o.region === r)).sort()).toEqual(["own-body", "own-neck", "own-spine", "own-upper-spine"]);
  });
});

describe("behind the phone gate", () => {
  const at = (id: string) => gated.find((r) => r.region === id)!;
  const body = at("own-body-next"), lumbar = at("own-lumbar"), upper = at("own-upper-spine"), neck = at("own-neck");
  const record = readJson("tools/own-model/light-body-next.json");
  const V = ["v1", "v2", "v3", "v4", "v5", "v6"];
  const ids = (hub: typeof HUB) => [hub.hero, ...hub.groups.flatMap((g) => g.regions)].map((h) => h.region);

  it("the app shows the released body until a phone has passed this exact file", () => {
    const hash = createHash("sha256").update(readFileSync(join(PUBLIC, body.model.src))).digest("hex");
    expect([PHONE_GATE.file, PHONE_GATE.sha256]).toEqual([record.file.name, record.file.sha256]);
    expect(hash).toBe(PHONE_GATE.sha256);
    expect(OPEN_HUB).toEqual(hubFor(PHONE_GATE.passed !== null));
    if (PHONE_GATE.passed) for (const k of ["date", "phone", "system"] as const) expect(PHONE_GATE.passed[k], k).toMatch(/\S/);
    else expect(allRegions()).not.toContain("own-body-next");
  });

  it("changes only the skeleton, and the male spine is labelled and never part of it", () => {
    expect([hubFor(true).hero.region, hubFor(true).games.region]).toEqual(["own-body-next", "own-body-next"]);
    expect(ids(hubFor(true)).filter((r) => !ids(HUB).includes(r))).toEqual(["own-body-next"]);
    expect(ids(HUB).filter((r) => !ids(hubFor(true)).includes(r))).toEqual(["own-body"]);
    const spine = hubFor(true).groups.flatMap((g) => g.regions).find((h) => h.region === "own-spine")!;
    expect(spine.title).toBe("Male spine");
    expect(spine.blurb).toMatch(/different person.*Not part of the skeleton/);
  });

  it("each part of the spine opens its own region, and nothing in the body is his or opens his spine", () => {
    for (const [id, name, r] of [["neck", "Neck, C1 to C7", neck], ["upper-spine", "Upper spine, T1 to T9", upper], ["lumbar", "Lower spine, T10 to T12 and V1 to V6", lumbar]] as const) {
      const part = body.structures.find((s) => s.id === id)!;
      expect([part.name, part.opens]).toEqual([name, [{ region: r.region, title: r.title, bytes: r.model.bytes }]]);
      expect(inGames({ ...part, certified: { by: "x", date: "x" } })).toBe(false);
    }
    expect(body.structures.some((s) => s.sources.some((x) => !x.endsWith("Female")))).toBe(false);
    const opens = body.structures.flatMap((s) => s.opens ?? []);
    for (const o of opens) expect(at(o.region).model.bytes, o.region).toBe(o.bytes);
    expect(new Set(opens.map((o) => o.region))).toEqual(new Set(ids(hubFor(true)).filter((r) => !["own-body-next", "own-spine"].includes(r))));
    expect(body.note).not.toMatch(/Not here/);
    expect(at("own-ribs-sternum").limits).not.toMatch(/whole skeleton/);
  });

  it("V1 to V6 are places, never levels, T10 to T12 are named by their ribs, and none is ever in a game", () => {
    expect(lumbar.structures.map((s) => s.name)).toEqual(["T10", "T11", "T12", ...V.map((v) => v.toUpperCase())]);
    const [t10, t11, t12, ...places] = lumbar.structures;
    expect(t12.shapeNote).toMatch(/carries the twelfth rib/);
    expect(t11.shapeNote).toMatch(/carries the eleventh rib/);
    expect(t10.shapeNote).toMatch(/carries the tenth rib/);
    expect(inGames({ ...t10, certified: { by: "x", date: "x" } })).toBe(false);
    expect(inGames({ ...t11, certified: { by: "x", date: "x" } })).toBe(false);
    expect(inGames({ ...t12, certified: { by: "x", date: "x" } })).toBe(false);
    expect(lumbar.donor?.id).toBe("Visible Human Female");
    for (const s of [...places, body.structures.find((x) => x.id === "lumbar")!]) {
      expect(s.shapeNote).toMatch(/They are not level names/);
      expect(inGames({ ...s, certified: { by: "x", date: "x" } })).toBe(false);
    }
    expect(lumbar.quiz).toEqual([]);
    expect(body.quiz).toHaveLength(regions.find((r) => r.region === "own-body")!.quiz.length);
  });

  it("Upper spine holds her T1, T2, T3, T4, T5, T6, T7, T8 and T9, each named by its rib, never in a game", () => {
    expect(upper.structures.map((s) => s.name)).toEqual(["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9"]);
    const ribs = [["first", "first and second ribs"], ["second", "second and third ribs"], ["third", "third and fourth ribs"], ["fourth", "fourth and fifth ribs"], ["fifth", "fifth and sixth ribs"], ["sixth", "sixth and seventh ribs"], ["seventh", "seventh and eighth ribs"], ["eighth", "eighth and ninth ribs"], ["ninth", "ninth ribs"]];
    upper.structures.forEach((t, k) => {
      expect(t.shapeNote).toContain(`carries the ${ribs[k][0]} rib`);
      expect(t.tierCZone).toContain(`where the ${ribs[k][1]} meet it`);
      expect(inGames({ ...t, certified: { by: "x", date: "x" } })).toBe(false);
    });
    expect(upper.quiz).toEqual([]);
    expect(upper.donor?.id).toBe("Visible Human Female");
  });

  it("Neck holds her C1, C2, C3, C4, C5, C6 and C7, named by its place above T1, never in a game", () => {
    expect(neck.structures.map((s) => s.name)).toEqual(["C1", "C2", "C3", "C4", "C5", "C6", "C7"]);
    for (const c of neck.structures) {
      expect(c.shapeNote).toMatch(/above T1, which carries the first rib/);
      expect(c.tierCZone).toMatch(/show/);
      expect(inGames({ ...c, certified: { by: "x", date: "x" } })).toBe(false);
    }
    expect(neck.quiz).toEqual([]);
    expect(neck.donor?.id).toBe("Visible Human Female");
  });

  it("the Tier C zones are pieces of their own in all four files, as large as recorded", () => {
    const zones = (src: string) => {
      const g = readGlb(src);
      return Object.fromEntries(g.nodes.filter((n) => n.mesh !== undefined).map((n) =>
        [n.name, g.meshes[n.mesh!].primitives.filter((p) => p.extras?.tier === "C").reduce((sum, p) => sum + g.accessors[p.indices].count / 3, 0)] as const).filter(([, n]) => n > 0));
    };
    expect(zones(lumbar.model.src)).toEqual({ own_thoracic_t10: 864, own_thoracic_t11: 858, own_thoracic_t12: 419, own_lumbar_v1: 497, own_lumbar_v2: 318, own_lumbar_v4: 665, own_lumbar_v5: 692, own_lumbar_v6: 1335 });
    expect(zones(upper.model.src)).toEqual({ own_thoracic_t1: 1086, own_thoracic_t2: 1204, own_thoracic_t3: 1219, own_thoracic_t4: 1035, own_thoracic_t5: 1123, own_thoracic_t6: 1216, own_thoracic_t7: 1356, own_thoracic_t8: 1324, own_thoracic_t9: 1017 });
    expect(zones(neck.model.src)).toEqual({ own_cervical_c1: 713, own_cervical_c2: 1076, own_cervical_c3: 1456, own_cervical_c4: 1023, own_cervical_c5: 938, own_cervical_c6: 930, own_cervical_c7: 928 });
    expect(zones(body.model.src)).toEqual(Object.fromEntries(record.nodes.filter((n: { tierCTriangles?: number }) => n.tierCTriangles).map((n: { name: string; tierCTriangles: number }) => [n.name, n.tierCTriangles])));
    expect(lumbar.structures.filter((s) => s.tierCZone).map((s) => s.id)).toEqual(["her-t10", "her-t11", "her-t12", "v1", "v2", "v4", "v5", "v6"]);
    for (const v of ["v4", "v5", "v6"]) expect(lumbar.structures.find((s) => s.id === v)!.tierCZone).toMatch(/bases of its joints/);
  });
});
describe("our own ankle ligaments", () => {
  const region = (id: string) => own.find((r) => r.region === id)!;
  const ligs = (r: AnatomyRegion) => r.structures.filter((s) => s.layer === "ligament");
  const made = readJson("tools/own-model/provenance/own-ankle-ligaments.json");
  type Made = { id: string; node: string; triangles: number };
  const DRAWN = ["interosseous-ligament", "interosseous-membrane", "superficial-deltoid", "superficial-pitfl"];

  it("ten in Ankle, and in Foot the five that touch a foot bone, all from one file", () => {
    expect(own.filter((r) => ligs(r).length).map((r) => r.region).sort()).toEqual(["own-ankle", "own-foot"]);
    expect(ligs(region("own-ankle")).map((s) => [s.id, s.nodes![0], (s as unknown as AnatomyStructureRow).triangles])).toEqual(
      made.structures.map((s: Made) => [s.id.toLowerCase(), s.node, s.triangles]),
    );
    const touching = made.structures.filter((s: { contact: object }) => ["talus", "calcaneus", "navicular"].some((b) => b in s.contact));
    expect(ligs(region("own-foot")).map((s) => s.id)).toEqual(touching.map((s: Made) => s.id.toLowerCase()));
    expect(touching).toHaveLength(5);
    expect(region("own-foot").layerFiles!.ligaments!.src).toBe(region("own-ankle").layerFiles!.ligaments!.src);
  });

  it("the file matches its record and has a credited ATTRIBUTION.md row", () => {
    const m = region("own-ankle").layerFiles!.ligaments!;
    const gltf = readGlb(m.src);
    expect(gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name).sort()).toEqual(made.structures.map((s: Made) => s.node).sort());
    expect([gltf.images, gltf.textures, gltf.materials]).toEqual([undefined, undefined, undefined]);
    expect(gltf.asset.copyright).toMatch(/Mathew Nguyen.*National Library of Medicine/);
    const tris = gltf.meshes.flatMap((x) => x.primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    expect([m.bytes, m.triangles, tris, made.triangles]).toEqual([statSync(join(PUBLIC, m.src)).size, 8400, 8400, 8400]);
    expect((m as unknown as { frozen: object }).frozen).toMatchObject({ file: "own-ankle-ligaments.a0b6980121.glb", sha256: made.sha256 });
    const row = loadAttribution().find((a) => a.attributionId === m.attributionId);
    expect([row?.files, row?.license]).toEqual([[m.src], "All rights reserved"]);
    expect(loadCredits()[m.attributionId]).toMatch(/Courtesy of the U\.S\. National Library of Medicine.*not reflect the most current/);
  });

  it("starts off, and stays within the triangle limit when on", () => {
    for (const r of [region("own-ankle"), region("own-foot")]) {
      expect(ligs(r).filter((s) => shownIds(r, openingGroups(r), false).has(s.id))).toEqual([]);
      expect(ligs(r).filter((s) => shownIds(r, new Set(["ligaments"]), false).has(s.id))).toEqual(ligs(r));
      expect(r.model.triangles + r.layerFiles!.ligaments!.triangles).toBeLessThanOrEqual(MAX_TRIANGLES);
    }
  });

  it("marks the four drawn ones, and says on every card that the thickness is not real", () => {
    expect(ligs(region("own-ankle")).filter((s) => s.tier === "C" && s.drawn).map((s) => s.id).sort()).toEqual(DRAWN);
    for (const s of [region("own-ankle"), region("own-foot")].flatMap(ligs)) expect(s.shapeNote).toMatch(/thickness is not real/);
  });

  it("no game pool holds one: not by name, not as an answer, and a quiz that asks one is rejected", () => {
    const mine = [region("own-ankle"), region("own-foot")].flatMap(ligs);
    const pool = regions.flatMap((r) =>
      r.quiz.flatMap((q) => [r.structures.find((s) => s.id === q.target)!, ...[0, 0.3, 0.6, 0.999].flatMap((seed) => nameOptions(r, q.target, () => seed))]),
    );
    expect(pool.length).toBeGreaterThan(0);
    const names = new Set(pool.map((s) => s.name));
    const nodes = new Set(pool.flatMap((s) => s.nodes ?? []));
    // Every unreviewed ligament, the older model's syndesmosis included.
    for (const s of [...mine, ...regions.flatMap(ligs).filter(isUnreviewed)]) {
      expect(names.has(s.name), s.name).toBe(false);
      expect(nodes.has(s.nodes![0]), s.name).toBe(false);
    }
    for (const id of ["own-ankle", "own-foot"]) {
      for (const s of ligs(region(id))) {
        const r = clone(region(id));
        r.quiz = [{ type: "find", target: s.id }, { type: "name", target: s.id }];
        expect(validateRegion(r).join("\n")).toContain(`quiz target "${s.id}" is unreviewed`);
        expect(nameOptions(r, s.id, () => 0)).toEqual([]);
        expect(shownIds(r, new Set(["bones", "ligaments"]), true).has(s.id)).toBe(false);
      }
    }
  });
});

describe("our own joint cartilage", () => {
  const region = (id: string) => own.find((r) => r.region === id)!;
  const shells = (r: AnatomyRegion) => r.structures.filter((s) => s.layer === "joint-cartilage");
  const WIRED = [
    ["own-ankle", "own-ankle-cartilage", ["talar-dome-cartilage", "tibial-roof-cartilage"]],
    ["own-thigh-knee", "own-knee-cartilage", ["medial-plateau-cartilage", "lateral-plateau-cartilage"]],
  ] as const;

  it("four shells, two in Ankle and two in Thigh and knee, and no meniscus anywhere", () => {
    expect(own.flatMap((r) => shells(r).map((s) => [r.region, s.id]))).toEqual(expect.arrayContaining(WIRED.flatMap(([r, , ids]) => ids.map((id) => [r, id]))));
    expect(own.flatMap(shells)).toHaveLength(4);
    expect(regions.flatMap((r) => r.structures).filter((s) => /menisc/i.test(s.id + s.name))).toEqual([]);
  });

  it.each(WIRED)("%s: the file matches its record and has a credited ATTRIBUTION.md row", (id, file) => {
    const m = region(id).layerFiles!.cartilage!;
    const made = readJson(`tools/own-model/provenance/${file}.json`);
    const bytes = readFileSync(join(PUBLIC, m.src));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(made.compressed.sha256);
    expect((m as unknown as { frozen: object }).frozen).toMatchObject({ file: made.file, sha256: made.sha256 });
    const gltf = readGlb(m.src);
    expect(gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name)).toEqual(shells(region(id)).map((s) => s.nodes![0]));
    expect([gltf.images, gltf.textures, gltf.materials]).toEqual([undefined, undefined, undefined]);
    const tris = gltf.meshes.flatMap((x) => x.primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    expect([m.bytes, m.triangles, tris]).toEqual([bytes.length, made.triangles, made.triangles]);
    const row = loadAttribution().find((a) => a.attributionId === m.attributionId);
    expect([row?.files, row?.license]).toEqual([[m.src], "All rights reserved"]);
    expect(loadCredits()[m.attributionId]).toMatch(/Courtesy of the U\.S\. National Library of Medicine.*not reflect the most current/);
  });

  it("starts off, and stays within the triangle limit with everything on", () => {
    for (const [id] of WIRED) {
      const r = region(id);
      expect(shells(r).filter((s) => shownIds(r, openingGroups(r), false).has(s.id))).toEqual([]);
      expect([...shownIds(r, new Set(["cartilage"]), false)]).toEqual(shells(r).map((s) => s.id));
      expect(r.model.triangles + Object.values(r.layerFiles!).reduce((n, f) => n + f.triangles, 0)).toBeLessThanOrEqual(MAX_TRIANGLES);
    }
  });

  it("switches: live where there is something to show, coming soon elsewhere, none on the older model", () => {
    const at = (r: AnatomyRegion) => [switchFor(r, "ligaments"), switchFor(r, "cartilage"), switchFor(r, "nerves-vessels")];
    expect(at(region("own-ankle"))).toEqual(["live", "live", null]);
    expect(at(region("own-thigh-knee"))).toEqual(["soon", "live", null]);
    expect(at(region("own-foot"))).toEqual(["live", "soon", null]);
    // Rib cartilage goes with the bones, so its own switch still says coming soon. The credits page says why.
    expect(at(region("own-ribs-sternum"))).toEqual(["soon", "soon", null]);
    expect(region("own-ribs-sternum").limits).toMatch(/already shows with the bones/);
    expect(at(ankle)).toEqual(["live", null, "live"]);
  });

  it("is drawn, Tier C, and says what not to read from it", () => {
    for (const s of own.flatMap(shells)) expect([s.tier, s.drawn, s.shapeNote]).toEqual(["C", true, expect.stringMatching(/^Thickness is not accurate\./)]);
    for (const s of shells(region("own-thigh-knee"))) expect(s.shapeNote).toMatch(/Condyle cartilage is not shown\./);
    expect(region("own-ankle").layerFiles!.cartilage!.note).toMatch(/continues down the sides.*Only the top of the talus and the roof above it are shown/);
  });

  it("no game pool holds cartilage, and a quiz that asks it is rejected, even once certified", () => {
    const pool = regions.flatMap((r) =>
      r.quiz.flatMap((q) => [r.structures.find((s) => s.id === q.target)!, ...[0, 0.3, 0.6, 0.999].flatMap((seed) => nameOptions(r, q.target, () => seed))]),
    );
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.filter((s) => /cartilage/i.test(s.name + s.layer))).toEqual([]);
    for (const [id, , ids] of WIRED) {
      for (const target of ids) {
        const r = clone(region(id));
        r.quiz = [{ type: "find", target }, { type: "name", target }];
        expect(validateRegion(r).join("\n")).toContain(`quiz target "${target}" is unreviewed`);
        expect(shownIds(r, new Set(["bones", "cartilage"]), true).has(target)).toBe(false);
        for (const s of r.structures) s.certified = { by: "Test", date: "2026-01-01" };
        expect(validateRegion(r).join("\n")).toContain(`quiz target "${target}" is Explore only`);
        expect(nameOptions(r, target, () => 0)).toEqual([]);
        expect(inGames({ ...r.structures.find((s) => s.id === target)!, tier: undefined })).toBe(false);
      }
    }
  });
});

describe("bones in the games", () => {
  const asked = (r: AnatomyRegion, type: "find" | "name") => r.quiz.filter((q) => q.type === type).map((q) => q.target).sort();
  const playable = regions.map((r) => [r, r.structures.filter((s) => s.layer === "bone" && inGames(s))] as const);

  it("every whole own bone is asked once each way, and nothing else of ours is", () => {
    for (const [r, bones] of playable.filter(([r]) => r.donor)) {
      expect(asked(r, "find"), r.region).toEqual(bones.map((s) => s.id).sort());
      expect(asked(r, "name"), r.region).toEqual(bones.map((s) => s.id).sort());
      expect(r.structures.filter(inGames), r.region).toEqual(bones);
    }
  });

  it("Tier C, drawn, Explore only and mirrored bones are out, one doubtful edge is not", () => {
    const out = own.flatMap((r) => r.structures.filter((s) => s.layer === "bone" && !inGames(s)));
    for (const s of out) expect(s.tier === "C" || s.drawn || s.exploreOnly || s.mirrored, s.id).toBeTruthy();
    const ids = out.map((s) => s.id);
    for (const id of ["t5", "t6", "rib11", "vomer", "third-toe-middle-phalanx", "her-t1", "femur-left"]) expect(ids).toContain(id);
    for (const id of ["trapezoid", "metacarpal-2", "palatine-left", "hip-bone-left"]) expect(ids).not.toContain(id);
    const c1 = own.find((r) => r.region === "own-spine")!.structures[0];
    expect([inGames(c1), inGames({ ...c1, drawn: true }), inGames({ ...c1, mirrored: "x" })]).toEqual([true, false, false]);
  });

  it("on screen: uncertain and mirrored bones stay, so levels can be counted and the skeleton is whole; cartilage does not", () => {
    const shown = (id: string) => { const r = own.find((x) => x.region === id)!; return shownIds(r, openingGroups(r), true); };
    expect(shown("own-spine").size).toBe(24);
    expect(shown("own-ribs-sternum").has("rib11")).toBe(true);
    expect([...shown("own-ribs-sternum")].filter((id) => id.startsWith("cartilage"))).toEqual([]);
    for (const r of own.filter((x) => x.region.startsWith("own-body"))) {
      const game = shown(r.region);
      expect(r.structures.filter((s) => s.mirrored && s.layer === "bone" && !game.has(s.id)), r.region).toEqual([]);
      expect([...game].filter((id) => /cartilage/.test(id)), r.region).toEqual([]);
    }
  });

  it("Find it: a tap on a mirrored left bone counts as its right one, but her real left hip bone stays itself", () => {
    const bodies = own.filter((x) => x.region.startsWith("own-body"));
    expect(bodies.length).toBeGreaterThan(0);
    for (const r of bodies) {
      for (const s of r.structures.filter((x) => x.mirrored)) {
        const [t] = unmirrorTap(r, [{ id: s.id, px: 0 }]);
        expect(r.structures.some((x) => x.id === t.id && !x.mirrored), s.id).toBe(true);
      }
      expect(unmirrorTap(r, [{ id: "hip-bone-left", px: 0 }])).toEqual([{ id: "hip-bone-left", px: 0 }]);
    }
  });

  it("content/bone-descriptions.json covers exactly the bones in the games, with sources and no name in its own clue", () => {
    const names = BONE_DESCRIPTIONS.flatMap((d) => d.names);
    expect(new Set(names).size).toBe(names.length);
    expect(names.sort()).toEqual([...new Set(playable.flatMap(([, bones]) => bones.map((s) => s.name)))].sort());
    for (const d of BONE_DESCRIPTIONS) {
      for (const n of d.names) expect(d.identify.text.toLowerCase()).not.toContain(n.toLowerCase());
      for (const l of [d.identify, d.lookAlike, d.why]) {
        if (!l) continue;
        expect(l.text).toMatch(/\.$/);
        expect(l.text).not.toMatch(/\u2014|\[|\u2020/);
        expect(l.sources.length).toBeGreaterThan(0);
        for (const s of l.sources) expect(SOURCES[s]?.url, s).toMatch(/^https:/);
      }
    }
  });

  it("names read well in a question", () =>
    expect(["Talus", "L2", "Rib 3", "Metacarpal 4", "Left hip bone"].map(inSentence)).toEqual(["the talus", "L2", "rib 3", "metacarpal 4", "the left hip bone"]));

  it("neighbors stay in full view for bones that can only be counted", () => {
    const count = (n: string) => describeBone(n)?.neighbors === true;
    expect(["C3", "C6", "T2", "T8", "L1", "L4", "Rib 3", "Rib 9", "Ring finger middle phalanx", "Big toe distal phalanx", "Middle phalanx of the third toe"].filter((n) => !count(n))).toEqual([]);
    expect(["C1", "C2", "C7", "T1", "T9", "L5", "Rib 1", "Scaphoid", "Femur"].filter(count)).toEqual([]);
  });
});

interface AnatomyStructureRow { id: string; nodes: string[]; side: string; triangles: number }

describe("foot bones and landmarks", () => {
  const bones = ankle.structures.filter((s) => s.layer === "bone");

  it("names all 26 foot bones, both sesamoids, the tibia and the fibula, with no unnamed scenery", () => {
    expect(ankle.context).toEqual([]);
    expect(bones).toHaveLength(26 + 2 + 2);
    expect(bones.filter((s) => s.id.endsWith("phalanx"))).toHaveLength(14);
    expect(bones.filter((s) => s.id.endsWith("sesamoid"))).toHaveLength(2);
  });

  it("only toe bones and sesamoids still wait for a sourced teaching line", () => {
    const bare = ankle.structures.filter((s) => !s.whyItMatters).map((s) => s.id);
    expect(bare).toHaveLength(16);
    expect(bare.every((id) => /(phalanx|sesamoid)$/.test(id))).toBe(true);
  });

  it("every landmark dot is within 2.5 mm of bone, and the lateral malleolus is the tip of the fibula", async () => {
    const file = readFileSync(join(PUBLIC, ankle.model.src));
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(file).buffer, "");
    gltf.scene.updateMatrixWorld(true);
    const triangles: Triangle[] = [];
    const tip = new Vector3(0, Infinity, 0);
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const id = o.userData.structure ?? o.parent?.userData.structure;
      if (id !== "tibia" && id !== "fibula") return;
      const pos = o.geometry.getAttribute("position");
      const v = Array.from({ length: pos.count }, (_, i) => new Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
      if (id === "fibula") for (const p of v) if (p.y < tip.y) tip.copy(p);
      const ix = o.geometry.index!;
      for (let i = 0; i < ix.count; i += 3) triangles.push(new Triangle(v[ix.getX(i)], v[ix.getX(i + 1)], v[ix.getX(i + 2)]));
    });
    expect(triangles.length).toBeGreaterThan(1000);
    const q = new Vector3();
    for (const s of ankle.structures.filter((x) => x.position)) {
      const p = new Vector3(...s.position!);
      const mm = Math.min(...triangles.map((t) => t.closestPointToPoint(p, q).distanceTo(p))) * 1000;
      expect(mm, s.id).toBeLessThanOrEqual(2.5);
    }
    const lateral = ankle.structures.find((s) => s.id === "lateral-malleolus")!;
    expect(new Vector3(...lateral.position!).distanceTo(tip) * 1000).toBeLessThan(0.5);
  });
});

describe("3D Identifier page", () => {
  it("lists the skeleton, then every own region once in four groups, and plays the games on the skeleton", () => {
    const listed = [HUB.hero, ...HUB.groups.flatMap((g) => g.regions)].map((h) => h.region);
    expect(listed.sort()).toEqual(own.map((r) => r.region).sort());
    expect(HUB.groups.map((g) => [g.title, ...g.regions.map((h) => h.title)])).toEqual([
      ["Head and neck", "Skull", "Neck", "Male spine"],
      ["Trunk", "Ribs and sternum", "Upper spine", "Lower spine", "Pelvis and hip"],
      ["Upper limb", "Shoulder and arm", "Elbow and forearm", "Wrist and hand"],
      ["Lower limb", "Thigh and knee", "Leg", "Ankle", "Foot"],
    ]);
    expect(HUB.games.region).toBe("own-body");
    const quiz = regions.find((r) => r.region === HUB.games.region)!.quiz;
    expect(new Set(quiz.map((q) => q.type))).toEqual(new Set(["find", "name"]));
  });

  it("the merged regions hold the kneecap and every foot bone", () => {
    const ids = (region: string) => inFirstFile(own.find((r) => r.region === region)!).map((s) => s.id);
    expect(ids("own-thigh-knee")).toEqual(["femur", "proximal-tibia", "patella"]);
    const foot = ankle.structures.filter((s) => s.layer === "bone" && !["tibia", "fibula"].includes(s.id)).map((s) => s.id);
    expect(foot).toHaveLength(28);
    expect(ids("own-foot").sort()).toEqual(foot.sort());
  });

  it("a hub region with no case pack is still a region", () => {
    expect(allRegions({ packs: { "ankle-weber": "ankle" }, games: { title: "Ankle", region: "ankle" }, hero: { title: "Body", region: "body", blurb: "" }, groups: [{ title: "Trunk", regions: [{ title: "Ribs", region: "ribs", blurb: "" }] }] })).toEqual(["body", "ribs", "ankle"]);
  });

  it("three.js is only reachable through the lazily loaded viewer", () => {
    const files = (readdirSync(join(ROOT, "src"), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    const importing = (re: RegExp) => files.filter((f) => re.test(readFileSync(join(ROOT, "src", f), "utf8")));
    expect(importing(/from "three/)).toEqual(["lib/anatomyScene.ts"]);
    expect(importing(/^import (?!type).*anatomyScene"/m)).toEqual(["components/AnatomyViewer.tsx"]);
    expect(importing(/^import (?!type).*AnatomyViewer"/m)).toEqual([]);
  });
});

it("the viewer shows the clue with the question, and hands the look-alike line only to the answer card", () => {
  const viewer = readFileSync(join(ROOT, "src/components/AnatomyViewer.tsx"), "utf8");
  expect(viewer).not.toContain("lookAlike");
  expect(viewer.match(/about\.identify\.text/g)).toHaveLength(1);
  expect(viewer.match(/about=\{about\}/g)).toHaveLength(2);
});

it("nothing laid over the 3D canvas takes its touches", () => {
  const viewer = readFileSync(join(ROOT, "src/components/AnatomyViewer.tsx"), "utf8");
  for (const layer of ["anatomy-silhouette", "anatomy-veil"]) expect(viewer).toContain(`"${layer} pointer-events-none absolute inset-0`);
});

describe("public/models", () => {
  it("has no leftover files and stays within the total budget", () => {
    const files = readdirSync(join(PUBLIC, "models"));
    expect(files.map((f) => `/models/${f}`).sort()).toEqual(modelFiles(every).map((m) => m.src).sort());
    expect(files.reduce((n, f) => n + statSync(join(PUBLIC, "models", f)).size, 0)).toBeLessThanOrEqual(MAX_ALL_MODELS_BYTES);
  });
});

describe("validateRegion catches", () => {
  const broken = (change: (r: AnatomyRegion) => void) => {
    const r = clone(ankle);
    change(r);
    return validateRegion(r).join("\n");
  };
  it("a structure with no source", () => expect(broken((r) => (r.structures[0].sources = []))).toMatch(/has no source/));
  it("a source label that does not exist", () => expect(broken((r) => (r.structures[0].sources = ["nope"]))).toMatch(/unknown source/));
  it("an unknown view", () => expect(broken((r) => (r.structures[0].view = "top"))).toMatch(/unknown view/));
  it("a mesh used by two structures", () => expect(broken((r) => (r.structures[1].nodes = r.structures[0].nodes))).toMatch(/used twice/));
  it("a quiz target that does not exist", () => expect(broken((r) => (r.quiz[0].target = "nope"))).toMatch(/does not exist/));
  it("an unreviewed quiz target", () => expect(broken((r) => (r.quiz[0].target = "sural-nerve"))).toMatch(/is unreviewed/));
  it("a small ligament without the expert gate", () =>
    expect(broken((r) => delete r.structures.find((s) => s.id === "aitfl")!.expertGate)).toMatch(/needs expertGate/));
  const brokenOwn = (region: string, change: (r: AnatomyRegion) => void) => {
    const r = clone(own.find((x) => x.region === region)!);
    change(r);
    return validateRegion(r).join("\n");
  };
  /** A soft tissue mesh of ours as it may land later, with the gate forgotten. */
  const landed = (node: string, layer: string) => (r: AnatomyRegion) =>
    void r.structures.push({ ...r.structures[0], id: "new", name: "New", layer: layer as AnatomyLayer, nodes: [node], expertGate: undefined });
  it("any own mesh without the expert gate, whatever it is called and whichever region it lands in", () => {
    for (const [node, layer] of [["own_aitfl_right", "ligament"], ["own_atfl_right", "ligament"], ["own_rib_cartilage_1_right", "ligament"], ["own_talus_cartilage", "bone"], ["Own-IOL", "ligament"]]) {
      expect(broken(landed(node, layer)), node).toMatch(/new is our own mesh and needs expertGate/);
      expect(brokenOwn("own-ankle", landed(node, layer)), node).toMatch(/new is our own mesh and needs expertGate/);
    }
    // No own_ prefix, like the frozen skull and spine: the donor field catches it.
    expect(brokenOwn("own-spine", (r) => delete r.structures[0].expertGate)).toMatch(/c1 is our own mesh and needs expertGate/);
    expect(brokenOwn("own-ankle", landed("aitfl", "ligament"))).toMatch(/needs expertGate/);
  });
  it("an own mesh hidden among the unlabelled context parts", () => {
    expect(broken((r) => r.context.push("own_aitfl_right"))).toMatch(/our own and needs to be a structure/);
  });
  it("an own model that does not say whose bones they are", () => expect(brokenOwn("own-spine", (r) => delete r.donor)).toMatch(/needs a donor/));
  it("a Tier C bone in a quiz, even once certified", () => {
    const quiz = (r: AnatomyRegion) => {
      for (const s of r.structures) s.certified = { by: "Test", date: "2026-01-01" };
      r.quiz = [{ type: "find", target: "rib11" }, { type: "name", target: "rib1" }];
      expect(nameOptions(r, "rib11", () => 0)).toEqual([]);
      for (const seed of [0, 0.5, 0.999]) expect(nameOptions(r, "rib1", () => seed).map((s) => s.id)).not.toContain("rib11");
    };
    expect(brokenOwn("own-ribs-sternum", quiz)).toMatch(/"rib11" is Explore only/);
  });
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

  const get = (id: string) => ankle.structures.find((s) => s.id === id)!;
  it("Find it forgives a fingertip on a nerve, a little on a ligament, only a direct hit or empty space beside a bone", () => {
    expect(tapFinds(get("little-toe-distal-phalanx"), at(["little-toe-distal-phalanx", 8], ["little-toe-middle-phalanx", 16]))).toBe(true);
    expect(tapFinds(get("sural-nerve"), at(["calcaneus", 0], ["sural-nerve", 22]))).toBe(true);
    expect(tapFinds(get("atfl"), at(["talus", 0], ["atfl", 8]))).toBe(true);
    expect(tapFinds(get("atfl"), at(["talus", 0], ["atfl", 16]))).toBe(false);
    expect(tapFinds(get("fibula"), at(["tibia", 0], ["fibula", 8]))).toBe(false);
    expect(tapFinds(get("fibula"), at(["fibula", 0]))).toBe(true);
  });
});

describe("nameOptions", () => {
  it("gives the target and 3 different reviewed-layer structures from its layer", () => {
    for (const s of ankle.structures.filter((x) => !isUnreviewed(x))) {
      for (const seed of [0, 0.3, 0.6, 0.999]) {
        const o = nameOptions(ankle, s.id, () => seed);
        expect(o).toHaveLength(4);
        expect(new Set(o.map((x) => x.id)).size).toBe(4);
        expect(o.map((x) => x.id)).toContain(s.id);
        expect(o.every((x) => x.layer === s.layer && !isUnreviewed(x))).toBe(true);
      }
    }
  });
  it("offers nothing for an unreviewed part", () => expect(nameOptions(ankle, "sural-nerve", () => 0)).toEqual([]));
});
