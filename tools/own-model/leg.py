"""Leg: the whole right tibia and fibula. Pose, mesh checks and measurements. Separation and meshing are segment.py and mesh.py with the
ankle's own settings, so the lower ends repeat the frozen ankle. Both bones take the same rigid move as the frozen tibia, which puts
them back on the frozen talus. They replace the two short ankle pieces, which are compared here but never edited. Never opens another model."""
import glob, inspect, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd
from scipy.spatial import ConvexHull
import mesh, qa
from common import CACHE, CFG, stage
from forefoot import read_frozen
from hindfoot import judge
from pose import signed
from segment import C, SP, dist_in, labels

REF = {k: (m, sd, None, None, src) for k, (m, sd, src) in qa.REF.items() if k in ("tibial width, middle", "joint line above medial malleolus tip", "tibiotalar joint space")}


def filled(hu, lab, i, spec, gap):
    """mesh.surface, after the deep marrow is made solid. The outer surface still comes from the CT at the usual threshold."""
    A = CFG["marrow"]
    low = (lab == i) & (hu > A["hu"])
    pc, _ = nd.label(low)
    low = pc == np.bincount(pc.ravel())[1:].argmax() + 1
    low = nd.binary_fill_holes((dist_in(dist_in(~low) < CFG["closeMm"]) > CFG["closeMm"]) & ((lab == 0) | (lab == i)) | low)
    d = dist_in(low)
    inside = lambda open_, inset: dist_in(d <= open_) < open_ - inset  # opening drops ligament, tendon and cartilage stuck to the bone
    deep, W = inside(spec["marrowOpenMm"], A["insetMm"]), A["thinWall"]
    near = inside(W["openMm"], W["insetMm"])
    for b in W["boxes"]:
        s = tuple(slice(max(0, (b[k][0] - o) * CFG["upsample"]), (b[k][1] - o) * CFG["upsample"] + 1) for k, o in zip(("slices", "rows", "cols"), (C[k][0] for k in ("slices", "rows", "cols"))))
        deep[s] |= near[s]
    note = f"deep marrow: {(deep & (hu <= CFG['thresholdHu'])).sum() * SP.prod() / 1000:.2f} ml made solid, more than {A['insetMm']} mm inside the {A['hu']} HU copy ({W['insetMm']} mm in the thin-wall boxes at the lateral plateau)"
    out = mesh.surface(np.where(deep, np.maximum(hu, CFG["thresholdHu"] + 150), hu), np.where(deep, i, lab).astype(lab.dtype), i, spec["triangles"], CFG["fillHu"], gap)
    return {**out, "log": np.array([note, *out["log"]])}


def meshes():
    hu, lab, names, k = labels()
    src = [inspect.getsource(f) for f in (mesh.surface, mesh.solid, mesh.volume_sign, mesh.deviation)]
    def one(b):
        spec, gap = CFG["bones"][b], CFG["contactGapVoxels"]
        p = [CFG[x] for x in ("thresholdHu", "closeMm", "fillInsetMm", "fieldSigmaMm", "smooth", "fillHu", "marrow")] + [spec, b, gap] + src
        return b, stage(f"mesh-{b}", filled, p, k, args=(hu, lab, names.index(b) + 1, spec, gap))
    with ThreadPoolExecutor(2) as ex:
        done = dict(ex.map(one, CFG["bones"]))
    return {b: d[0] for b, d in done.items()}, {b: d[1] for b, d in done.items()}


def move(F):
    """The rigid scan-to-frozen move of the ankle's tibia, checked on its fibula."""
    def scan(b):
        return [a for a in (np.load(p)["v"] for p in sorted(glob.glob(os.path.join(CACHE, "work", f"mesh-{b}-*.npz")))) if a.shape == F[b][0].shape]
    c = F["tibia"][0]
    for a in scan("tibia"):
        U, _, V = np.linalg.svd((a - a.mean(0)).T @ (c - c.mean(0)))
        R = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ V))]) @ V).T
        t = c.mean(0) - R @ a.mean(0)
        if np.abs(a @ R.T + t - c).max() < 0.001 and any(np.abs(x @ R.T + t - F["fibula"][0]).max() < 0.001 for x in scan("fibula")):
            return R, t
    sys.exit("no cached tibia and fibula match the frozen ones: run mesh.py for the ankle first")


