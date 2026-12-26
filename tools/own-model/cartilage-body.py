"""Rib cartilage in the body: tries the finished pieces against all her bones, right side and mirrored left, and estimates what they add to the light body. Changes nothing but rib-cartilage-body.json.
Run: step.sh rib-cartilage cartilage-body.py after cartilage.py, then cartilage-body.py render for pictures. Needs assembly.json and light-body.json."""
import json, os, subprocess, sys, tempfile
import numpy as np
import cartilage, light
from assemble import between, pair
from common import CACHE, CFG, HERE
from light import masters, reflect, simplify, targets, tree, tri

OUT = f"{CACHE}/rib-cartilage"
NAMES = list(CFG["bones"])


def load():
    R, _ = masters()
    held = targets(R)
    plane = {n: light.T[t][4] for t, b in held.items() for n in b if not n.startswith("cartilage")}
    A = json.load(open(f"{HERE}/light-body.json"))["mirror"]
    planes = {k: (np.array(A[k]["normal"]), A[k]["offsetMm"]) for k in ("hip", "chest")}
    her = {n: m for r in R if r not in ("spine", "rib-cartilage") for n, m in R[r].items()}
    left = {n + " (left)": reflect(m, planes[plane[n]]) for n, m in her.items() if plane[n]}
    cart = {n: tree(m["v"], m["f"]) for n, m in cartilage.pieces()[0].items()}
    return R, her, left, cart, planes


def packed(meshes):
    """Compressed bytes of these meshes, with the light body's own settings."""
    code = """const{createRequire}=require("module"),{readFileSync}=require("fs");const need=createRequire(process.argv[1]);
const{Document,NodeIO}=need("@gltf-transform/core"),{ALL_EXTENSIONS,EXTMeshoptCompression}=need("@gltf-transform/extensions"),{quantize,reorder}=need("@gltf-transform/functions"),{MeshoptEncoder}=need("meshoptimizer");
(async()=>{await MeshoptEncoder.ready;const s=JSON.parse(readFileSync(process.argv[2])),d=new Document(),b=d.createBuffer(),c=d.createScene();const a=(t,x)=>d.createAccessor().setType(t).setArray(x).setBuffer(b);
for(const[i,m]of Object.entries(s))c.addChild(d.createNode(i).setMesh(d.createMesh(i).addPrimitive(d.createPrimitive().setAttribute("POSITION",a("VEC3",new Float32Array(m.v))).setAttribute("NORMAL",a("VEC3",new Float32Array(m.n))).setIndices(a("SCALAR",new Uint16Array(m.f))))));
await d.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:14,quantizeNormal:8}));d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
console.log((await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.encoder":MeshoptEncoder}).writeBinary(d)).length)})()"""
    with tempfile.NamedTemporaryFile("w", suffix=".json") as f:
        json.dump({n: {"v": (m["v"] / 1000).ravel().tolist(), "n": light.normals(m["v"], m["f"]).ravel().tolist(), "f": m["f"].ravel().tolist()} for n, m in meshes.items()}, f)
        f.flush()
        return int(subprocess.run(["node", "-e", code, f"{CACHE}/apps/gltf/package.json", f.name], check=True, capture_output=True, text=True).stdout.split()[-1])


