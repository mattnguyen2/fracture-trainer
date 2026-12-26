"""Phalanges and thumb sesamoids of the wrist-hand region, from the CT. The same steps as the metacarpals (hand.py), run a second time on the fingers' own box,
with the finished metacarpals as fixed neighbours. Never opens another model."""
import importlib.util
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
import hand
from common import CFG, stage
from wrist import MM, S

spec = importlib.util.spec_from_file_location("hand_fingers", hand.__file__)
W = importlib.util.module_from_spec(spec)  # a second copy of hand.py with its own box and seeds
spec.loader.exec_module(W)
H = W.H = {**hand.H, **CFG["fingers"]}
FINGERS = list(H["seeds"])
W.LO = np.array([b[0] for b in H["box"]]) * MM
W.SHAPE = tuple(int((b[1] - 1 - b[0]) * m / W.STEP) + 1 for b, m in zip(H["box"], MM))
STEP = W.STEP
W.METACARPALS, W.OTHERS = [], FINGERS + [n for n in H["beyond"] if n != "why"]
W.NAMES = hand.METACARPALS + W.OTHERS  # labels 1 up


def standing(M):
    """The finished metacarpals as solid blocks on the fingers' grid."""
    import mesh, vtk
    from vtk.util.numpy_support import vtk_to_numpy
    out = np.zeros(W.SHAPE, np.uint8)
    for b, m in M.items():
        v = np.c_[-m["vFull"][:, 1], -m["vFull"][:, 2] - S["originPosteriorMm"], m["vFull"][:, 0] - S["originLeftMm"]]
        st = vtk.vtkPolyDataToImageStencil()
        st.SetInputData(mesh.poly((v - W.LO)[:, ::-1] / W.STEP, m["fFull"]))
        st.SetOutputWholeExtent(0, W.SHAPE[2] - 1, 0, W.SHAPE[1] - 1, 0, W.SHAPE[0] - 1)
        im = vtk.vtkImageStencilToImage()
        im.SetInputConnection(st.GetOutputPort())
        im.SetInsideValue(1)
        im.SetOutputScalarTypeToUnsignedChar()
        im.Update()
        out[vtk_to_numpy(im.GetOutput().GetPointData().GetScalars()).reshape(W.SHAPE) > 0] = W.NAMES.index(b) + 1
    return {"own": out}


def split(hu, lab):
    """Cut each finger at its joints: the flood mistakes the marrow of these small bones for joint lines, so it only says which finger a voxel belongs to."""
    C, out, found = H["joints"], lab.copy(), []
    chains = {}
    for J in C["list"]:
        a, b = J["between"]
        P = np.array(J["points"]) * MM
        mid = P.mean(0)
        e = np.linalg.svd(P - mid, full_matrices=False)[2]
        far, near = (np.array(H["seeds"][n]) * MM for n in (b, a))
        e[2] *= np.sign((far.mean(0) - near.mean(0)) @ e[2])
        q = (P - mid) @ e.T
        fit = RBFInterpolator(q[:, :2], q[:, 2], smoothing=C["smoothing"])
        lo, hi = q[:, :2].min(0), q[:, :2].max(0)
        g = np.stack(np.meshgrid(*[np.arange(x, y + 0.01, 0.5) for x, y in zip(lo, hi)], indexing="ij"), -1).reshape(-1, 2)
        g = g[cKDTree(q[:, :2]).query(g)[0] < 1.0]
        z, s = fit(g), np.arange(-2, 2.01, 0.1)
        X = mid + (np.c_[g, z][:, None] + s[None, :, None] * np.array([0, 0, 1])) @ e
        V = nd.gaussian_filter1d(nd.map_coordinates(hu, ((X - W.LO) / STEP).reshape(-1, 3).T, order=1).reshape(len(g), -1), 1.5, axis=1)
        d, kind = np.zeros(len(g)), np.zeros(len(g), int)
        ok = np.abs(s) <= C["reachMm"]
        for i, v in enumerate(V):
            low = [j for j in np.flatnonzero(ok) if v[j] <= v[j - 1] and v[j] <= v[j + 1] and min(v[:j].max(), v[j + 1:].max()) - v[j] > C["dipHu"]]
            top = [j for j in np.flatnonzero(ok) if v[j] >= v[j - 1] and v[j] >= v[j + 1] and v[j] > CFG["thresholdHu"]]
            if low or top:
                d[i], kind[i] = s[min(low or top, key=lambda j: abs(s[j]))], 1 if low else 2
        k = kind > 0
        h = RBFInterpolator(g[k], (z + d)[k], smoothing=2.0, neighbors=60)
        found.append([(kind == 1).mean(), (kind == 2).mean(), (kind == 0).mean(), np.abs(h(g) - z).mean(), np.abs(h(g) - z).max()])
        chains.setdefault(b.rsplit("-", 2)[0], []).append((W.NAMES.index(a) + 1, W.NAMES.index(b) + 1, mid, e, g, h))
    for C1 in chains.values():
        ids = [C1[0][0]] + [c[1] for c in C1]
        w = np.argwhere(np.isin(lab, ids))
        x = w * STEP + W.LO
        put = np.full(len(w), ids[-1])
        for a, b, mid, e, g, h in C1[::-1]:
            q = (x - mid) @ e.T
            _, near = cKDTree(g).query(q[:, :2])
            uv = np.where((np.linalg.norm(q[:, :2] - g[near], axis=1) > 1.0)[:, None], g[near], q[:, :2])  # beyond the joint: its rim's height
            put[q[:, 2] < h(uv)] = a
        out[tuple(w.T)] = put
    return {"lab": out, "found": np.array(found)}


def labels():
    M, keys, *_ = hand.meshes()
    hu, kh = stage("fingers-ct", W.ct_fine, [H["box"], W.STEP, CFG["rim"], CFG["source"]["slices"]])
    o, k = stage("fingers-standing", standing, [H["box"], W.STEP, W.NAMES], *keys.values(), args=(M,))
    L, k = stage("fingers-separate", W.separate, [H, W.NAMES], kh, k, args=(hu["hu"], o["own"]))
    L, k = stage("fingers-split", split, [H["joints"], H["seeds"], CFG["thresholdHu"]], k, args=(hu["hu"], L["lab"]))
    return hu["hu"], o["own"], L["lab"], k


def meshes():
    hu, own, lab, k = labels()
    def one(b):
        return b, *stage(f"fingers-mesh-{b}", W.surface, [H, CFG["smooth"], CFG["thresholdHu"], b, CFG["bones"][b]], k, W.solid.__code__.co_code.hex(), args=(hu, lab, own, W.NAMES.index(b) + 1, CFG["bones"][b]["triangles"]))
    with ThreadPoolExecutor(6) as ex:
        R = list(ex.map(one, FINGERS))
    return {b: a for b, a, _ in R}, {b: q for b, _, q in R}, hu, lab, own


if __name__ == "__main__":
    import qa
    M, *_ = meshes()
    for b, m in M.items():
        t = qa.topology(m["v"], m["f"])
        print(b, {x: t[x] for x in ("triangles", "openEdges", "pieces", "euler", "volumeMl")}, *m["log"], sep="\n   ")
