// AFTER THE FREEZE ONLY. Compresses the frozen GLB, and unpacks the live pilot's matching bones so render-sheet.py can draw both.
// The pilot geometry goes to the cache for pictures. It must never be opened while modelling.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
const cache = process.env.OWN_MODEL_CACHE ?? join(homedir(), "Desktop/fracturely-own-model-cache");
const need = createRequire(join(cache, "apps/gltf/package.json")); // same packages and versions as tools/anatomy
const { NodeIO } = need("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshoptCompression } = need("@gltf-transform/extensions");
const { quantize, reorder } = need("@gltf-transform/functions");
const { MeshoptDecoder, MeshoptEncoder } = need("meshoptimizer");

const repo = new URL("../../", import.meta.url).pathname;
const name = JSON.parse(readFileSync(new URL(`${process.env.OWN_MODEL_REGION ?? "ankle"}.json`, import.meta.url))).region;
const manifest = JSON.parse(readFileSync(new URL(`provenance/${name}.json`, import.meta.url)));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const own = await io.read(join(cache, "frozen", manifest.file));
await own.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8 }));
own.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const small = await io.writeBinary(own);
writeFileSync(join(cache, "frozen", manifest.file.replace(".glb", ".meshopt.glb")), small);
console.log("compressed", (small.length / 1024).toFixed(0), "KB");

const region = JSON.parse(readFileSync(join(repo, "content/anatomy/ankle.json")));
const pilot = await io.read(join(repo, "public", region.model.src));
const out = {};
for (const n of pilot.getRoot().listNodes()) {
  const id = n.getExtras().structure;
  if (!manifest.bones.some((b) => b.id === id) || !n.getMesh()) continue;
  const m = n.getWorldMatrix(), p = n.getMesh().listPrimitives()[0], a = p.getAttribute("POSITION");
  out[id] = { v: Array.from({ length: a.getCount() }, (_, i) => { const [x, y, z] = a.getElement(i, []); return [0, 1, 2].map((k) => 1000 * (m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k])); }), f: Array.from(p.getIndices().getArray()) };
}
mkdirSync(join(cache, "comparison-only"), { recursive: true });
writeFileSync(join(cache, "comparison-only", name === "own-ankle" ? "pilot-bones.json" : `${name}-pilot-bones.json`), JSON.stringify(out));
console.log("pilot triangles", Object.fromEntries(Object.entries(out).map(([k, x]) => [k, x.f.length / 3])));
