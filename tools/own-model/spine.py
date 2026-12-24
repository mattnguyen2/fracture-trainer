"""Spine: 24 vertebrae of the male donor. Loading, separation, mesh checks and measurements. Never opens another model."""
import inspect, os, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk, vtk
from vtk.util.numpy_support import numpy_to_vtk
import mesh, qa, segment
from common import CACHE, CFG, sha_file, stage
from pose import signed
from segment import S, SP, dist_in
from thigh import tidy

AX = ("slices", "rows", "cols")


def read(i):
    """One slice: HU, pixel size, and the left and back position of its first pixel's outer corner, all from its own header."""
    b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/{S['folder']}/{S['fileName'].format(i)}"], capture_output=True, check=True).stdout
    f = lambda o: struct.unpack(">f", b[o:o + 4])[0]
    return np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"], f(2444), -f(2548), -f(2552), f(2556)


def crop(sec):
    """HU of one section on the common grid. A slice listed as missing is a second copy of the one before it: it is replaced by a cubic
    interpolation between its neighbours. Any other repeat or jump of the table stops the build."""
    n, (a, b) = CFG["upsample"], sec["slices"]
    x = S["originLeftMm"] + np.arange(sec["cols"][0] * n, sec["cols"][1] * n) / n
    y = S["originPosteriorMm"] + np.arange(sec["rows"][0] * n, sec["rows"][1] * n) / n
    def one(i):
        hu, px, left, back, table = read(i)
        hu = np.roll(hu, S["shiftedSlices"].get(str(i), 0), axis=1)  # a picture stored whole pixels to one side
        g = np.meshgrid((y - back) / px - 0.5, (x - left) / px - 0.5, indexing="ij")
        return nd.map_coordinates(hu, g, order=3, output=np.float32), table, sha_file(f"{CACHE}/raw/{S['folder']}/{S['fileName'].format(i)}")
    ids = list(range(a - 2, b + 2))
    with ThreadPoolExecutor(6) as ex:
        got = list(ex.map(one, ids))
    v = np.stack([q[0] for q in got])
    for k, i in enumerate(ids[1:], 1):
        same = got[k][2] == got[k - 1][2] or np.array_equal(v[k], v[k - 1])
        step = round(got[k - 1][1] - got[k][1], 2)
        if (i in S["missingSlices"]) != same or (step != 1 and i not in S["missingSlices"] and i - 1 not in S["missingSlices"]):
            raise SystemExit(f"slice {i}: repeat {same}, table step {step} mm")
    for i in S["missingSlices"]:
        if a <= i < b:
            k = i - ids[0]
            v[k] = (9 * (v[k - 1] + v[k + 1]) - v[k - 2] - v[k + 2]) / 16
    co = nd.spline_filter1d(v, 3, axis=0, output=np.float32, mode="mirror")
    out = np.zeros((((b - a) * n), *v.shape[1:]), np.float32)
    for k in range(n):  # cubic spline between slices; k = 0 keeps the slices as they are
        t = k / n
        w = [(1 - t) ** 3 / 6, (3 * t**3 - 6 * t**2 + 4) / 6, (-3 * t**3 + 3 * t**2 + 3 * t + 1) / 6, t**3 / 6]
        out[k::n] = sum(w[j] * co[1 + j:1 + j + b - a] for j in range(4))
    return {"hu": out}


def load(name):
    sec = CFG["sections"][name]
    a, k = stage(f"spine-crop-{name}", crop, [sec, CFG["upsample"], S, inspect.getsource(read)], sha_file(f"{CACHE}/raw/{S['pin']}"), args=(sec,))
    L, kv = stage(f"spine-valley-{name}", lambda h: {"L": segment.valley(h)}, [CFG["separation"]["valleySigmaMm"], inspect.getsource(segment.valley)], k, args=(a["hu"],))
    return a["hu"], L["L"], kv


def index(p, sec):
    """Slice, row, col on the 1 mm grid -> voxel of this section."""
    return np.array([(p[i] - sec[a][0]) * CFG["upsample"] for i, a in enumerate(AX)])


