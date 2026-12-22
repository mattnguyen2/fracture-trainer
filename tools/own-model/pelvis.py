"""Pelvis and hip: both hip bones, sacrum and coccyx, plus the upper end of the femur cut from our own frozen femur. Separation, pose, mesh
checks and measurements. All bones take the frozen femur's rigid move, so the hip joint stays as scanned. Never opens another model."""
import inspect, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull
import forefoot, mesh, qa, segment
from common import CACHE, CFG, HERE, stage
from forefoot import read_frozen
from pose import signed
from segment import C, S, SP, dist_in
from thigh import tidy, unit, upper_end


def frozen_femur():
    """The frozen thigh, its cached full-detail femur, and the rigid move from this region's scan position to the frozen place. The hip end of
    the scan is the upper of two series: thigh.py slid and rolled it onto the lower one, so the same slide and roll come first here."""
    F, man = read_frozen(CFG["follow"]["region"])
    k = next(b["stageKey"] for b in man["bones"] if b["id"] == "femur")
    p = os.path.join(CACHE, "work", f"mesh-femur-{k}.npz")
    if not os.path.exists(p):
        sys.exit("the thigh's cached femur is missing: run thigh.py for thigh-knee first")
    a, c = dict(np.load(p)), F["femur"][0]
    v = tidy(a["v"], a["f"])[0]
    U, _, V = np.linalg.svd((v - v.mean(0)).T @ (c - c.mean(0)))
    R = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ V))]) @ V).T
    t = c.mean(0) - R @ v.mean(0)
    assert np.abs(v @ R.T + t - c).max() < 0.001, "the cached femur is not the frozen one"
    T = json.load(open(os.path.join(HERE, CFG["follow"]["config"])))
    M, half, halfT = T["seam"], S["pixelMm"] / 2, T["source"]["pixelMm"] / 2  # mesh coordinates sit half a pixel off the pixel centres
    (lx, ly), (ux, uy), r = M["femurBelowMm"], M["femurAboveMm"], M["rollRad"]
    # mm here are x = left, y = up, z = front; the seam numbers use x = left, y = back
    Q = np.array([[np.cos(r), 0, np.sin(r)], [0, 1, 0], [-np.sin(r), 0, np.cos(r)]])
    q = np.array([lx - halfT, 0, -(ly - halfT)]) - Q @ np.array([ux - half, 0, -(uy - half)])
    return F, a, R @ Q, R @ q + t, man, k


