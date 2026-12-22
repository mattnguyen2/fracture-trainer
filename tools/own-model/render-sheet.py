"""Review sheets from the FROZEN meshes, then a side-by-side with the live pilot. Run after export.py and after-freeze.mjs."""
import json, os, sys
import numpy as np
from common import CACHE, CFG, HERE
from render import COLOR, VIEWS, sheet, shot

man = json.load(open(os.path.join(HERE, "provenance", CFG["region"] + ".json")))
assert os.path.exists(os.path.join(CACHE, "frozen", man["file"])), "freeze first"
if "code" in CFG:  # the region names its own module
    P, F = __import__(CFG["code"]).pose()[:2]
elif "neighbours" in CFG:
    import forefoot
    P, F = forefoot.pose()[:2]
elif "follow" in CFG:
    import hindfoot
    P, F = hindfoot.pose()[:2]
else:
    import pose
    P, F = pose.pose()[0], {}
if "viewTurnDeg" in CFG:  # pictures only: turns the camera about the vertical for a region that does not face front in the frozen pose
    from pose import rot
    turn = rot(np.array([0, 1.0, 0]), CFG["viewTurnDeg"])
    for k, (d, u) in VIEWS.items():
        VIEWS[k] = (tuple(turn @ np.array(d, float)), tuple(turn @ np.array(u, float)))
word = CFG.get("viewNames", {})  # "medial" and "lateral" mean nothing for a bone in the midline
out = os.path.join(CACHE, "renders", man["sha256"][:10])
os.makedirs(out, exist_ok=True)
own = {b: (p["v"], p["f"], COLOR[b]) for b, p in P.items()}
four = ("front", "back", "medial", "lateral")
want = lambda n: not sys.argv[1:] or n in sys.argv[1:]  # optional sheet numbers ("01 02 99"), so a big region can be drawn by several processes at once
frozen = [(v, f, COLOR[b]) for b, (v, f) in F.items()]  # already frozen neighbours, for context
if want("01"):
    sheet([[shot(list(own.values()) + frozen, v, (500, 620), word.get(v, v)) for v in four]], f"{out}/01-together.png")
if (F or "code" in CFG) and want("01b"):
    sheet([[shot(list(own.values()), v, (620, 480), word.get(v, v)) for v in ("front", "back", "medial")], [shot(list(own.values()), v, (620, 480), word.get(v, v)) for v in ("lateral", "top", "bottom")]], f"{out}/01b-{'six' if len(own) == 6 else 'all'}-bones.png")
for i, b in enumerate(own, 2):
    if not want(f"{i:02d}"):
        continue
    s = (560, 460) if b not in ("tibia", "fibula", "femur") else (560, 620)
    sheet([[shot([own[b]], v, s, f"{b} {word.get(v, v)}") for v in four[:3]], [shot([own[b]], v, s, f"{b} {word.get(v, v)}") for v in ("lateral", "top", "bottom")]], f"{out}/{i:02d}-{b}.png")
q = os.path.join(CACHE, "comparison-only", "pilot-bones.json")
q2 = os.path.join(CACHE, "comparison-only", CFG["region"] + "-pilot-bones.json")
if F and os.path.exists(q2) and want("99") and json.load(open(q2)):  # the live pilot may have none of this region's bones
    old = {b: (np.array(d["v"]), np.array(d["f"]).reshape(-1, 3), COLOR[b]) for b, d in json.load(open(q2)).items()}
    views = ("medial", "lateral", "top", "bottom")
    sheet([[shot(list(m.values()), v, (480, 400), f"{n} {v}", heightMm=CFG.get("compareHeightMm", 130)) for v in views] for n, m in (("OURS", own), ("PILOT", old))], f"{out}/{'09' if len(own) < 8 else '99'}-ours-vs-pilot.png")
if not F and "code" not in CFG and os.path.exists(q):  # the ankle only
    old = {b: (np.array(d["v"]), np.array(d["f"]).reshape(-1, 3), COLOR[b]) for b, d in json.load(open(q)).items()}
    cut = old["talus"][0][:, 1].max() + 125  # show the same length of shaft
    clip = {b: (v, f[(v[f][:, :, 1] < cut).all(1)], c) for b, (v, f, c) in old.items()}
    clip = {b: (v[np.unique(f)], np.unique(f, return_inverse=True)[1].reshape(-1, 3), c) for b, (v, f, c) in clip.items()}
    rows = [[shot(list(m.values()), v, (480, 560), f"{n} {v}", heightMm=215) for v in four] for n, m in (("OURS", own), ("PILOT", clip))]
    rows += [[shot([m["talus"]], v, (480, 400), f"{n} talus {v}", heightMm=62) for v in ("front", "medial", "lateral", "top")] for n, m in (("OURS", own), ("PILOT", old))]
    sheet(rows, f"{out}/05-ours-vs-pilot.png")
print(*sorted(os.path.join(out, f) for f in os.listdir(out)), sep="\n")
