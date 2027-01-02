"""Light body for the full-skeleton view (specs/full-skeleton-view.md sections 14, 17 and 41): her bones with her whole spine, C1 to V6. Mirrors the left side, simplifies every bone and checks the result.
Run: step.sh pelvis-hip light.py after assemble.py, then light.py render for pictures. Frozen files are only read. The GLB goes to the cache's assembly/next/ folder, the numbers to light-body-next.json here.
light-body.json and assembly/light-body.* belong to the last body that passed the phone test. They are only read: no region may lose more detail than it does there.
Triangle limit: everything drawn counts, so the mirrored left side is inside it."""
import json, os, struct, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from itertools import combinations
import numpy as np
import scipy.ndimage as nd
import vtk
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy
import qa
from assemble import CHEST, HER_SPINE, LEG, OUT, TWICE, between, pair, slice_reader
from common import CACHE, HERE, sha_file
from forefoot import read_frozen
from mesh import arrays, poly, run, volume, volume_sign
from pose import normals
from thigh import tidy

LIMIT = 40000
NEXT = f"{OUT}/next"
TRIM_GAP = 0.5  # mm the trimmed left cartilage keeps from the sternum and the right cartilage: the same gap the frozen right side was built with
# target: (label, region it opens, bones, mirrored on which plane). Exact names, or a prefix ending in *.
T = {
    "cranium": ("Cranium", "skull", None, None),  # None: every skull piece no other target takes
    "mandible": ("Mandible", "skull", ["mandible"], None),
    "hyoid": ("Hyoid", "skull", ["hyoid-*"], None),  # drawn, not a tap target
    "sternum": ("Sternum", "ribs-sternum", ["manubrium", "sternal-body"], None),
    "ribs": ("Ribs", "ribs-sternum", ["rib*"], "chest"),
    "rib-cartilage": ("Rib cartilage", "ribs-sternum", ["cartilage*"], None),  # its left side is a trimmed mesh of its own, see trim()
    "clavicle": ("Clavicle", "shoulder-arm", ["clavicle"], "chest"),
    "scapula": ("Scapula", "shoulder-arm", ["scapula"], "chest"),
    "humerus": ("Humerus", "shoulder-arm", ["humerus"], "chest"),
    "radius": ("Radius", "elbow-forearm", ["radius"], "chest"),
    "ulna": ("Ulna", "elbow-forearm", ["ulna"], "chest"),
    "hand": ("Hand and wrist", "wrist-hand", None, "chest"),
    "hip-bone-right": ("Right hip bone", "pelvis-hip", ["hip-bone"], None),
    "hip-bone-left": ("Left hip bone", "pelvis-hip", ["left-hip-bone"], None),
    "sacrum": ("Sacrum and coccyx", "pelvis-hip", ["sacrum", "coccyx"], None),
    "femur": ("Femur", "thigh-knee", ["femur"], "hip"),
    "patella": ("Kneecap", "patella", ["patella"], "hip"),
    "tibia": ("Tibia", "leg", ["tibia"], "hip"),
    "fibula": ("Fibula", "leg", ["fibula"], "hip"),
    "foot": ("Foot", "leg", None, "hip"),
    "neck": ("Neck, C1 to C7", "neck", ["her-c*"], None),
    "upper-spine": ("Upper spine, T1 to T9", "upper-spine", ["her-t*"], None),
    "lumbar": ("Lower spine, T10 to T12 and V1 to V6. Levels of V1 to V6 not settled.", "lumbar", ["her-t*", "v*"], None),
}
SPINE = {r: "neck" if r[0] == "c" else "lumbar" if r in ("t10", "t11", "t12", "lumbar") else "upper-spine" for r in HER_SPINE}  # frozen file: the region of the app that holds it
V = [f"v{n}" for n in range(1, 7)]
HOME = {"cranium": ["skull"], "rib-cartilage": ["rib-cartilage"], "hand": ["wrist-hand"], "foot": ["ankle", "hindfoot", "forefoot"]}
# Tiers as Mathew accepted them (spec section 5), not the frozen files' "Proposed".
TIER_C = ["rib11", "third-toe-middle-phalanx", "third-toe-distal-phalanx", "fourth-toe-middle-phalanx", "fourth-toe-distal-phalanx",
          "ethmoid", "lacrimal-right", "lacrimal-left", "concha-right", "concha-left", "vomer",
          "cartilage1", "cartilage4", "cartilage6", "cartilage7", "cartilage8", "cartilage9", "cartilage10"]  # 4, 6 and 7 are traced; Mathew, 2026-12-25: treat as Tier C
