"""Checkpoint 3 pictures for wrist-hand: finger bones cut and drawn on the CT, their joints on the photographs, and renders of the whole hand. Changes nothing.
On the photographs each finger is only shifted, by the amount that best puts the joint on the dark joint line (thumb, and the end joint of finger 5: partly by eye). A comparison to look at, not a measurement of the fit."""
import colorsys, importlib.util, os, subprocess, sys
import numpy as np
from PIL import Image
import fingers, render, wrist
from common import CACHE
from wrist import MM, S, CARPALS

spec = importlib.util.spec_from_file_location("tiles", os.path.join(os.path.dirname(os.path.abspath(__file__)), "wrist-tiles.py"))
T2 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T2)
OUT = T2.OUT = os.path.join(CACHE, "renders", "wrist-hand-stage3")
F = fingers.FINGERS
part = lambda b: next((i for i, k in enumerate(("proximal", "middle", "distal")) if k in b), 3)
T2.RGB.update({b: ((255, 230, 60), (60, 230, 255), (90, 255, 110), (255, 120, 220))[part(b)] for b in F})
PX = np.array([1, 0.33, 0.33])
# photograph mm + shift = CT mm (slice, row, col); then the photograph slices and window to show
JOINTS = {"thumb": ((-3, 5, -125.5), range(1782, 1794, 2), (330, 450, 620, 750)), "finger-2": ((-4.5, 4.5, -126.5), (1816, 1819, 1822, 1825, 1827, 1829), (290, 420, 620, 790)),
          "finger-3": ((-6, 4, -127), (1829, 1832, 1835, 1837, 1839, 1841), (330, 460, 570, 780)), "finger-4": ((-6.5, 3, -127), (1834, 1836, 1838, 1840, 1842, 1844), (370, 490, 540, 720)),
          "finger-5": ((-7.5, 3, -125.5), (1829, 1831, 1833, 1835, 1837, 1839), (420, 520, 510, 690))}
# the end joints again with their own shift: these fingers were bent a little differently in the photographs than in the CT
ENDS = {"finger-3": ((-3.5, 3.5, -127), (1836, 1837, 1838, 1839)), "finger-4": ((-4, 2, -127), (1841, 1842, 1843, 1844)), "finger-5": ((-3, 3, -126), (1836, 1837, 1838, 1839))}


def photo(z):
    b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{z}a.raw.Z"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.uint8).reshape(3, 1216, 2048).transpose(1, 2, 0)[::-1]


def outlines(A, hu):
    lo, st = fingers.W.LO, fingers.STEP
    rows = [("thumb-and-sesamoids", range(1754, 1806, 3), (116, 158, 84, 128), 4), ("fingers-upper", range(1752, 1818, 3), (106, 191, 44, 138), 3), ("fingers-lower", range(1814, 1846, 2), (112, 184, 50, 138), 3)]
    for i, (name, zs, w, zoom) in enumerate(rows, 1):
        r0, r1, c0, c1 = [int((x * MM[1] - lo[1 + (j > 1)]) / st) for j, x in enumerate(w)]
        r0, c0 = max(r0, 0), max(c0, 0)
        T = []
        for z in zs:
            g = np.clip((hu[int(round((z - lo[0]) / st)), r0:r1, c0:c1] + 100) / 1100 * 255, 0, 255).astype(np.uint8)
            T.append(T2.tile(np.repeat(g[..., None], 3, -1), zoom, [(b, (T2.cut(x, q, z + 1e-4) - lo[1:]) / st - [r0, c0]) for b, (x, q) in A.items()], f"CT {z}"))
        T2.sheet(T, 6, f"0{i}-outlines-ct-{name}.png")


