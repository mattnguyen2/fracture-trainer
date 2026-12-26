"""Full skeleton: puts copies of the frozen regions into one body frame and checks how they meet (specs/full-skeleton-view.md section 3).
Run: step.sh pelvis-hip assemble.py, then with render body, render body-no-spine or render upper for pictures. Needs the thigh's cached femur. Frozen files are only read; copies go to the cache's assembly/ folder.
The numbers go to assembly.json here. The male spine is placed on its own and never counted as part of her body."""
import json, os, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from itertools import combinations
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
import qa
from common import CACHE, HERE, sha_file
from forefoot import read_frozen
from pelvis import frozen_femur
from pose import normals, signed

LEG = ["ankle", "hindfoot", "forefoot", "leg", "patella", "thigh-knee", "pelvis-hip", "shoulder-arm", "elbow-forearm", "wrist-hand"]
CHEST = ["ribs-sternum", "rib-cartilage", "skull"]
TWICE = {"ankle": ["tibia", "fibula"], "thigh-knee": ["proximal-tibia"], "pelvis-hip": ["proximal-femur"]}  # the same bone is whole in another file
OUT = os.path.join(CACHE, "assembly")
conf = lambda r: json.load(open(os.path.join(HERE, r + ".json")))


def body_move():
    """Leg frame to body frame, mm: undo the frozen femur's rigid move, then take the ribs' shift."""
    _, _, R, t, _, _ = frozen_femur()
    c = conf("ribs-sternum")
    S, (s, r, k) = c["source"], c["originAt"]
    o = np.array([S["originLeftMm"] + k * S["pixelMm"], -s * S["sliceMm"], -(S["originPosteriorMm"] + r * S["pixelMm"])])
    U, _, V = np.linalg.svd(R.T)  # the fit leaves rounding in the last digits
    return U @ V, -(U @ V) @ t - o


def column(R, t):
    """Metres, in the order three.js Matrix4.fromArray reads."""
    M = np.eye(4)
    M[:3, :3], M[:3, 3] = R, t / 1000
    return [round(float(x), 6) + 0.0 for x in M.T.ravel()]


def copy(region, matrix, ghost=False):
    """A copy of the frozen GLB with the matrix on each node and the doubled bones left out. The geometry bytes are the frozen ones."""
    man = json.load(open(f"{HERE}/provenance/own-{region}.json"))
    b = open(f"{CACHE}/frozen/{man['file']}", "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    doc = json.loads(b[20:20 + n])
    doc["nodes"] = [{**q, "matrix": matrix, "extras": {**q["extras"], "ghost": ghost}} for q in doc["nodes"] if q["extras"]["structure"] not in TWICE.get(region, [])]
    doc["scenes"] = [{"nodes": list(range(len(doc["nodes"])))}]
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    rest = b[20 + n:]
    p = os.path.join(OUT, f"body-{region}.glb")
    with open(p, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 20 + len(j) + len(rest)) + struct.pack("<I4s", len(j), b"JSON") + j + rest)
    return p