def separate(hu, L, femur):
    """Markers are the bright bone wall near each seed point. The watershed then floods from bright to dark, so each bone's own wall is taken
    first, two walls that touch part at their weakest point, and marrow comes last. The marrow here is as dark as muscle, so filled cores, as in
    segment.separate, do not work. The frozen femur is walled in."""
    names, marks, Q = list(CFG["seeds"]), np.zeros(hu.shape, np.uint8), CFG["separation"]
    wall = (hu > Q["coreHu"]) & (L < Q["valleyMax"])
    bad = []
    for i, n in enumerate(names, 1):
        for s in CFG["seeds"][n]:  # slice, row, col, reach in mm
            c = np.array(segment.to_index(s[:3]))
            w = np.ceil(s[3] / SP).astype(int) + 1
            lo, hi = np.maximum(c - w, 0), np.minimum(c + w + 1, hu.shape)
            at = tuple(slice(a, b) for a, b in zip(lo, hi))
            b = segment.ball(marks[at].shape, c - lo, s[3]) & wall[at]
            if not b.any() or ((marks[at][b] > 0) & (marks[at][b] != i)).any():
                bad.append(f"{n} {s}: {'runs into another marker' if b.any() else 'no bright bone wall here'}")
            marks[at][b] = i
    if bad:
        raise SystemExit("\n".join(bad))
    own = names.index("femur") + 1
    marks[femur] = own
    level = np.clip(1000 - hu, 0, 1100) + Q["valleyWeight"] * np.clip(L, 0, 500)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(
        sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[hu < Q["domainHu"]] = 0
    lab[femur] = own
    return {"lab": lab.astype(np.uint8), "names": np.array(names)}


def labels():
    hu, k = segment.load()
    F, _, R, t, man, _ = frozen_femur()
    v, f = F["femur"]
    L, kv = stage("pelvis-valley", lambda: {"L": segment.valley(hu)}, [CFG["separation"]["valleySigmaMm"], inspect.getsource(segment.valley)], k)
    def run():
        return separate(hu, L["L"], forefoot.raster(hu.shape, [((v - t) @ R, f)]))
    p = [CFG["separation"], CFG["seeds"]] + [inspect.getsource(x) for x in (separate, segment.ball, forefoot.raster)]
    b, kb = stage("pelvis-separate", run, p, kv, man["sha256"], np.round(np.r_[R.ravel(), t], 6).tolist())
    return hu, b["lab"], list(b["names"]), kb


def wall_fill(hu, lab):
    """The solid inside of a bone whose wall is too faint for a threshold: marks inside and outside meet on the crest of the wall."""
    W, n = CFG["wallFill"], CFG["upsample"]
    keys = ("slices", "rows", "cols")
    s = tuple(slice((W["crop"][k][0] - C[k][0]) * n, (W["crop"][k][1] - C[k][0]) * n) for k in keys)
    h, l = hu[s], lab[s]
    i = list(CFG["seeds"]).index(W["bone"]) + 1
    marks = np.zeros(h.shape, np.uint8)
    other = (l > 0) & (l != i) & (h > CFG["thresholdHu"])
    marks[nd.binary_dilation(other)] = 2
    marks[dist_in(~((l == i) & (h > CFG["thresholdHu"]))) > W["farMm"]] = 2
    fat, _ = nd.label(nd.binary_opening(nd.gaussian_filter(h, W["fatSigmaMm"] / SP) < W["fatHu"], iterations=2))
    edge = np.unique(np.concatenate([fat[at].ravel() for at in (np.s_[:, 0], np.s_[:, -1], np.s_[0], np.s_[-1])]))
    marks[np.isin(fat, edge[edge > 0])] = 2  # fatty marrow is as dark, so only fat that reaches the edge of the crop counts as outside
    for v, k in ((2, "outside"), (1, "inside")):
        for p in W[k]:
            marks[segment.ball(h.shape, [(a - W["crop"][q][0]) * n for a, q in zip(p, keys)], W["markMm"])] = v
    sigma = CFG["separation"]["valleySigmaMm"]
    CFG["separation"]["valleySigmaMm"] = W["ridgeSigmaMm"]
    ridge = segment.valley(700 - h)  # high on a thin bright sheet
    CFG["separation"]["valleySigmaMm"] = sigma
    level = np.clip(ridge, 0, 500) * 2 + np.clip(nd.gaussian_filter(h, 0.5 / SP), 0, 600)
    w = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    out = np.zeros(hu.shape, bool)
    out[s] = nd.binary_opening((w == 1) & ~other, iterations=2)
    outside, box = np.zeros(hu.shape, bool), np.zeros(hu.shape, bool)
    outside[s] = nd.binary_opening(w == 2)
    box[tuple(slice(int((W["keepOpen"][k][0] - C[k][0]) * n), int((W["keepOpen"][k][1] - C[k][0]) * n)) for k in keys)] = True
    outside &= box  # everywhere else, closing small gaps is wanted: it seals pores in the thin back plates
    return {"solid": out, "outside": outside}


def filled(hu, lab, i, spec, gap, A, solid=None, outside=None):
    """leg.filled, with thin-wall boxes set per bone. The outer surface still comes from the CT at the usual threshold."""
    if outside is not None:  # known outside gets a label of its own, so closing small gaps cannot bridge the canal. One voxel of clearance: no bone is lost
        lab = np.where(outside & ((lab == 0) | (lab == i)) & ~nd.binary_dilation((lab == i) & (hu > CFG["thresholdHu"]) | solid), 250, lab).astype(lab.dtype)
    low = (lab == i) & (hu > spec.get("marrowHu", A["hu"]))
    pc, _ = nd.label(low)
    low = pc == np.bincount(pc.ravel())[1:].argmax() + 1
    low = nd.binary_fill_holes((dist_in(dist_in(~low) < CFG["closeMm"]) > CFG["closeMm"]) & ((lab == 0) | (lab == i)) | low)
    d = dist_in(low)
    inside = lambda open_, inset: dist_in(d <= open_) < open_ - inset  # opening drops ligament and cartilage stuck to the bone
    inset = spec.get("marrowInsetMm", A["insetMm"])
    deep = inside(spec["marrowOpenMm"], inset)
    note = f"deep marrow, more than {inset} mm inside the {spec.get('marrowHu', A['hu'])} HU copy"
    if spec.get("thinWallBoxes"):
        W = A["thinWall"]
        near = inside(W["openMm"], W["insetMm"])
        for b in spec["thinWallBoxes"]:
            s = tuple(slice(max(0, (b[k][0] - C[k][0]) * CFG["upsample"]), (b[k][1] - C[k][0]) * CFG["upsample"] + 1) for k in ("slices", "rows", "cols"))
            deep[s] |= near[s]
        note += f" ({W['insetMm']} mm in {len(spec['thinWallBoxes'])} thin-wall box(es))"
    if solid is not None:
        deep |= solid
        note += ", and the inside found by marks on both sides of the wall"
    note += f": {(deep & (hu <= CFG['thresholdHu'])).sum() * SP.prod() / 1000:.2f} ml made solid"
    out = mesh.surface(np.where(deep, np.maximum(hu, CFG["thresholdHu"] + 150), hu), np.where(deep, i, lab).astype(lab.dtype), i, spec["triangles"], spec.get("fillHu", CFG["fillHu"]), gap)
    return {**out, "log": np.array([note, *out["log"]])}


def pose():
    """Returns the bones of this region, the frozen thigh beside them, and what export.py needs."""
    hu, lab, names, k = labels()
    F, fem, R, t, man, kf = frozen_femur()
    src = [inspect.getsource(f) for f in (mesh.surface, mesh.solid, mesh.volume_sign, mesh.deviation)]
    scan = [b for b in CFG["bones"] if b != "proximal-femur"]
    def one(b):
        spec, gap = CFG["bones"][b], CFG["contactGapVoxels"]
        A = CFG["marrow"]
        p = [CFG[x] for x in ("thresholdHu", "closeMm", "fillInsetMm", "fieldSigmaMm", "smooth", "fillHu")] + [A, spec, b, gap] + src
        solid = outside = None
        k2 = k
        if b == CFG["wallFill"]["bone"]:
            solid, k2 = stage("pelvis-wall-fill", wall_fill, [CFG["wallFill"], inspect.getsource(segment.valley)], k, args=(hu, lab))
            solid, outside = solid["solid"], solid["outside"]
        return b, stage(f"mesh-{b}", filled, p, k2, args=(hu, lab, names.index(b) + 1, spec, gap, A, solid, outside))
    with ThreadPoolExecutor(2) as ex:
        done = dict(ex.map(one, scan))
    M, keys = {b: d[0] for b, d in done.items()}, {b: d[1] for b, d in done.items()}
    P = {}
    for b in scan:
        M[b]["v"], M[b]["f"], n = tidy(M[b]["v"], M[b]["f"])
        if n:
            M[b]["log"] = np.array([*M[b]["log"], f"removed {n} dangling triangle(s) left by the simplification"])
        P[b] = {"v": M[b]["v"] @ R.T + t, "vFull": M[b]["vFull"] @ R.T + t, "f": M[b]["f"], "fFull": M[b]["fFull"]}
    s = CFG["bones"]["proximal-femur"]
    v = tidy(fem["v"], fem["f"])[0]  # the cached femur is in the thigh's scan position: its own move, without this region's slide and roll
    c = F["femur"][0]
    U, _, V = np.linalg.svd((v - v.mean(0)).T @ (c - c.mean(0)))
    Rf = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ V))]) @ V).T
    whole = fem["vFull"] @ Rf.T + c.mean(0) - Rf @ v.mean(0)
    up, ku = stage("mesh-proximal-femur", upper_end, [s, inspect.getsource(mesh.deviation)], kf, man["sha256"],
                   args=(whole, fem["fFull"], s["keepMm"], s["triangles"]))
    up["v"], up["f"], n = tidy(up["v"], up["f"])
    up["log"] = np.array([str(up["log"][0]).replace("frozen tibia", "frozen femur"), str(up["log"][1])] + ([f"removed {n} dangling triangle(s) left by the simplification"] if n else []))
    M["proximal-femur"], keys["proximal-femur"] = up, ku
    P["proximal-femur"] = {x: up[x] for x in ("v", "vFull", "f", "fFull")}
    log = [f"hip bones, sacrum and coccyx: moved with the frozen femur of {man['file']} as one rigid block, so every joint stays as scanned", "proximal femur: already in the frozen place"]
    return P, {}, log, M, keys, F, whole