def separate(hu, L, sec, names):
    """Marked watershed. Bone brighter than brightHu costs nothing to cross, and only the dark sheet of a joint or a disc stands in the way, so
    bones part there. Marker balls are cut to bone. Marker boxes mark bones that are not built (skull, ribs)."""
    Q = CFG["separation"]
    s = nd.gaussian_filter(hu, Q["smoothMm"] / SP)
    marks, bad = np.zeros(hu.shape, np.uint8), []
    for x in CFG["markerBoxes"]:
        lo, hi = (np.clip(index([x[a][k] for a in AX], sec), 0, hu.shape).astype(int) for k in (0, 1))
        if (hi > lo).all():
            at = tuple(slice(a, b) for a, b in zip(lo, hi))
            marks[at][s[at] > Q["coreHu"]] = names.index(x["label"]) + 1
    for i, n in enumerate(names, 1):
        for p in CFG["seeds"][n]:  # slice, row, col, reach in mm
            c = index(p[:3], sec)
            if ((c < 0) | (c >= hu.shape)).any():
                continue
            w = np.ceil(p[3] / SP).astype(int) + 1
            lo, hi = np.maximum(c - w, 0).astype(int), np.minimum(c + w + 1, hu.shape).astype(int)
            at = tuple(slice(a, b) for a, b in zip(lo, hi))
            b = segment.ball(marks[at].shape, c - lo, p[3]) & (s[at] > Q["coreHu"])
            if not b.any() or ((marks[at][b] > 0) & (marks[at][b] != i)).any():
                bad.append(f"{n} {p}: {'runs into another marker' if b.any() else 'no bone here'}")
            marks[at][b] = i
    if bad:
        raise SystemExit("\n".join(bad))
    level = Q["valleyWeight"] * np.clip(L, 0, 1000) + np.clip(Q["brightHu"] - s, 0, Q["brightHu"])
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(
        sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[np.maximum(s, nd.gaussian_filter(hu, Q["domainSmoothMm"] / SP)) < Q["domainHu"]] = 0  # on smoothed HU, so noise makes no pinholes
    return {"lab": lab.astype(np.uint8)}


def labels(name):
    hu, L, k = load(name)
    names = list(CFG["seeds"])
    sec = CFG["sections"][name]
    p = [CFG["separation"], CFG["seeds"], CFG["markerBoxes"], inspect.getsource(index), inspect.getsource(segment.ball)]
    b, kb = stage(f"spine-separate-{name}", separate, p, k, args=(hu, L, sec, names))
    return hu, b["lab"], names, kb


def slice_holes(m, area):
    """Holes smaller than area (mm2) in single slices of a mask, in each of the three directions."""
    out = np.zeros_like(m)
    for ax in range(3):
        flat = nd.generate_binary_structure(3, 1)
        flat[tuple(slice(None) if j != ax else [0, 2] for j in range(3))] = False
        hole = np.stack([nd.binary_fill_holes(s) & ~s for s in np.moveaxis(m, ax, 0)])
        pc, n = nd.label(np.moveaxis(hole, 0, ax), structure=flat)
        small = np.bincount(pc.ravel()) * SP[0] * SP[1] < area
        small[0] = False
        out |= small[pc]
    return out


def solid(h, l, i, Q):
    """Filled bone from a cut-out of the scan. Returns (mask, other bones, lightly smoothed HU, repair log). mesh.solid is not used: it trims
    everything thinner than about 3.5 mm at this voxel size, which would remove the cervical transverse processes."""
    T, log = CFG["thresholdHu"], []
    g = nd.gaussian_filter(h, np.array(Q["denoiseMm"]) / SP)  # streaks run sideways, so most of the averaging is across them
    big = nd.generate_binary_structure(3, 1)
    other = nd.binary_opening((l > 0) & (l != i) & (g > T), big)
    ball = lambda m, r: dist_in(~m) < r
    def largest(m):
        pc, n = nd.label(m)
        size = np.bincount(pc.ravel())
        size[0] = 0
        return pc == size.argmax(), n - 1, (size.sum() - size.max()) * SP.prod() / 1000
    m, n, lost = largest((l == i) & (g > T))
    log.append(f"dropped {n} loose pieces, {lost:.2f} ml in all")
    closed = ((dist_in(ball(m, Q["closeMm"])) > Q["closeMm"]) | m) & ~other
    full = nd.binary_fill_holes(closed)
    if Q["sliceHoleMm2"]:  # marrow ringed by wall in one plane, but open somewhere else. Set below the size of any true canal in these bones
        full = nd.binary_fill_holes(full | slice_holes(full, Q["sliceHoleMm2"]) & ~other)
    for c, r in Q.get("plugs", []):  # marrow open to the outside through a wall too thin to see: a stronger closing, only inside this ball
        near = segment.ball(h.shape, c, r)
        full |= (dist_in(ball(full, 3.0)) > 3.0) & near & ~other
        full = nd.binary_fill_holes(full)
    log.append(f"closing {Q['closeMm']} mm and filling marrow added {(full & ~m).sum() * SP.prod() / 1000:.2f} ml")
    # Marrow behind a wall too thin to reach the threshold: found on a smoother, lower copy and set in, so it never moves a wall that is seen.
    low = largest((l == i) & (nd.gaussian_filter(h, Q["marrowSmoothMm"] / SP) > Q["marrowHu"]) | full)[0]
    low = nd.binary_fill_holes(low & ~other)
    inner = dist_in(low) > Q["marrowInsetMm"]
    log.append(f"thin wall: {(inner & ~full).sum() * SP.prod() / 1000:.2f} ml filled from the {Q['marrowHu']} HU copy, set in {Q['marrowInsetMm']} mm")
    full |= inner
    full = nd.binary_fill_holes(((dist_in(ball(full, Q["closeMm"])) > Q["closeMm"]) | full) & ~other)
    if not Q["spikeMm"]:
        return largest(full)[0], other, g, log
    op = largest(ball(dist_in(full) > Q["spikeMm"], Q["spikeMm"] + 0.3) & full)[0]  # opening: takes off streak spikes
    log.append(f"spikes thinner than about {2 * Q['spikeMm']:.1f} mm removed: {(full & ~op).sum() * SP.prod() / 1000:.2f} ml")
    return op, other, g, log


def field(h, l, i, Q):
    """The CT with the inside filled and the neighbours kept clear, padded by one voxel. Its surface at the threshold is the bone."""
    T = CFG["thresholdHu"]
    m, other, g, log = solid(h, l, i, Q)
    near = nd.binary_dilation(other, iterations=CFG["contactGapVoxels"])
    log.append(f"clearance beside neighbours: {(m & near).sum() * SP.prod() / 1000:.2f} ml taken off")
    f = np.where(m, np.maximum(g, T + 150), np.minimum(g, T - 5))
    f[~nd.binary_dilation(m, iterations=2)] = T - 300
    f[near] = T - 300
    f = np.clip(f, T - 400, T + 400)
    return np.pad(nd.gaussian_filter(f, CFG["fieldSigmaMm"] / SP), 1, constant_values=T - 400), log


def surface(h, l, i, origin, triangles, Q):
    """Threshold surface of the field. origin: slice, row, col in mm of the first voxel."""
    T = CFG["thresholdHu"]
    f, log = field(h, l, i, Q)
    im = vtk.vtkImageData()
    im.SetDimensions(*f.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(f.ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, T)
    fe.Update()
    v, t = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    sl, ro, co = ((v[:, 2 - k] - 1) * SP[k] + origin[k] for k in range(3))
    xyz = np.c_[S["originLeftMm"] + co, -sl, -(S["originPosteriorMm"] + ro)]
    raw = mesh.poly(xyz, t if mesh.volume_sign(xyz, t) > 0 else t[:, ::-1])
    sm = mesh.run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"],
                  FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    a, b = mesh.arrays(raw)[0], mesh.arrays(sm)[0]
    d = np.linalg.norm(a - b, axis=1)
    log.append(f"smoothing moved points by {d.mean():.3f} mm on average, {d.max():.2f} mm at most; volume {mesh.volume(raw):.2f} -> {mesh.volume(sm):.2f} ml")
    nt = sm.GetNumberOfCells()
    lite = mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkQuadricDecimation, sm, TargetReduction=1 - triangles / nt, VolumePreservation=1))
    e = mesh.deviation(mesh.poly(b[::7], np.array([[0, 1, 2]])), lite)  # one point in seven is plenty: about 20,000 per bone
    log.append(f"simplified {nt} -> {lite.GetNumberOfCells()} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max")
    a, b = mesh.arrays(sm), mesh.arrays(lite)
    v, f, n = tidy(*b)
    if n:
        log.append(f"removed {n} dangling triangle(s) left by the simplification")
    return {"v": v, "f": f, "vFull": a[0], "fFull": a[1], "log": np.array(log), "simplifyMax": np.array(e.max())}


