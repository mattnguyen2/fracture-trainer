"""Ribs and sternum of the female donor: loading, separation, mesh checks and measurements. Never opens another model."""
import inspect, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import ConvexHull
import vtk
from vtk.util.numpy_support import vtk_to_numpy
import mesh, qa, segment, spine
from common import CACHE, CFG, sha_file, stage
from segment import C, S, SP
from thigh import tidy


def crop():
    """Upsampled HU (slice, row, col) on one grid of 0.9375 mm pixels. The slices above 1250 have smaller pixels, so each slice is placed by its own header."""
    n = CFG["upsample"]
    y, x = ((np.arange((C[k][1] - C[k][0] - 1) * n + 1) / n + C[k][0] + 0.5) * S["pixelMm"] - 240 for k in ("rows", "cols"))
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        fov, px = (struct.unpack(">f", b[o:o + 4])[0] for o in (2428, 2444))
        v = np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
        return nd.map_coordinates(v, np.meshgrid((y + fov / 2) / px - 0.5, (x + fov / 2) / px - 0.5, indexing="ij"), order=3, mode="nearest", output=np.float32)
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(C["slices"][0] - 1, C["slices"][1] + 2))))  # one slice more above, two more below
    co = nd.spline_filter1d(v, 3, axis=0, output=np.float32, mode="mirror")
    m = C["slices"][1] - C["slices"][0]
    out = np.zeros((m * n, *v.shape[1:]), np.float32)
    for k in range(n):  # cubic spline between slices; k = 0 keeps the slices as they are
        t = k / n
        w = [(1 - t) ** 3 / 6, (3 * t**3 - 6 * t**2 + 4) / 6, (-3 * t**3 + 3 * t**2 + 3 * t + 1) / 6, t**3 / 6]
        out[k::n] = sum(np.float32(w[j]) * co[j:j + m] for j in range(4))
    return {"hu": out}


def load():
    a, k = stage("ribs-sternum-crop", crop, [C, CFG["upsample"], S], sha_file(f"{CACHE}/raw/{S['pin']}"))
    L, kv = stage("ribs-sternum-valley", lambda h: {"L": segment.valley(h)}, [CFG["separation"]["valleySigmaMm"], inspect.getsource(segment.valley)], k, args=(a["hu"],))
    return a["hu"], L["L"], kv


def index(p):
    """Slice, row, col of the scan -> voxel."""
    return np.array([(q - C[k][0]) * CFG["upsample"] for q, k in zip(p, ("slices", "rows", "cols"))])


def put(marks, i, c, r, gate=None):
    """Writes label i in a ball. gate: only where this is true. Returns a complaint, or None."""
    w = np.ceil(r / SP).astype(int) + 1
    at = tuple(slice(max(int(q - k), 0), min(int(q + k) + 1, n)) for q, k, n in zip(c, w, marks.shape))
    b = segment.ball(marks[at].shape, c - [s.start for s in at], r)
    if gate is not None:
        b &= gate[at]
    clash = b.any() and ((marks[at][b] > 0) & (marks[at][b] != i)).any()
    marks[at][b] = i
    return "runs into another marker" if clash else None if b.any() else "no bone here"


