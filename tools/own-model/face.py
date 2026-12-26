"""Skull, stage 4: the face. Thin walls the scan loses are put back only where two spaces must be parted by bone, each logged as faint line, air edge or drawn. Never opens another model."""
import inspect, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import base, cranium, mend, vault
from common import CFG, stage

Q = CFG["face"]
O0 = cranium.ORIGIN
NAMES = list(Q["seeds"])
KINDS = ["faint line on CT", "air edge on CT, thickness drawn", "drawn, not seen"]


def corner():
    at = cranium.box(Q["box"], O0, (446, 410, 330))
    return at, O0 + np.array([a.start for a in at]) / 2


def spaces(hu, R, S):
    """Orbits, sinuses, nose, brain and outside, flooded from seeds until they meet. Bone, faint bright lines and air edges hold the flood back."""
    at, o = corner()
    h, r, s = hu[at].astype(np.float32), R[at], S[at]
    marks = np.zeros(h.shape, np.uint8)
    g = np.ogrid[tuple(slice(0, n) for n in h.shape)]
    for i, (n, L) in enumerate(Q["spaces"].items(), 1):
        for q in L:
            d = sum((x - y) ** 2 for x, y in zip(g, (np.array(q[:3]) - o) * 2)) <= (2 * q[3]) ** 2
            if (d & s).sum() > 0.2 * d.sum() or set(np.unique(marks[d & ~s])) - {0, i}:
                sys.exit(f"{n}: seed {q} is in bone or in another space")
            marks[d & ~s] = i
    nose = list(Q["spaces"]).index("nose") + 1
    for b in Q["noseAir"]:  # ethmoid cells: shut in, so no flood reaches them
        w = cranium.box(b, o, h.shape)
        marks[w][(h[w] < -300) & ~s[w] & (marks[w] == 0)] = nose
    level = np.clip(r, 0, 300) * 2 + np.clip(h - 60, 0, 600) + nd.gaussian_gradient_magnitude(np.clip(h, -600, 60), 1)
    level[s] = 5000
    return {"L": sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False)).astype(np.uint8)}


def walls(hu, S, L):
    """Points of the missing walls in scan mm, which wall, and how each was placed."""
    at, o = corner()
    names, h = list(Q["spaces"]), hu.astype(np.float32)
    clear = nd.distance_transform_edt(~S[at], sampling=0.5)
    P, W, K = [], [], []
    t = np.arange(-2, 2.01, 0.25)
    for j, w in enumerate(Q["walls"].values()):
        a, b = (L == names.index(x) + 1 for x in w["between"])
        p = np.argwhere(a & nd.binary_dilation(b) & (clear > 0.4))
        if not len(p):
            continue
        q = o + p / 2
        for x in w.get("not", []):
            k = ~np.all([(q[:, i] >= x[i][0]) & (q[:, i] <= x[i][1]) for i in range(3)], 0)
            p, q = p[k], q[k]
        g = np.stack([nd.gaussian_filter(b.astype(np.float32) - a, 2, order=[int(i == k) for k in range(3)])[tuple(p.T)] for i in range(3)], 1)
        g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)
        H = vault.look(h, q[:, None] + t[None, :, None] * g[:, None])
        near = cKDTree(q).query_ball_point(q, 0.8, workers=-1)
        H = np.stack([H[k][(g[k] @ g[i]) > 0.7].mean(0) for i, k in enumerate(near)])
        mid = np.abs(t) <= 1.25
        c = np.flatnonzero(mid)[H[:, mid].argmax(1)]
        top = H[np.arange(len(H)), c]
        one = np.where(np.arange(len(t)) <= c[:, None], H, np.inf).min(1)
        two = np.where(np.arange(len(t)) >= c[:, None], H, np.inf).min(1)
        faint = (top - np.maximum(one, two) > 35) & ((top > 40) | (np.maximum(one, two) < -300))
        lowA, lowB = H[:, :3].mean(1) < -400, H[:, -3:].mean(1) < -400
        air = ~faint & (lowA != lowB)
        i = np.abs(np.where(lowA[:, None], H, H) + 450).argmin(1)
        s = np.where(faint, t[c], np.where(air, t[i] + np.where(lowA, 0.5, -0.5), 0))
        k = np.where(faint, 0, np.where(air, 1, 2))
        near = cKDTree(q).query_ball_point(q, 1.5, workers=-1)
        s = np.array([np.median(s[x][(g[x] @ g[i]) > 0.7]) for i, x in enumerate(near)])
        if "seenOnlyAbove" in w:  # the natural opening of the sinus: only what the scan shows
            keep = (k == 0) | (q[:, 0] >= w["seenOnlyAbove"])
            q, g, s, k = q[keep], g[keep], s[keep], k[keep]
        P.append(q + s[:, None] * g), W.append(np.full(len(q), j)), K.append(k)
    P, W, K = map(np.concatenate, (P, W, K))
    pairs = cKDTree(P).query_pairs(1.0, output_type="ndarray")
    _, pc = connected_components(coo_matrix((np.ones(len(pairs)), pairs.T), shape=(len(P), len(P))), directed=False)
    keep = np.bincount(pc)[pc] / 4 / 1.3 > Q["wallMinMm2"]  # a speck of wall in the middle of nothing is a slip of the flood
    keep &= (np.bincount(pc, K == 2) / np.bincount(pc))[pc] < 0.6
    return {"p": P[keep].astype(np.float32), "wall": W[keep], "kind": K[keep]}