def settings(b, origin):
    """The section's settings with this bone's own on top. Plugs (slice, row, col, reach) become voxels of its cut-out."""
    s = CFG["bones"][b]
    Q = {**CFG["solid"][s["section"]], **s.get("solid", {})}
    return Q | {"plugs": [(((np.array(p[:3]) - origin) / SP).tolist(), p[3]) for p in Q.get("plugs", [])]}


def build(name):
    """All bones of one section."""
    hu, lab, names, k = labels(name)
    ob = nd.find_objects(lab)
    src = [inspect.getsource(x) for x in (slice_holes, solid, field, mesh.volume_sign, mesh.deviation, dist_in, tidy)]
    out = {}
    for b, s in CFG["bones"].items():
        if s["section"] != name:
            continue
        i = names.index(b) + 1
        at = tuple(slice(max(0, o.start - 8), o.stop + 8) for o in ob[i - 1])
        origin = [at[j].start * SP[j] + CFG["sections"][name][a][0] for j, a in enumerate(AX)]
        Q = settings(b, origin)
        p = [CFG[x] for x in ("thresholdHu", "fieldSigmaMm", "contactGapVoxels", "smooth")] + [Q, s["triangles"], b, src]
        out[b] = stage(f"spine-mesh-{b}", surface, p, k, args=(hu[at], lab[at], i, origin, s["triangles"], Q))
    return out


