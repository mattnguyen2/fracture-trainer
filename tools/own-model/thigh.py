"""Thigh and knee: the whole right femur, plus the upper end of the tibia cut from our own frozen leg. Joins the two scan series, then
separation, pose, mesh checks and measurements. The femur takes the frozen tibia's rigid move, so the knee stays as scanned.
Never opens another model."""
import inspect, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, vtk
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull
import leg, mesh, qa, segment
from common import CACHE, CFG, sha_file, stage
from forefoot import read_frozen
from pose import signed
from segment import C, S


def joined():
    """Upsampled HU (slice, row, col) on the leg's own grid. The slices come in two pixel sizes and two scan series: each is resampled in its
    plane by its own header, and the upper series is moved back onto the lower one."""
    M, n = CFG["seam"], CFG["upsample"]
    row, col = (np.arange((C[k][1] - C[k][0] - 1) * n + 1) / n + C[k][0] for k in ("rows", "cols"))
    x, y = np.meshgrid((col + 0.5) * S["pixelMm"] - 185, (row + 0.5) * S["pixelMm"] - 185)
    (lx, ly), (ux, uy), a = M["femurBelowMm"], M["femurAboveMm"], M["rollRad"]
    X = ux + np.cos(a) * (x - lx) + np.sin(a) * (y - ly)
    Y = uy - np.sin(a) * (x - lx) + np.cos(a) * (y - ly)
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        head = lambda o: float(np.frombuffer(b[o:o + 4], ">f4")[0])
        fov, px = head(2428), head(2444)
        v = np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
        p, q = (X, Y) if i < M["firstSliceBelow"] else (x, y)
        return nd.map_coordinates(v, [(q + fov / 2) / px - 0.5, (p + fov / 2) / px - 0.5], order=3, mode="nearest", output=np.float32)
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(*C["slices"]))))
    co = nd.spline_filter1d(v, 3, axis=0, output=np.float32, mode="mirror")
    out = np.empty(((len(v) - 1) * n + 1,) + v.shape[1:], np.float32)
    for k in range(len(out)):
        i, t = divmod(k, n)
        t = t / n
        w = ((1 - t) ** 3 / 6, (3 * t**3 - 6 * t**2 + 4) / 6, (-3 * t**3 + 3 * t**2 + 3 * t + 1) / 6, t**3 / 6)
        at = [abs(j) if j < len(v) else 2 * (len(v) - 1) - j for j in range(i - 1, i + 3)]
        out[k] = sum(np.float32(q) * co[j] for q, j in zip(w, at))
    return {"hu": out}


def load():
    a, k = stage("thigh-joined", joined, [C, CFG["upsample"], S, {q: CFG["seam"][q] for q in ("firstSliceBelow", "femurBelowMm", "femurAboveMm", "rollRad")}], sha_file(f"{CACHE}/raw/{S['pin']}"))
    return a["hu"], k


def labels():
    hu, k = load()
    src = [inspect.getsource(f) for f in (segment.valley, segment.dist_in, segment.cut_shell, segment.cut_patch)]
    b, kb = stage("thigh-separate", segment.separate, [CFG[x] for x in ("separation", "seeds", "seedSearchMm", "seedBallMm", "cuts")] + src, k, args=(hu,))
    return hu, b["lab"], list(b["names"]), kb


def frozen_leg():
    """The frozen tibia and fibula, the tibia's full-detail surface in scan position, and the rigid move between the two."""
    F, man = read_frozen(CFG["follow"]["region"])
    k = next(b["stageKey"] for b in man["bones"] if b["id"] == "tibia")
    p = os.path.join(CACHE, "work", f"mesh-tibia-{k}.npz")
    if not os.path.exists(p):
        sys.exit("the leg's cached tibia is missing: run leg.py for the leg first")
    a, c = dict(np.load(p)), F["tibia"][0]
    U, _, V = np.linalg.svd((a["v"] - a["v"].mean(0)).T @ (c - c.mean(0)))
    R = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ V))]) @ V).T
    t = c.mean(0) - R @ a["v"].mean(0)
    assert np.abs(a["v"] @ R.T + t - c).max() < 0.001, "the cached tibia is not the frozen one"
    return F, a, R, t, man, k


def upper_end(v, f, keepMm, triangles):
    """Our own full-detail tibia, cut flat keepMm below its top and closed. v is in the frozen pose, where y is up."""
    cut = v[:, 1].max() - keepMm
    pl, pc = vtk.vtkPlane(), vtk.vtkPlaneCollection()
    pl.SetOrigin(0, cut, 0)
    pl.SetNormal(0, 1, 0)
    pc.AddItem(pl)
    c = vtk.vtkClipClosedSurface()
    c.SetInputData(mesh.poly(v, f))
    c.SetClippingPlanes(pc)
    c.SetGenerateFaces(1)
    tri = vtk.vtkTriangleFilter()
    tri.SetInputConnection(c.GetOutputPort())
    tri.PassLinesOff()
    tri.PassVertsOff()
    tri.Update()
    big = mesh.run(vtk.vtkCleanPolyData, tri.GetOutput())
    n = big.GetNumberOfCells()
    lite = mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkQuadricDecimation, big, TargetReduction=1 - triangles / n, VolumePreservation=1))
    e = mesh.deviation(big, lite)
    a, b = mesh.arrays(big), mesh.arrays(lite)
    log = [f"cut from our own frozen tibia {keepMm} mm below its highest point and closed with a flat cap; the bone surface is not changed",
           f"simplified {n} -> {lite.GetNumberOfCells()} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max"]
    return {"v": b[0], "f": b[1], "vFull": a[0], "fFull": a[1], "log": np.array(log), "simplifyMax": np.array(e.max())}


