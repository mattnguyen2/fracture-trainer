"""Hindfoot and midfoot: pose, mesh checks and measurements. The six bones follow the FROZEN talus as one rigid block, so every
joint between them, and the subtalar joint, stays exactly as scanned. Never opens another model."""
import glob, json, os, struct, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from common import CACHE, CFG, HERE
from mesh import meshes
from pose import normals, signed
from qa import crossings, topology

# Published values: mean, SD, lowest, highest, source. "Out of range" counts as true when a paper gives no range.
CT_F = "Qiang 2014, CT, 96 women, doi 10.1186/1757-1146-7-19"
CUN = "2019 CT study, 100 feet, both sexes, doi 10.4081/or.2019.7876 (abstract)"
CUB = "2024, 50 right dry bones, sex unknown, doi 10.7759/cureus.51622"
REF = {
    "calcaneus axis length": (69.2, 1.9, 64.2, 74.3, CT_F),
    "calcaneus posterior facet height": (25.9, 1.1, 23.8, 28.2, CT_F),
    "calcaneus anterior process height": (24.4, 1.7, 22.4, 29.8, CT_F),
    "calcaneus Bohler angle (deg)": (30.7, 3.2, 23, 39, CT_F),
    "navicular width": (37.69, 3.54, 30.77, 45.78, "2026, 55 dry bones, sex unknown, doi 10.1007/s00264-026-06889-x"),
    "cuboid length": (33.72, 2.57, None, None, CUB),
    "cuboid breadth": (25.24, 2.67, None, None, CUB),
    "cuboid height": (22.36, 2.15, None, None, CUB),
    "medial-cuneiform length": (24.0, 2.4, None, None, CUN),
    "medial-cuneiform width": (17.3, 2.8, None, None, CUN),
    "medial-cuneiform height": (28.0, 3.4, None, None, CUN),
    "intermediate-cuneiform length": (18.2, 2.1, None, None, CUN),
    "intermediate-cuneiform width": (15.8, 2.1, None, None, CUN),
    "intermediate-cuneiform height": (22.5, 2.2, None, None, CUN),
    "lateral-cuneiform length": (26.4, 2.7, None, None, CUN),
    "lateral-cuneiform width": (17.2, 2.9, None, None, CUN),
    "lateral-cuneiform height": (22.8, 2.9, None, None, CUN),
}
PAIRS = [("calcaneus", "talus"), ("calcaneus", "fibula"), ("calcaneus", "tibia"), ("navicular", "talus"), ("calcaneus", "navicular"), ("calcaneus", "cuboid"),
         ("navicular", "cuboid"), ("navicular", "medial-cuneiform"), ("navicular", "intermediate-cuneiform"), ("navicular", "lateral-cuneiform"),
         ("medial-cuneiform", "intermediate-cuneiform"), ("intermediate-cuneiform", "lateral-cuneiform"), ("lateral-cuneiform", "cuboid")]


def judge(x, ref):
    """DECISIONS.md 2026-12-21: over 2 SD warns; over 3 SD and outside the published range fails."""
    mean, sd, lo, hi, _ = ref
    z = (x - mean) / sd
    out = lo is None or not lo <= x <= hi
    return round(z, 1), "fail" if abs(z) > 3 and out else "warn" if abs(z) > 2 else "pass"


