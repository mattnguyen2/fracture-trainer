"""Checkpoint 3 pictures for the skull: the split base from above and below, the ear canals, and the pieces drawn on the CT. Changes nothing."""
import importlib, os, sys
import numpy as np, scipy.ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
import base, cranium, mesh, render, vault
from common import CACHE, CFG

ct = importlib.import_module("cranium-tiles")
O = np.array(CFG["originAt"], float)
TINT = {"parietal-right": (0.62, 0.80, 0.93), "parietal-left": (0.95, 0.80, 0.55), "occipital": (0.95, 0.88, 0.50), "temporal-right": (0.35, 0.72, 0.85), "temporal-left": (0.93, 0.60, 0.35), "sphenoid": (0.88, 0.50, 0.75), "front": (0.62, 0.85, 0.62)}
RGB = {"parietal-right": (120, 190, 255), "parietal-left": (255, 200, 120), "occipital": (255, 235, 0), "temporal-right": (0, 200, 255), "temporal-left": (255, 130, 0), "sphenoid": (255, 60, 200), "front": (60, 255, 90)}
LEVELS = [[(0, s) for s in (1080, 1088, 1096, 1104, 1110, 1116)], [(0, s) for s in (1120, 1124, 1128, 1130, 1132, 1134)], [(0, s) for s in (1136, 1139, 1142, 1146, 1152, 1158)],
          [(2, x) for x in (-62, -50, -40, -30, -20, -12)], [(2, x) for x in (-7, 5, 15, 28, 40, 50)], [(1, y) for y in (-66, -60, -54, -48, -40, -20)]]

KIND = {"open gap or dark line on CT": (0, 230, 90), "drawn, not seen": (255, 50, 50)}


def joints(M, names=base.NAMES, guides=CFG["base"]["guides"]):
    """Every joint cut in this stage, point by point: does the CT show a darker line at the cut than it shows 3 to 5 mm to either side, inside plain bone?
    A cut that falls in space the CT shows free of bone counts as seen. Points are averaged over 2 mm."""
    hu = nd.gaussian_filter(cranium.load()[0].astype(np.float32), 0.5)
    D = {}
    for n in names:
        m = vault.solid_of(M[n]["v"], M[n]["f"], hu.shape) > 0
        D[n] = np.where(m, 0, nd.distance_transform_edt(~m, sampling=0.5)).astype(np.float32)
    ways, trees = zip(*[(n, cKDTree(base.surface(g["rows"], 1).reshape(-1, 3))) for n, g in guides.items()])
    P, N = [], []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            p = np.argwhere((D[a] < 1.3) & (D[b] < 1.3) & (np.abs(D[a] - D[b]) < 0.4))
            if len(p):
                lo, hi = p.min(0) - 4, p.max(0) + 5
                w = tuple(slice(max(x, 0), y) for x, y in zip(lo, hi))
                g = np.stack(np.gradient(nd.gaussian_filter(D[a][w] - D[b][w], 2)), -1)[tuple((p - [s.start for s in w]).T)]
                P.append(p), N.append(g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6))
    P, N = np.concatenate(P), np.concatenate(N)
    t = np.arange(-9, 9.01, 0.5)
    H = nd.map_coordinates(hu, (P[:, None] + 2 * t[None, :, None] * N[:, None]).reshape(-1, 3).T, order=1, mode="nearest").reshape(len(P), -1)
    near = cKDTree(P / 2).query_ball_point(P / 2, 2, workers=-1)
    H = np.stack([H[k][(N[k] @ N[i]) > 0.7].mean(0) for i, k in enumerate(near)])
    def dip(c):
        k = lambda x: np.abs(t - x) < 0.01
        mid = np.min([H[:, k(c + s)][:, 0] for s in (-0.5, 0, 0.5)], 0)
        side = [H[:, (np.abs(t - c - s) < 0.8)].max(1) for s in (-2.25, 2.25)]
        return np.minimum(*side) - mid, np.minimum(*side)
    far = [dip(c) for c in (-5, -4, -3, 3, 4, 5)]
    limit = np.percentile(np.concatenate([d[s > 400] for d, s in far]), 90)
    d, s = dip(0)
    # a gap counts only between two walls that are bone on the CT: a wall too thin to reach the cutoff is not a gap
    seen = ((H[:, np.abs(t) < 0.3].min(1) < CFG["thresholdHu"]) & (s > CFG["thresholdHu"])) | ((d > limit) & (s > 400))
    q = cranium.ORIGIN + P / 2
    which = np.stack([k.query(q, workers=-1)[0] for k in trees]).argmin(0)
    skin = np.min([nd.map_coordinates(hu, (P + 2 * o).T, order=1, mode="nearest") for o in 1.0 * np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])], 0) < 150
    print(f"dark line limit {limit:.0f} HU, passed by 1 in 10 places in plain bone")
    for i, n in enumerate(ways):
        k = which == i
        if k.any():
            print(f"{n:26s} {k.sum():5d} points, seen {seen[k].mean():.0%}, wall below the bone cutoff {(s[k] <= CFG['thresholdHu']).mean():.0%}")
    P = [q[skin & (seen == (k == 0))] for k in range(2)]
    return dots(P, [tuple(x / 255 for x in c) for c in KIND.values()])