def bones():
    """The three sections do not depend on each other, so they are built side by side."""
    with ThreadPoolExecutor(3) as ex:
        got = {b: x for part in ex.map(build, CFG["sections"]) for b, x in part.items()}
    return {b: got[b][0] for b in CFG["bones"]}, {b: got[b][1] for b in CFG["bones"]}


def pose():
    """The whole column keeps the shape it had on the scan table: one shift for all bones, no turn and no bending. No frozen neighbour is used,
    because the bones frozen so far come from the other donor."""
    M, keys = bones()
    s, r, c = CFG["originAt"]
    o = np.array([S["originLeftMm"] + c, -s, -(S["originPosteriorMm"] + r)])
    P = {b: {"v": m["v"] - o, "vFull": m["vFull"] - o, "f": m["f"], "fFull": m["fFull"]} for b, m in M.items()}
    log = [f"all 24 vertebrae moved as one block, by a shift only: slice {s}, row {r}, col {c} (the middle of the L5 body) is the origin",
           "x is the donor's left, y is up along the scan table, z is front. The donor lay on his back, so the curves are not those of a standing spine"]
    return P, {}, log, M, keys


def measure(P):
    v = {b: p["vFull"] for b, p in P.items()}
    m = {"column length along the table, top of C2 to bottom of L5": v["c2"][:, 1].max() - v["l5"][:, 1].min()}
    for b, q in v.items():
        m[f"{b.upper()} width / depth / height"] = [np.ptp(q[:, i]) for i in (0, 2, 1)]
    return m


def side(P):
    """+x is the donor's left, +z front, +y up. Left and right come from the scan header; the check with the organs is in the README."""
    v, names = {b: p["v"] for b, p in P.items()}, list(P)
    mid = [v[b].mean(0) for b in names]
    tip = lambda q: q[q[:, 2] < q[:, 2].min() + 3].mean(0)  # the back end of the bone
    off = lambda q: abs((q[:, 0].max() + q[:, 0].min()) / 2 - tip(q)[0])
    dens = v["c2"][v["c2"][:, 1].argmax()]
    return {"inOrderFromTopToBottom": bool(all(a[1] > b[1] for a, b in zip(mid, mid[1:]))), "densReachesIntoAtlas": bool(dens[1] > mid[0][1]),
            "densBehindFrontOfAtlas": bool(dens[2] < v["c1"][:, 2].max()), "spinousProcessNearMidline": bool(max(off(v[b]) for b in names[1:]) < 8),
            "bodyInFrontOfSpinousProcess": bool(all(np.median(q[:, 2]) - tip(q)[2] > 15 for q in v.values()))}


def one_pair(a):
    (va, fa), (vb, fb) = a
    near = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
    d = np.r_[signed(near(va, vb), vb, fb), signed(near(vb, va), va, fa), 99.0]
    return {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(va, fa, vb, fb)}


def report():
    P, _, log, M, keys = pose()
    B, names = {b: (p["v"], p["f"]) for b, p in P.items()}, list(P)
    close = lambda a, b: bool((np.maximum(B[a][0].min(0), B[b][0].min(0)) - np.minimum(B[a][0].max(0), B[b][0].max(0)) < 10).all())
    every = [(a, b) for i, a in enumerate(names) for b in names[i + 1:]]
    pairs = [p for p in every if close(*p)]  # boxes more than 10 mm apart cannot touch
    def bone(b):
        s = CFG["bones"][b]
        return b, {**qa.topology(*B[b]), "selfIntersections": qa.crossings(*B[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3),
                   "eulerExpected": s.get("euler", 0), "why": s.get("eulerWhy", "a ring: one canal")}
    with ThreadPoolExecutor(5) as ex:
        near = ex.map(one_pair, [(B[a], B[b]) for a, b in pairs])
        each = dict(ex.map(bone, names))
        near = {"/".join(p): q for p, q in zip(pairs, near)}
    r = {"bones": each, "pairs": {k: q for k, q in near.items() if q["closestMm"] < 10}, "pairsNote": f"{len(every)} pairs: {len(pairs)} have "
         "boxes within 10 mm and were tested, the others are further apart. The skull, ribs, sacrum and hip bones were not built, so nothing is tested against them"}
    r["side"] = side(P)
    r["size"] = {k: {"mm": [round(float(y), 1) for y in x] if isinstance(x, list) else round(float(x), 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in measure(P).items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in each.items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1]
    bad += [f"{b}: {q['eulerExpected']} expected for Euler, got {q['euler']}" for b, q in each.items() if q["euler"] != q["eulerExpected"]]
    r["fails"] = bad + [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    if "log" in sys.argv:
        for b in M:
            print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["side"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
