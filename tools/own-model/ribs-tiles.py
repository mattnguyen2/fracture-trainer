"""Zoomed CT tiles with a labelled grid. "lab" draws the separation, "mesh" draws the finished surfaces. Pictures only; it changes nothing.
ribs-tiles.py <name> <columns> <half width mm> <zoom> [lab|mesh] <axis:slice,row,col> ...   axis a = from above, c = from the front, s = from the donor's right.
Grid lines are every 10 slices, rows or columns; the numbers are printed on them."""
import sys
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from common import CACHE
import ribs
from segment import C, S

DIG = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"]
COL = np.array([(255, 80, 80), (80, 255, 80), (90, 150, 255), (255, 255, 60), (255, 90, 255), (60, 255, 255), (255, 160, 40)])


def stamp(im, r, c, text, color=(255, 220, 0)):
    for ch in str(text):
        g = np.kron(np.array(list(DIG[int(ch)])).astype(int).reshape(5, 3), np.ones((2, 2), int)) > 0
        if 0 <= r and r + 10 <= im.shape[0] and 0 <= c and c + 6 <= im.shape[1]:
            im[r:r + 10, c:c + 6][g] = color
        c += 8


def tile(hu, lab, spec, half, zoom, meshes=None):
    ax, p = spec.split(":")
    p = np.array([float(x) for x in p.split(",")])
    O, px = np.array([C[k][0] for k in ("slices", "rows", "cols")]), np.array([1.0, 0.9375, 0.9375])
    u, v = {"a": (1, 2), "c": (0, 2), "s": (0, 1)}[ax]
    n = int(2 * half * zoom)
    t = (np.arange(n) + 0.5) / zoom - half
    A, B = np.meshgrid(p[u] + t / px[u], p[v] + t / px[v], indexing="ij")
    q = [np.full(A.shape, x) for x in p]
    q[u], q[v] = A, B
    q = [(a - o) * 2 for a, o in zip(q, O)]
    im = np.repeat((np.clip((nd.map_coordinates(hu, q, order=1, cval=-1000) + 150) / 850, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2)
    if lab is not None:
        k = nd.map_coordinates(lab, q, order=0, cval=0)
        e = (k > 0) & ((k != np.roll(k, 1, 0)) | (k != np.roll(k, 1, 1)) | (k != np.roll(k, -1, 0)) | (k != np.roll(k, -1, 1)))
        im[e] = COL[k[e] % 7]
    for k, (b, m) in enumerate((meshes or {}).items()):  # where the finished surface crosses this plane
        w = np.c_[-m["v"][:, 1] / S["sliceMm"], (-m["v"][:, 2] - S["originPosteriorMm"]) / S["pixelMm"], (m["v"][:, 0] - S["originLeftMm"]) / S["pixelMm"]]
        f = ({0, 1, 2} - {u, v}).pop()
        e = np.vstack([m["f"][:, [0, 1]], m["f"][:, [1, 2]], m["f"][:, [2, 0]]])
        d = w[:, f] - p[f] - 1e-6
        hit = (d[e[:, 0]] * d[e[:, 1]] < 0).reshape(3, -1)
        x = w[e[:, 0]] + (w[e[:, 1]] - w[e[:, 0]]) * (d[e[:, 0]] / np.where(hit.ravel(), d[e[:, 0]] - d[e[:, 1]], 1))[:, None]
        x, two = x.reshape(3, -1, 3), hit.sum(0) == 2
        i = np.argsort(~hit[:, two], axis=0, kind="stable")[:2]
        a, c = (x[:, two][i[j], np.arange(two.sum())] for j in (0, 1))
        for t in np.linspace(0, 1, 40):
            q2 = a + t * (c - a)
            r, s = (((q2[:, g] - p[g]) * px[g] + half) * zoom for g in (u, v))
            ok = (r >= 0) & (r < n) & (s >= 0) & (s < n)
            im[r[ok].astype(int), s[ok].astype(int)] = COL[k % 7]
    for d, w in ((u, 0), (v, 1)):
        a, b = p[d] - half / px[d], p[d] + half / px[d]
        for g in range(int(np.ceil(a / 10)) * 10, int(b) + 1, 10):
            i = min(int((g - a) * px[d] * zoom), n - 1)
            line = im[i, ::3] if w == 0 else im[::3, i]
            line[:] = np.maximum(line, 110)
            stamp(im, *((i + 2, 2) if w == 0 else (2, i + 2)), g)
    fixed = ({0, 1, 2} - {u, v}).pop()
    stamp(im, n - 14, 4, int(round(p[fixed])), (0, 255, 255))
    im[-2:] = im[:, -2:] = 60
    return im


if __name__ == "__main__":
    name, cols, half, zoom, *rest = sys.argv[1:]
    hu = ribs.load()[0]
    lab = None
    if rest[0] == "lab":
        lab, rest = ribs.labels()[1], rest[1:]
    M = None
    if rest[0] == "mesh":
        M, rest = ribs.bones()[0], rest[1:]
    T = [tile(hu, lab, x, float(half), float(zoom), M) for x in rest]
    k = int(cols)
    T += [np.zeros_like(T[0])] * (-len(T) % k)
    p = f"{CACHE}/work/ribs-sternum-2-{name}.png"
    sitk.WriteImage(sitk.GetImageFromArray(np.vstack([np.hstack(T[i:i + k]) for i in range(0, len(T), k)]), isVector=True), p)
    print(p)