def tidy(v, f):
    """Simplifying can leave a triangle hanging on by one edge. Dropping it closes the surface without moving anything."""
    e = np.sort(np.stack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]], 1), 2)
    _, i, n = np.unique(e.reshape(-1, 2), axis=0, return_inverse=True, return_counts=True)
    loose = (n[i.ravel()].reshape(-1, 3) == 1).sum(1) >= 2
    used, g = np.unique(f[~loose], return_inverse=True)
    return v[used], g.reshape(-1, 3), int(loose.sum())


def pose():
    """Returns the two bones, the frozen fibula beside them, and the frozen leg for the checks."""
    hu, lab, names, k = labels()
    F, tib, R, t, man, kt = frozen_leg()
    spec, gap = CFG["bones"]["femur"], CFG["contactGapVoxels"]
    src = [inspect.getsource(f) for f in (mesh.surface, mesh.solid, mesh.volume_sign, mesh.deviation)]
    p = [CFG[x] for x in ("thresholdHu", "closeMm", "fillInsetMm", "fieldSigmaMm", "smooth", "fillHu", "marrow")] + [spec, gap] + src
    fem, kf = stage("mesh-femur", leg.filled, p, k, args=(hu, lab, names.index("femur") + 1, spec, gap))
    fem["v"], fem["f"], n = tidy(fem["v"], fem["f"])
    note = str(fem["log"][0]).split(" (")[0] + f" ({CFG['marrow']['thinWall']['insetMm']} mm in the thin-wall box at the head-neck junction)"
    fem["log"] = np.array([note, *fem["log"][1:]] + ([f"removed {n} dangling triangle(s) left by the simplification"] if n else []))
    s = CFG["bones"]["proximal-tibia"]
    up, ku = stage("mesh-proximal-tibia", upper_end, [s, inspect.getsource(mesh.deviation)], kt, man["sha256"], args=(tib["vFull"] @ R.T + t, tib["fFull"], s["keepMm"], s["triangles"]))
    M = {"femur": fem, "proximal-tibia": up}
    P = {"femur": {"v": fem["v"] @ R.T + t, "vFull": fem["vFull"] @ R.T + t, "f": fem["f"], "fFull": fem["fFull"]}, "proximal-tibia": {x: up[x] for x in ("v", "vFull", "f", "fFull")}}
    log = [f"femur: moved with the frozen tibia of {man['file']} as one rigid block, so the knee stays as scanned", "proximal tibia: already in the frozen place"]
    return P, {"fibula": F["fibula"]}, log, M, {"femur": kf, "proximal-tibia": ku}, F


def unit(a):
    return a / np.linalg.norm(a)


def landmarks(v):
    """Head sphere, shaft axis, neck axis and the line behind the condyles, all from the full-detail femur."""
    y0, y1 = v[:, 1].min(), v[:, 1].max()
    L = y1 - y0
    cs = np.array([v[np.abs(v[:, 1] - y) < 0.6].mean(0) for y in np.linspace(y0 + 0.35 * L, y0 + 0.7 * L, 40)])
    shaft = np.linalg.svd(cs - cs.mean(0))[2][0]
    shaft *= np.sign(shaft[1])
    top = v[v[:, 1] > y1 - 60]
    q = top[top[:, 0] > top[:, 0].max() - 20]  # the medial cap of the head
    for _ in range(12):
        r = least_squares(lambda x: np.linalg.norm(q - x[:3], axis=1) - x[3], np.r_[q.mean(0) - [15, 0, 0], 22], loss="soft_l1", f_scale=0.3).x
        d = top - r[:3]
        q = top[(np.abs(np.linalg.norm(d, axis=1) - r[3]) < 1.0) & (d @ unit(np.array([1, 0.5, 0.0])) > -0.2 * r[3])]
    c, rad = r[:3], r[3]
    fit = float(np.sqrt(np.mean((np.linalg.norm(q - c, axis=1) - rad) ** 2)))
    u = unit(np.array([-1, -0.9, 0.0]))
    for _ in range(15):  # neck: from the head's centre to the middle of the narrowest slice below it
        d = v - c
        s = d @ u
        side = d - np.outer(s, u)
        a = unit(np.cross(u, [0, 0, 1.0]))
        b = np.cross(u, a)
        best = None
        for h in np.arange(rad * 0.8, rad * 1.9, 1.0):
            w = side[(np.abs(s - h) < 0.6) & (np.linalg.norm(side, axis=1) < 32)]
            H = ConvexHull(np.c_[w @ a, w @ b])
            if best is None or H.volume < best[0]:
                best = (H.volume, c + u * h + (w[H.vertices].max(0) + w[H.vertices].min(0)) / 2)
        u = unit(0.5 * u + 0.5 * unit(best[1] - c))
    low = v[v[:, 1] < y0 + 45]
    mid = np.median(low[:, 0])
    turn, ax = 0.0, np.array([1.0, 0, 0])
    for _ in range(20):  # line touching the back of both condyles
        back = np.cross(ax, [0, 1.0, 0])
        back *= -np.sign(back[2])
        p = [k[(k @ back).argmax()] for k in (low[low[:, 0] > mid], low[low[:, 0] <= mid])]
        ax = p[0] - p[1]
        ax[1] = 0
        ax = unit(ax)
    return {"head": c, "radius": rad, "fit": fit, "shaft": shaft, "neck": u, "condyles": ax, "low": low}