def pose():
    """Returns the two bones, the frozen neighbours they must not touch, and the short ankle pieces they replace."""
    M, keys = meshes()
    A, man = read_frozen(CFG["follow"]["region"])
    H, man2 = read_frozen(CFG["neighbours"])
    R, t = move(A)
    P = {b: {"v": m["v"] @ R.T + t, "vFull": m["vFull"] @ R.T + t, "f": m["f"], "fFull": m["fFull"]} for b, m in M.items()}
    short = {b: A.pop(b) for b in P}
    return P, A | H, [f"tibia and fibula: moved as one rigid block with the frozen tibia of {man['file']}, next to {man2['file']}; the joints between them stay as scanned"], M, keys, short


def measure(P, F):
    m = {}
    for b, p in P.items():
        q = p["vFull"][np.unique(ConvexHull(p["vFull"]).simplices)]
        m[f"{b} greatest length"] = float(max(np.linalg.norm(q - x, axis=1).max() for x in q))
    t = P["tibia"]["vFull"]
    top = t[t[:, 1] > t[:, 1].max() - 40]
    turn = [np.ptp(top[:, 0] * np.cos(k) + top[:, 2] * np.sin(k)) for k in np.radians(np.arange(0, 180, 2))]
    m["tibia upper end, widest"] = float(max(turn))
    m["fibula tip below top of tibia"] = float(t[:, 1].max() - P["fibula"]["vFull"][:, 1].max())
    low = qa.measure({**P, "talus": {"vFull": F["talus"][0], "fFull": F["talus"][1]}}, {"radius": 0})
    return m | {k: low[k] for k in (*REF, "fibula tip below medial malleolus tip")}


def side(P, F):
    """Right side: +x is the donor's left, so medial is +x. +z is front, +y is up."""
    t, f = P["tibia"]["v"], P["fibula"]["v"]
    up = t[(t[:, 1] < t[:, 1].max() - 35) & (t[:, 1] > t[:, 1].max() - 60)]
    return {**qa.side({**P, "talus": {"v": F["talus"][0]}}), "fibulaHeadBelowPlateau": bool(f[:, 1].max() < t[:, 1].max()),
            "fibulaHeadBehindAndLateral": bool((f[f[:, 1] > f[:, 1].max() - 15].mean(0) - t[t[:, 1] > t[:, 1].max() - 25].mean(0))[[0, 2]].max() < 0),
            "tibialTuberosityInFrontAndLateral": bool(up[up[:, 2].argmax()][0] < up[:, 0].mean()), "talusBelowTibia": bool(F["talus"][0][:, 1].mean() < t[:, 1].min() + 15)}


def report():
    P, F, log, M, keys, short = pose()
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | F
    r = {"bones": {b: {**qa.topology(*G[b]), "selfIntersections": qa.crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)} for b in P}}
    def pair(ab):
        a, b = ab
        va, vb = (G[x][0] for x in ab)
        near = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
        d = np.r_[signed(near(va, vb), *G[b]), signed(near(vb, va), *G[a]), 99.0]
        return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(*G[a], *G[b])}
    pairs = [("tibia", "fibula")] + [(a, b) for a in P for b in F]
    with ThreadPoolExecutor(4) as ex:
        r["pairs"] = {k: q for k, q in ex.map(pair, pairs) if q["closestMm"] < 10 or q["trianglesCrossing"]}
    r["pairsNote"] = f"{len(pairs)} pairs were tested; the {len(r['pairs'])} that come within 10 mm are listed"
    r["againstShortAnklePieces"] = {}
    for b, (v, f) in short.items():  # the flat cap of the short piece is not bone surface, so its last 8 mm are left out
        d = np.abs(signed(v[v[:, 1] < v[:, 1].max() - 8], *G[b]))
        r["againstShortAnklePieces"][b] = {"meanMm": round(float(d.mean()), 3), "maxMm": round(float(d.max()), 2)}
    r["side"], r["size"] = side(P, F), {}
    for k, x in measure(P, F).items():
        ref = REF.get(k)
        z, verdict = judge(x, ref) if ref else (None, None)
        r["size"][k] = {"mm": round(x, 1), "published": ref and f"{ref[0]} ± {ref[1]}", "sd": z, "verdict": verdict, "source": ref[4] if ref else "no reference used"}
    r["sizeNeedsDisposition"] = [k for k, q in r["size"].items() if q["verdict"] == "fail"]
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    for b in M:
        print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "againstShortAnklePieces", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["side"], "\nFAILS", r["fails"], "\nNEEDS DISPOSITION", r["sizeNeedsDisposition"])
    sys.exit(1 if r["fails"] else 0)
