"""Skull, stage 5: its own mesh check. qa.py and its rule for every other region (one piece, no tunnel) stay as they are.
A skull bone may have tunnels, and a temporal may have its styloid apart, but only as many as skull.json records, and every named opening must be open.
Run with the word test to prove that the check still catches damage."""
import importlib, json, sys
from concurrent.futures import ThreadPoolExecutor
from itertools import combinations
import numpy as np
import cranium, face, qa
from common import CFG
from pose import signed

openings = importlib.import_module("base-check").openings
CLEAN = ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")


def pieces():
    M, k = face.bones()
    J, kj = cranium.bones(["mandible", "hyoid-body", "hyoid-right-horn", "hyoid-left-horn"])
    M = {**{n: M[n] for n in CFG["shape"] if n in M}, **J}
    if set(M) != set(CFG["shape"]):
        sys.exit("skull.json's shape list and the built pieces differ")
    return M, {n: kj.get(n, k) for n in M}


def shape(m):
    """Mesh counts, the size of every loose part in ml, and tunnels: two per missing Euler step, summed over the parts."""
    v, f = np.asarray(m["v"], float), m["f"]
    t = qa.topology(v, f)
    lab = np.arange(len(v))
    while True:  # the lowest point number spreads over each part
        low = lab[f].min(1)
        new = lab.copy()
        np.minimum.at(new, f.ravel(), np.repeat(low, 3))
        if (new == lab).all():
            break
        lab = new
    ml = [round(qa.topology(v, f[lab[f[:, 0]] == p])["volumeMl"], 2) for p in np.unique(lab[f[:, 0]])]
    return {**t, "partsMl": sorted(ml, reverse=True), "tunnels": t["pieces"] - t["euler"] // 2, "selfIntersections": qa.crossings(v, f)}


def pair(a, b):
    """Overlap of two bones: faces that cross, and corners of one inside the other."""
    lo, hi = np.maximum(a["v"].min(0), b["v"].min(0)) - 2, np.minimum(a["v"].max(0), b["v"].max(0)) + 2
    if (lo > hi).any():
        return {"verticesInside": 0, "trianglesCrossing": 0, "closestMm": None}
    def near(m):
        t = m["v"][m["f"]]
        return m["f"][((t.min(1) <= hi) & (t.max(1) >= lo)).all(1)]
    v = lambda m: m["v"][((m["v"] >= lo) & (m["v"] <= hi)).all(1)]
    d = np.r_[signed(v(a), b["v"], b["f"]), signed(v(b), a["v"], a["f"]), 99.0]
    fa, fb = near(a), near(b)
    return {"verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(a["v"], fa, b["v"], fb) if len(fa) and len(fb) else 0, "closestMm": round(float(d.min()), 2)}


def judge(r):
    """What is wrong, in words. Empty means it passes."""
    bad = []
    for n, q in r["bones"].items():
        want = CFG["shape"][n]
        bad += [f"{n}: {k} {q[k]}" for k in CLEAN if q[k]]
        if q["pieces"] != want["pieces"]:
            bad.append(f"{n}: {q['pieces']} pieces, {want['pieces']} expected")
        if q["tunnels"] != want["tunnels"]:
            bad.append(f"{n}: {q['tunnels']} tunnels, {want['tunnels']} recorded")
        if q["volumeMl"] <= 0 or min(q["partsMl"]) <= 0:
            bad.append(f"{n}: inside out")
    bad += [f"{k}: overlap" for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]]
    bad += [f"{n}: closed" for n, q in r["openings"].items() if q["finished"] < 0.5 * q["ct"] or q["finished"] <= 0]
    return bad + [k for k, q in r["side"].items() if not q]


def report():
    M, keys = pieces()
    P = {n: {**m, "v": np.asarray(m["v"], float)} for n, m in M.items()}
    with ThreadPoolExecutor(4) as ex:
        r = {"bones": {n: {**q, "simplifyMaxMm": round(float(M[n]["simplifyMax"]), 3)} for n, q in zip(P, ex.map(shape, P.values()))}}
        two = list(combinations(P, 2))
        r["pairs"] = {"/".join(k): q for k, q in zip(two, ex.map(lambda k: pair(P[k[0]], P[k[1]]), two))}
    r["pairsTested"] = len(r["pairs"])
    r["pairs"] = {k: q for k, q in r["pairs"].items() if q["closestMm"] is not None and q["closestMm"] < 5 or q["verticesInside"] or q["trianglesCrossing"]}
    r["pairsNote"] = "all pairs tested; only those closer than 5 mm are listed"
    r["openings"] = openings(M)
    c = {n: p["v"].mean(0) for n, p in P.items()}
    r["side"] = {f"{n[:-6]}RightIsRight": bool(c[n][0] < c[n[:-5] + "left"][0]) for n in P if n.endswith("-right")}
    r["side"] |= {"noseInFrontOfOccipital": bool(c["nasal-right"][2] > c["occipital"][2]), "jawBelowFrontal": bool(c["mandible"][1] < c["frontal"][1]), "hyoidBelowJaw": bool(c["hyoid-body"][1] < c["mandible"][1])}
    r["triangles"] = sum(q["triangles"] for q in r["bones"].values())
    skull = np.vstack([p["v"] for n, p in P.items() if n != "mandible" and not n.startswith("hyoid")])
    r["size"] = {f"skull, {k}": {"mm": round(float(np.ptp(skull[:, i])), 1), "published": None, "sd": None, "source": "no reference used; as the head lay in the scanner"} for i, k in enumerate(("widest side to side", "tallest", "longest front to back"))}
    r["sizeNeedsDisposition"] = []
    r["fails"] = judge(r)
    for n in P:  # export.py reads the names from here; set last, because the build walks the same list
        CFG["bones"].setdefault(n, {})["node"] = n
        CFG["bones"][n]["side"] = next((s for s in ("right", "left") if s in n.split("-")), "midline")
    return r, P, ["kept exactly where the scanner had it: no turn, no scaling, no mirroring. Only moved to the frozen ribs' origin"], M, keys


def test():
    """Damage a small bone in five ways. Each must be caught, and the bone as built must pass."""
    m = {k: np.asarray(x) for k, x in pieces()[0]["nasal-right"].items() if k in ("v", "f")}
    v, f = m["v"].astype(float), m["f"]
    base = {"pairs": {}, "openings": {"x": {"ct": 1.0, "finished": 0.9}}, "side": {}}
    said = lambda v, f, **k: judge({**base, "bones": {"nasal-right": shape({"v": v, "f": f})}, **k})
    assert not said(v, f), "the bone as built must pass"
    small = v.mean(0) + (v - v.mean(0)) * 0.1 + [50, 0, 0]
    assert any("2 pieces" in x for x in said(np.vstack([v, small]), np.vstack([f, f + len(v)]))), "a loose part"
    assert any("openEdges" in x for x in said(v, f[1:])), "a missing face"
    t = np.array([(np.cos(a) * (3 + np.cos(b)), np.sin(a) * (3 + np.cos(b)), np.sin(b)) for a in np.arange(12) * np.pi / 6 for b in np.arange(8) * np.pi / 4])
    g = lambda i, j: (i % 12) * 8 + j % 8
    ring = np.array([x for i in range(12) for j in range(8) for x in ((g(i, j), g(i + 1, j), g(i + 1, j + 1)), (g(i, j), g(i + 1, j + 1), g(i, j + 1)))])
    assert any("1 tunnels" in x for x in said(t, ring)), "a tunnel nobody recorded"
    w = v.copy()
    w[f[0, 0]] = 2 * v.mean(0) - v[f[0, 0]] + [0, 0, 60]
    assert any("selfIntersections" in x for x in said(w, f)), "faces through each other"
    assert any("closed" in x for x in said(v, f, openings={"x": {"ct": 1.0, "finished": 0.0}})), "a canal shut"
    a = {"v": v, "f": f}
    assert pair(a, {"v": v + 0.3, "f": f})["trianglesCrossing"] and not pair(a, {"v": v + [100, 0, 0], "f": f})["trianglesCrossing"], "overlap"
    assert qa.topology(t, ring)["euler"] != 2, "the usual check would refuse a tunnel too"
    print("skull check: passes the bone as built, catches a loose part, a missing face, a tunnel, crossing faces, a shut canal and an overlap")


if __name__ == "__main__":
    if "test" in sys.argv:
        test()
        sys.exit()
    r = report()[0]
    for n, q in r["bones"].items():
        print(f"{n:17s}", " ".join(f"{k} {q[k]}" for k in ("triangles", "pieces", "tunnels", "partsMl", "volumeMl", "simplifyMaxMm", *CLEAN)))
    for n, q in r["openings"].items():
        print(f"{n:22s} CT {q['ct']}  full {q['full']}  finished {q['finished']}")
    print(json.dumps({k: r[k] for k in ("pairsTested", "side", "triangles", "size", "fails")}, indent=1))
    print("closest pair", min(((q["closestMm"], k) for k, q in r["pairs"].items())))
    sys.exit(1 if r["fails"] else 0)
