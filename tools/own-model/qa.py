"""Mesh checks and measurements. Never opens another model."""
import json, sys
import numpy as np
from scipy.spatial import ConvexHull
from pose import between, normals, pose, signed

# Published values: mean, SD, source. Used as a scale check (within 2 SD), not as proof of shape.
REF = {
    "talus length": (49.2, 2.3, "Gualdi-Russo 2007, right, 50 women, doi 10.1016/j.forsciint.2006.10.014"),
    "talus width": (38.3, 2.2, "Gualdi-Russo 2007, right, 47 women"),
    "talus height": (29.0, 1.4, "Gualdi-Russo 2007, right, 48 women"),
    "trochlea width, middle": (27.4, 2.5, "Claassen 2019, 98 cadaver legs, both sexes, doi 10.1016/j.fas.2018.08.002"),
    "trochlea radius": (20.7, 2.6, "Hayes 2006, 21 ankles, both sexes, PMID 16789441 (Claassen 2019 gives 44.6)"),
    "tibial width, middle": (27.4, 2.5, "Claassen 2019"),
    "joint line above medial malleolus tip": (10.0, 2.0, "specs/anatomy-expert-dossier.md item 27"),
    "tibiotalar joint space": (2.04, 0.29, "J Foot Ankle Res 2015, doi 10.1186/s13047-015-0086-5, plafond, neutral, CT (search summary)"),
}


