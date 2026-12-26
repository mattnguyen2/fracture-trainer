"""Rib cartilage 1 to 10, right side, female donor (rib-cartilage.json). The CT shows it: about 150 HU, brighter where calcified, against 60 for muscle.
Each piece is cut out of the scan, kept clear of the frozen ribs and sternum and of its neighbours, and checked. Frozen files are only read. Never opens another model.
Run: step.sh rib-cartilage ingest.py, then cartilage.py, then export.py. cartilage-check.py scores how much of each edge can be seen, cartilage-body.py tries the pieces in the body."""
import importlib, inspect, json, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk, vtk
from scipy.spatial import cKDTree
from vtk.util.numpy_support import numpy_to_vtk
import mesh, qa, ribs, segment, spine
from common import CFG, HERE, stage
from forefoot import raster, read_frozen
from light import distance
from segment import C, S, SP
from thigh import tidy

Q = CFG["build"]
GRID = np.array([C[k][0] for k in ("slices", "rows", "cols")], float)
O = np.array(CFG["originAt"], float)
STEP = np.array([S["sliceMm"], S["pixelMm"], S["pixelMm"]])


def bones():
    """Frozen ribs and sternum, and the frozen collar bone moved into their frame with the assembly's matrix. Also the two manifests."""
    F, man = read_frozen(CFG["neighbours"])
    H, man2 = read_frozen("own-shoulder-arm")
    R = np.array(json.load(open(f"{HERE}/assembly.json"))["legToBody"]).reshape(4, 4).T
    v, f = H["clavicle"]
    return {**F, "clavicle": (v @ R[:3, :3].T + R[:3, 3] * 1000, f)}, [man, man2]


def to_body(w):
    """Slice, row, col of the scan -> mm in the frozen ribs' frame."""
    d = (np.asarray(w, float) - O) * STEP
    return np.stack([d[..., 2], -d[..., 0], -d[..., 1]], -1)


def to_scan(v):
    return np.stack([-v[..., 1], -v[..., 2], v[..., 0]], -1) / STEP + O


def field(hu):
    """Smoothed HU, held under the threshold inside each frozen bone and for clearMm around it, so a finished surface cannot reach the bone."""
    T = CFG["thresholdHu"]
    g = nd.gaussian_filter(np.clip(hu, -200, 400), Q["smoothMm"] / SP)
    F, _ = bones()
    use = {b: m for b, m in F.items() if b in CFG["clearOf"]}
    lift = lambda v: np.c_[S["originLeftMm"] + to_scan(v)[:, 2] * S["pixelMm"], -to_scan(v)[:, 0] * S["sliceMm"], -(S["originPosteriorMm"] + to_scan(v)[:, 1] * S["pixelMm"])]
    inside = raster(g.shape, [(lift(v), f) for v, f in use.values()])
    near = nd.distance_transform_edt(~(inside ^ nd.binary_erosion(inside)), SP) < 2.5
    w = np.argwhere(near & (g > T - 40))
    p = to_body(w / CFG["upsample"] + GRID)
    away = np.full(len(p), 99.0)
    for v, f in use.values():
        i = np.nonzero(((p > v.min(0) - 3) & (p < v.max(0) + 3)).all(1))[0]
        if len(i):
            away[i] = np.minimum(away[i], distance(p[i], {"v": v, "f": f}))
    g[inside & ~near] = T - 300
    k = tuple(w.T)
    g[k] = np.minimum(g[k], T + (away - Q["clearMm"]) * 200)
    free = ~inside
    free[k] = away >= Q["clearMm"]
    return {"g": g.astype(np.float32), "free": free}