def read_copy(p):
    b = open(p, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    doc, data = json.loads(b[20:20 + n]), b[28 + n:]
    def acc(i):
        a = doc["accessors"][i]
        k = 3 if a["type"] == "VEC3" else 1
        return np.frombuffer(data, {5126: "<f4", 5123: "<u2"}[a["componentType"]], a["count"] * k, doc["bufferViews"][a["bufferView"]]["byteOffset"]).reshape(-1, k)
    out = {}
    for q in doc["nodes"]:
        M, g = np.array(q["matrix"]).reshape(4, 4).T, doc["meshes"][q["mesh"]]["primitives"][0]
        out[q["extras"]["structure"]] = {"v": (acc(g["attributes"]["POSITION"]).astype(float) @ M[:3, :3].T + M[:3, 3]) * 1000, "f": acc(g["indices"]).reshape(-1, 3).astype(np.int64)}
    return out


def pair(a, b):
    """Closest approach, corners inside and faces crossing. The closest corners pick out the area that is measured exactly."""
    da, db = b["tree"].query(a["v"])[0], a["tree"].query(b["v"])[0]
    reach = min(da.min(), db.min()) + 8
    lim = lambda v, d: v[np.argsort(d)[:min(3000, int((d < reach).sum()))]]
    d = np.r_[signed(lim(a["v"], da), b["v"], b["f"]), signed(lim(b["v"], db), a["v"], a["f"])]
    lo, hi = np.maximum(a["v"].min(0), b["v"].min(0)), np.minimum(a["v"].max(0), b["v"].max(0))
    cross = 0
    if (lo <= hi).all():
        near = lambda m: m["f"][((m["v"][m["f"]].min(1) <= hi) & (m["v"][m["f"]].max(1) >= lo)).all(1)]
        fa, fb = near(a), near(b)
        cross = qa.crossings(a["v"], fa, b["v"], fb) if len(fa) and len(fb) else 0
    return {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": cross}


def between(A, B):
    """The pairs of bones from two sets that can touch or be among the three closest, closest first. The gap between two bones' boxes is never
    more than the gap between the bones, so once three are closer than the next box gap, the rest cannot matter."""
    box = lambda m: (m["v"].min(0), m["v"].max(0))
    gap = lambda a, b: float(np.linalg.norm(np.maximum(0, np.maximum(a[0] - b[1], b[0] - a[1]))))
    todo = sorted((gap(box(A[x]), box(B[y])), x, y) for x in A for y in B)
    got = []
    with ThreadPoolExecutor(8) as ex:
        while todo and (len(got) < 3 or todo[0][0] <= max(0.0, got[2][1]["closestMm"])):
            now, todo = todo[:8], todo[8:]
            got = sorted(got + list(ex.map(lambda k: (f"{k[1]}/{k[2]}", pair(A[k[1]], B[k[2]])), now)), key=lambda k: k[1]["closestMm"])
    return got


def on_scan(bones, slices):
    """Where the raw scan has the bone edge, against where the body frame has the surface. Returns the shift, mm, that would fit it best.
    This does not use the matrix's own source, so a wrong matrix shows here. Only the upper scan series, slices up to 1985."""
    t = np.arange(-4.0, 4.01, 0.2)
    rng = np.random.default_rng(0)
    rows = {}
    for name, m in bones.items():
        s = 1312 - m["v"][:, 1]
        ok = np.nonzero((s > 1006) & (s < 1980))[0]
        if len(ok) < 500:
            continue
        i = rng.choice(ok, min(3000, len(ok)), replace=False)
        v, n = m["v"][i], normals(m["v"], m["f"])[i]
        q = (v[:, None] + t[None, :, None] * n[:, None]).reshape(-1, 3)
        x = np.c_[1312 - q[:, 1], -37.96875 - q[:, 2], q[:, 0] - 5.15625]  # slice, mm back, mm left on the scan table: skull.json originAt
        k = np.floor(x[:, 0]).astype(int)
        val = np.zeros((2, len(x)))
        for j in (0, 1):
            for z in np.unique(k + j):
                w = np.nonzero(k + j == z)[0]
                img, fov, px = slices(z)
                rc = (x[w, 1:] + fov / 2) / px - 0.5
                f = np.clip(np.floor(rc).astype(int), 0, 510)
                u = rc - f
                val[j, w] = sum(img[f[:, 0] + a, f[:, 1] + b] * np.abs(1 - a - u[:, 0]) * np.abs(1 - b - u[:, 1]) for a in (0, 1) for b in (0, 1))
                val[j, w[(np.abs(u - 0.5) > 0.5).any(1)]] = np.nan  # outside the picture
        w = x[:, 0] - k
        p = (val[0] * (1 - w) + val[1] * w).reshape(len(i), -1)
        down = (p[:, :-1] >= 250) & (p[:, 1:] < 250)
        at = np.where(down, t[:-1] + 0.2 * (p[:, :-1] - 250) / np.maximum(p[:, :-1] - p[:, 1:], 1e-6), np.nan)
        c = np.where(down, np.abs(at), 99).argmin(1)
        e = at[np.arange(len(at)), c]
        g = ~np.isnan(e)
        d = least_squares(lambda d: n[g] @ d - e[g], np.zeros(3), loss="soft_l1", f_scale=0.3).x
        rows[name] = {"shiftMm": [round(float(z), 2) + 0.0 for z in d], "medianMm": round(float(np.median(np.abs(e[g]))), 2), "edgeFoundPct": round(100 * float(g.mean()))}
    return rows


def slice_reader():
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        fov, px = (struct.unpack(">f", b[o:o + 4])[0] for o in (2428, 2444))
        return np.frombuffer(b[3416:], ">i2").reshape(512, 512).astype(np.float32) - 1024, fov, px
    with ThreadPoolExecutor(8) as ex:
        kept = dict(zip(range(1001, 1986), ex.map(read, range(1001, 1986))))
    return kept.__getitem__


def heads(ribs):
    """The inner end of each right rib: mean of the 3 mm nearest the midline at the back."""
    out = {}
    for k in range(1, 13):
        v = ribs[f"rib{k}"]["v"]
        v = v[v[:, 2] < np.median(v[:, 2])]
        out[k] = v[v[:, 0] > v[:, 0].max() - 3].mean(0)
    return out


def ghost_shift(spine, ribs):
    """Shift only, no turn, no scaling. Up and down: his vertebral bodies against her rib heads, least squares. Sideways and front to back:
    the same rib heads 2 mm off the nearest of the two vertebrae each should meet."""
    H = heads(ribs)
    want = {}
    for k in H:
        v = spine[f"t{k}"]["v"]
        body = v[v[:, 2] > np.percentile(v[:, 2], 60)]
        want[k] = np.percentile(body[:, 1], 98)  # the upper edge of the body, where a rib head sits
    y = float(np.mean([H[k][1] - want[k] for k in H]))
    left = {k: round(float(want[k] + y - H[k][1]), 1) for k in H}
    def off(p):
        s = np.array([p[0], y, p[1]])
        return [min(float(signed([H[k] - s], spine[n]["v"], spine[n]["f"])[0]) for n in {f"t{k}", f"t{max(k - 1, 1)}"}) - 2 for k in H]
    at = np.mean([H[k] - spine[f"t{k}"]["v"].mean(0) for k in H], 0)
    r = min((least_squares(off, [at[0] + dx, at[2] + dz], loss="soft_l1", diff_step=1e-2) for dx in (0, 15, 30) for dz in (0, 15, 30)), key=lambda r: r.cost)
    return np.array([r.x[0], y, r.x[1]]), left, float(np.sqrt(np.mean(np.square(r.fun))))


def sides(B, skull):
    """Both sides exist only in the pelvis and the skull. Left minus right, mm, plus where the midline runs from top to bottom."""
    mid = lambda v: round(float(v[:, 0].mean()), 1)
    a, b = B["hip-bone"], B["left-hip-bone"]
    vol = lambda m: qa.topology(m["v"], m["f"])["volumeMl"]
    r = {"hipBone": {"volumeMl right, left": [vol(a), vol(b)], "crestTopLeftMinusRightMm": round(float(b["v"][:, 1].max() - a["v"][:, 1].max()), 1),
                     "lowestLeftMinusRightMm": round(float(b["v"][:, 1].min() - a["v"][:, 1].min()), 1), "frontLeftMinusRightMm": round(float(b["v"][:, 2].max() - a["v"][:, 2].max()), 1)}}
    r["skullPairsVolumeMl right, left"] = {n[:-6]: [vol(skull[n]), vol(skull[n[:-5] + "left"])] for n in skull if n.endswith("-right")}
    r["midlineXmm"] = {"occipital": mid(skull["occipital"]["v"]), "mandible": mid(skull["mandible"]["v"]), "manubrium": mid(B["manubrium"]["v"]), "sternal-body": mid(B["sternal-body"]["v"]),
                       "sacrum": mid(B["sacrum"]["v"]), "halfway between the hip bones": round(float((a["v"][:, 0].min() + b["v"][:, 0].max()) / 2), 1)}
    return r


def main():
    os.makedirs(OUT, exist_ok=True)
    regions = LEG + CHEST + ["spine"]
    mans = {r: json.load(open(f"{HERE}/provenance/own-{r}.json")) for r in regions}
    F = {r: read_frozen(f"own-{r}")[0] for r in regions}  # read_frozen stops on a wrong hash
    R, t = body_move()
    leg, none = column(R, t), column(np.eye(3), np.zeros(3))
    assert np.allclose(R @ R.T, np.eye(3)) and np.linalg.det(R) > 0, "the matrix must be a turn and a shift only"
    tree = lambda G: {n: {**m, "tree": cKDTree(m["v"])} for n, m in G.items()}
    P = {r: tree(read_copy(copy(r, leg if r in LEG else none))) for r in LEG + CHEST}
    bones = {n: m for r in P for n, m in P[r].items()}
    assert len(bones) == sum(map(len, P.values())), "a bone is in the body twice"
    ribs = {n: m for n, m in P["ribs-sternum"].items()}
    male = {n: {"v": v, "f": f} for n, (v, f) in F["spine"].items()}
    shift, left, rms = ghost_shift(male, ribs)
    spine = tree(read_copy(copy("spine", column(np.eye(3), shift), ghost=True)))
    tri = lambda G: sum(len(m["f"]) for m in G.values())
    out = {"legToBody": leg, "ghostShiftMm": [round(float(x), 1) for x in shift], "ghost": {"vertebraTooHighMmAtRib": left, "sidewaysAndDepthFitRmsMm": round(rms, 1)}}
    out["regions"] = {r: {"file": mans[r]["file"], "sha256": mans[r]["sha256"], "bones": len(F[r]), "triangles": sum(len(f) for _, f in F[r].values()), "usedBones": len(P[r]) if r in P else len(spine),
                          "usedTriangles": tri(P[r]) if r in P else tri(spine), "frame": "leg" if r in LEG else "chest" if r in CHEST else "male scan"} for r in regions}
    out["triangles"] = {"her": tri(bones), "maleSpine": tri(spine), "all": tri(bones) + tri(spine)}
    out["bones"] = {"her": len(bones), "maleSpine": len(spine)}
    # a bone that is in two files must lie on itself: this ties the files of the leg frame together
    # (12 mm at the sawn end is left out: its flat lid lies inside the whole bone)
    out["sameBoneTwiceMm"] = {}
    for r, n, w, m, cut in (("ankle", "tibia", "leg", "tibia", 1), ("ankle", "fibula", "leg", "fibula", 1), ("thigh-knee", "proximal-tibia", "leg", "tibia", -1), ("pelvis-hip", "proximal-femur", "thigh-knee", "femur", -1)):
        v = F[r][n][0]
        v = v[cut * v[:, 1] < (cut * v[:, 1]).max() - 12]
        out["sameBoneTwiceMm"][f"{r}: {n}"] = round(float(np.abs(signed(v[::5], *F[w][m])).max()), 2)
    assert max(out["sameBoneTwiceMm"].values()) < 0.6, "the files of the leg frame do not line up"
    out["pairs"], out["overlaps"], tested = {}, {}, 0
    for a, b in combinations(P, 2):
        q = between(P[a], P[b])
        tested += len(P[a]) * len(P[b])
        out["pairs"][f"{a} to {b}"] = {k: x for k, x in q[:3]}
        out["overlaps"] |= {k: x for k, x in q if x["verticesInside"] or x["trianglesCrossing"]}
    out["pairsTested"] = tested
    named = ["clavicle/manubrium", "clavicle/rib1", "scapula/rib2", "humerus/radius", "humerus/ulna", "radius/scaphoid", "radius/lunate", "ulna/triquetrum", "femur/hip-bone", "tibia/femur", "tibia/talus", "fibula/talus",
             "talus/calcaneus", "talus/navicular", "mandible/manubrium", "hyoid-body/manubrium", "occipital/rib1", "mandible/clavicle", "rib12/hip-bone", "rib11/hip-bone", "rib12/sacrum"]
    assert not out["overlaps"], "her bones overlap"
    out["named"] = {k: pair(*(bones[n] for n in k.split("/"))) for k in named}
    get = slice_reader()
    out["onScan"] = {r: on_scan(P[r], get) for r in ("skull", "ribs-sternum", "shoulder-arm", "elbow-forearm", "wrist-hand", "pelvis-hip", "thigh-knee")}
    wrong = tree({n: {"v": m["v"] + [0, 0, 3.0], "f": m["f"]} for n, m in P["pelvis-hip"].items() if n == "hip-bone"})
    seen = on_scan(wrong, get)["hip-bone"]["shiftMm"][2]
    assert -4 < seen < -2, f"the scan check must notice a bone 3 mm out of place, it saw {seen}"
    g = between(spine, {n: m for n, m in bones.items() if n in ribs or n in ("sacrum", "hip-bone", "left-hip-bone", "scapula", "clavicle", "occipital", "mandible") or n.startswith("hyoid")})
    out["ghostAgainstHer"] = {"overlaps": {k: x for k, x in g if x["verticesInside"] or x["trianglesCrossing"]}, "c1ToOccipital": dict(g)["c1/occipital"], "l5ToSacrum": dict(g)["l5/sacrum"]}
    out["sides"] = sides(bones, P["skull"])
    allv = np.vstack([m["v"] for m in bones.values()])
    out["sizeMm"] = [round(float(x)) for x in np.ptp(allv, axis=0)]
    for r in regions:
        assert sha_file(f"{CACHE}/frozen/{mans[r]['file']}") == mans[r]["sha256"], f"{r}: the frozen file changed"
    out["frozenFilesUnchanged"] = True
    json.dump(out, open(os.path.join(HERE, "assembly.json"), "w"), indent=1)
    open(os.path.join(HERE, "assembly.json"), "a").write("\n")
    print(json.dumps(out, indent=1))


def pictures(which):
    """Draws the copies the last full run wrote."""
    from render import COLOR, _SIX, shot, sheet
    bones = {n: m for r in LEG + CHEST for n, m in read_copy(f"{OUT}/body-{r}.glb").items()}
    spine = read_copy(f"{OUT}/body-spine.glb")
    allv = np.vstack([m["v"] for m in bones.values()])
    tint = lambda n, i: COLOR.get(n, _SIX[i % 6])
    items = [(m["v"], m["f"], tint(n, i)) for i, (n, m) in enumerate(bones.items())]
    ghost = [(m["v"], m["f"], (0.55, 0.75, 1.0, 0.35)) for m in spine.values()]
    views = ("front", "lateral", "back", "medial")
    if which == "body":
        sheet([[shot(items + ghost, v, (560, 1300), v + ("" if v in ("front", "back") else " side"), heightMm=1.06 * np.ptp(allv[:, 1])) for v in views]], f"{OUT}/body.png")
    if which == "body-no-spine":
        sheet([[shot(items, v, (560, 1300), v + ", no spine", heightMm=1.06 * np.ptp(allv[:, 1])) for v in views]], f"{OUT}/body-no-spine.png")
    if which == "upper":
        top = [x for x in items if x[0][:, 1].max() > -330]
        sheet([[shot(top + ghost, v, (760, 900), v, heightMm=640, center=(-60, 10, -40)) for v in ("front", "lateral", "back")]], f"{OUT}/upper.png")
    print("pictures in", OUT)


if __name__ == "__main__":
    pictures(sys.argv[2]) if sys.argv[1:2] == ["render"] else main()
