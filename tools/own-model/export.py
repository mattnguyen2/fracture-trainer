"""Runs QA, then writes the frozen GLB, the QA report and the provenance manifest. Refuses to export if a mesh check fails.
With --draft nothing is frozen: the GLB stays in the cache's work folder and the manifest goes to drafts/, marked as a draft."""
import datetime, json, os, struct, subprocess, sys
import numpy as np
from common import CACHE, CFG, CFG_FILE, HERE, sha_file
from pose import normals
if "code" in CFG:  # the region names its own module
    report = __import__(CFG["code"]).report
elif "neighbours" in CFG:
    from forefoot import report
elif "follow" in CFG:
    from hindfoot import report
else:
    from qa import report


def glb(P, path):
    """Minimal GLB: one named node per bone, metres, y up, positions and normals only, no materials or textures."""
    bin_, views, acc, meshes, nodes = b"", [], [], [], []
    def add(a, target, comp, kind, **kw):
        nonlocal bin_
        bin_ += b"\0" * (-len(bin_) % 4)
        views.append({"buffer": 0, "byteOffset": len(bin_), "byteLength": a.nbytes, "target": target})
        bin_ += a.tobytes()
        acc.append({"bufferView": len(views) - 1, "componentType": comp, "count": len(a), "type": kind, **kw})
        return len(acc) - 1
    for b, p in P.items():
        v, f = p["v"], p["f"]
        x = (v / 1000).astype("<f4")
        i = add(x, 34962, 5126, "VEC3", min=x.min(0).tolist(), max=x.max(0).tolist())
        n = add(normals(v, f).astype("<f4"), 34962, 5126, "VEC3")
        k = add(f.astype("<u2").reshape(-1, 1), 34963, 5123, "SCALAR")
        name = CFG["bones"][b]["node"]
        meshes.append({"name": name, "primitives": [{"attributes": {"POSITION": i, "NORMAL": n}, "indices": k}]})
        nodes.append({"name": name, "mesh": len(meshes) - 1, "extras": {"structure": b, "side": CFG["bones"][b].get("side", CFG["side"]), "donor": CFG["source"]["donor"]}})
    doc = {"asset": {"version": "2.0", "generator": "fracturely tools/own-model", "copyright": f"(c) 2026 Mathew Nguyen. All rights reserved. {CFG['source']['credit']}."},
           "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": meshes, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    bin_ += b"\0" * (-len(bin_) % 4)
    with open(path, "wb") as o:
        o.write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(bin_)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(bin_), b"BIN\0") + bin_)


r, P, poseLog, M, keys = report()
if r["fails"]:
    sys.exit(f"not exported, failed: {r['fails']}")
open_ = [k for k in r.get("sizeNeedsDisposition", []) if k not in CFG.get("dispositions", {})]
if open_:
    sys.exit(f"not exported, size out of range with no recorded disposition: {open_}")
tmp = os.path.join(CACHE, "work", CFG["region"] + ".tmp.glb")
glb(P, tmp)
sha = sha_file(tmp)
DRAFT = "--draft" in sys.argv
out = os.path.join(CACHE, "work", f"{CFG['region']}.draft.glb") if DRAFT else os.path.join(CACHE, "frozen", f"{CFG['region']}.{sha[:10]}.glb")
os.replace(tmp, out)
S = CFG["source"]
date = datetime.date.today().isoformat()
man = {
    "file": os.path.basename(out), "sha256": sha, "bytes": os.path.getsize(out), "frozen": None if DRAFT else date,
    "rights": "All rights reserved for now (Mathew, 2026-12-21)", "credit": S["credit"],
    "notCurrentNotice": "Made from NLM data; does not reflect the most current or accurate data available from NLM.",
    "openModelUsed": False, "comparedWithOpenModelBeforeFreeze": False,
    "status": ("DRAFT, NOT FROZEN; " if DRAFT else "") + "experiment, not shipped, not reviewed by a person with anatomy training",
    "source": {"dataset": S["dataset"], "donor": S["donor"], "files": S.get("fileName", "c_vf{}.fre.Z").format(f"{CFG['crop']['slices'][0]}-{CFG['crop']['slices'][1] - 1}"), "from": S["baseUrl"],
               "manifestSha256": sha_file(f"{CACHE}/raw/{S.get('pin', 'ct-sha256.json')}"), "terms": S["termsUrl"], "termsCopySha256": sha_file(f"{CACHE}/licences/nlm-terms.html")},
    "tools": [{"name": "3D Slicer", "version": "5.12.4", "use": "its bundled Python, VTK, SimpleITK and scipy", "licence": "3D Slicer licence (BSD-style)"},
              {"name": "tools/own-model", "configSha256": sha_file(CFG_FILE), "licence": "MIT"}],
    "automation": "classical image processing only; no trained model",
    "madeBy": "Claude Code for Mathew Nguyen; no hand painting",
    "handPlaced": CFG.get("handPlaced") or {"seedPoints": sum(map(len, CFG["seeds"].values())), "cuts": [f"{'/'.join(c['between'])}: {c['why']}" for c in CFG["cuts"]]},
    **{k: CFG[k] for k in ("follow", "neighbours", "wallFill", "dispositions", "donorVariant", "tierC", "drawnWalls", "canals", "knownFlaws", "time", "notes") if k in CFG},
    "pose": poseLog,
    "bones": [{"id": b, "side": CFG["bones"][b].get("side", CFG["side"]), "node": CFG["bones"][b]["node"], "variant": S["donor"], "stageKey": keys[b], "repairs": [str(x) for x in M[b]["log"]]} for b in P],
    "qa": r,
}
if "photos" in S:  # a region that also uses the colour photographs
    H = S["photos"]
    man["source"]["photographs"] = {"files": f"avf{H['slices'][0]}-{H['slices'][1]}, letters {H['letters']}, .raw.Z", "from": H["baseUrl"], "manifestSha256": sha_file(f"{CACHE}/raw/{H['pin']}"), "used": CFG["photo"].get("blocks", [CFG["photo"].get("slices")])}
    if "inside" in CFG["photo"]:
        man["handPlaced"]["photoMarks"] = {"inside": len(CFG["photo"]["inside"]), "outside": len(CFG["photo"]["outside"]), "added": len(CFG["photo"]["add"]), "plate": CFG["photo"]["plate"]["why"]}
for p in [os.path.join(HERE, "drafts", f"{CFG['region']}.provenance.json")] if DRAFT else (os.path.join(CACHE, "frozen", f"{CFG['region']}.{sha[:10]}.json"), os.path.join(HERE, "provenance", f"{CFG['region']}.json")):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(man, open(p, "w"), indent=1, ensure_ascii=False)
    open(p, "a").write("\n")
print(out, os.path.getsize(out), "bytes")
for k, x in r["size"].items():
    print(f"  {k}: {x['mm']} mm, published {x['published']}, {x['sd']} SD")