def main():
    R, her, left, cart, planes = load()
    cut = lambda q: {k: x for k, x in q if x["verticesInside"] or x["trianglesCrossing"]}
    out = {"right": {"overlaps": cut(between(cart, her))}}
    mir = {n + " (left)": reflect(m, planes["chest"]) for n, m in cart.items()}
    q = between(mir, {**her, **left})
    out["left"] = {"overlaps": cut(q), "withRightCartilage": cut(between(mir, cart)), "withLeftRibs": {k: x for k, x in cut(q).items() if "rib" in k.split("/")[1]}}
    out["left"]["sternumGapMm"] = {n: min(pair(mir[n + " (left)"], her[b])["closestMm"] for b in ("manubrium", "sternal-body")) for n in NAMES[:8]}
    # what it adds to the light body: the same simplifier, the same share rule
    area = {n: np.sqrt(np.linalg.norm(np.cross(m["v"][m["f"][:, 1]] - m["v"][m["f"][:, 0]], m["v"][m["f"][:, 2]] - m["v"][m["f"][:, 0]]), axis=1).sum()) for n, m in cart.items()}
    L = {n: simplify(m, max(40, int(CFG["lightTriangles"] * area[n] / sum(area.values())))) for n, m in cart.items()}
    d = np.concatenate([light.loss(cart[n], L[n]) for n in NAMES])
    now = json.load(open(f"{HERE}/light-body.json"))
    one = tri(L.values())
    out["light"] = {"rightTriangles": one, "bothSidesTriangles": 2 * one, "bodyNow": now["triangles"]["drawn"], "bodyWith": now["triangles"]["drawn"] + 2 * one, "limit": light.LIMIT, "bytesAdded": packed({"rib-cartilage": {"v": np.vstack([L[n]["v"] for n in NAMES]), "f": np.vstack([L[n]["f"] + o for n, o in zip(NAMES, np.cumsum([0] + [len(L[n]["v"]) for n in NAMES]))])}}),
                    "bodyBytesNow": now["file"]["bytes"], "drawCallsAdded": 2, "meanMm": round(float(d.mean()), 2), "p95Mm": round(float(np.percentile(d, 95)), 2), "worstMm": round(float(d.max()), 2), "note": "estimate; light.py was not run and the light body file is unchanged"}
    out["masterCompressedBytes"] = packed(cart)
    with open(f"{HERE}/rib-cartilage-body.json", "w") as f:
        f.write(json.dumps(out, indent=1) + "\n")
    np.savez(f"{OUT}/light-cartilage.npz", **{f"{n}.{k}": L[n][k] for n in L for k in "vf"})
    print(json.dumps(out, indent=1))
    assert not out["right"]["overlaps"], "a cartilage cuts into one of her bones"


def pictures(out):
    """Chest from the front, where the cartilage meets the sternum, and the whole body. Bones and cartilage in full detail; the left side is mirrored."""
    import render
    R, her, left, cart, planes = load()
    render.VIEWS["front right"] = ((-0.75, 0.05, 0.66), (0, 1, 0))
    BONE, GREY, CART, DRAWN = (0.93, 0.88, 0.78), (0.62, 0.62, 0.6), (0.35, 0.78, 0.92), (0.95, 0.66, 0.35)
    paint = lambda G, c: [(m["v"], m["f"], c) for m in G.values()]
    chest = {n: m for n, m in her.items() if n in R["ribs-sternum"]}
    side = paint({n: m for n, m in cart.items() if n not in CFG["tierC"]}, CART) + paint({n: m for n, m in cart.items() if n in CFG["tierC"]}, DRAWN)
    mir = {n: reflect(m, planes["chest"]) for n, m in cart.items()}
    side2 = [(m["v"], m["f"], DRAWN if n in CFG["tierC"] else CART) for n, m in mir.items()]
    far = {n: m for n, m in left.items() if n.startswith("rib")}
    os.makedirs(out, exist_ok=True)
    keep = lambda rows, n: (render.sheet(rows, f"{out}/{n}.png"), print(f"{out}/{n}.png"))
    keep([[render.shot(paint(chest, BONE) + side, "front", (900, 1100), "right side as built. Blue: traced. Orange: drawn, Tier C", heightMm=340, center=(-50, -140, 0)),
           render.shot(paint(chest, BONE) + side + paint(far, GREY) + paint(mir, GREY), "front", (1100, 1100), "with the mirrored left side in grey", heightMm=340, center=(0, -140, 0))]], "chest-front")
    keep([[render.shot(paint(chest, BONE) + side, v, (900, 1100), "right cartilages 1 to 8 at the sternum, " + v, heightMm=175, center=c) for v, c in (("front", (-15, -75, 25)), ("front right", (-15, -75, 25)))]], "sternum-close")
    body = paint(her, BONE) + paint(left, GREY)
    keep([[render.shot(body + side + side2, v, (620, 1300), "body, " + v + ", no ghost spine", heightMm=1800) for v in ("front", "front right")]
          + [render.shot(body + (side + side2) * k, "front", (620, 1300), ("with" if k else "without") + " rib cartilage", heightMm=620, center=(0, -120, 0)) for k in (0, 1)]], "body")


if __name__ == "__main__":
    pictures(sys.argv[2] if len(sys.argv) > 2 else f"{OUT}/pics") if sys.argv[1:2] == ["render"] else main()