def dots(P, colours, mm=0.6):
    """A small marker at each point (slice, back, left), one mesh per colour."""
    out = []
    for p, c in zip(P, colours):
        if not len(p):
            continue
        p = p[np.unique(np.round(p / 0.8), axis=0, return_index=True)[1]]
        p = np.c_[p[:, 2] - O[2], O[0] - p[:, 0], O[1] - p[:, 1]]
        e = mm * np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])
        f = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]])
        out.append(((p[:, None] + e).reshape(-1, 3), (f[None] + 6 * np.arange(len(p))[:, None, None]).reshape(-1, 3), c))
    return out


def seen_drawn(M):
    items = [(m["v"], m["f"], TINT[n]) for n, m in M.items()] + joints(M)
    vt = importlib.import_module("vault-tiles")
    vt.KIND = KIND
    cut = [(*ct.halved(v, f, (0, O[0] - 1078, 0), (0, -1, 0)), c) for v, f, c in items[2:]]
    shot = lambda L, k, t, h=190: vt.legend(Image.fromarray(render.shot(L, k, (900, 900), t, heightMm=h)))
    ct.sheet([shot(cut, "top", "from above"), shot(items, "bottom", "from below"), shot(items, "lateral", "donor's right side", 215), shot(items, "medial", "donor's left side", 215)], 2, "seen-drawn")


def renders(M):
    items = {n: (m["v"], m["f"], TINT[n]) for n, m in M.items()}
    shot = lambda L, k, t, h=200, c=None: Image.fromarray(render.shot(L, k, (900, 900), t, heightMm=h, center=c))
    low = [x for n, x in items.items() if "parietal" not in n]
    cut = [(*ct.halved(v, f, (0, O[0] - 1078, 0), (0, -1, 0)), c) for v, f, c in low]
    ct.sheet([shot(cut, "top", "base from above, vault cut away at slice 1078", 190), shot(list(items.values()), "bottom", "base from below", 190)], 2, "base-above-below")
    close = (-7.4 - O[2], 0, O[1] + 22)
    ct.sheet([shot(cut, "top", "from above, close", 95, close), shot(list(items.values()), "bottom", "from below, close", 95, close)], 2, "foramina")
    ear = [(-66 - O[2], O[0] - 1130, O[1] + 14), (50 - O[2], O[0] - 1130, O[1] + 14)]
    ct.sheet([shot(list(items.values()), "lateral", "donor's right side", 215), shot(list(items.values()), "medial", "donor's left side", 215), shot(list(items.values()), "back", "back", 215),
              shot(list(items.values()), "lateral", "right ear canal", 60, ear[0]), shot(list(items.values()), "medial", "left ear canal", 60, ear[1]), shot(list(items.values()), "front", "front", 215)], 3, "sides")
    one = []
    for n, k in (("occipital", "top"), ("occipital", "back"), ("sphenoid", "top"), ("sphenoid", "front"), ("temporal-right", "lateral"), ("temporal-right", "medial"), ("temporal-left", "medial"), ("temporal-left", "lateral")):
        one.append(shot([items[n]], k, f"{n}, {k}", 125 if n != "occipital" else 150))
    ct.sheet(one, 4, "single-bones")
    up = {"parietal-right": (-30, 35, 0), "parietal-left": (30, 35, 0), "occipital": (0, -10, -45), "temporal-right": (-38, -10, -8), "temporal-left": (38, -10, -8), "sphenoid": (0, -22, 0), "front": (0, 0, 45)}
    far = [(v + np.array(up[n], float), f, c) for n, (v, f, c) in items.items()]
    ct.sheet([shot(far, "lateral", "pieces moved apart, donor's right side", 270), shot(far, "bottom", "pieces moved apart, from below", 290)], 2, "apart")


def outlines(M):
    ct.RGB = RGB
    hu = cranium.load()[0]
    B = {n: (ct.scan(m["v"]), m["f"]) for n, m in M.items()}
    box = {0: ((-95, 60), (-80, 66)), 1: ((1064, 1166), (-80, 66)), 2: ((1064, 1166), (-95, 60))}
    for i, L in enumerate(LEVELS, 1):
        ct.sheet([ct.tile(hu, B, ax, at, 6, box=box[ax]) for ax, at in L], 3, f"outlines-{i}")


if __name__ == "__main__":
    ct.OUT = os.path.join(CACHE, "renders", "skull-stage3")
    os.makedirs(ct.OUT, exist_ok=True)
    M = base.bones()[0]
    for w in sys.argv[1:] or ["renders", "outlines", "joints"]:
        {"renders": renders, "outlines": outlines, "joints": seen_drawn}[w](M)
