"""Checkpoint pictures for wrist-hand: the finished surfaces cut and drawn on the photographs and on the CT, and renders from six sides. Changes nothing."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial.transform import Rotation
import render, wrist
from common import CACHE
from wrist import MM, O, PS, Q, S, CARPALS

OUT = os.path.join(CACHE, "renders", "wrist-hand-stage2")
MC = [f"metacarpal-{i}" for i in range(1, 6)]
RGB = {b: tuple(int(255 * x) for x in c) for b, c in zip(CARPALS, ((1, .25, .25), (.2, 1, .2), (.3, .6, 1), (1, .3, 1), (1, 1, .1), (0, 1, 1), (1, .6, .1), (.75, .45, 1)))} | dict(zip(MC, ((255, 70, 70), (70, 255, 70), (90, 160, 255), (255, 90, 255), (255, 255, 50)))) | {"radius": (255, 255, 255), "ulna": (255, 255, 255)}


def cut(v, f, z):
    """Line pieces where a surface crosses slice position z. v: slice, row, col."""
    s = v[f][:, :, 0] - z
    s[s == 0] = 1e-6
    out = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        hit = s[:, a] * s[:, b] < 0
        w = (s[:, a] / np.where(hit, s[:, a] - s[:, b], 1))[:, None]
        out.append(np.where(hit[:, None], v[f[:, a]] + w * (v[f[:, b]] - v[f[:, a]]), np.nan)[:, 1:])
    P = np.stack(out, 1)
    k = ~np.isnan(P[:, :, 0])
    P, k = P[k.sum(1) == 2], k[k.sum(1) == 2]
    return P[k].reshape(-1, 2, 2)


def tile(im, zoom, lines, title):
    p = Image.fromarray(im).resize((im.shape[1] * zoom, im.shape[0] * zoom), Image.BICUBIC)
    d = ImageDraw.Draw(p)
    for b, L in lines:
        for (r0, c0), (r1, c1) in L:
            d.line([((c0 + 0.5) * zoom, (r0 + 0.5) * zoom), ((c1 + 0.5) * zoom, (r1 + 0.5) * zoom)], fill=RGB[b], width=1)
    d.text((6, 4), title, fill=(255, 255, 255))
    return p


def sheet(T, n, name):
    w, h = T[0].size
    im = Image.new("RGB", ((w + 4) * n, (h + 4) * -(-len(T) // n)))
    for i, t in enumerate(T):
        im.paste(t, (i % n * (w + 4), i // n * (h + 4)))
    im.save(f"{OUT}/{name}")
    print(name, im.size)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    P, near, _, M, _, (f, hu, lab, R, t) = wrist.pose()
    v = wrist.photos()[0]["v"]
    m, mid = f["rowMoves"][1], f["rowMids"][1]  # metacarpals back onto the photographs with the far carpal row's move
    turn = Rotation.from_rotvec(m[:3]).as_matrix()
    ct = lambda x: (lambda b: np.c_[-b[:, 1], -b[:, 2] - S["originPosteriorMm"], b[:, 0] - S["originLeftMm"]])((x - t) @ R)
    on_photo = {b: (ct(P[b]["v"]) - mid - m[3:]) @ turn + mid for b in MC}
    T = []
    for z in np.arange(1716, 1760.1, 2):  # photographs: every 2 mm
        k = int(round((z - Q["slices"][0]) * 3))
        u = np.clip((k - 40) / 110, 0, 1)
        r0, c0 = int(135 - 75 * u), int(5 + 35 * u)
        lines = [(b, cut(M[b]["v"], M[b]["f"], z + 1e-4) / PS[1:] - [r0, c0]) for b in CARPALS] + [(b, cut(on_photo[b], M[b]["f"], z + 1e-4) / PS[1:] - [r0, c0]) for b in MC]
        T.append(tile(v[k, r0:r0 + 165, c0:c0 + 180], 3, lines, f"photograph {z:.0f}"))
    for i in range(0, len(T), 8):
        sheet(T[i:i + 8], 4, f"01-outlines-photographs-{i // 8 + 1}.png")
    A = {b: (ct(p["v"]), p["f"]) for b, p in P.items()} | {n: (ct(x), g) for n, (x, g) in near.items()}
    import hand
    big = hand.labels()[0]  # the CT on the even grid, wide enough for the whole hand
    T = []
    for z in range(1720, 1799, 2):  # CT: every 2 mm
        k = (hand.LO, hand.STEP)
        u = np.clip((z - 1740) / 40, 0, 1)
        r0, c0 = int(75 - 60 * u), int(20 * u)
        g = np.clip((big[int(round((z - k[0][0]) / k[1])), r0:r0 + 165, c0:c0 + 190] + 100) / 1100 * 255, 0, 255).astype(np.uint8)
        lines = [(b, (cut(x, q, z + 1e-4) - k[0][1:]) / k[1] - [r0, c0]) for b, (x, q) in A.items()]
        T.append(tile(np.repeat(g[..., None], 3, -1), 3, lines, f"CT {z}"))
    for i in range(0, len(T), 8):
        sheet(T[i:i + 8], 4, f"02-outlines-ct-{i // 8 + 1}.png")
    distal, palmar, thumb, _ = wrist.hand_axes(P)
    thumb = np.cross(distal, palmar)
    render.VIEWS.update({"palm": (palmar, distal), "back of hand": (-palmar, distal), "thumb side": (thumb, distal), "little finger side": (-thumb, distal), "from fingers": (distal, palmar), "from forearm": (-distal, palmar)})
    six = ("palm", "back of hand", "thumb side", "little finger side", "from fingers", "from forearm")
    col = {b: tuple(0.35 + 0.6 * x / 255 for x in RGB[b]) for b in RGB}
    ends = []
    mid = np.vstack([P[b]["v"] for b in CARPALS]).mean(0)
    for x, q in near.values():
        ends.append((x, q[(((x - mid) @ distal)[q] > -45).all(1)], (0.8, 0.8, 0.8)))
    show = lambda names: [(P[b]["v"], P[b]["f"], col[b]) for b in names]
    pair = lambda items, name, size, high, at=None: render.sheet([[render.shot(items, w, size, w, heightMm=high, center=at) for w in six[i:i + 3]] for i in (0, 3)], f"{OUT}/{name}.png")
    pair(show(P) + ends, "03-hand-with-frozen-radius-ulna", (600, 800), 160, mid + 18 * distal)
    pair(show(MC), "04-metacarpals", (600, 600), 85)
    for i, b in enumerate(MC, 5):
        pair(show([b]), f"{i:02d}-{b}", (460, 560), 76)
    pair(show(["trapezoid", "capitate", "metacarpal-2", "metacarpal-3"]), "10-trapezoid-capitate-with-metacarpals-2-3", (600, 600), 95)
    pair(show(["capitate"]), "11-capitate-spur-gone", (460, 420), 34)
