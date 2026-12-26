"""Checkpoint 1 pictures for the skull: six sides, cut open, and the finished surfaces drawn on the CT. Changes nothing."""
import os, sys
import numpy as np, vtk
from PIL import Image, ImageDraw
import cranium, mesh, render
from common import CACHE, CFG

OUT = os.path.join(CACHE, "renders", "skull-stage1")
RGB = {"cranium": (255, 235, 0), "mandible": (0, 255, 80), "hyoid-body": (255, 90, 255), "hyoid-right-horn": (0, 200, 255), "hyoid-left-horn": (255, 140, 0)}
TINT = {"cranium": (0.93, 0.88, 0.78), "mandible": (0.72, 0.86, 0.90), "hyoid-body": (0.93, 0.70, 0.78), "hyoid-right-horn": (0.62, 0.86, 0.90), "hyoid-left-horn": (0.96, 0.85, 0.55)}
O = np.array(CFG["originAt"], float)


def scan(v):
    """Finished points back to slice, mm back, mm left."""
    return np.c_[O[0] - v[:, 1], O[1] - v[:, 2], O[2] + v[:, 0]]


def cut(v, f, ax, at):
    s = v[f][:, :, ax] - at - 1e-6
    P = np.stack([np.where((s[:, a] * s[:, b] < 0)[:, None], v[f[:, a]] + (s[:, a] / np.where(s[:, a] == s[:, b], 1, s[:, a] - s[:, b]))[:, None] * (v[f[:, b]] - v[f[:, a]]), np.nan) for a, b in ((0, 1), (1, 2), (2, 0))], 1)
    k = ~np.isnan(P[:, :, 0])
    P, k = P[k.sum(1) == 2], k[k.sum(1) == 2]
    return P[k].reshape(-1, 2, 3)[:, :, [i for i in range(3) if i != ax]]


def tile(hu, B, ax, at, zoom=6, window=(-300, 1700), box=None):
    """One plane of the scan with every surface cut there. ax 0: across the body, 1: front view, 2: side view."""
    o = cranium.ORIGIN
    a = np.take(hu, int(round((at - o[ax]) * 2)), ax)
    keep = [i for i in range(3) if i != ax]
    lo = np.array([o[i] for i in keep])
    if box:
        i0, i1 = (np.round((np.array(q) - lo) * 2).astype(int) for q in zip(*box))
        a, lo = a[i0[0]:i1[0], i0[1]:i1[1]], lo + i0 / 2
    g = (np.clip((a - window[0]) / (window[1] - window[0]), 0, 1) * 255).astype(np.uint8)
    im = Image.fromarray(g).convert("RGB").resize((a.shape[1] * zoom // 2, a.shape[0] * zoom // 2), Image.BICUBIC)
    d = ImageDraw.Draw(im)
    for b, (v, f) in B.items():
        for p in (cut(v, f, ax, at) - lo) * zoom + zoom / 4:
            d.line([tuple(p[0][::-1]), tuple(p[1][::-1])], fill=RGB[b], width=1)
    d.text((8, 4), ("slice %g", "%g mm back", "%g mm left")[ax] % at, fill=(255, 255, 255), font_size=20)
    return im


def sheet(T, n, name, scale=1.0):
    w, h = max(t.width for t in T), max(t.height for t in T)
    im = Image.new("RGB", ((w + 4) * n, (h + 4) * -(-len(T) // n)))
    for i, t in enumerate(T):
        im.paste(t, (i % n * (w + 4), i // n * (h + 4)))
    im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS).save(f"{OUT}/{name}.png")
    print(name, im.size)


def halved(v, f, at, normal):
    p = vtk.vtkPlane()
    p.SetOrigin(*at)
    p.SetNormal(*normal)
    c = vtk.vtkClipPolyData()
    c.SetInputData(mesh.poly(v, f))
    c.SetClipFunction(p)
    c.Update()
    t = vtk.vtkTriangleFilter()
    t.SetInputData(c.GetOutput())
    t.Update()
    return mesh.arrays(t.GetOutput())


def renders(M, tint=TINT):
    size = (900, 900)
    items = [(m["v"], m["f"], tint[b]) for b, m in M.items()]
    names = {"front": "front", "back": "back", "medial": "donor's left side", "lateral": "donor's right side", "top": "top", "bottom": "underneath"}
    sheet([Image.fromarray(render.shot(items, k, size, n, heightMm=235)) for k, n in names.items()], 3, "six-sides")
    c = M["cranium"]
    mid = -7.4 - O[2]
    cuts = [("lateral", (mid + 5, 0, 0), (1, 0, 0), "cut lengthwise just left of the midline, looking at the left half"),
            ("medial", (mid - 5, 0, 0), (-1, 0, 0), "cut lengthwise just right of the midline, looking at the right half"),
            ("top", (0, O[0] - 1085, 0), (0, -1, 0), "cut level at slice 1085, looking down into the base"),
            ("front", (0, 0, O[1] + 72), (0, 0, -1), "cut across 72 mm in front, looking back into the sinuses")]
    sheet([Image.fromarray(render.shot([(*halved(c["v"], c["f"], a, n), tint["cranium"])], k, size, t)) for k, a, n, t in cuts], 2, "cut-open")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    M, _ = cranium.bones()
    what = sys.argv[1:] or ["renders", "outlines"]
    if "renders" in what:
        renders(M)
    if "outlines" in what:
        hu = cranium.load()[0]
        B = {b: (scan(m["v"]), m["f"]) for b, m in M.items()}
        for i, L in enumerate(CFG["stage1Levels"], 1):
            sheet([tile(hu, B, ax, at) for ax, at in L], 2, f"outlines-{i}")