def separate(g, free):
    """Watershed on depth inside the cartilage, from tubes along the hand-set lines: two pieces that touch part where they are thinnest."""
    T, names = CFG["thresholdHu"], [*CFG["bones"], *CFG["others"]]
    grow = lambda x, r: segment.dist_in(~x) < r
    m = g > T
    m |= spine.slice_holes(m, Q["sliceHoleMm2"]) & free  # marrow inside a calcified ring
    m |= ~grow(~grow(m, Q["closeMm"]), Q["closeMm"]) & free & (g > T - Q["faintHu"])  # pits
    solid = m.copy()
    m = segment.dist_in(segment.dist_in(m) <= Q["openMm"]) <= Q["openMm"]  # drops the thin blurred skin around the bones
    m &= solid
    deep = segment.dist_in(m)
    marks, reach, bad = np.zeros(g.shape, np.uint8), np.zeros(g.shape, bool), []
    for i, n in enumerate(names, 1):
        P = CFG["bones"].get(n, {"line": CFG["others"].get(n)})
        lines = [np.array(q, float) for q in (P["line"], P.get("spur")) if q]
        at = [(a + t * (b - a) - GRID) * CFG["upsample"] for q in lines for a, b in zip(q, q[1:]) for t in np.linspace(0, 1, int(np.linalg.norm((b - a) * STEP) / 0.5) + 2)]
        miss = 0
        for c in at:
            miss += bool(ribs.put(marks, i, c, Q["lineMm"], solid))
        if n in CFG["bones"] and miss > 0.25 * len(at):
            bad.append(f"{n}: {miss} of {len(at)} line points are not in cartilage or run into another marker")
    if bad:
        raise SystemExit("\n".join(bad))
    level = ((deep.max() - np.maximum(deep, 0)) * 500).astype(np.uint16)
    img = lambda a: sitk.GetImageFromArray(a)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(img(level), img(marks), markWatershedLine=False, fullyConnected=False))
    lab[~solid] = 0
    out = np.zeros_like(lab)  # only the ten pieces; the marked neighbours are dropped here, after they have held their ground
    pad = np.ceil(Q["reachMm"] / SP).astype(int) + 4
    boxes = nd.find_objects(marks)
    for i, n in enumerate(CFG["bones"], 1):  # each in its own box, reachMm around its line
        box = tuple(slice(max(0, s.start - p), s.stop + p) for s, p in zip(boxes[i - 1], pad))
        l, seed = lab[box], marks[box] == i
        off = segment.dist_in(~seed)
        k = (l == i) & (off < Q["reachMm"])
        k = segment.dist_in(segment.dist_in(k) <= Q["openMm"]) <= Q["openMm"]
        k |= solid[box] & (off < Q["thinMm"])  # thin tips along the line are kept
        k &= l == i
        pc, _ = nd.label(k)
        own = pc[seed & k]
        out[box][pc == np.bincount(own[own > 0]).argmax()] = i
    return {"lab": out}


def surface(g, lab, i, origin, triangles):
    """Threshold surface of the field, neighbours stepped back, holes filled, smoothed and simplified."""
    T, log = CFG["thresholdHu"], []
    m = lab == i
    full = nd.binary_fill_holes(m)
    log.append(f"filled {(full & ~m).sum() * SP.prod() / 1000:.2f} ml of enclosed space")
    h = np.where(full, np.maximum(g, T + 5), np.minimum(g, T - 5))
    h[full & ~m] = T + 100
    other = nd.distance_transform_edt(~((lab > 0) & (lab != i)), SP) < Q["betweenMm"]
    log.append(f"stepped back {Q['betweenMm']} mm from the next cartilage: {(full & other).sum() * SP.prod() / 1000:.2f} ml")
    h[other] = T - 100
    h = nd.gaussian_filter(np.clip(h, T - 100, T + 100), Q["fieldSigmaMm"] / SP)
    h = np.pad(h, 1, constant_values=T - 100)
    im = vtk.vtkImageData()
    im.SetDimensions(*h.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(h.ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, T)
    fe.Update()
    v, t = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    x = to_body((v[:, ::-1] - 1 + origin) / CFG["upsample"] + GRID)
    raw = mesh.poly(x, t if mesh.volume_sign(x, t) > 0 else t[:, ::-1])
    sm = mesh.run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"],
                  FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    d = np.linalg.norm(mesh.arrays(raw)[0] - mesh.arrays(sm)[0], axis=1)
    log.append(f"smoothing moved points by {d.mean():.3f} mm on average, {d.max():.2f} mm at most; volume {mesh.volume(raw):.2f} -> {mesh.volume(sm):.2f} ml")
    n = sm.GetNumberOfCells()
    lite = mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkQuadricDecimation, sm, TargetReduction=1 - triangles / n, VolumePreservation=1))
    e = mesh.deviation(sm, lite)
    log.append(f"simplified {n} -> {lite.GetNumberOfCells()} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max")
    a = mesh.arrays(sm)
    v, f, k = tidy(*mesh.arrays(lite))
    if k:
        log.append(f"removed {k} dangling triangle(s) left by the simplification")
    return {"v": v, "f": f, "vFull": a[0], "fFull": a[1], "log": np.array(log), "simplifyMax": np.array(e.max())}


def labels():
    src = lambda *x: [inspect.getsource(q) for q in x]
    a, k = stage("rib-cartilage-crop", ribs.crop, [C, CFG["upsample"], S["huOffset"]])
    b, kf = stage("rib-cartilage-field", field, [Q[x] for x in ("smoothMm", "clearMm")] + [CFG["thresholdHu"], CFG["clearOf"], src(raster, distance, to_scan, to_body)], k, *[q["sha256"] for q in bones()[1]], args=(a["hu"],))
    c, kl = stage("rib-cartilage-separate", separate, [Q[x] for x in ("openMm", "closeMm", "faintHu", "sliceHoleMm2", "lineMm", "reachMm", "thinMm")] + [{n: [p["line"], p.get("spur")] for n, p in CFG["bones"].items()}, CFG["others"], src(ribs.put, segment.dist_in, spine.slice_holes)], kf, args=(b["g"], b["free"]))
    return a["hu"], b["g"], c["lab"], kl


