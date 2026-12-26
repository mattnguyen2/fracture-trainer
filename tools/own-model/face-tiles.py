"""Checkpoint 4 pictures for the skull: orbits, nose, palate and sinuses, and the pieces drawn on the CT and on the photographs. Changes nothing."""
import importlib, os, sys
import numpy as np
from PIL import Image, ImageDraw
import base, cranium, face, render, skull, vault
from common import CACHE, CFG

ct, bt, vt = (importlib.import_module(x) for x in ("cranium-tiles", "base-tiles", "vault-tiles"))
O = bt.O
RGB = {**{k: v for k, v in bt.RGB.items() if k != "front"}, "frontal": (230, 215, 150), "zygomatic-right": (120, 200, 255), "zygomatic-left": (255, 170, 90), "nasal-right": (255, 90, 90), "nasal-left": (130, 130, 255),
       "maxilla-right": (120, 230, 120), "maxilla-left": (240, 130, 240), "lacrimal-right": (255, 255, 0), "lacrimal-left": (0, 255, 255), "palatine-right": (40, 170, 90), "palatine-left": (200, 50, 170),
       "concha-right": (255, 140, 170), "concha-left": (170, 130, 255), "vomer": (255, 255, 255), "ethmoid": (235, 115, 40)}
WALL = {"faint line on CT": (0, 230, 90), "air edge on CT, thickness drawn": (255, 210, 0), "drawn, not seen": (255, 50, 50)}
CT_BOX = {0: ((-114, -40), (-66, 58)), 1: ((1084, 1166), (-66, 58)), 2: ((1084, 1166), (-116, -40))}
LEVELS = [(0, s) for s in (1106, 1112, 1118, 1124, 1130, 1140, 1150)] + [(1, y) for y in (-96, -88, -80, -72, -64, -57)] + [(2, x) for x in (-26, -12, -4, 6, 22)]
at = lambda s, b, l: (l - O[2], O[0] - s, O[1] - b)


def legend(im, kinds):
    d = ImageDraw.Draw(im)
    for i, (n, c) in enumerate(kinds.items()):
        d.rectangle([10, im.height - 26 * (i + 1), 26, im.height - 26 * (i + 1) + 16], fill=c)
        d.text((34, im.height - 26 * (i + 1) - 2), n, fill=(255, 255, 255), font_size=17)
    return im


def cut_away(items, slice_=None, back=None, left=None, flip=False):
    """What is left after cutting at one level. Unflipped keeps what is below, behind or to the donor's left."""
    p, n = (at(slice_, 0, 0), (0, -1, 0)) if slice_ else (at(0, back, 0), (0, 0, -1)) if back else (at(0, 0, left), (1, 0, 0))
    n = tuple(-x for x in n) if flip else n
    return [(*ct.halved(v, f, p, n), c) for v, f, c in items]


def renders(M):
    I = {n: (m["v"], m["f"], tuple(x / 255 for x in RGB[n])) for n, m in M.items()}
    A = list(I.values())
    shot = lambda L, k, t, h=200, c=None: Image.fromarray(render.shot([x for x in L if len(x[1])], k, (900, 900), t, heightMm=h, center=c))
    ct.sheet([shot(A, "front", "front", 215), shot(A, "lateral", "donor's right side", 215), shot(A, "medial", "donor's left side", 215)], 3, "whole")
    ct.sheet([shot(A, "front", "right orbit", 56, at(1108, 0, -30)), shot(A, "front", "left orbit", 56, at(1106, 0, 24)),
              shot(cut_away(A, left=-32), "lateral", "right orbit, inner wall, outer half cut away", 60, at(1108, -78, 0)), shot(cut_away(A, left=26, flip=True), "medial", "left orbit, inner wall, outer half cut away", 60, at(1106, -76, 0))], 2, "orbits")
    ct.sheet([shot(A, "front", "nose from the front", 66, at(1125, 0, -4)), shot(cut_away(A, back=-80), "front", "nose cut across at -80 mm, seen from the front", 80, at(1120, 0, -4)),
              shot(cut_away(A, left=-8, flip=True), "medial", "right side wall of the nose, cut beside the septum", 80, at(1122, -78, 0)), shot(cut_away(A, left=0), "lateral", "left side wall of the nose, cut beside the septum", 80, at(1122, -78, 0)),
              shot([I[n] for n in ("ethmoid", "vomer", "palatine-right", "maxilla-right", "sphenoid")], "medial", "septum: ethmoid plate and vomer, from the donor's left", 100, at(1120, -74, 0)), shot([I[n] for n in ("concha-right", "concha-left", "ethmoid", "vomer")], "front", "conchae, ethmoid and vomer alone", 70, at(1118, 0, -4))], 3, "nose")
    ct.sheet([shot(A, "bottom", "palate from below", 90, at(1130, -72, -5)), shot(cut_away(A, slice_=1146), "top", "floor of the nose, cut at slice 1146, from above", 90, at(1130, -72, -5))], 2, "palate")
    ct.sheet([shot(cut_away(A, slice_=1132), "top", "maxillary sinuses cut at slice 1132, looking down", 110, at(1130, -72, -4)), shot(cut_away(A, slice_=1132, flip=True), "bottom", "the same cut, looking up", 110, at(1130, -72, -4)),
              shot(cut_away(A, back=-70), "front", "cut at -70 mm: back walls of the sinuses", 90, at(1122, 0, -4)), shot(cut_away(A, back=-70, flip=True), "back", "the same cut, seen from behind", 90, at(1122, 0, -4)),
              shot(cut_away(A, left=-26), "lateral", "right sinus cut open from the side", 80, at(1122, -74, 0)), shot(cut_away(A, left=20, flip=True), "medial", "left sinus cut open from the side", 80, at(1122, -74, 0))], 3, "sinuses")
    one = [shot([I[n]], k, f"{n}, {k}", 1.15 * np.ptp(I[n][0], 0).max()) for n in face.NAMES for k in ("front", "medial" if n.endswith("right") else "lateral")]
    ct.sheet(one, 6, "single-bones", 0.55)
    side = lambda n: -1 if n.endswith("right") else 1 if n.endswith("left") else 0
    out = {"frontal": (0, 45, 15), "zygomatic": (42, 0, 25), "nasal": (14, 22, 62), "maxilla": (26, -32, 42), "lacrimal": (24, 14, 58), "palatine": (14, -48, -8), "concha": (10, -14, 80), "vomer": (0, -34, 6), "ethmoid": (0, 6, 34)}
    far = [(I[n][0] + np.array(out[n.split("-")[0]]) * [side(n), 1, 1], *I[n][1:]) if n.split("-")[0] in out else I[n] for n in M]
    ct.sheet([shot(far, "front", "face pieces moved apart, front", 250), shot(far, "lateral", "face pieces moved apart, donor's right", 280)], 2, "apart")