def measure(P):
    v, t = P["femur"]["vFull"], P["proximal-tibia"]["vFull"]
    G = landmarks(v)
    q = v[np.unique(ConvexHull(v).simplices)]
    m = {"femur greatest length": max(np.linalg.norm(q - x, axis=1).max() for x in q)}
    m["femoral head diameter"] = 2 * G["radius"]
    m["femoral head sphere fit, rms"] = G["fit"]
    m["femur width across the epicondyles"] = np.ptp(G["low"] @ G["condyles"])
    m["neck-shaft angle (deg)"] = np.degrees(np.arccos(G["neck"] @ G["shaft"]))  # from head to shaft against straight up: 180 would be a straight bone
    flat = lambda a: unit(a - G["shaft"] * (a @ G["shaft"]))
    n, k = flat(-G["neck"]), flat(G["condyles"])  # both point medially
    m["neck anteversion (deg)"] = np.degrees(np.arcsin(np.clip(np.cross(n, k) @ G["shaft"], -1, 1)))
    turn = [np.ptp(t[:, 0] * np.cos(a) + t[:, 2] * np.sin(a)) for a in np.radians(np.arange(0, 180, 2))]
    m["tibia upper end, widest"] = max(turn)
    return {a: float(b) for a, b in m.items()}


def side(P, F):
    """Right side: +x is the donor's left, so medial is +x. +z is front, +y is up."""
    v, t = P["femur"]["v"], P["proximal-tibia"]["v"]
    G = landmarks(P["femur"]["vFull"])
    y = v[:, 1]
    at = lambda q: v[np.abs(y - (y.min() + q * np.ptp(y))) < 6].mean(0)
    troch = v[(v[:, 0] < v[y > y.max() - 60][:, 0].min() + 4) & (y > y.max() - 90)]
    small = v[(y < G["head"][1] - 25) & (y > G["head"][1] - 80)]
    back = small[small[:, 2].argmin()]
    line = lambda q: at(0.2) + (at(0.75) - at(0.2)) * (q - 0.2) / 0.55
    return {"femurAboveTibia": bool(y.min() > t[:, 1].max() - 15), "headMedial": bool(G["head"][0] > at(0.7)[0] + 20), "greaterTrochanterLateral": bool(troch[:, 0].mean() < at(0.75)[0] - 10),
            "headInFrontOfTrochanters": bool(G["head"][2] > back[2] + 15), "shaftBowsForward": bool(at(0.5)[2] > line(0.5)[2]),
            "shaftSlantsInwardGoingDown": bool(at(0.25)[0] > at(0.7)[0]), "fibulaLateralToTibia": bool(F["fibula"][0][:, 0].mean() < t[:, 0].mean())}


def report():
    P, _, log, M, keys, F = pose()
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | F
    r = {"bones": {b: {**qa.topology(*G[b]), "selfIntersections": qa.crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)} for b in P}, "pairs": {}}
    for a, b in (("femur", "proximal-tibia"), ("femur", "tibia"), ("femur", "fibula"), ("proximal-tibia", "fibula")):
        va, vb = G[a][0], G[b][0]
        near = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
        d = np.r_[signed(near(va, vb), *G[b]), signed(near(vb, va), *G[a]), 99.0]
        r["pairs"][f"{a}/{b}"] = {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(*G[a], *G[b])}
    r["pairsNote"] = "tibia and fibula are the frozen leg. The proximal tibia is a copy of the frozen tibia's upper end, so that pair is not an overlap test. 99 means further apart than 10 mm"
    v = P["proximal-tibia"]["v"]
    d = np.abs(signed(v[v[:, 1] > v[:, 1].min() + 1], *F["tibia"]))
    r["againstFrozenTibia"] = {"meanMm": round(float(d.mean()), 3), "maxMm": round(float(d.max()), 2)}
    r["side"] = side(P, F)
    r["size"] = {k: {"mm": round(x, 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in measure(P).items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    for b in M:
        print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["againstFrozenTibia"], r["side"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
