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
const meshes = Object.fromEntries(Object.entries(src.meshes).map(([id, m]) => [id, doc.createMesh(id).addPrimitive(
  doc.createPrimitive().setAttribute("POSITION", acc("VEC3", new Float32Array(m.v))).setAttribute("NORMAL", acc("VEC3", new Float32Array(m.n))).setIndices(acc("SCALAR", new Uint16Array(m.f))))]));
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
let drawnTriangles = 0, worstMm = 0;
for (const q of src.nodes) {
  const node = back.listNodes().find((n) => n.getName() === q.name), prim = node.getMesh().listPrimitives()[0], a = prim.getAttribute("POSITION"), v = src.meshes[q.mesh].v;
  const got = box(Array.from({ length: a.getCount() }, (_, i) => at(node.getWorldMatrix(), a.getElement(i, []))));
  const want = box(Array.from({ length: v.length / 3 }, (_, i) => at(q.matrix ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], v.slice(3 * i, 3 * i + 3))));
  worstMm = Math.max(worstMm, ...got.flatMap((r, k) => r.map((x, j) => 1000 * Math.abs(x - want[k][j]))));
  drawnTriangles += prim.getIndices().getCount() / 3;
}
if (worstMm > 0.1) throw new Error(`a node moved ${worstMm} mm in packing`);
const file = `light-body.${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.glb`;
for (const f of readdirSync(dir)) if (/^light-body\.[0-9a-f]{10}\.glb$/.test(f) && f !== file) unlinkSync(join(dir, f));
writeFileSync(join(dir, file), bytes);
console.log(JSON.stringify({ name: file, sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length, drawCalls: src.nodes.length, meshes: back.listMeshes().length, drawnTriangles, packingMovedMm: +worstMm.toFixed(3) }));