def plates(hu, R, S, L):
    """Conchae, septum and ethmoid plates inside the nose: faint bright sheets, too thin to reach the bone cutoff."""
    at, _ = corner()
    q = Q["plates"]
    c = np.zeros(hu.shape, bool)
    c[at] = (L == list(Q["spaces"]).index("nose") + 1) & (R[at] > q["ridge"]) & (hu[at] > q["hu"])
    c &= ~S
    weak = np.zeros(hu.shape, bool)
    weak[at] = (L == list(Q["spaces"]).index("nose") + 1) & (R[at] > q["joinRidge"]) & (hu[at] > q["joinHu"])
    inside = np.zeros(hu.shape, bool)
    for b in q["joinIn"]:
        inside[cranium.box(b, O0, hu.shape)] = True
    weak &= inside
    strong, one = c, np.ones((3, 3, 3))
    c = nd.binary_dilation(strong, one, iterations=q["joinVoxels"], mask=(weak | strong) & ~S)  # a fainter stretch joins two clear ones
    pc, _ = nd.label(c, one)
    return {"c": c & (np.bincount(pc.ravel()) > q["mm3"] * 8)[pc]}


def bone_mask(M, shape):
    S = np.zeros(shape, bool)
    for m in M.values():
        S |= vault.solid_of(m["vFull"], m["fFull"], shape) > 0
    return S


def load():
    hu, _, R, k = cranium.labels()
    M, kb = base.bones()
    S, ks = stage("skull-face-bone", lambda: {"S": bone_mask(M, hu.shape)}, [], kb)
    L, kl = stage("skull-face-spaces", spaces, [Q[x] for x in ("box", "spaces", "noseAir")], k, ks, args=(hu, R, S["S"]))
    W, kw = stage("skull-face-walls", walls, [Q["walls"], Q["wallMinMm2"]], kl, args=(hu, S["S"], L["L"]))
    N, kn = stage("skull-face-plates", plates, Q["plates"], kl, args=(hu, R, S["S"], L["L"]))
    return hu, R, S["S"], L["L"], W, N["c"], kw + kn


def split_face(key=False):
    """Which face bone every point belongs to, and mm inside the walls put back."""
    hu, _, _, _, W, N, kf = load()
    _, lab, free, f, off, fit, keys = base.ground()
    front = lab == base.NAMES.index("front") + 1
    def added():
        """mm inside the walls put back and the nose's plates, on the scan's own grid."""
        g = np.stack(np.mgrid[tuple(slice(0, n) for n in hu.shape)], -1)[near := nd.distance_transform_edt(~hit(W["p"], hu.shape), sampling=0.5) < 2]
        out = np.full(hu.shape, -9, np.float32)
        out[near] = Q["wallMm"] / 2 - cKDTree(W["p"]).query(O0 + g / 2, workers=-1)[0]
        return {"mm": np.maximum(out, nd.gaussian_filter(Q["wallMm"] / 2 - nd.distance_transform_edt(~N, sampling=0.5), 0.5)).astype(np.float16)}
    A, ka = stage("skull-face-added", added, Q["wallMm"], kf)
    def labels():
        mm = A["mm"].astype(np.float32)
        return base.split(np.maximum(hu, np.where(mm > -0.1, 400, -2000)).astype(hu.dtype), np.where(front, 9, -1), Q)
    L, kl = stage("skull-face-label", labels, [[Q[k] for k in ("guides", "seeds", "from", "pull", "pullMm")], [inspect.getsource(x) for x in (base.split, base.surface)]], ka, *map(str, keys))
    return (L["lab"], A["mm"], kl) if key else (L["lab"], A["mm"])


