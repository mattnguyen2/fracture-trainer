// Builds one region pack. See README.md.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder, simplifyPrimitive, weld } from "@gltf-transform/functions";
import draco from "draco3dgltf";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const [, , regionPath, sourcePath] = process.argv;
if (!regionPath || !sourcePath) throw new Error("usage: node build.mjs <region.json> <source.glb>");
const region = JSON.parse(readFileSync(regionPath, "utf8"));
const { clipAboveY, maxTriangles, simplifyError, sourceSha256, split = {}, keepDetail } = region.build;

const actual = createHash("sha256").update(readFileSync(sourcePath)).digest("hex");
if (actual !== sourceSha256) throw new Error(`source SHA-256 is ${actual}, expected ${sourceSha256}`);

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco.createDecoderModule(),
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
const doc = await io.read(sourcePath);
const root = doc.getRoot();

/** Triangles grouped into connected pieces. Vertices at the same point count as joined, whatever their normals. */
function pieces(prim) {
  const pos = prim.getAttribute("POSITION");
  const ix = prim.getIndices().getArray();
  const parent = new Map();
  const find = (k) => {
    while (parent.get(k) !== k) k = parent.get(k);
    return k;
  };
  const key = (i) => pos.getElement(i, []).join();
  for (const i of ix) parent.set(key(i), key(i));
  for (let t = 0; t < ix.length; t += 3) for (const j of [1, 2]) parent.set(find(key(ix[t])), find(key(ix[t + j])));
  const out = new Map();
  for (let t = 0; t < ix.length; t += 3) {
    const k = find(key(ix[t]));
    out.set(k, [...(out.get(k) ?? []), ix[t], ix[t + 1], ix[t + 2]]);
  }
  return [...out.values()];
}

// One source mesh holding several bones (sesamoids) becomes one mesh each, "<source name>#<piece>", named in order of rising x.
for (const node of root.listNodes()) {
  const names = node.getMesh() && split[node.getName().trim()];
  if (!names) continue;
  const prims = node.getMesh().listPrimitives();
  if (prims.length !== 1) throw new Error(`${node.getName()}: expected one primitive, found ${prims.length}`);
  const m = node.getWorldMatrix();
  const pos = prims[0].getAttribute("POSITION");
  const meanX = (ix) => ix.reduce((n, i) => n + pos.getElement(i, []).reduce((a, v, k) => a + v * m[k * 4], m[12]), 0) / ix.length;
  const found = pieces(prims[0]).sort((a, b) => meanX(a) - meanX(b));
  if (found.length !== names.length) throw new Error(`${node.getName()}: ${found.length} pieces, ${names.length} names`);
  found.forEach((ix, i) => {
    const prim = prims[0].clone().setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(ix)).setBuffer(root.listBuffers()[0]));
    const name = `${node.getName().trim()}#${names[i]}`;
    const part = doc.createNode(name).setMatrix(node.getMatrix()).setMesh(doc.createMesh(name).addPrimitive(prim));
    (node.getParentNode() ?? root.listScenes()[0]).addChild(part);
  });
  node.setMesh(null);
}

/** source mesh name -> structure id ("" = context, shown but not selectable) */
const wanted = new Map();
for (const s of region.structures) for (const n of s.nodes ?? []) wanted.set(n, s.id);
for (const n of region.context) wanted.set(n, "");

const found = new Set();
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const name = node.getName().trim();
  if (!wanted.has(name)) {
    node.setMesh(null);
    continue;
  }
  found.add(name);
  node.setExtras({ source: name, structure: wanted.get(name) });
}
const missing = [...wanted.keys()].filter((n) => !found.has(n));
if (missing.length) throw new Error(`not in source file: ${missing.join("; ")}`);

// Geometry only: no materials, so no textures.
for (const mesh of root.listMeshes()) {
  for (const p of mesh.listPrimitives()) {
    p.setMaterial(null);
    for (const s of p.listSemantics()) if (s !== "POSITION" && s !== "NORMAL") p.setAttribute(s, null);
  }
}
await doc.transform(prune(), dedup(), weld());

// Drop triangles that lie wholly above the clip height (nerves run on into the thigh).
for (const node of root.listNodes()) {
  const m = node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() ?? []) {
    const pos = p.getAttribute("POSITION");
    const y = Array.from({ length: pos.getCount() }, (_, i) => {
      const [a, b, c] = pos.getElement(i, []);
      return m[1] * a + m[5] * b + m[9] * c + m[13];
    });
    const old = p.getIndices().getArray();
    const kept = [];
    for (let i = 0; i < old.length; i += 3) {
      if (Math.min(y[old[i]], y[old[i + 1]], y[old[i + 2]]) <= clipAboveY) kept.push(old[i], old[i + 1], old[i + 2]);
    }
    if (kept.length < old.length) p.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(kept)).setBuffer(root.listBuffers()[0]));
  }
}
await doc.transform(prune(), weld());

const prims = () => root.listNodes().flatMap((n) => (n.getMesh()?.listPrimitives() ?? []).map((p) => ({ name: n.getName(), p })));
const count = (list) => list.reduce((n, { p }) => n + p.getIndices().getCount() / 3, 0);
const triangles = () => count(prims());
const before = triangles();
// Toe bones and sesamoids are too small to lose detail, so the rest carries the whole reduction.
const kept = prims().filter(({ name }) => keepDetail && new RegExp(keepDetail).test(name));
const rest = prims().filter((x) => !kept.some((k) => k.p === x.p));
const ratio = Math.min(1, (maxTriangles - count(kept)) / count(rest));
for (const { p } of rest) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error: simplifyError });
await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8 }));
for (const e of root.listExtensionsUsed()) if (e.extensionName === "KHR_draco_mesh_compression") e.dispose();
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
root.getAsset().copyright = region.build.copyright;

const bytes = await io.writeBinary(doc);
const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
const outDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../public/models");
const file = `${region.region}.${hash}.glb`;
for (const f of readdirSync(outDir)) if (f.startsWith(`${region.region}.`) && f !== file) unlinkSync(join(outDir, f));
writeFileSync(join(outDir, file), bytes);
region.model = { ...region.model, src: `/models/${file}`, bytes: bytes.length, triangles: triangles() };
writeFileSync(regionPath, JSON.stringify(region, null, 2) + "\n");
console.log(`${file}: ${found.size} meshes, ${before} -> ${triangles()} triangles, ${(bytes.length / 1024).toFixed(0)} KB`);