def acetabulum(v, head, rad):
    """Sphere through the joint surface of the socket: hip-bone points close to the femoral head's own sphere."""
    d = np.linalg.norm(v - head, axis=1)
    q = v[(d > rad) & (d < rad + 5)]
    for _ in range(8):
        r = least_squares(lambda x: np.linalg.norm(q - x[:3], axis=1) - x[3], np.r_[head, rad + 3], loss="soft_l1", f_scale=0.5).x
        q = v[np.abs(np.linalg.norm(v - r[:3], axis=1) - r[3]) < 1.2]
    return r[:3], r[3], float(np.sqrt(np.mean((np.linalg.norm(q - r[:3], axis=1) - r[3]) ** 2)))


def measure(P, F, head):
    far = lambda v: (lambda q: max(np.linalg.norm(q - x, axis=1).max() for x in q))(v[np.unique(ConvexHull(v).simplices)])
    a, b, s = (P[k]["vFull"] for k in ("hip-bone", "left-hip-bone", "sacrum"))
    c, r, fit = acetabulum(a, *head)
    m = {"hip bone greatest length, right": far(a), "hip bone greatest length, left": far(b), "acetabulum diameter, right": 2 * r, "acetabulum sphere fit, rms": fit,
         "socket centre to head centre": float(np.linalg.norm(c - head[0])), "femoral head diameter": 2 * head[1],
         "pelvis greatest width, both iliac crests": np.ptp(np.r_[a, b][:, 0]), "sacrum greatest width": np.ptp(s[:, 0]), "sacrum greatest length": far(s), "coccyx greatest length": far(P["coccyx"]["vFull"])}
    return {k: float(x) for k, x in m.items()}


