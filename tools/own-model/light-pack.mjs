// Packs the light body light.py wrote: one compressed GLB, where a mirrored bone is a second node on the same mesh. Reads the file back and checks it. Usage: node light-pack.mjs <folder>
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
const dir = process.argv[2];
const need = createRequire(join(process.env.OWN_MODEL_CACHE ?? join(homedir(), "Desktop/fracturely-own-model-cache"), "apps/gltf/package.json"));
const { Document, NodeIO } = need("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshoptCompression } = need("@gltf-transform/extensions");
const { quantize, reorder } = need("@gltf-transform/functions");
const { MeshoptDecoder, MeshoptEncoder } = need("meshoptimizer");
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);

const src = JSON.parse(readFileSync(join(dir, "light-body.json")));
const doc = new Document();
const buffer = doc.createBuffer(), scene = doc.createScene("body");
doc.getRoot().getAsset().copyright = src.copyright;
const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
/** One piece of a mesh, or two when it holds Tier C zones: compression reorders triangles inside a piece, never across. */
const pieces = (m) => (m.tierC ? [false, true] : [null]).map((tier) => {
  const f = tier === null ? m.f : m.f.filter((_, i) => m.tierC[Math.floor(i / 3)] === tier), used = [...new Set(f)], at = new Map(used.map((x, i) => [x, i]));
  const pick = (a) => new Float32Array(used.flatMap((x) => a.slice(3 * x, 3 * x + 3)));
  return doc.createPrimitive().setAttribute("POSITION", acc("VEC3", pick(m.v))).setAttribute("NORMAL", acc("VEC3", pick(m.n))).setIndices(acc("SCALAR", new Uint16Array(f.map((x) => at.get(x))))).setExtras(tier ? { tier: "C" } : {});
});
const meshes = Object.fromEntries(Object.entries(src.meshes).map(([id, m]) => [id, pieces(m).reduce((mesh, p) => mesh.addPrimitive(p), doc.createMesh(id))]));
for (const q of src.nodes) {
  const node = doc.createNode(q.name).setMesh(meshes[q.mesh]).setExtras(q.extras);
  if (q.matrix) node.setMatrix(q.matrix);
  scene.addChild(node);
}
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const bytes = await io.writeBinary(doc);

// Read back: every node must lie where light.py put it, mirrored ones included.
const at = (m, [x, y, z]) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]);
const box = (points) => points.reduce((b, p) => p.map((x, k) => [Math.min(b[k][0], x), Math.max(b[k][1], x)]), [0, 1, 2].map(() => [Infinity, -Infinity]));
const back = (await io.readBinary(bytes)).getRoot();
let drawnTriangles = 0, worstMm = 0, drawCalls = 0;
for (const q of src.nodes) {
  const node = back.listNodes().find((n) => n.getName() === q.name), prims = node.getMesh().listPrimitives(), v = src.meshes[q.mesh].v;
  const got = box(prims.flatMap((p) => p.getAttribute("POSITION")).flatMap((a) => Array.from({ length: a.getCount() }, (_, i) => at(node.getWorldMatrix(), a.getElement(i, [])))));
  const want = box(Array.from({ length: v.length / 3 }, (_, i) => at(q.matrix ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], v.slice(3 * i, 3 * i + 3))));
  worstMm = Math.max(worstMm, ...got.flatMap((r, k) => r.map((x, j) => 1000 * Math.abs(x - want[k][j]))));
  drawnTriangles += prims.reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  drawCalls += prims.length;
  const tierC = src.meshes[q.mesh].tierC;
  if (!tierC) continue;
  // The Tier C piece holds exactly the marked triangles, and the two pieces still close without a crack.
  if (prims.length !== 2 || prims[1].getExtras().tier !== "C" || prims[1].getIndices().getCount() / 3 !== tierC.filter(Boolean).length) throw new Error(`${q.name}: the Tier C piece is wrong`);
  const edges = new Map();
  for (const p of prims) {
    const a = p.getAttribute("POSITION"), f = p.getIndices().getArray(), key = (i) => a.getElement(i, []).join();
    f.forEach((i, k) => { const e = [key(i), key(f[k % 3 === 2 ? k - 2 : k + 1])].sort().join("|"); edges.set(e, (edges.get(e) ?? 0) + 1); });
  }
  if ([...edges.values()].some((n) => n % 2)) throw new Error(`${q.name}: a crack between the pieces`);
}
if (worstMm > 0.1) throw new Error(`a node moved ${worstMm} mm in packing`);
const file = `light-body.${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.glb`;
for (const f of readdirSync(dir)) if (/^light-body\.[0-9a-f]{10}\.glb$/.test(f) && f !== file) unlinkSync(join(dir, f));
writeFileSync(join(dir, file), bytes);
console.log(JSON.stringify({ name: file, sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length, drawCalls, meshes: back.listMeshes().length, drawnTriangles, packingMovedMm: +worstMm.toFixed(3) }));