def separate(hu, L, names):
    """Marked watershed, as for the spine: bone is free to cross, and only the dark sheet of a joint stands in the way. Markers are the cores of
    the shafts, lines along necks and through rib 1 and the sternum, and small balls in the bones beside them."""
    Q, T = CFG["separation"], CFG["shafts"]
    s = nd.gaussian_filter(hu, Q["smoothMm"] / SP)
    bone, marks, bad = s > Q["coreHu"], np.zeros(hu.shape, np.uint8), []
    lo = nd.gaussian_filter(np.clip(hu, -100, 900), T["smoothMm"] / SP)[::2, ::2, ::2]
    tube = lo > T["hu"]
    tube[:, T["behindRow"] - C["rows"][0]:, T["maxCol"] - C["cols"][0]:] = False
    pc, _ = nd.label(tube)
    boxes = nd.find_objects(pc)
    small = np.zeros(pc.shape, np.uint8)
    for n, p in T["at"].items():
        c = (index(p) / 2).astype(int)
        near = pc[tuple(slice(q - 3, q + 4) for q in c)]
        j = np.bincount(near[near > 0]).argmax()
        box = tuple(slice(max(o.start - 1, 0), o.stop + 1) for o in boxes[j - 1])
        m = np.zeros(pc.shape, bool)
        m[box] = nd.distance_transform_edt(pc[box] == j, SP * 2) > T["coreMm"]
        if n in T["keepOut"]:
            m[tuple(slice(max(a - C[k][0], 0), max(e - C[k][0], 0)) for (a, e), k in zip(T["keepOut"][n], ("slices", "rows", "cols")))] = False
        if (small[m] > 0).any():
            bad.append(f"{n}: its shaft already belongs to {names[small[m].max() - 1]}")
        small[m] = names.index(n) + 1
    marks[:] = np.repeat(np.repeat(np.repeat(small, 2, 0), 2, 1), 2, 2)[tuple(slice(0, n) for n in hu.shape)]
    for x in CFG["markerBoxes"]:
        a, b = (np.clip(index([x[k][j] for k in ("slices", "rows", "cols")]), 0, hu.shape).astype(int) for j in (0, 1))
        at = tuple(slice(*q) for q in zip(a, b))
        marks[at][bone[at]] = names.index(x["label"]) + 1
    for n, line in CFG["lines"].items():
        p = np.array([index(q) for q in line])
        for a, b in zip(p, p[1:]):
            for t in np.linspace(0, 1, int(np.linalg.norm((b - a) * SP) / 0.4) + 2):
                w = put(marks, names.index(n.split()[0]) + 1, a + t * (b - a), Q["lineMm"])
                if w:
                    bad.append(f"line {n} near {(a / 2 + [C[k][0] for k in ('slices', 'rows', 'cols')]).round(1)}: {w}")
    for n, balls in CFG["seeds"].items():
        for q in balls:
            w = put(marks, names.index(n) + 1, index(q[:3]), q[3], bone)
            if w:
                bad.append(f"{n} {q}: {w}")
    if bad:
        raise SystemExit("\n".join(sorted(set(bad))))
    level = Q["valleyWeight"] * np.clip(L, 0, 1000) + np.clip(Q["brightHu"] - s, 0, Q["brightHu"])
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(
        sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    # Air counts as soft tissue here, or the thin inner walls that lie on the lung are averaged away with it.
    lab[np.maximum(nd.gaussian_filter(np.maximum(hu, Q["airAsHu"]), Q["smoothMm"] / SP), nd.gaussian_filter(hu, Q["domainSmoothMm"] / SP)) < Q["domainHu"]] = 0
    return {"lab": lab.astype(np.uint8)}


def labels():
    hu, L, k = load()
    names = list(CFG["seeds"])
    p = [CFG[x] for x in ("separation", "shafts", "lines", "seeds", "markerBoxes")] + [inspect.getsource(x) for x in (index, put, segment.ball)]
    b, kb = stage("ribs-sternum-separate", separate, p, k, args=(hu, L, names))
    return hu, b["lab"], names, kb


def surface(h, l, i, origin, triangles, Q, coreMm):
    """The spine's surface, after the inside is made solid. Many walls here are fainter than the threshold, so marrow cannot be filled from the
    walls alone. The label's own outline is always closed: what lies deeper than coreMm inside it counts as bone. Seen walls are not moved.
    coreMm is one number per voxel layer: the front ends are too thin and too faint for the depth used elsewhere, and would be lost. There the
    marrow is also darker than the label's lower limit, so the label is a shell, and its holes are closed first, slice by slice."""
    m, thin = l == i, (coreMm < coreMm.max())[:, None, None]
    if thin.any() and Q["thinCloseMm"]:  # 0 for rib 10: noise in the liver touches it, and its front end is whole without this
        z =slice(max(int(thin.argmax()) - 8, 0), None)
        pc, _ = nd.label(m)  # only the piece with the most bright bone: noise in the liver must not be closed into one lump
        m = pc == np.bincount(pc[m & (h > 400)]).argmax()
        free, part =(thin & ((l == 0) | (l == i)))[z], m[z].copy()
        part |= spine.slice_holes(part, Q["sliceHoleMm2"]) & free
        part |= (segment.dist_in(segment.dist_in(~part) < Q["thinCloseMm"]) > Q["thinCloseMm"]) & free
        part |= spine.slice_holes(part, Q["sliceHoleMm2"]) & free
        m[z] = part
        l = np.where(m, i, l).astype(l.dtype)
    m = nd.binary_fill_holes(m)
    core = segment.dist_in(m) > coreMm[:, None, None]
    out = spine.surface(np.where(core, np.maximum(h, CFG["thresholdHu"] + 200), h), l, i, origin, triangles, Q)
    out["log"] = np.array([f"inside counted as solid more than {coreMm.max():.1f} mm (thinnest part {coreMm.min():.1f}) within the label's outline: {(core & (h < CFG['thresholdHu'])).sum() * SP.prod() / 1000:.2f} ml", *out["log"]])
    return out


def bones(only=None):
    """Every bone, or the ones named. Each is cut out of the scan and built on its own."""
    hu, lab, names, k = labels()
    ob = nd.find_objects(lab)
    src = [inspect.getsource(x) for x in (spine.surface, spine.slice_holes, spine.solid, spine.field, mesh.volume_sign, mesh.deviation, segment.dist_in, tidy)]
    def one(b):
        s, i = CFG["bones"][b], names.index(b) + 1
        pc, n = nd.label(lab[ob[i - 1]][::2, ::2, ::2] == i, np.ones((3, 3, 3)))  # the box holds the bone, not the noise specks far from it
        real = np.isin(pc, 1 + np.flatnonzero(np.bincount(pc.ravel())[1:] > 500))
        box = [slice(o.start + 2 * q.start, o.start + 2 * q.stop + 2) for o, q in zip(ob[i - 1], nd.find_objects(real.astype(int))[0])]
        at = tuple(slice(max(0, o.start - 8), o.stop + 8) for o in box)
        first = [a.start / CFG["upsample"] + C[j][0] for a, j in zip(at, ("slices", "rows", "cols"))]
        origin = [q * m for q, m in zip(first, (S["sliceMm"], S["pixelMm"], S["pixelMm"]))]
        Q = {**CFG["solid"], **s.get("solid", {})}
        Q["plugs"] = [((index(p[:3]) - [a.start for a in at]).tolist(), p[3]) for p in Q.get("plugs", [])]
        z = first[0] + np.arange(len(hu[at])) / CFG["upsample"]  # from thinFrom down the depth eases to thinCoreMm over 10 slices
        core = np.interp(z, [s.get("thinFrom", 9999), s.get("thinFrom", 9999) + 10], [CFG["coreMm"], CFG["thinCoreMm"]])
        q = [CFG[x] for x in ("thresholdHu", "fieldSigmaMm", "contactGapVoxels", "smooth")] + [Q, s["triangles"], b, core.tolist(), src]
        return b, stage(f"ribs-sternum-mesh-{b}", surface, q, k, args=(hu[at], lab[at], i, origin, s["triangles"], Q, core))
    with ThreadPoolExecutor(5) as ex:
        got = dict(ex.map(one, only or CFG["bones"]))
    return {b: x[0] for b, x in got.items()}, {b: x[1] for b, x in got.items()}


def left_out(M):
    """Percent of each bone's label, more than 0.9 mm inside it, that the finished mesh does not hold: overall, and in the worst 5 mm of height.
    A closed mesh that fits its own walls can still have lost a whole end, and only this shows it."""
    _, lab, names, _ = labels()
    ob = nd.find_objects(lab)
    def one(b):
        i, m = names.index(b) + 1, M[b]
        at = tuple(slice(max(0, q.start - 2), q.stop + 2) for q in ob[i - 1])
        deep = segment.dist_in(nd.binary_fill_holes(lab[at] == i)) > 0.9
        pc, _ = nd.label(deep)
        p = np.argwhere((np.bincount(pc.ravel()) > 300)[pc] & deep)  # pieces under about 0.03 ml are scan noise in the muscle and liver
        p = p[::max(1, len(p) // 30000)] + [a.start for a in at]
        w = p / CFG["upsample"] + [C[j][0] for j in ("slices", "rows", "cols")]
        x = np.c_[S["originLeftMm"] + w[:, 2] * S["pixelMm"], -w[:, 0] * S["sliceMm"], -(S["originPosteriorMm"] + w[:, 1] * S["pixelMm"])]
        e = vtk.vtkSelectEnclosedPoints()
        e.SetInputData(mesh.poly(x, np.array([[0, 1, 2]])))
        e.SetSurfaceData(mesh.poly(m["v"], m["f"]))
        e.SetTolerance(1e-6)
        e.Update()
        out = vtk_to_numpy(e.GetOutput().GetPointData().GetArray("SelectedPoints")) == 0
        k = ((w[:, 0] - w[:, 0].min()) / 5).astype(int)
        n = np.bincount(k)
        part = np.bincount(k, out) / np.maximum(n, 1) * (n > 20)
        return b, {"percent": round(100 * float(out.mean()), 1), "worst5mmPercent": round(100 * float(part.max())), "atSlice": round(float(w[:, 0].min() + 5 * part.argmax() + 2.5)),
                   "watchedSlices": [round(float(w[:, 0].min())), round(float(w[:, 0].max()))], "meshSlices": [round(float(-m["v"][:, 1].max())), round(float(-m["v"][:, 1].min()))]}
    with ThreadPoolExecutor(5) as ex:
        return dict(ex.map(one, M))


def pose():
    """The cage keeps the shape and tilt it had on the scan table: one shift for all bones, no turn."""
    M, keys = bones()
    s, r, c = CFG["originAt"]
    o = np.array([S["originLeftMm"] + c * S["pixelMm"], -s * S["sliceMm"], -(S["originPosteriorMm"] + r * S["pixelMm"])])
    P = {b: {"v": m["v"] - o, "vFull": m["vFull"] - o, "f": m["f"], "fFull": m["fFull"]} for b, m in M.items()}
    log = [f"all {len(P)} bones moved as one block, by a shift only: slice {s}, row {r}, col {c} (the top of the manubrium, in the midline) is the origin",
           "x is the donor's left, y is up along the scan table, z is front. She lay on her back, so this is not a standing chest"]
    return P, {}, log, M, keys


def arc(v, f):
    """Length of a rib's centre line: middles of the rings of points equally far along the bone, from one end to the other."""
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    g = coo_matrix((np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr()
    d = dijkstra(g, directed=False, indices=0)
    d = dijkstra(g, directed=False, indices=int(d.argmax()))
    n = int(d.max() / 6)
    k = np.minimum((d / d.max() * n).astype(int), n - 1)
    line = np.vstack([v[d.argmin()], [v[k == i].mean(0) for i in range(1, n - 1)], v[d.argmax()]])
    return float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())


def measure(P):
    m = {}
    for b, p in P.items():
        if b.startswith("rib"):
            m[f"{b} length along the curve"] = arc(p["v"], p["f"])
            h = p["v"][ConvexHull(p["v"]).vertices]
            m[f"{b} longest straight line"] = max(np.linalg.norm(h - q, axis=1).max() for q in h)
    a, b = P["manubrium"]["vFull"], P["sternal-body"]["vFull"]
    m["manubrium height / width / depth"] = [np.ptp(a[:, i]) for i in (1, 0, 2)]
    m["sternal body with fused xiphoid, height / width / depth"] = [np.ptp(b[:, i]) for i in (1, 0, 2)]
    m["whole sternum height along the table"] = a[:, 1].max() - b[:, 1].min()
    return m


def side(P):
    """+x is the donor's left, +z front, +y up, all from the scan header. Right ribs lie at -x, with the head at the back near the midline."""
    ribs = [P[f"rib{i}"]["v"] for i in range(1, 13)]
    back = [v[v[:, 2] < v[:, 2].min() + 0.35 * np.ptp(v[:, 2])] for v in ribs]
    head = [b[b[:, 0].argmax()] for b in back]
    far = [np.linalg.norm(v - h, axis=1) for v, h in zip(ribs, head)]  # the front end is the end away from the head. On ribs 11 and 12 the head itself reaches further forward
    front = [v[d > d.max() - 4].mean(0) for v, d in zip(ribs, far)]
    a, b = P["manubrium"]["v"], P["sternal-body"]["v"]
    return {"allRibsRightOfMidline": bool(max(v[:, 0].mean() for v in ribs) < -30), "headsNearMidline": bool(all(-35 < h[0] < -5 for h in head)),
            "headsInOrder": bool(all(p[1] > q[1] for p, q in zip(head, head[1:]))), "frontEndsLowerThanHeads": bool(all(q[1] < p[1] for p, q in zip(head, front))),
            "frontEndsInFrontOfHeads": bool(all(q[2] > p[2] + 5 for p, q in zip(head[:10], front))), "frontEndsFurtherOutThanHeads": bool(all(q[0] < p[0] - 5 for p, q in zip(head, front))), "sternumInMidline": bool(abs(a[:, 0].mean()) < 10 and abs(b[:, 0].mean()) < 12),
            "manubriumAboveBody": bool(a[:, 1].mean() > b[:, 1].max()), "sternumInFrontOfRibHeads": bool(min(a[:, 2].min(), b[:, 2].min()) > max(h[2] for h in head))}


def report():
    P, _, log, M, keys = pose()
    B, names = {b: (p["v"], p["f"]) for b, p in P.items()}, list(P)
    close = lambda a, b: bool((np.maximum(B[a][0].min(0), B[b][0].min(0)) - np.minimum(B[a][0].max(0), B[b][0].max(0)) < 10).all())
    every = [(a, b) for i, a in enumerate(names) for b in names[i + 1:]]
    pairs = [p for p in every if close(*p)]
    def bone(b):
        s = CFG["bones"][b]
        return b, {**qa.topology(*B[b]), "selfIntersections": qa.crossings(*B[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3), "eulerExpected": s.get("euler", 2), "why": s.get("eulerWhy", "solid, no hole")}
    with ThreadPoolExecutor(5) as ex:
        near = ex.map(spine.one_pair, [(B[a], B[b]) for a, b in pairs])
        each = dict(ex.map(bone, names))
        near = {"/".join(p): q for p, q in zip(pairs, near)}
    r = {"bones": each, "pairs": {k: q for k, q in near.items() if q["closestMm"] < 10}, "pairsNote": f"{len(every)} pairs: {len(pairs)} have boxes within 10 mm and were tested, "
         "the others are further apart. " + CFG["neighbourNote"]}
    r["labelLeftOut"] = left_out(M)
    r["side"] = side(P)
    r["size"] = {k: {"mm": [round(float(y), 1) for y in x] if isinstance(x, list) else round(float(x), 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in measure(P).items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in each.items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1]
    bad += [f"{b}: {q['eulerExpected']} expected for Euler, got {q['euler']}" for b, q in each.items() if q["euler"] != q["eulerExpected"]]
    bad += [f"{b}: half or more of 5 mm of its label is missing at slice {q['atSlice']}" for b, q in r["labelLeftOut"].items() if q["worst5mmPercent"] >= 50]
    r["fails"] = bad +[k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    return r, P, log, M, keys


if __name__ == "__main__":
    if sys.argv[1:2] == ["build"]:  # ribs.py build rib1 rib2: only these meshes, so several runs can share the work
        for b, m in bones(sys.argv[2:])[0].items():
            print(b, qa.topology(m["v"], m["f"]), *m["log"], sep="\n   ")
        sys.exit()
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    if "log" in sys.argv:
        for b in M:
            print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "labelLeftOut", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["side"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