TIER_C_EDGE = ["trapezoid", "metacarpal-2", "finger-5-middle-phalanx", "finger-5-distal-phalanx", "palatine-right", "palatine-left",
               "rib1", "rib6", "rib7", "rib8", "rib9",
               *(f"her-{r}" for r in HER_SPINE[:-1]), "v1", "v2", "v4", "v5", "v6"]  # vertebrae: Tier C zones only, split off as a piece of their own: see zone()
PIECES = {"temporal-right": 2, "temporal-left": 2}  # the styloid tips
tree = lambda v, f: {"v": v, "f": f, "tree": cKDTree(v)}
tri = lambda G: int(sum(len(m["f"]) for m in G))


def masters():
    """Every bone once, in the body frame, straight from the frozen files. read_frozen stops on a wrong hash."""
    A = json.load(open(f"{HERE}/assembly.json"))
    M = np.array(A["legToBody"]).reshape(4, 4).T
    got, mans = {}, {}
    for r in LEG + CHEST:
        F, mans[r] = read_frozen(f"own-{r}")
        move = (lambda v: v @ M[:3, :3].T + M[:3, 3] * 1000) if r in LEG else (lambda v: v)
        got.setdefault(SPINE.get(r, r), {}).update({n: tree(move(v), f) for n, (v, f) in F.items() if n not in TWICE.get(r, [])})
    return got, mans


def targets(R):
    """Which bones each target holds."""
    named = {}
    hit = lambda n, pats: any(n == p or (p[-1] == "*" and n.startswith(p[:-1])) for p in pats)
    regions = {t: HOME.get(t, [T[t][1]]) for t in T}
    for t, (_, _, pats, _) in T.items():
        if pats:
            named[t] = [n for r in regions[t] for n in R[r] if hit(n, pats)]
    taken = {n for b in named.values() for n in b}
    for t in T:
        named.setdefault(t, [n for r in regions[t] for n in R[r] if n not in taken])
    out = {t: named[t] for t in T}
    assert sorted(n for b in out.values() for n in b) == sorted(n for r in R.values() for n in r), "a bone is missing or in two targets"
    return out


def reflect(m, plane):
    n, d = plane
    return tree(m["v"] - 2 * np.outer(m["v"] @ n - d, n), m["f"][:, ::-1])


def column(plane):
    """The reflection in metres, in the order three.js Matrix4.fromArray reads."""
    n, d = plane
    M = np.eye(4)
    M[:3, :3] -= 2 * np.outer(n, n)
    M[:3, 3] = 2 * d * n / 1000
    return [round(float(x), 9) + 0.0 for x in M.T.ravel()]


def fit(src, dst, direction=None):
    """The plane that lays src's mirror image on dst: point to surface, least squares. With a direction, only the position is fitted."""
    a, b = np.vstack([m["v"][::5] for m in src]), np.vstack([m["v"] for m in dst])
    nb, near = np.vstack([normals(m["v"], m["f"]) for m in dst]), cKDTree(b)
    def plane(x):
        if direction is not None:
            return direction, x[0]
        return np.array([np.cos(x[0]) * np.cos(x[1]), np.sin(x[0]), np.cos(x[0]) * np.sin(x[1])]), x[2]
    def off(x):
        n, d = plane(x)
        q = a - 2 * np.outer(a @ n - d, n)
        i = near.query(q)[1]
        return np.einsum("ij,ij->i", q - b[i], nb[i])
    mid = (a[:, 0].mean() + b[:, 0].mean()) / 2
    r = least_squares(off, [mid] if direction is not None else [0, 0, mid], loss="soft_l1", x_scale=1.0 if direction is not None else [0.01, 0.01, 1])
    return *plane(r.x), round(float(np.median(np.abs(r.fun))), 2)


def left_on_scan(sets, planes):
    """Her real left side is in the CT though it was never built. Median distance, mm, from each mirrored set to the nearest dense voxel left of the midline."""
    kept = f"{OUT}/left-bone-on-ct.npy"  # reading the slices is most of a run, and they never change
    if not os.path.exists(kept):
        get, pts = slice_reader(), []
        for z in range(1240, 1980, 3):
            img, fov, px = get(z)
            r, c = np.nonzero(img[::2, ::2] >= 250)
            x = (c * 2 + 0.5) * px - fov / 2 + 5.15625  # the same table to body numbers as assemble.on_scan
            pts.append(np.c_[x, np.full(len(r), 1312.0 - z), -37.96875 - ((r * 2 + 0.5) * px - fov / 2)][x > 15])
        np.save(kept, np.vstack(pts))
    near = cKDTree(np.load(kept))
    return {k: {s: round(float(np.median(near.query(np.vstack([reflect(m, p)["v"][::9] for m in G]))[0])), 1) for s, G in sets.items()} for k, p in planes.items()}


