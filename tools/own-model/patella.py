"""Patella: the right kneecap, from the volume, seeds and labels of the frozen thigh and knee, where it was already marked as a neighbour. It takes
the frozen tibia's rigid move, as the frozen femur did, so the knee stays as scanned. Never opens another model."""
import inspect, json, os, sys
import numpy as np
import mesh, qa, thigh
from common import CFG, HERE, stage
from forefoot import read_frozen
from pose import normals, signed
from render import COLOR
from segment import C, S, SP

COLOR.setdefault("patella", (0.93, 0.70, 0.78))  # differs from femur and tibia
KNEE = json.load(open(os.path.join(HERE, "thigh-knee.json")))
for _k in ("crop", "upsample", "seam", "separation", "seedSearchMm", "seedBallMm", "seeds", "cuts"):
    assert CFG[_k] == KNEE[_k], f"{_k} must stay as in thigh-knee.json, or the labels are not those of the frozen femur"


def lifted(hu, W):
    """HU raised inside the thin-wall boxes, so the usual threshold finds the wall at each box's own HU. Fades out over the ramp, so no step shows."""
    most = np.zeros((1, 1, 1), np.float32)
    for box in W["boxes"]:
        up = np.float32(CFG["thresholdHu"] - box["hu"])
        for ax, k in enumerate(("slices", "rows", "cols")):
            x = np.arange(hu.shape[ax]) / CFG["upsample"] + C[k][0]
            mm = np.minimum(x - box[k][0], box[k][1] - x) * SP[ax] * CFG["upsample"]
            up = up * np.clip(mm / W["rampMm"], 0, 1).astype(np.float32).reshape([-1 if i == ax else 1 for i in range(3)])
        most = np.maximum(most, up)
    return hu + most


def built(hu, lab, i, W, triangles, gap):
    up = lifted(hu, W)
    lab = np.where((lab == 0) & (up > CFG["thresholdHu"]) & (up > hu), i, lab).astype(lab.dtype)  # the labels leave out all under 100 HU
    out = mesh.surface(up, lab, i, triangles, CFG["fillHu"], gap)
    return {**out, "log": np.array([f"thin wall behind the apex taken at {' and '.join(str(b['hu']) for b in W['boxes'])} HU inside {len(W['boxes'])} hand-set boxes", *out["log"]])}


def meshes():
    hu, lab, names, k = thigh.labels()
    s, W, gap = CFG["bones"]["patella"], CFG["thinWall"], CFG["contactGapVoxels"]
    src = [inspect.getsource(f) for f in (lifted, mesh.surface, mesh.solid, mesh.volume_sign, mesh.deviation)]
    p = [CFG[x] for x in ("thresholdHu", "closeMm", "fillInsetMm", "fieldSigmaMm", "smooth", "fillHu")] + [s, W, gap] + src
    m, key = stage("mesh-patella", built, p, k, args=(hu, lab, names.index("patella") + 1, W, s["triangles"], gap))
    return hu, m, key


def pose():
    """Returns the patella, then the frozen femur, tibia and fibula beside it."""
    hu, m, key = meshes()
    F, _, R, t, man, _ = thigh.frozen_leg()
    K, man2 = read_frozen(CFG["beside"])
    P = {"patella": {"v": m["v"] @ R.T + t, "vFull": m["vFull"] @ R.T + t, "f": m["f"], "fFull": m["fFull"]}}
    log = [f"patella: moved with the frozen tibia of {man['file']} as one rigid block, like the femur of {man2['file']}, so the knee stays as scanned"]
    return P, {"femur": K["femur"], "tibia": F["tibia"], "fibula": F["fibula"]}, log, {"patella": m}, {"patella": key}, hu


def spread(v, f, n):
    """n points spread evenly over the surface by area, with their outward normals."""
    a = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    rng = np.random.default_rng(0)
    area = np.linalg.norm(a, axis=1)
    i = np.searchsorted(np.cumsum(area) / area.sum(), (np.arange(n) + rng.random()) / n)
    r = rng.random((n, 2))
    r = np.where(r.sum(1, keepdims=True) > 1, 1 - r, r)
    q = v[f[i]]
    return q[:, 0] + r[:, :1] * (q[:, 1] - q[:, 0]) + r[:, 1:] * (q[:, 2] - q[:, 0]), a[i] / area[i][:, None]


