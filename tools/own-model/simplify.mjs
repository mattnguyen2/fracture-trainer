// Fewer triangles without pinching thin walls together. Usage: node simplify.mjs <vertices f32> <faces u32> <triangles>[:<normal weight>[:<file, one byte per vertex, 1 = hold still>]] <out u32>
// The weight (mm) makes it dearer to merge corners that face different ways, which keeps the two faces of a thin wall apart.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier as M } from "meshoptimizer";
const [vf, ff, n, out] = process.argv.slice(2);
const read = (f, T) => { const b = readFileSync(f); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
await M.ready;
const v = read(vf, Float32Array), f = read(ff, Uint32Array), [count, w = 0] = n.split(":").slice(0, 2).map(Number), hold = n.split(":")[2], how = ["ErrorAbsolute", "Regularize"];
const normals = () => {
  const N = new Float32Array(v.length);
  for (let i = 0; i < f.length; i += 3) {
    const c = [0, 1, 2].map((k) => 3 * f[i + k]), [p, q] = [1, 2].map((j) => [0, 1, 2].map((k) => v[c[j] + k] - v[c[0] + k]));
    const x = [0, 1, 2].map((k) => p[(k + 1) % 3] * q[(k + 2) % 3] - p[(k + 2) % 3] * q[(k + 1) % 3]);
    for (const j of c) for (let k = 0; k < 3; k++) N[j + k] += x[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    for (let k = 0; k < 3; k++) N[i + k] /= l;
  }
  return N;
};
const [index, error] = w || hold ? M.simplifyWithAttributes(f, v, 3, normals(), 3, [w, w, w], hold ? read(hold, Uint8Array) : null, 3 * count, 5, how) : M.simplify(f, v, 3, 3 * count, 1.5, how);
writeFileSync(out, index);
console.log(error);
