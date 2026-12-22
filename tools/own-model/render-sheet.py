"""Review sheets from the FROZEN meshes, then a side-by-side with the live pilot. Run after export.py and after-freeze.mjs."""
import json, os
import numpy as np
from common import CACHE, HERE
from pose import pose
from render import COLOR, sheet, shot

man = json.load(open(os.path.join(HERE, "provenance", "own-ankle.json")))
assert os.path.exists(os.path.join(CACHE, "frozen", man["file"])), "freeze first"
P = pose()[0]
out = os.path.join(CACHE, "renders", man["sha256"][:10])
os.makedirs(out, exist_ok=True)
own = {b: (p["v"], p["f"], COLOR[b]) for b, p in P.items()}
four = ("front", "back", "medial", "lateral")
sheet([[shot(list(own.values()), v, (500, 620), v) for v in four]], f"{out}/01-ankle.png")
for i, b in enumerate(own, 2):
    s = (560, 460) if b == "talus" else (560, 620)
    sheet([[shot([own[b]], v, s, f"{b} {v}") for v in four[:3]], [shot([own[b]], v, s, f"{b} {v}") for v in ("lateral", "top", "bottom")]], f"{out}/0{i}-{b}.png")
q = os.path.join(CACHE, "comparison-only", "pilot-bones.json")
if os.path.exists(q):
    old = {b: (np.array(d["v"]), np.array(d["f"]).reshape(-1, 3), COLOR[b]) for b, d in json.load(open(q)).items()}
    cut = old["talus"][0][:, 1].max() + 125  # show the same length of shaft
    clip = {b: (v, f[(v[f][:, :, 1] < cut).all(1)], c) for b, (v, f, c) in old.items()}
    clip = {b: (v[np.unique(f)], np.unique(f, return_inverse=True)[1].reshape(-1, 3), c) for b, (v, f, c) in clip.items()}
    rows = [[shot(list(m.values()), v, (480, 560), f"{n} {v}", heightMm=215) for v in four] for n, m in (("OURS", own), ("PILOT", clip))]
    rows += [[shot([m["talus"]], v, (480, 400), f"{n} talus {v}", heightMm=62) for v in ("front", "medial", "lateral", "top")] for n, m in (("OURS", own), ("PILOT", old))]
    sheet(rows, f"{out}/05-ours-vs-pilot.png")
print(*sorted(os.path.join(out, f) for f in os.listdir(out)), sep="\n")