def frozen():
    """The frozen ankle bones, in mm, and the rigid move that took the scanned talus to its frozen place."""
    man = json.load(open(os.path.join(HERE, "provenance", CFG["follow"]["region"] + ".json")))
    b = open(os.path.join(CACHE, "frozen", man["file"]), "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    doc, data = json.loads(b[20:20 + n]), b[28 + n:]
    def acc(i):
        a = doc["accessors"][i]
        v = doc["bufferViews"][a["bufferView"]]
        k = 3 if a["type"] == "VEC3" else 1
        return np.frombuffer(data, {5126: "<f4", 5123: "<u2"}[a["componentType"]], a["count"] * k, v["byteOffset"]).reshape(-1, k)
    F = {}
    for node in doc["nodes"]:
        p = doc["meshes"][node["mesh"]]["primitives"][0]
        F[node["extras"]["structure"]] = (acc(p["attributes"]["POSITION"]).astype(float) * 1000, acc(p["indices"]).reshape(-1, 3).astype(np.int64))
    c = F["talus"][0]
    for p in sorted(glob.glob(os.path.join(CACHE, "work", "mesh-talus-*.npz"))):  # the scan-position talus the frozen one came from
        a = np.load(p)["v"]
        if a.shape != c.shape:
            continue
        U, _, V = np.linalg.svd((a - a.mean(0)).T @ (c - c.mean(0)))
        R = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ V))]) @ V).T
        t = c.mean(0) - R @ a.mean(0)
        if np.abs(a @ R.T + t - c).max() < 0.001:
            break
    else:
        sys.exit("no cached talus matches the frozen one: run mesh.py for the ankle first")
    return F, R, t, man


def pose():
    M, keys = meshes()
    F, R, t, man = frozen()
    P = {b: {"v": m["v"] @ R.T + t, "vFull": m["vFull"] @ R.T + t, "f": m["f"], "fFull": m["fFull"]} for b, m in M.items()}
    return P, F, [f"all six bones: moved as one rigid block with the frozen talus of {man['file']}; joints between them stay as scanned"], M, keys


def facing(P, b, v, f, mm):
    """Vertices of bone b that face the neighbour and lie within mm of it: the joint surface."""
    x, n = P[b]["v"], normals(P[b]["v"], P[b]["f"])
    near = np.where(signed(x, v, f) < mm)[0]
    keep = [i for i in near if signed([x[i] + n[i] * 1.0], v, f)[0] < signed([x[i]], v, f)[0] - 0.6]
    return x[keep], n[keep]


def unit(a):
    return a / np.linalg.norm(a)


def measure(P, F):
    m, up = {}, np.array([0, 1.0, 0])
    ca = P["calcaneus"]["vFull"]
    axis = P["cuboid"]["v"].mean(0) - ca.mean(0)
    axis = unit(axis - up * (axis @ up))  # heel to cuboid, level
    # Calcaneus landmarks after Qiang 2014: A top of posterior facet, C and D top and bottom of the cuboid facet, E back point, F top of the tuberosity.
    cc, _ = facing(P, "calcaneus", P["cuboid"]["v"], P["cuboid"]["f"], 3)
    pf, _ = facing(P, "calcaneus", *F["talus"], 3)
    pf = pf[pf @ axis < np.median(ca @ axis) + 8]
    c, d, e, a = cc[cc[:, 1].argmax()], cc[cc[:, 1].argmin()], ca[(ca @ axis).argmin()], pf[pf[:, 1].argmax()]
    back = ca[ca @ axis < (ca @ axis).min() + 18]
    top = back[back[:, 1].argmax()]
    g = (c + d) / 2
    m["calcaneus axis length"] = np.linalg.norm(g - e)
    m["calcaneus longest"] = np.ptp(ca @ unit(g - e))
    m["calcaneus posterior facet height"] = np.linalg.norm(np.cross(a - e, unit(g - e)))
    m["calcaneus anterior process height"] = np.linalg.norm(c - d)
    m["calcaneus Bohler angle (deg)"] = 180 - np.degrees(np.arccos(unit(c - a) @ unit(top - a)))
    low = lambda s: s[s[:, 1].argmin()]
    s = ca @ axis
    h, q = low(ca[s < s.min() + 30]), low(ca[s > s.max() - 15])
    m["calcaneal pitch (deg)"] = np.degrees(np.arctan2(q[1] - h[1], (q - h) @ axis))
    na = P["navicular"]["vFull"]
    m["navicular width"] = np.ptp(na @ np.linalg.svd(na - na.mean(0), full_matrices=False)[2][0])
    cu = P["cuboid"]["vFull"]
    # Cuboid in its own frame, as calipers hold it: length square to the heel-bone facet, breadth square to the lateral cuneiform facet.
    l = unit(facing(P, "cuboid", P["calcaneus"]["v"], P["calcaneus"]["f"], 3)[1].mean(0))
    w = facing(P, "cuboid", P["lateral-cuneiform"]["v"], P["lateral-cuneiform"]["f"], 2.5)[1].mean(0)
    w = unit(w - l * (w @ l))
    m["cuboid length"], m["cuboid breadth"], m["cuboid height"] = np.ptp(cu @ l), np.ptp(cu @ w), np.ptp(cu @ np.cross(l, w))
    # Cuneiforms: length is square to the navicular facet; height is the longest direction across that; width is the third.
    for b in ("medial-cuneiform", "intermediate-cuneiform", "lateral-cuneiform"):
        _, n = facing(P, b, P["navicular"]["v"], P["navicular"]["f"], 2.5)
        l, v = unit(n.mean(0)), P[b]["vFull"]
        x = unit(np.cross(l, [1.0, 0.2, 0.1]))
        y = np.cross(l, x)
        turn = [np.cos(k) * x + np.sin(k) * y for k in np.radians(np.arange(0, 180, 2))]
        h = max(turn, key=lambda k: np.ptp(v @ k))
        m[f"{b} length"], m[f"{b} width"], m[f"{b} height"] = np.ptp(v @ l), np.ptp(v @ np.cross(l, h)), np.ptp(v @ h)
    return {k: float(x) for k, x in m.items()}