def joints(A):
    for i, (n, (shift, zs, (r0, r1, c0, c1))) in enumerate(JOINTS.items(), 4):
        T = []
        for z in zs:
            a = photo(z)[r0:r1, c0:c1].copy()
            lines = [(b, T2.cut((x - shift) / PX, q, z + 1e-4) - [r0, c0]) for b, (x, q) in A.items() if b.startswith(n)]
            T += [T2.tile(a, 4, [], f"photograph {z}"), T2.tile(a, 4, lines, f"photograph {z} with our surface, shifted")]
        T2.sheet(T, 4, f"0{i}-joints-photographs-{n}.png")
    T = []
    for n, (shift, zs) in ENDS.items():
        r0, _, c0, _ = JOINTS[n][2]
        r0, c0 = r0 + 20, c0 + 40
        for z in zs:
            a = photo(z)[r0:r0 + 100, c0:c0 + 150].copy()
            lines = [(b, T2.cut((x - shift) / PX, q, z + 1e-4) - [r0, c0]) for b, (x, q) in A.items() if b.startswith(n)]
            T += [T2.tile(a, 4, [], f"{n} photograph {z}"), T2.tile(a, 4, lines, "with our surface, shifted")]
    T2.sheet(T, 4, "16-end-joints-photographs-fingers-3-4-5.png")


def renders(P, near):
    distal, palmar, thumb, _ = wrist.hand_axes(P)
    thumb = np.cross(distal, palmar)
    render.VIEWS.update({"palm": (palmar, distal), "back of hand": (-palmar, distal), "thumb side": (thumb, distal), "little finger side": (-thumb, distal), "from fingers": (distal, palmar), "from forearm": (-distal, palmar)})
    six = ("palm", "back of hand", "thumb side", "little finger side", "from fingers", "from forearm")
    soft = lambda h, s=0.45: colorsys.hsv_to_rgb(h, s, 0.95)
    col = {b: soft(i / 8, 0.3) for i, b in enumerate(CARPALS)} | {b: (0.93, 0.9, 0.82) for b in T2.MC} | {b: (soft(0.13), soft(0.52), soft(0.36), soft(0.88))[part(b)] for b in F}
    show = lambda names: [(P[b]["v"], P[b]["f"], col[b]) for b in names]
    ends = []
    mid = np.vstack([P[b]["v"] for b in CARPALS]).mean(0)
    for n in ("radius", "ulna"):
        x, q = near[n]
        ends.append((x, q[(((x - mid) @ distal)[q] > -45).all(1)], (0.8, 0.8, 0.8)))
    pair = lambda items, name, size, high, at=None: render.sheet([[render.shot(items, w, size, w, heightMm=high, center=at) for w in six[i:i + 3]] for i in (0, 3)], f"{OUT}/{name}.png")
    pair(show(P) + ends, "09-whole-hand", (640, 860), 225, mid + 55 * distal)
    for i, n in enumerate(JOINTS, 10):
        pair(show([b for b in P if b.startswith(n)]), f"{i}-{n}", (460, 560), 80 if n == "thumb" else 95)
    hip = [(*near[n], (0.75, 0.75, 0.75)) for n in ("hip-bone", "proximal-femur")]
    at = np.vstack([P[b]["v"] for b in P]).mean(0) * 0.5 + near["hip-bone"][0].mean(0) * 0.5
    render.sheet([[render.shot(show(P) + ends + hip, w, (640, 640), w, heightMm=380, center=at) for w in ("front", "back", "lateral", "medial")]], f"{OUT}/15-hand-beside-frozen-hip-bone.png")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    what = sys.argv[1:] or ["ct", "photo", "render"]
    P, near, _, M, _, (*_, R, t) = wrist.pose()
    ct = lambda x: (lambda b: np.c_[-b[:, 1], -b[:, 2] - S["originPosteriorMm"], b[:, 0] - S["originLeftMm"]])((x - t) @ R)
    A = {b: (ct(p["v"]), p["f"]) for b, p in P.items()}
    if "ct" in what:
        outlines(A, fingers.labels()[0])
    if "photo" in what:
        joints(A)
    if "render" in what:
        renders(P, near)