def trim(m, others, plane):
    """A mirrored cartilage with everything taken off that lies within TRIM_GAP of the others (sternum, right cartilage) or past the midline. Untouched when nothing does."""
    n, d = plane
    near = [o for o in others if (np.maximum(m["v"].min(0), o["v"].min(0)) - np.minimum(m["v"].max(0), o["v"].max(0)) < TRIM_GAP).all()]
    if (m["v"] @ n - d).min() >= TRIM_GAP / 2 and not any(x["verticesInside"] or x["trianglesCrossing"] for x in (pair(m, o) for o in near)):
        return m, None
    h = 0.5
    lo = m["v"].min(0) - 4 * h
    shape = np.ceil((m["v"].max(0) + 4 * h - lo) / h).astype(int) + 1
    p = np.stack(np.meshgrid(*(np.arange(k) for k in shape), indexing="ij"), -1).reshape(-1, 3) * h + lo
    f = distance(p, m)
    for o in near:
        i = np.nonzero(f < 1)[0]
        f[i] = np.maximum(f[i], TRIM_GAP - distance(p[i], o))
    f = np.maximum(f, TRIM_GAP / 2 - (p @ n - d)).reshape(shape)
    solid = f < 0
    core = nd.binary_dilation(nd.binary_opening(solid, iterations=2), iterations=2)  # cutting leaves slivers under about 2 mm, which would fold when simplified
    f[solid & ~core] = 0.1
    im = vtk.vtkImageData()
    im.SetDimensions(*(int(k) for k in shape))
    im.GetPointData().SetScalars(numpy_to_vtk(f.transpose(2, 1, 0).ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, 0.0)
    fe.Update()
    v, t = arrays(run(vtk.vtkCleanPolyData, run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    v = v * h + lo
    g = simplify({"v": v, "f": t if volume_sign(v, t) > 0 else t[:, ::-1]}, 2 * len(m["f"]))  # the grid is far denser than the frozen bones, and every check after this pays for it
    g = tree(g["v"], g["f"])
    was, now = volume(poly(m["v"], m["f"])), volume(poly(g["v"], g["f"]))
    return g, {"volumeMl before, after": [round(was, 2), round(now, 2)], "pastMidlineMm": round(max(0.0, float(d - (m["v"] @ n).min())), 2)}


def by_piece(how):
    """Loose pieces (the styloid tips) go one by one, or the simplifier drops them."""
    def run_(m, n):
        a = m["f"]
        lab = connected_components(coo_matrix((np.ones(2 * len(a)), (np.r_[a[:, 0], a[:, 1]], np.r_[a[:, 1], a[:, 2]])), shape=(len(m["v"]),) * 2), directed=False)[1][a[:, 0]]
        if len(np.unique(lab)) == 1:
            return how(m, n)
        got = [how({"v": m["v"], "f": a[lab == k]}, max(40, int(n * (lab == k).mean()))) for k in np.unique(lab)]
        off = np.cumsum([0] + [len(g["v"]) for g in got])
        return {"v": np.vstack([g["v"] for g in got]), "f": np.vstack([g["f"] + o for g, o in zip(got, off)])}
    return run_


@by_piece
def simplify(m, n):
    with tempfile.TemporaryDirectory() as d:
        m["v"].astype("<f4").tofile(d + "/v"), m["f"].astype("<u4").tofile(d + "/f")
        subprocess.run(["node", f"{HERE}/simplify.mjs", d + "/v", d + "/f", f"{n}:0.2", d + "/o"], check=True, capture_output=True)
        f = np.fromfile(d + "/o", "<u4").reshape(-1, 3).astype(np.int64)
    k, i = np.unique(f, return_inverse=True)
    return {"v": m["v"][k].copy(), "f": i.reshape(-1, 3)}


@by_piece
def lite(m, n):
    """About half the loss of simplify() at the same count, because corners may move. On some thin skull plates it opens holes: see choose()."""
    p = run(vtk.vtkCleanPolyData, run(vtk.vtkQuadricDecimation, poly(m["v"], m["f"]), TargetReduction=1 - n / len(m["f"]), VolumePreservation=1))
    return dict(zip("vf", tidy(*arrays(p))[:2]))


area = lambda m, k=slice(None): float(np.linalg.norm(np.cross(m["v"][m["f"][k, 1]] - m["v"][m["f"][k, 0]], m["v"][m["f"][k, 2]] - m["v"][m["f"][k, 0]]), axis=1).sum() / 2)


def flaws(g):
    """What must not get worse: holes, pinched edges, and handles or pieces won or lost (euler)."""
    q = qa.topology(g["v"], g["f"])
    return q["openEdges"], q["nonManifoldEdges"], q["euler"]


def choose(m, n):
    """lite() where the mesh stays whole, else the cleaner of the two simplifiers."""
    whole = flaws(m)[2]
    for k in (1, 1.03, 0.97, 1.06, 0.94):  # a slightly different count often avoids a pinched edge
        a = lite(m, int(n * k))
        if flaws(a) == (0, 0, whole):
            return a
    a, b = lite(m, n), simplify(m, n)
    gaps, pinched, e = flaws(a)
    return a if not gaps and (pinched, abs(e - whole)) <= (flaws(b)[1], abs(flaws(b)[2] - whole)) else b


def shares(M, old, side, skull):
    """Triangles per bone for the least loss: total loss is the sum over bones of area x mean loss, and the limit counts a mirrored bone twice.
    Three sizes of each bone give its curve, loss = c / n^p. The best split is where one more triangle buys the same everywhere.
    Three rules on top: no bone loses more than it did in the body the phone passed, a vertebra keeps its canal and artery holes open,
    and the skull keeps its count, because most of its surface is inside and never seen."""
    pick = [n for n in M if n not in skull]
    base = {n: len(old[f"{n}.f"]) if f"{n}.f" in old else 400 for n in pick}
    def curve(n):
        d = [(len(g["f"]), loss(M[n], g)) for g in (lite(M[n], int(max(base[n], 100) * k)) for k in (0.45, 0.7, 1.0))]
        line = lambda f: np.polyfit(np.log([k for k, _ in d]), np.log([f(x) for _, x in d]), 1)
        mean, p95 = line(np.mean), line(lambda x: np.percentile(x, 95))
        least = 40.0
        if f"{n}.f" in old:
            was = loss(M[n], {"v": old[f"{n}.v"], "f": old[f"{n}.f"]})
            least = max(least, *(np.exp((np.log(goal) - q[1]) / q[0]) for q, goal in ((mean, was.mean()), (p95, np.percentile(was, 95)))))
        if n in V:
            least = base[n] * 1.06  # V1 to V6 came from lite() already, so only more triangles keep them where they were
        if n.startswith("her-"):
            least = next(k for k in range(160, 1000, 20) if any(flaws(f(M[n], k)) == flaws(M[n]) for f in (lite, simplify)))
        return -mean[0], np.exp(mean[1]) * area(M[n]), least if n in V or n.startswith("her-") else min(least, base[n])
    with ThreadPoolExecutor(8) as ex:
        C = dict(zip(pick, ex.map(curve, pick)))
    room = LIMIT - 120 - sum(len(old[f"{n}.f"]) for n in skull)
    at = lambda price: {n: max(least, (c * p / price) ** (1 / (p + 1))) for n, (p, c, least) in C.items()}
    lo, hi = 1e-9, 1e9
    for _ in range(100):
        mid = (lo * hi) ** 0.5
        lo, hi = (mid, hi) if sum(k * (2 if side[n] else 1) for n, k in at(mid).items()) > room else (lo, mid)
    return {n: int(k) for n, k in at(hi).items()} | {n: len(old[f"{n}.f"]) for n in skull}


def frozen_zones(man):
    """Which triangles of each frozen vertebra are Tier C, from the ranges in the uncompressed file."""
    b = open(f"{CACHE}/frozen/{man['file']}", "rb").read()
    out = {}
    for q in json.loads(b[20:20 + struct.unpack("<I", b[12:16])[0]])["nodes"]:
        out[q["extras"]["structure"]] = np.concatenate([np.arange(z["first"], z["first"] + z["count"]) for z in q["extras"]["zones"].values() if z["tier"] == "C"] or [np.zeros(0, int)])
    return out


def zone(m, full, c):
    """Triangles of the light bone m that touch the Tier C zone c of the frozen bone. Any part is enough, so the zone is never smaller than the frozen one."""
    w = np.array([(i, j, 9 - i - j) for i in range(10) for j in range(10 - i)]) / 9
    loc = vtk.vtkStaticCellLocator()
    loc.SetDataSet(poly(full["v"], full["f"]))
    loc.BuildLocator()
    hit, k = np.isin(np.arange(len(full["f"])), c), np.zeros(len(m["f"]), bool)
    q, cell, sub, d = [0.0] * 3, vtk.reference(0), vtk.reference(0), vtk.reference(0.0)
    for i, t in enumerate(np.einsum("jk,ikl->ijl", w, m["v"][m["f"]])):
        for p in t:
            loc.FindClosestPoint(p, q, cell, sub, d)
            if hit[int(cell)]:
                k[i] = True
                break
    return k


def distance(points, m):
    """Signed distance to a closed mesh, mm, negative inside."""
    d = vtk.vtkImplicitPolyDataDistance()
    d.SetInput(poly(m["v"], m["f"]))
    o = vtk.vtkDoubleArray()
    d.EvaluateFunction(numpy_to_vtk(np.ascontiguousarray(points, float), deep=1), o)
    return vtk_to_numpy(o).copy()


def crossing(a, b):
    lo, hi = np.maximum(a["v"].min(0), b["v"].min(0)), np.minimum(a["v"].max(0), b["v"].max(0))
    if (lo > hi).any():
        return 0
    near = lambda m: m["f"][((m["v"][m["f"]].min(1) <= hi) & (m["v"][m["f"]].max(1) >= lo)).all(1)]
    fa, fb = near(a), near(b)
    return qa.crossings(a["v"], fa, b["v"], fb) if len(fa) and len(fb) else 0


def pairs(L, side, planes):
    """Every pair that is drawn, as (name, left?). A pair whose two bones are mirrored on one plane is left out: it is its right pair again."""
    real = [(n, False) for n in L]
    left = [(n, True) for n in L if side[n]]
    return list(combinations(real, 2)) + [(a, b) for a in left for b in real] + [(a, b) for a, b in combinations(left, 2) if side[a[0]] != side[b[0]]]


def overlaps(L, side, planes, moved=None):
    """With moved, only the pairs that hold one of those bones."""
    drawn = {(n, False): m for n, m in L.items()} | {(n, True): reflect(m, planes[side[n]]) for n, m in L.items() if side[n]}
    todo = [p for p in pairs(L, side, planes) if moved is None or p[0][0] in moved or p[1][0] in moved]
    with ThreadPoolExecutor(8) as ex:
        return {p: c for p, c in zip(todo, ex.map(lambda p: crossing(drawn[p[0]], drawn[p[1]]), todo)) if c}


def part(L, side, planes, seams, rounds=60):
    """Simplifying lets close joints touch. Where two bones cross, the corners of the crossing triangles step 0.1 mm back into their own bone, until nothing crosses.
    A step can only open a gap, and a mirrored bone steps back on both sides at once.
    Skull plates are left alone: they meet at seams inside one target, and inside or outside cannot be told reliably on them."""
    moved = None
    for k in range(rounds):
        bad = [p for p in overlaps(L, side, planes, moved) if not {p[0][0], p[1][0]} <= seams]  # a pair with no moved bone was clear already
        if not bad:
            break
        moved = {n for p in bad for n, _ in p}
        back = {n: [] for n in moved}
        for p in bad:
            A, B = (reflect(L[n], planes[side[n]]) if left else L[n] for n, left in p)
            w = qa.crossings(A["v"], A["f"], B["v"], B["f"], which=True)
            back[p[0][0]].append(A["f"][w[:, 0]].ravel())
            back[p[1][0]].append(B["f"][w[:, 1]].ravel())
        for n, i in back.items():
            i = np.unique(np.concatenate(i))
            L[n]["v"][i] -= 0.1 * normals(L[n]["v"], L[n]["f"])[i]
    return overlaps(L, side, planes), k


def loss(master, light):
    d = np.r_[np.abs(distance(master["v"], light)), np.abs(distance(light["v"], master))]
    return d


def main():
    os.makedirs(NEXT, exist_ok=True)
    step = lambda what: print(time.strftime('%T'), what, file=sys.stderr, flush=True)
    R, mans = masters()
    M = {n: m for r in R for n, m in R[r].items()}
    held = targets(R)
    side = {n: T[t][3] for t, b in held.items() for n in b}
    her = dict(M)

    out = {}

    # 1. Mirror planes, on the full-detail bones
    hn, hd, hr = fit([M["hip-bone"]], [M["left-hip-bone"]])
    breast = [M["manubrium"], M["sternal-body"]]
    own = fit(breast, breast)
    _, cd, cr = fit(breast, breast, direction=hn)
    planes = {"hip": (hn, hd), "chest": (hn, cd)}
    say = lambda n, d, r: {"normal": [round(float(x), 6) for x in n], "offsetMm": round(float(d), 3), "medianMissMm": r}
    sets = {"ribs": [M[n] for n in held["ribs"]], "shoulder and arm": [M[n] for n in ("clavicle", "scapula", "humerus")], "forearm": [M["radius"], M["ulna"]], "hand": [M[n] for n in held["hand"]]}
    out["mirror"] = {"hip": {**say(hn, hd, hr), "matrix": column(planes["hip"]), "fittedTo": "the two real hip bones"},
                     "chest": {**say(hn, cd, cr), "matrix": column(planes["chest"]), "fittedTo": "the sternum, sideways only; direction from the hip plane"},
                     "rejected: sternum alone": say(*own), "leftSideOnScanMedianMm": left_on_scan(sets, {"chest": planes["chest"], "sternum alone": own[:2], "hip": planes["hip"]})}
    step("planes fitted")
    # Mirrored cartilage cuts into the sternum and the right cartilage, so it becomes a trimmed mesh of its own. The right side is only read.
    left_c, middle, off = {}, breast + [M[n] for n in held["rib-cartilage"]], {}
    for n in held["rib-cartilage"]:  # one at a time: the distances already use every core
        left_c[n + "-left"], cut_off = trim(reflect(M[n], planes["chest"]), middle, planes["chest"])
        if cut_off:
            off[n] = cut_off
    step("cartilage trimmed")
    apart = between(left_c, {n: her[n] for n in her})
    out["cartilageTrim"] = {"gapMm": TRIM_GAP, "trimmed": off, "untouched": [n for n in held["rib-cartilage"] if n not in off],
                            "overlaps": {k: x for k, x in apart if x["verticesInside"] or x["trianglesCrossing"]}, "closest": {k: x["closestMm"] for k, x in apart[:3]},
                            "sternumGapMm": {n: min(pair(left_c[n + "-left"], b)["closestMm"] for b in breast) for n in held["rib-cartilage"][:7]},
                            "nearestToMidlineMm": round(float(min((m["v"] @ hn - cd).min() for m in left_c.values())), 2)}
    assert not out["cartilageTrim"]["overlaps"], f"the trimmed cartilage still overlaps: {out['cartilageTrim']['overlaps']}"
    assert not (q := {(a, b): c for a, b in combinations(left_c, 2) if (c := crossing(left_c[a], left_c[b]))}), f"trimmed cartilages overlap: {q}"
    R["rib-cartilage"] |= left_c
    M |= left_c
    her |= left_c
    held["rib-cartilage-left"] = list(left_c)
    side |= {n: None for n in left_c}

    step("trim checked")
    full = {}
    for s, others in (("hip", her), ("chest", {**her, **{n + " (left)": reflect(m, planes["hip"]) for n, m in her.items() if side[n] == "hip"}})):
        q = between({n + " (left)": reflect(m, planes[s]) for n, m in her.items() if side[n] == s}, others)
        full[s] = {"overlaps": {k: x for k, x in q if x["verticesInside"] or x["trianglesCrossing"]}, "closest": {k: x["closestMm"] for k, x in q[:3]}}
    out["mirror"]["fullDetailCheck"] = full
    assert not any(x["overlaps"] for x in full.values()), "the mirrored full-detail bones overlap"

    step("mirror checked")
    # 2. Simplify
    old = np.load(f"{OUT}/light-body.npz")
    want = shares(M, old, side, held["cranium"])
    step("shares found")
    with ThreadPoolExecutor(8) as ex:
        L = dict(zip(want, ex.map(lambda n: choose(M[n], want[n]), want)))
    step("simplified")
    before = overlaps(L, side, planes)
    after, rounds = part(L, side, planes, set(held["cranium"]))
    seams = {p: c for p, c in after.items() if {p[0][0], p[1][0]} <= set(held["cranium"])}
    name = lambda p: "/".join(n + (" (left)" if l else "") for n, l in p)
    put = lambda q: reflect(L[q[0]], planes[side[q[0]]]) if q[1] else L[q[0]]
    deep = lambda p: round(float(-min(distance(put(a)["v"], put(b)).min() for a, b in (p, p[::-1]))), 2)
    assert not any(a[1] or b[1] for a, b in after), f"mirroring made bones overlap: {[(name(p), c, deep(p)) for p, c in after.items() if p not in seams]}"  # so every pair left is two right or middle bones
    out["overlaps"] = {"pairsTouchingAfterSimplifying": len(before), "ofThoseFromMirroring": sum(a[1] or b[1] for a, b in before), "roundsOfSteppingBack": rounds,
                       "left": {name(p): {"trianglesCrossing": c, "deepestMm": max(0.0, deep(p))} for p, c in after.items() if p not in seams}, "skullPlatesTouchingAtSeams": len(seams), "leftFromMirroring": sum(a[1] or b[1] for a, b in after)}
    step("overlaps cleared")
    # 3. Numbers per target and per region
    with ThreadPoolExecutor(8) as ex:
        miss, form = dict(zip(L, ex.map(lambda n: loss(M[n], L[n]), L))), {}
    for n, m in L.items():
        q = {**qa.topology(m["v"], m["f"]), "selfIntersections": qa.crossings(m["v"], m["f"])}
        if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")):
            form[n] = {k: q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections") if q[k]}
        assert q["pieces"] >= PIECES.get(n, 1), f"{n} lost a loose piece"
    mm = lambda d: {"meanMm": round(float(d.mean()), 2), "p95Mm": round(float(np.percentile(d, 95)), 2), "maxMm": round(float(d.max()), 2)}
    out["loss"] = {r: {"fullTriangles": tri(M[n] for n in R[r] if n in L), "lightTriangles": tri(L[n] for n in R[r] if n in L), **mm(np.concatenate([miss[n] for n in R[r] if n in L])),
                       "worstBone": max((n for n in R[r] if n in L), key=lambda n: miss[n].max())} for r in R}
    out["meshFlaws"] = form
    out["tierC"], out["tierCEdge"] = TIER_C, TIER_C_EDGE
    assert set(TIER_C + TIER_C_EDGE) <= set(L), "a Tier C bone is missing"

    # 4. One file: the left side is a second node on the same mesh, so it adds almost no bytes
    meshes, nodes = {}, []
    C = {n: c for r in HER_SPINE for n, c in frozen_zones(mans[r]).items()}
    Z = dict(zip(C, map(lambda n: zone(L[n], M[n], C[n]), C)))
    out["tierCZones"] = {n: {"triangles": int(Z[n].sum()), "areaMm2": round(area(L[n], Z[n])), "frozenAreaMm2": round(area(M[n], C[n]))} for n in C}
    for t, (label, opens, _, plane) in T.items():
        b = [n for n in held[t] if n in L]
        off = np.cumsum([0] + [len(L[n]["v"]) for n in b])
        meshes[t] = {"v": (np.vstack([L[n]["v"] for n in b]) / 1000).ravel().tolist(), "n": np.vstack([normals(L[n]["v"], L[n]["f"]) for n in b]).ravel().tolist(),
                     "f": np.vstack([L[n]["f"] + o for n, o in zip(b, off)]).ravel().tolist()}
        base = {"target": t, "opens": opens, "bones": b, "tierC": [n for n in b if n in TIER_C], "tierCEdge": [n for n in b if n in TIER_C_EDGE], "tappable": t != "hyoid"}
        if t in SPINE.values():  # compression reorders triangles, so the zones leave as a piece of their own
            meshes[t]["tierC"] = np.concatenate([Z[n] for n in b]).tolist()
            base["tierCTriangles"] = sum(meshes[t]["tierC"])
        her_ = {**base, "donor": "Visible Human Female"}
        nodes.append({"name": t, "mesh": t, "extras": {**her_, "label": label, "mirrored": False, **({"side": "right"} if plane else {})}})
        if t == "rib-cartilage":
            b = held[t + "-left"]
            off = np.cumsum([0] + [len(L[n]["v"]) for n in b])
            meshes[t + "-left"] = {"v": (np.vstack([L[n]["v"] for n in b]) / 1000).ravel().tolist(), "n": np.vstack([normals(L[n]["v"], L[n]["f"]) for n in b]).ravel().tolist(),
                                   "f": np.vstack([L[n]["f"] + o for n, o in zip(b, off)]).ravel().tolist()}
            nodes.append({"name": t + "-left", "mesh": t + "-left", "extras": {**her_, "label": label + ", left. Mirrored from the right, trimmed at the sternum.", "mirrored": True, "trimmed": True, "side": "left", "plane": "chest"}})
        if plane:
            nodes.append({"name": t + "-left", "mesh": t, "matrix": out["mirror"][plane]["matrix"], "extras": {**her_, "label": label + ", left. Mirrored from the right.", "mirrored": True, "side": "left", "plane": plane}})
    out["nodes"] = [{"name": q["name"], "triangles": len(meshes[q["mesh"]]["f"]) // 3, **q["extras"]} for q in nodes]
    credit = json.load(open(f"{HERE}/pelvis-hip.json"))["source"]["credit"]
    json.dump({"copyright": f"(c) 2026 Mathew Nguyen. All rights reserved. {credit}.", "meshes": meshes, "nodes": nodes}, open(f"{NEXT}/light-body.json", "w"))
    out["file"] = json.loads(subprocess.run(["node", f"{HERE}/light-pack.mjs", NEXT], check=True, capture_output=True, text=True).stdout.splitlines()[-1])
    out["triangles"] = {"stored": tri(L.values()), "drawnRightAndMiddle": tri(L[n] for n in L if n not in left_c), "drawnMirrored": tri(L[n] for n in L if side[n] or n in left_c),
                        "drawn": sum(q["triangles"] for q in out["nodes"]), "limit": LIMIT}
    old_loss = json.load(open(f"{HERE}/light-body.json"))["loss"]
    out["lossOfBonesItHad"] = {r: mm(np.concatenate([miss[n] for n in R[r] if f"{n}.f" in old])) for r in R if any(f"{n}.f" in old for n in R[r])}  # V1 to V6 without T10 to T12
    worse = {r: [(k, old_loss[r][k], x[k]) for k in ("meanMm", "p95Mm") if x[k] > old_loss[r][k]] for r, x in out["lossOfBonesItHad"].items()}
    assert not any(worse.values()), f"a region lost detail: {worse}"
    assert out["triangles"]["drawn"] == out["file"]["drawnTriangles"] < LIMIT, f"over the limit: {out['triangles']}"
    v = np.vstack([L[n]["v"] for n in L] + [reflect(L[n], planes[side[n]])["v"] for n in L if side[n]])
    out["boundsMm"] = {"min": np.round(v.min(0)).tolist(), "max": np.round(v.max(0)).tolist()}
    out["frozen"] = {mans[r]["file"]: sha_file(f"{CACHE}/frozen/{mans[r]['file']}") for r in mans}
    assert all(out["frozen"][x["file"]] == x["sha256"] for x in mans.values()), "a frozen file changed"
    with open(f"{HERE}/light-body-next.json", "w") as f:
        f.write(json.dumps(out, indent=1) + "\n")
    np.savez(f"{NEXT}/light-body.npz", **{f"{n}.{k}": L[n][k] for n in L for k in "vf"}, planes=np.array([[*p[0], p[1]] for p in planes.values()]))
    print(json.dumps({k: x for k, x in out.items() if k not in ("nodes", "frozen", "tierC", "tierCEdge")}, indent=1))


def pictures():
    """Draws the bones the last full run made."""
    from render import COLOR, _SIX, shot, sheet
    out, z = json.load(open(f"{HERE}/light-body-next.json")), np.load(f"{NEXT}/light-body.npz")
    planes = {k: (p[:3], p[3]) for k, p in zip(("hip", "chest"), z["planes"])}
    items = []
    for q in out["nodes"]:
        for i, n in enumerate(q["bones"]):
            k = n + "-left" if q.get("trimmed") else n
            m = {"v": z[k + ".v"], "f": z[k + ".f"]}
            m = reflect(m, planes[q["plane"]]) if q["mirrored"] and not q.get("trimmed") else m
            items.append((m["v"], m["f"], COLOR.get(n, _SIX[i % 6]), q["name"]))
    g = [x[:3] for x in items]
    pick = lambda *t: [x[:3] for x in items if x[3] in t]
    sheet([[shot(g, v, (620, 1300), v, heightMm=1800) for v in ("front", "back", "medial")]], f"{NEXT}/light-body.png")
    sheet([[shot(pick("cranium", "mandible", "hyoid", "clavicle", "clavicle-left"), v, (700, 800), "head, " + v, heightMm=420, center=(0, 120, 0)) for v in ("front", "medial")],
           [shot(pick("hand", "radius", "ulna"), v, (700, 800), "hand, " + v, heightMm=260, center=(-185, -430, 40)) for v in ("front", "medial")],
           [shot(pick("ribs", "ribs-left", "sternum", "rib-cartilage", "rib-cartilage-left", "neck", "upper-spine", "lumbar", "sacrum", "hip-bone-right", "hip-bone-left"), v, (700, 800), "trunk, " + v, heightMm=640, center=(0, -200, -30)) for v in ("front", "back")]], f"{NEXT}/light-parts.png")
    print("pictures in", NEXT)


if __name__ == "__main__":
    pictures() if sys.argv[1:2] == ["render"] else main()