def side(P, F):
    """Right side: +x is the donor's left, so medial is +x and lateral is -x. +z is front."""
    c = {b: p["v"].mean(0) for b, p in P.items()} | {b: v.mean(0) for b, (v, _) in F.items()}
    ca = P["calcaneus"]["v"]
    shelf = ca[(ca[:, 1] > np.median(ca[:, 1])) & (ca[:, 0] > ca[:, 0].max() - 3)]
    return {"calcaneusBelowTalus": bool(c["calcaneus"][1] < c["talus"][1]), "navicularInFrontOfTalus": bool(c["navicular"][2] > c["talus"][2]),
            "cuboidLateralToNavicular": bool(c["cuboid"][0] < c["navicular"][0]), "cuneiformsInFrontOfNavicular": bool(all(c[b][2] > c["navicular"][2] for b in c if b.endswith("cuneiform"))),
            "cuneiformsMedialToLateral": bool(c["medial-cuneiform"][0] > c["intermediate-cuneiform"][0] > c["lateral-cuneiform"][0] > c["cuboid"][0]),
            "sustentaculumMedial": bool(len(shelf) and shelf[:, 0].mean() > c["calcaneus"][0])}


def report():
    P, F, log, M, keys = pose()
    r = {"bones": {}, "pairs": {}}
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | F
    def bone(b):
        return b, {**topology(*G[b]), "selfIntersections": crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)}
    def pair(ab):
        a, b = ab
        d = np.r_[signed(G[a][0], *G[b]), signed(G[b][0], *G[a])]
        return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": crossings(*G[a], *G[b])}
    with ThreadPoolExecutor(4) as ex:
        sizes = ex.submit(measure, P, F)
        r["bones"], r["pairs"] = dict(ex.map(bone, P)), dict(ex.map(pair, PAIRS))
    r["side"], r["size"] = side(P, F), {}
    for k, x in sizes.result().items():
        ref = REF.get(k)
        z, verdict = judge(x, ref) if ref else (None, None)
        r["size"][k] = {"mm": round(x, 1), "published": ref and f"{ref[0]} ± {ref[1]}" + (f" (range {ref[2]} to {ref[3]})" if ref[2] else ""), "sd": z, "verdict": verdict, "source": ref[4] if ref else "no reference used"}
    r["sizeNeedsDisposition"] = [k for k, q in r["size"].items() if q["verdict"] == "fail"]
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


if __name__ == "__main__":
    r, _, log, _, _ = report()
    print(*log, sep="\n")
    for k in ("bones", "pairs", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["side"], "\nFAILS", r["fails"], "\nNEEDS DISPOSITION", r["sizeNeedsDisposition"])
    sys.exit(1 if r["fails"] else 0)
