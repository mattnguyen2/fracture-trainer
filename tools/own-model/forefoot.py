"""Forefoot: metatarsals, toe phalanges and sesamoids. Separation, meshes, pose, checks and measurements.
The frozen ankle and hindfoot bones are placed back in the scan as solid neighbours, so every bone here stops at a surface that can
no longer move. All bones then follow the frozen talus as one rigid block, like the hindfoot. Never opens another model."""
import inspect, json, os, struct, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk, vtk
from scipy.spatial import ConvexHull, cKDTree
from vtk.util.numpy_support import vtk_to_numpy
import mesh
from common import CACHE, CFG, HERE, sha_file, stage
from hindfoot import frozen
from mesh import poly
from pose import signed
from qa import crossings, topology
from segment import C, S, SP, ball, cut_patch, cut_shell, dist_in, load, to_index, valley

NEIGHBOUR = "frozen-neighbour"


def read_frozen(region):
    """Bones of a frozen GLB, in mm, in their frozen place."""
    man = json.load(open(os.path.join(HERE, "provenance", region + ".json")))
    p = os.path.join(CACHE, "frozen", man["file"])
    if sha_file(p) != man["sha256"]:
        raise SystemExit(f"{man['file']} does not match its provenance")
    b = open(p, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    doc, data = json.loads(b[20:20 + n]), b[28 + n:]
    def acc(i):
        a = doc["accessors"][i]
        v = doc["bufferViews"][a["bufferView"]]
        k = 3 if a["type"] == "VEC3" else 1
        return np.frombuffer(data, {5126: "<f4", 5123: "<u2"}[a["componentType"]], a["count"] * k, v["byteOffset"]).reshape(-1, k)
    out = {}
    for node in doc["nodes"]:
        q = doc["meshes"][node["mesh"]]["primitives"][0]
        out[node["extras"]["structure"]] = (acc(q["attributes"]["POSITION"]).astype(float) * 1000, acc(q["indices"]).reshape(-1, 3).astype(np.int64))
    return out, man


def neighbours():
    """All frozen bones, the rigid scan-to-frozen move, and the frozen files used."""
    F, R, t, man = frozen()
    H, man2 = read_frozen(CFG["neighbours"])
    return {**F, **H}, R, t, [man, man2]


def raster(shape, bones):
    """True inside any of the closed surfaces (scan position, mm)."""
    out = np.zeros(shape, bool)
    for v, f in bones:
        # mm -> crop voxel index, as x = col, y = row, z = slice
        q = np.c_[((v[:, 0] - S["originLeftMm"]) / S["pixelMm"] - C["cols"][0]), (-v[:, 2] - S["originPosteriorMm"]) / S["pixelMm"] - C["rows"][0], -v[:, 1] / S["sliceMm"] - C["slices"][0]] * CFG["upsample"]
        if (q.max(0) < 0).any() or (q.min(0) > np.array(shape[::-1])).any():
            continue
        st = vtk.vtkPolyDataToImageStencil()
        st.SetInputData(poly(q, f))
        st.SetOutputWholeExtent(0, shape[2] - 1, 0, shape[1] - 1, 0, shape[0] - 1)
        im = vtk.vtkImageStencilToImage()
        im.SetInputConnection(st.GetOutputPort())
        im.SetInsideValue(1)
        im.SetOutsideValue(0)
        im.SetOutputScalarTypeToUnsignedChar()
        im.Update()
        out |= vtk_to_numpy(im.GetOutput().GetPointData().GetScalars()).reshape(shape) > 0
    return out


def cores(hu, nb):
    """Bone minus the joint sheets, eroded: one core per bone when all goes well."""
    P = CFG["separation"]
    L = valley(hu)
    for x in CFG["cuts"]:
        L[{"sphere": cut_shell, "patch": cut_patch}[x["kind"]](hu, x)] = 1000
    m = (hu > P["coreHu"]) & (L < P["valleyMax"]) & ~nb
    h, _ = nd.label(~m)
    m |= (np.bincount(h.ravel()) < 100 / SP.prod())[h]  # pores and small marrow spaces, never a joint
    m &= ~nb
    return L, m, nd.label(dist_in(m) > P["erodeMm"])[0]


def tube(shape, line, r):
    """Voxels within r mm of a line through the seed points: long thin bones need a marker along the marrow, not one core."""
    p = (np.array(line, float) - [C["slices"][0], C["rows"][0], C["cols"][0]]) * CFG["upsample"] * SP
    q = np.vstack([a + (b - a) * np.linspace(0, 1, 2 + int(np.linalg.norm(b - a) / 0.3))[:, None] for a, b in zip(p[:-1], p[1:])])
    lo, hi = np.maximum(((q.min(0) - r) / SP).astype(int) - 1, 0), np.minimum(((q.max(0) + r) / SP).astype(int) + 2, shape)
    vox = np.argwhere(np.ones(hi - lo, bool)) + lo
    out = np.zeros(shape, bool)
    out[tuple(vox[cKDTree(q).query(vox * SP)[0] <= r].T)] = True
    return out


def separate(hu, nb):
    """Like segment.separate, with a marker line down each bone and the frozen bones as one more marker."""
    P = CFG["separation"]
    L, _, core = cores(hu, nb)
    marks, names = np.zeros(hu.shape, np.uint8), list(CFG["seeds"])
    T = [tube(hu.shape, CFG["seeds"][n], CFG["bones"][n]["tubeMm"]) & ~nb & (L < 1000) for n in names]
    hit = [set(np.unique(core[t])) - {0} for t in T]
    for i, (n, t) in enumerate(zip(names, T), 1):
        mine = [c for c in hit[i - 1] if sum(c in h for h in hit) == 1]
        if len(mine) < len(hit[i - 1]):
            print(f"  {n}: {len(hit[i - 1]) - len(mine)} core(s) shared with another bone, not used")
        marks[np.isin(core, mine) if mine else False] = i
    for i, t in enumerate(T, 1):
        marks[t] = i
    marks[nb] = len(names) + 1
    L[nd.binary_dilation(nb) & ~nb] = 1000  # a frozen bone is finished: wall it in, or it floods into the metatarsal bases
    level = np.clip(L, 0, 1000) + np.clip(300 - hu, 0, 300)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(
        sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[hu < P["domainHu"]] = 0
    for i, t in enumerate(T, 1):  # drop what is not joined to the marker: the cord tied round the toes, nails, loose calcium
        pc, _ = nd.label((lab == i) & (hu > CFG["thresholdHu"]))
        away = (pc > 0) & ~np.isin(pc, np.setdiff1d(np.unique(pc[t]), 0))
        if away.any():
            print(f"  {names[i - 1]}: {away.sum() * SP.prod() / 1000:.3f} ml not joined to the bone left out")
        lab[away] = 0
    return {"lab": lab.astype(np.uint8), "names": np.array(names + [NEIGHBOUR])}


def meshes():
    hu, lab, names, k = labels()
    src = [inspect.getsource(f) for f in (mesh.solid, mesh.volume_sign, mesh.deviation)]
    def one(b):
        spec = CFG["bones"][b]
        c = {**{x: CFG[x] for x in ("thresholdHu", "closeMm", "fillInsetMm", "fieldSigmaMm", "smooth")}, "fillHu": spec.get("fillHu", CFG["fillHu"])}
        p = [c, spec["triangles"], b, CFG["contactGapVoxels"]] + src
        return b, stage(f"mesh-{b}", mesh.surface, p, k, args=(hu, lab, names.index(b) + 1, spec["triangles"], c["fillHu"], CFG["contactGapVoxels"]))
    with ThreadPoolExecutor(4) as ex:
        done = dict(ex.map(one, CFG["bones"]))
    return {b: d[0] for b, d in done.items()}, {b: d[1] for b, d in done.items()}


def pose():
    M, keys = meshes()
    F, R, t, man = neighbours()
    P = {b: {"v": m["v"] @ R.T + t, "vFull": m["vFull"] @ R.T + t, "f": m["f"], "fFull": m["fFull"]} for b, m in M.items()}
    return P, F, [f"all {len(P)} bones: moved as one rigid block with the frozen talus of {man[0]['file']}, next to {man[1]['file']}; every joint stays as scanned"], M, keys


METS = [f"{n}-metatarsal" for n in ("first", "second", "third", "fourth", "fifth")]
TOES = ("big", "second", "third", "fourth", "little")


def measure(P):
    """Greatest length of each bone, as calipers hold it. No bunion angles: they change by several degrees with the viewing plane, and the foot was unloaded."""
    m = {}
    for b, p in P.items():
        q = p["vFull"][np.unique(ConvexHull(p["vFull"]).simplices)]
        m[f"{b} length"] = float(max(np.linalg.norm(q - x, axis=1).max() for x in q))
    return m


def side(P, F):
    """Right side: +x is the donor's left, so medial is +x. +z is front, +y is up."""
    c = {b: p["v"].mean(0) for b, p in P.items()} | {b: v.mean(0) for b, (v, _) in F.items()}
    down = lambda i: [f"{TOES[i]}-toe-{k}-phalanx" for k in (("proximal", "distal") if i == 0 else ("proximal", "middle", "distal"))]
    ends = {b: P[b]["v"][P[b]["v"][:, 2] > np.quantile(P[b]["v"][:, 2], 0.9)].mean(0) for b in METS}  # heads
    return {"metatarsalsMedialToLateral": bool(all(c[a][0] > c[b][0] for a, b in zip(METS, METS[1:]))),
            "toesMedialToLateral": bool(all(c[f"{a}-toe-proximal-phalanx"][0] > c[f"{b}-toe-proximal-phalanx"][0] for a, b in zip(TOES, TOES[1:]))),
            "eachToeInOrderFrontward": bool(all(c[a][2] < c[b][2] for i in range(5) for a, b in zip([METS[i]] + down(i), down(i)))),
            "eachToeOnItsOwnMetatarsal": bool(all(min(METS, key=lambda m: cKDTree(P[m]["v"]).query(P[down(i)[0]]["v"])[0].min()) == METS[i] for i in range(5))),
            "firstMetatarsalInFrontOfMedialCuneiform": bool(c[METS[0]][2] > c["medial-cuneiform"][2]),
            "fifthMetatarsalLateralToCuboid": bool(c[METS[4]][0] < c["cuboid"][0]),
            "sesamoidsUnderFirstMetatarsalHead": bool(all(c[s][1] < ends[METS[0]][1] for s in ("medial-sesamoid", "lateral-sesamoid"))),
            "medialSesamoidMedialToLateral": bool(c["medial-sesamoid"][0] > c["lateral-sesamoid"][0])}


def report():
    P, F, log, M, keys = pose()
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | F
    box = {b: (v.min(0), v.max(0)) for b, (v, _) in G.items()}
    near = lambda a, b: (box[a][0] < box[b][1] + 3).all() and (box[b][0] < box[a][1] + 3).all()
    pairs = [(a, b) for i, a in enumerate(G) for b in list(G)[i + 1:] if a in P and near(a, b)]
    def bone(b):
        return b, {**topology(*G[b]), "selfIntersections": crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)}
    def pair(ab):
        a, b = ab
        va, vb = (G[x][0] for x in ab)
        va, vb = va[((va > box[b][0] - 3) & (va < box[b][1] + 3)).all(1)], vb[((vb > box[a][0] - 3) & (vb < box[a][1] + 3)).all(1)]
        d = np.r_[signed(va, *G[b]), signed(vb, *G[a]), 99.0]
        return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": crossings(*G[a], *G[b])}
    with ThreadPoolExecutor(4) as ex:
        r = {"bones": dict(ex.map(bone, P)), "pairs": {k: q for k, q in ex.map(pair, pairs) if q["closestMm"] < 3}}
    r["pairsNote"] = f"{len(pairs)} pairs with boxes within 3 mm were tested, {len(r['pairs'])} come within 3 mm and are listed; all other pairs are further apart"
    r["side"] = side(P, F)
    r["size"] = {k: {"mm": round(x, 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in measure(P).items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


def scan_neighbours(shape):
    F, R, t, man = neighbours()
    out = np.zeros(shape, bool)
    for v, f in F.values():
        one = raster(shape, [((v - t) @ R, f)])
        if one.any():  # small pits in a frozen bone still belong to it, so no new bone grows into them
            out |= one | (dist_in(dist_in(~one) < CFG["neighbourCloseMm"]) > CFG["neighbourCloseMm"])
    return out, [m["sha256"] for m in man]


def labels():
    hu, k = load()
    nb, shas = scan_neighbours(hu.shape)
    src = [inspect.getsource(f) for f in (valley, dist_in, cut_shell, cut_patch, cores, raster, tube)]
    b, kb = stage("forefoot-separate", separate, [CFG[x] for x in ("separation", "seeds", "cuts", "thresholdHu")] + [[b["tubeMm"] for b in CFG["bones"].values()]] + [CFG["neighbourCloseMm"], inspect.getsource(scan_neighbours)] + src, k, shas, args=(hu, nb))
    return hu, b["lab"], list(b["names"]), kb


if __name__ == "__main__":
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    for b in M:
        print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["side"], "\n" + r["pairsNote"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