def side(P, head):
    """+x is the donor's left, +z front, +y up."""
    v = {b: p["v"] for b, p in P.items()}
    mid = v["sacrum"][:, 0].mean()
    r, l, s = v["hip-bone"], v["left-hip-bone"], v["sacrum"]
    pubis = lambda h: h[h[:, 2] > h[:, 2].max() - 12]  # the most forward part is the pubis or the front iliac spine
    low = lambda h: h[h[:, 1] < h[:, 1].min() + 10].mean(0)
    f = v["proximal-femur"]
    return {"rightHipBoneOnRight": bool(r[:, 0].mean() < mid - 40), "leftHipBoneOnLeft": bool(l[:, 0].mean() > mid + 40), "femurInRightSocket": bool(np.linalg.norm(acetabulum(P["hip-bone"]["vFull"], *head)[0] - head[0]) < 5),
            "femurLateralToHipBone": bool(f[:, 0].mean() < r[:, 0].mean()), "sacrumBehindPubis": bool(s[:, 2].mean() < min(pubis(r)[:, 2].mean(), pubis(l)[:, 2].mean()) - 60),
            "coccyxBelowSacrum": bool(v["coccyx"][:, 1].mean() < s[:, 1].min() + 5), "ischiumBelowAcetabulum": bool(low(r)[1] < head[0][1] - 30), "iliacCrestAboveSacrum": bool(r[:, 1].max() > s[:, 1].max() - 5)}


def report():
    from thigh import landmarks
    P, _, log, M, keys, F, whole = pose()
    G = landmarks(whole)
    head = (G["head"], G["radius"])
    B = {b: (p["v"], p["f"]) for b, p in P.items()} | F
    def bone(b):
        return b, {**qa.topology(*B[b]), "selfIntersections": qa.crossings(*B[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3), **({"eulerExpected": CFG["bones"][b]["euler"], "why": CFG["bones"][b]["eulerWhy"]} if "euler" in CFG["bones"][b] else {})}
    def pair(ab):
        a, b = ab
        va, vb = B[a][0], B[b][0]
        near = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
        d = np.r_[signed(near(va, vb), *B[b]), signed(near(vb, va), *B[a]), 99.0]
        return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(*B[a], *B[b])}
    names = list(P)
    pairs = [(a, b) for i, a in enumerate(names) for b in names[i + 1:]] + [(a, b) for a in names if a != "proximal-femur" for b in F]
    with ThreadPoolExecutor(4) as ex:
        bones, near = dict(ex.map(bone, P)), {k: q for k, q in ex.map(pair, pairs) if q["closestMm"] < 10 or q["trianglesCrossing"]}
    r = {"bones": bones, "pairs": near, "pairsNote": f"{len(pairs)} pairs were tested, also against the frozen femur and proximal tibia; the {len(near)} that come within 10 mm are listed. The proximal femur is a copy of the frozen femur's upper end, so that pair is not an overlap test"}
    v = P["proximal-femur"]["v"]
    d = np.abs(signed(v[v[:, 1] > v[:, 1].min() + 1], *F["femur"]))
    r["againstFrozenFemur"] = {"meanMm": round(float(d.mean()), 3), "maxMm": round(float(d.max()), 2)}
    r["side"] = side(P, head)
    r["size"] = {k: {"mm": round(x, 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in measure(P, F, head).items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1]
    bad += [f"{b}: {CFG['bones'][b].get('euler', 2)} expected for Euler, got {q['euler']}" for b, q in r["bones"].items() if q["euler"] != CFG["bones"][b].get("euler", 2)]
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
    print(r["againstFrozenFemur"], r["side"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