def drawn(M):
    """Walls put back, and every cut between face bones, by how far the CT shows them."""
    grey = [(m["v"], m["f"], (0.45, 0.47, 0.5)) for m in M.values()]
    shot = lambda L, k, t, h, c, kinds: legend(Image.fromarray(render.shot([x for x in L if len(x[1])], k, (900, 900), t, heightMm=h, center=c)), kinds)
    W = face.load()[4]
    D = bt.dots([W["p"][W["kind"] == k] for k in range(3)], [tuple(x / 255 for x in c) for c in WALL.values()], 0.5)
    both = grey + D
    ct.sheet([shot(cut_away(both, left=-32), "lateral", "walls put back: right orbit", 64, at(1110, -76, 0), WALL), shot(cut_away(both, left=26, flip=True), "medial", "walls put back: left orbit", 64, at(1110, -76, 0), WALL),
              shot(cut_away(both, back=-70), "front", "walls put back: cut at -70 mm, back walls", 90, at(1122, 0, -4), WALL), shot(cut_away(both, slice_=1132, flip=True), "bottom", "walls put back: cut at 1132, looking up", 110, at(1130, -72, -4), WALL),
              shot(cut_away(both, slice_=1096), "top", "walls put back: roof of the nose from above", 80, at(1130, -72, -4), WALL), shot(D, "front", "walls put back alone, front", 90, at(1118, 0, -4), WALL)], 3, "walls-put-back")
    names = [n for n in base.NAMES if n != "front"] + face.NAMES
    J = grey + bt.joints(M, names, {**CFG["base"]["guides"], **CFG["face"]["guides"]})
    ct.sheet([shot(J, "front", "cuts between bones, front", 130, at(1115, 0, -4), bt.KIND), shot(J, "lateral", "donor's right side", 130, at(1115, -70, 0), bt.KIND), shot(J, "medial", "donor's left side", 130, at(1115, -70, 0), bt.KIND), shot(J, "bottom", "from below", 110, at(1130, -70, -4), bt.KIND)], 2, "seen-drawn")


def outlines(M):
    ct.RGB = RGB
    hu = cranium.load()[0]
    B = {n: (ct.scan(m["v"]), m["f"]) for n, m in M.items()}
    fit, V, z = skull.fitted(*skull.load())[0], vault.photographs(), 7
    def photo(ax, x):
        (a0, a1), (b0, b1) = CT_BOX[ax]
        u, w = np.mgrid[a0:a1:1 / z, b0:b1:1 / z]
        q = np.insert(np.stack([u, w], -1), ax, x, -1)
        im = Image.fromarray(np.clip(vault.on_photo(V, q, fit) * 1.2, 0, 255).astype(np.uint8))
        d = ImageDraw.Draw(im)
        for b, (v, f) in B.items():
            for p in (ct.cut(v, f, ax, x) - [a0, b0]) * z:
                d.line([tuple(p[0][::-1]), tuple(p[1][::-1])], fill=RGB[b], width=1)
        d.text((8, 6), "photograph", fill=(255, 255, 255), font_size=18)
        return im
    for i in range(0, len(LEVELS), 3):
        L = LEVELS[i:i + 3]
        ct.sheet([ct.tile(hu, B, ax, x, z, box=CT_BOX[ax]) for ax, x in L] + [photo(ax, x) for ax, x in L], len(L), f"outlines-{i // 3 + 1}")


if __name__ == "__main__":
    ct.OUT = os.path.join(CACHE, "renders", "skull-stage4")
    os.makedirs(ct.OUT, exist_ok=True)
    M = face.bones()[0]
    for w in sys.argv[1:] or ["renders", "drawn", "outlines"]:
        {"renders": renders, "drawn": drawn, "outlines": outlines}[w](M)