def topology(v, f):
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    d = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    _, n = np.unique(e, axis=0, return_counts=True)
    dup = len(d) - len(np.unique(d, axis=0))
    parent = np.arange(len(v))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for a, b in e:
        parent[find(a)] = find(b)
    area = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) / 2
    vol = np.einsum("ij,ij->i", v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum() / 6000
    return {"triangles": len(f), "openEdges": int((n == 1).sum()), "nonManifoldEdges": int((n > 2).sum()), "misorientedEdges": int(dup),
            "pieces": len({find(i) for i in np.unique(f)}), "euler": int(len(np.unique(f)) - len(n) + len(f)), "zeroAreaTriangles": int((area < 1e-6).sum()), "volumeMl": round(float(vol), 2)}


def crossings(v, f, w=None, g=None, which=False):
    """Triangle pairs where an edge of one passes through the other. One mesh: self-intersection. Two: overlap. With which, the pairs instead of their number."""
    same = w is None
    w, g = (v, f) if same else (w, g)
    A, B = v[f], w[g]
    lo, hi, lb, hb = A.min(1), A.max(1), B.min(1), B.max(1)
    pairs = []
    for s in range(0, len(f), 500):
        i, j = np.nonzero(((lo[s:s + 500, None] <= hb[None]) & (hi[s:s + 500, None] >= lb[None])).all(2))
        pairs.append(np.c_[i + s, j])
    p = np.vstack(pairs)
    if same:
        p = p[p[:, 0] != p[:, 1]]
        p = p[~(f[p[:, 0]][:, :, None] == f[p[:, 1]][:, None, :]).any((1, 2))]
    hit = np.zeros(len(p), bool)
    for X, Y in ((A[p[:, 0]], B[p[:, 1]]), (B[p[:, 1]], A[p[:, 0]])):
        e1, e2 = Y[:, 1] - Y[:, 0], Y[:, 2] - Y[:, 0]
        for k in range(3):
            o, d = X[:, k], X[:, (k + 1) % 3] - X[:, k]
            h = np.cross(d, e2)
            det = np.einsum("ij,ij->i", e1, h)
            with np.errstate(divide="ignore", invalid="ignore"):
                inv = 1 / det
                s = o - Y[:, 0]
                u = inv * np.einsum("ij,ij->i", s, h)
                q = np.cross(s, e1)
                vv = inv * np.einsum("ij,ij->i", d, q)
                t = inv * np.einsum("ij,ij->i", e2, q)
                hit |= (np.abs(det) > 1e-12) & (u >= 0) & (vv >= 0) & (u + vv <= 1) & (t >= 0) & (t <= 1)
    return p[hit] if which else int(hit.sum()) // (2 if same else 1)


def measure(P, G):
    t, tf = P["talus"]["vFull"], P["talus"]["fFull"]
    ti, tif = P["tibia"]["vFull"], P["tibia"]["fFull"]
    fi = P["fibula"]["vFull"]
    m = {}
    # Talus as calipers take it: resting on a table on its underside. Length is from the groove between the two back tubercles
    # (flexor hallucis longus) to the front of the head, seen from above; "longest" includes the back process.
    hull = ConvexHull(t)
    a, b, c = t[tf[:, 0]], t[tf[:, 1]], t[tf[:, 2]]
    w = np.einsum("ij,ij->i", a, np.cross(b, c))
    com = ((a + b + c) / 4 * w[:, None]).sum(0) / w.sum()
    rest = None
    for s, eq in zip(hull.simplices, hull.equations):
        k = eq[:3]
        if k[1] < -0.85:
            foot = com - k * (k @ com + eq[3])
            u = np.linalg.lstsq(np.c_[t[s[1]] - t[s[0]], t[s[2]] - t[s[0]]], foot - t[s[0]], rcond=None)[0]
            if u.min() >= 0 and u.sum() <= 1:
                rest = k
    Rt = between(rest, np.array([0, -1.0, 0]))
    r = t @ Rt.T
    xs = np.arange(-4, 12, 1.0)
    groove = max(r[np.abs(r[:, 0] - x) < 0.5][:, 2].min() for x in xs)
    m["talus length"] = float(r[:, 2].max() - groove)
    m["talus longest, with back process"] = float(np.ptp(r[:, 2]))
    m["talus width"] = float(np.ptp(r[:, 0]))
    m["talus height"] = float(np.ptp(r[:, 1]))
    n = normals(t, tf)
    top = t[(n[:, 1] > 0.8) & (t[:, 1] > t[:, 1].max() - 6)]
    mid = top[np.abs(top[:, 2] - (top[:, 2].max() + top[:, 2].min()) / 2) < 2]
    m["trochlea width, middle"] = float(np.ptp(mid[:, 0]))
    m["trochlea radius"] = float(G["radius"])
    nt = normals(ti, tif)
    roof = ti[(nt[:, 1] < -0.8) & (np.abs(ti[:, 2] - mid[:, 2].mean()) < 2) & (ti[:, 0] < mid[:, 0].max() + 3)]
    m["tibial width, middle"] = float(np.ptp(roof[:, 0]))
    m["joint line above medial malleolus tip"] = float(np.median(roof[:, 1]) - ti[:, 1].min())
    d = signed(mid, P["tibia"]["v"], P["tibia"]["f"])
    m["tibiotalar joint space"] = float(np.median(d))
    m["fibula tip below medial malleolus tip"] = float(ti[:, 1].min() - fi[:, 1].min())
    return m


def side(P):
    """Right side: with +x = the donor's left and +z = front, the fibula must be at -x, the medial malleolus at +x, the head in front and medial."""
    t, ti, fi = (P[b]["v"] for b in ("talus", "tibia", "fibula"))
    low = ti[ti[:, 1] < ti[:, 1].min() + 3].mean(0)
    hd = t[t[:, 2] > t[:, 2].max() - 3].mean(0)
    return {"fibulaLateral": bool(fi[:, 0].mean() < ti[:, 0].mean()), "medialMalleolusMedial": bool(low[0] > ti[:, 0].mean()),
            "talarHeadFrontAndMedial": bool(hd[2] > 15 and hd[0] > t[:, 0].mean()), "fibulaBehindTibia": bool(fi[:, 2].mean() < ti[:, 2].mean())}


def report():
    P, G, log, M, keys = pose()
    r = {"bones": {}, "pairs": {}}
    for b, p in P.items():
        r["bones"][b] = {**topology(p["v"], p["f"]), "selfIntersections": crossings(p["v"], p["f"]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)}
    for a, b in (("talus", "tibia"), ("talus", "fibula"), ("fibula", "tibia")):
        d = np.r_[signed(P[a]["v"], P[b]["v"], P[b]["f"]), signed(P[b]["v"], P[a]["v"], P[a]["f"])]
        r["pairs"][f"{a}-{b}"] = {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": crossings(P[a]["v"], P[a]["f"], P[b]["v"], P[b]["f"])}
    r["side"] = side(P)
    r["size"] = {}
    for k, x in measure(P, G).items():
        mean, sd, src = REF.get(k, (None, None, "no reference used"))
        r["size"][k] = {"mm": round(x, 1), "published": mean and f"{mean} ± {sd}", "sd": mean and round((x - mean) / sd, 1), "source": src}
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, log, _, _ = report()
    print(*log, sep="\n")
    print(json.dumps(r, indent=1, ensure_ascii=False))
    sys.exit(1 if r["fails"] else 0)