def bones():
    """The fifteen face bones, plus everything split before them."""
    B, _ = base.bones()
    _, lab, free, f, off, fit, _ = base.ground()
    front = lab == base.NAMES.index("front") + 1
    lab, mm, kl = split_face(True)
    C, kc = stage("skull-face-canals", mend.like_ct, [Q["openings"], Q["likeCt"], [inspect.getsource(x) for x in (mend.lumen, base.route)]], kl, args=(cranium.load()[0], Q["openings"], Q["likeCt"], base.route))
    def build():
        T = CFG["thresholdHu"]
        h = np.maximum(f, T + np.clip(mm[fit].astype(np.float32) * 600, -400, 400))
        h = np.minimum(h, T - np.clip(C["mm"][fit].astype(np.float32) * 600, -400, 400))
        a, b = np.where(front, lab, 0)[fit], free[fit].astype(np.float32)
        def one(n):
            log = []
            return n, base.piece(h, off, a == NAMES.index(n) + 1, b, Q, n, log, base.lines(Q, n)), log
        with ThreadPoolExecutor(3) as ex:
            got = list(ex.map(one, NAMES))
        return {f"{n}/{x}": np.array(y) for n, m, log in got for x, y in {**m, "log": log}.items()}
    a, kb = stage("skull-face", build, [[Q[k] for k in ("gapMm", "smoothVoxels", "triangles", "normalWeight")], [inspect.getsource(x) for x in (base.piece, base.lines, mend.mend, mend.crossed, mend.unsmoothed)], CFG["base"]["faint"], inspect.getsource(base.faint)], kc)
    M = {n: m for n, m in B.items() if n != "front"}
    for x, y in a.items():
        n, x = x.split("/")
        M.setdefault(n, {})[x] = y
    return M, kb


def cut_bone():
    """Names, the label of every split piece on the scan's own grid (parietals apart), and where there is bone, walls put back included."""
    hu, _, _, _, _, _, _ = load()
    _, lab, free, *_ = base.ground()
    L, mm = split_face()
    front = lab == base.NAMES.index("front") + 1
    names = [n for n in base.NAMES if n != "front"] + NAMES
    out = np.zeros(hu.shape, np.uint8)
    for i, n in enumerate(names, 1):
        out[front & (L == NAMES.index(n) + 1) if n in NAMES else lab == base.NAMES.index(n) + 1] = i
    out[free < 0] = 0  # inside the parietals
    return names, out, bone_mask(cranium.bones(["cranium"])[0], hu.shape) | (front & (mm > 0))


def hit(p, shape):
    m = np.zeros(shape, bool)
    m[tuple(np.round((p - O0) * 2).astype(int).T)] = True
    return m


if __name__ == "__main__":
    import qa
    W = load()[4]
    for j, n in enumerate(Q["walls"]):
        k = W["kind"][W["wall"] == j]
        print(f"{n:44s} about {len(k) / 4 / 1.3:5.0f} mm2 put back: " + ", ".join(f"{x} {(k == i).mean():.0%}" for i, x in enumerate(KINDS)) if len(k) else f"{n}: nothing missing")
    hu = load()[0]
    b = vault.field()[1]
    for n, x in base.faint(hu, b["f"], b["off"].astype(int))[1].items():
        print(f"{n:44s} {x:.0f} mm3 put back from a faint line on CT")
    for n, m in bones()[0].items():
        if n in NAMES:
            print(n, qa.topology(m["v"], m["f"]), *m["log"], sep="\n   ")