def seen(hu, m, n=600):
    """Share of the surface where the CT itself shows the bone edge: 250 HU crossed within 1 mm, and a fall of at least 150 HU across 2 mm.
    Two-thirds or more is traced. Less is drawn, and the bone would be Tier C."""
    from scipy.ndimage import map_coordinates
    p, w = spread(m["vFull"], m["fFull"], n)
    s = np.arange(-2, 2.01, 0.1)
    q = p[:, None] + s[None, :, None] * w[:, None]
    at = np.stack([-q[..., 1] / S["sliceMm"] - C["slices"][0], (-q[..., 2] - S["originPosteriorMm"]) / S["pixelMm"] - C["rows"][0], (q[..., 0] - S["originLeftMm"]) / S["pixelMm"] - C["cols"][0]]) * CFG["upsample"]
    h = map_coordinates(hu, at.reshape(3, -1), order=1).reshape(n, -1)
    T = CFG["thresholdHu"]
    down = (h[:, :-1] >= T) & (h[:, 1:] < T)
    d = np.where(down, s[:-1] + 0.1 * (h[:, :-1] - T) / np.maximum(h[:, :-1] - h[:, 1:], 1e-6), 99)
    d = d[np.arange(n), np.abs(d).argmin(1)]
    fall = h[:, 10:21].max(1) - h[:, 20:31].min(1)
    ok = (np.abs(d) <= 1) & (fall >= 150)
    share = float(ok.mean())
    lost = -p[~ok][:, 1] / S["sliceMm"]
    return {"points": n, "edgeSeenShare": round(share, 3), "rule": "two-thirds or more is traced", "call": "traced" if share >= 2 / 3 else "drawn",
            "surfaceToEdgeMm": {"median": round(float(np.median(np.abs(d[ok]))), 2), "p95": round(float(np.percentile(np.abs(d[ok]), 95)), 2)},
            "unseenBelowSlice2227Share": round(float((lost > CFG["thinWall"]["boxes"][0]["slices"][0]).mean()), 2) if len(lost) else None}


def frame(v):
    """The bone's own axes: height (up), width (towards the donor's left, medial) and thickness (front)."""
    ax = np.linalg.svd(v - v.mean(0), full_matrices=False)[2]
    out = {}
    for name, k in (("height", 1), ("width", 0), ("thickness", 2)):
        i = np.abs(ax[:, k]).argmax()
        out[name] = ax[i] * np.sign(ax[i][k])
    assert abs(np.linalg.det(np.stack(list(out.values())))) > 0.99, "two axes picked the same direction"
    return out


def side(P, F):
    """Right side: +x is the donor's left, so medial is +x. +z is front, +y is up."""
    v, n, A = P["patella"]["vFull"], normals(P["patella"]["vFull"], P["patella"]["fFull"]), frame(P["patella"]["vFull"])
    fe, ti = F["femur"][0], F["tibia"][0]
    low = fe[fe[:, 1] < fe[:, 1].min() + 45]
    q = {k: (v - v.mean(0)) @ a for k, a in A.items()}
    tip, top = q["height"] < q["height"].min() + 6, q["height"] > q["height"].max() - 6
    mid = np.abs(q["height"] - np.percentile(q["height"], 65)) < 3
    ridge = q["width"][mid][q["thickness"][mid].argmin()]
    return {"inFrontOfFemur": bool(v[:, 2].min() > np.median(low[:, 2])), "aboveTibia": bool(v[:, 1].min() > ti[:, 1].max() - 5), "betweenCondyles": bool(low[:, 0].min() < v[:, 0].mean() < low[:, 0].max()),
            "apexPointsDown": bool(np.ptp(q["width"][tip]) < np.ptp(q["width"][top])),
            "jointRidgeMedialOfMiddle": bool(ridge > (q["width"][mid].min() + q["width"][mid].max()) / 2)}  # the outer facet is the wider one


def report():
    P, F, log, M, keys, hu = pose()
    p, m = P["patella"], M["patella"]
    r = {"bones": {"patella": {**qa.topology(p["v"], p["f"]), "selfIntersections": qa.crossings(p["v"], p["f"]), "simplifyMaxMm": round(float(m["simplifyMax"]), 3)}}, "pairs": {}}
    for b, (v, f) in F.items():
        near = v[((v > p["v"].min(0) - 60) & (v < p["v"].max(0) + 60)).all(1)]
        d = np.r_[signed(p["v"], v, f), signed(near, p["v"], p["f"])]
        r["pairs"][f"patella/{b}"] = {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(p["v"], p["f"], v, f)}
    r["pairsNote"] = "against the frozen femur, tibia and fibula. The gap to the femur holds the cartilage of both bones, which is not built"
    r["visibility"] = {"ct": seen(hu, m), **({"photographs": CFG["photoCheck"]} if "photoCheck" in CFG else {})}
    B = np.array(json.load(open(os.path.join(HERE, "assembly.json")))["legToBody"]).reshape(4, 4).T
    c = p["v"].mean(0)
    r["placeMm"] = {"legFrame": np.round(c, 1).tolist(), "bodyFrame": np.round(B[:3, :3] @ c + B[:3, 3] * 1000, 1).tolist(), "what": "mean of the corners. The body frame uses legToBody from assembly.json"}
    r["side"] = side(P, F)
    q = {k: float(np.ptp(p["vFull"] @ a)) for k, a in frame(p["vFull"]).items()}
    r["size"] = {f"patella {k}, along its own axis": {"mm": round(x, 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in q.items()}
    r["sizeNeedsDisposition"] = []
    b = r["bones"]["patella"]
    bad = ["patella"] if any(b[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or b["pieces"] != 1 or b["euler"] != 2 else []
    bad += [k for k, x in r["pairs"].items() if x["verticesInside"] or x["trianglesCrossing"]] + [k for k, x in r["side"].items() if not x]
    if r["visibility"]["ct"]["call"] == "drawn" and "patella" not in CFG.get("tierC", {}):
        bad.append("drawn, but not marked Tier C")
    r["fails"] = bad
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, log, M, _ = report()
    print(*log, *M["patella"]["log"], json.dumps(r, indent=1), sep="\n")
    sys.exit(1 if r["fails"] else 0)