def pieces():
    hu, g, lab, k = labels()
    ob = nd.find_objects(lab)
    def one(n):
        i = list(CFG["bones"]).index(n) + 1
        at = tuple(slice(max(0, s.start - 6), s.stop + 6) for s in ob[i - 1])
        t = CFG["bones"][n]["triangles"]
        return n, stage(f"rib-cartilage-mesh-{n}", surface, [Q[x] for x in ("betweenMm", "fieldSigmaMm")] + [CFG["smooth"], CFG["thresholdHu"], t, i, inspect.getsource(tidy)], k,
                        args=(g[at], lab[at], i, np.array([s.start for s in at]), t))
    with ThreadPoolExecutor(5) as ex:
        got = dict(ex.map(one, CFG["bones"]))
    return {n: x[0] for n, x in got.items()}, {n: x[1] for n, x in got.items()}


def gap(a, b):
    return spine.one_pair(((a["v"], a["f"]), (b["v"], b["f"])))


def report():
    M, keys = pieces()
    P = {n: {k: m[k] for k in ("v", "f", "vFull", "fFull")} for n, m in M.items()}
    F, _ = bones()
    fixed = {n: {"v": v, "f": f} for n, (v, f) in F.items()}
    names, all_ = list(P), {**P, **fixed}
    close = lambda a, b: bool((np.maximum(all_[a]["v"].min(0), all_[b]["v"].min(0)) - np.minimum(all_[a]["v"].max(0), all_[b]["v"].max(0)) < 10).all())
    todo = [(a, b) for i, a in enumerate(names) for b in [*names[i + 1:], *fixed] if close(a, b)]
    with ThreadPoolExecutor(5) as ex:
        near = {"/".join(p): q for p, q in zip(todo, ex.map(lambda p: gap(all_[p[0]], all_[p[1]]), todo))}
        each = dict(zip(names, ex.map(lambda n: {**qa.topology(P[n]["v"], P[n]["f"]), "selfIntersections": qa.crossings(P[n]["v"], P[n]["f"]), "simplifyMaxMm": round(float(M[n]["simplifyMax"]), 3)}, names)))
    r = {"bones": each, "pairs": {k: q for k, q in near.items() if q["closestMm"] < 10}, "pairsNote": f"every cartilage against each other, the frozen ribs and sternum and the frozen collar bone: {len(todo)} pairs have boxes within 10 mm and were tested"}
    r["ends"] = {n: {"rib": [f"rib{n[9:]}", near[f"{n}/rib{n[9:]}"]["closestMm"]], "front": [CFG["bones"][n]["meets"], near.get(f"{n}/{CFG['bones'][n]['meets']}", near.get(f"{CFG['bones'][n]['meets']}/{n}"))["closestMm"]]} for n in names}
    def face(n, o):  # the middle value over the part of the cartilage that faces it, not only the closest point
        d = distance(P[n]["vFull"], all_[o])
        return round(float(np.median(d[d < 2.5])), 2) if (d < 2.5).any() else None
    for n, e in r["ends"].items():
        e["rib"].append(face(n, e["rib"][0])), e["front"].append(face(n, e["front"][0]))
    r["endsNote"] = "[neighbour, closest point mm, middle value mm over the part within 2.5 mm of it]"
    held = [n for n in names if CFG["bones"][n]["meets"] in ("manubrium", "sternal-body") and max(r["ends"][n]["rib"][1], r["ends"][n]["front"][1]) <= CFG["touchMm"]]
    r["sternum"] = {"heldBy": held, "rule": f"a rib holds the sternum when its cartilage is within {CFG['touchMm']} mm of both", "floating": not {"manubrium", "sternal-body"} <= {CFG["bones"][n]["meets"] for n in held}}
    r["visibility"] = importlib.import_module("cartilage-check").scores(M, keys)
    r["side"] = {"allRightOfTheirSternalEnd": bool(all(P[n]["v"][:, 0].mean() < 0 for n in names)), "inOrderDownward": bool(all(P[a]["v"][:, 1].mean() > P[b]["v"][:, 1].mean() for a, b in zip(names, names[1:])))}
    r["size"] = {}  # thickness and size are never taught, so none is published
    bad = [n for n, q in each.items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    bad += [f"{n}: scored {q['call']}, but tierC says otherwise" for n, q in r["visibility"].items() if (q["call"] == "drawn") != (n in CFG["tierC"])]
    r["fails"] = bad + ["the sternum floats"] * r["sternum"]["floating"]
    log = ["in the frame of the frozen ribs and sternum (its originAt): she lay on her back, so this is not a standing chest", "no move of any kind: cut from the same scan as the ribs"]
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, _, M, _ = report()
    for k in ("bones", "pairs", "ends", "visibility"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["sternum"], r["side"], "triangles", sum(q["triangles"] for q in r["bones"].values()), "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
