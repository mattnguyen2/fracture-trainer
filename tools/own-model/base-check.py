"""Openings of the skull: how wide each stays on the CT and in the finished pieces. A path has to stay inside the canal the CT shows. Changes nothing.
With the word gaps: width of every cut between two bones, measured only where both sides are bone."""
from concurrent.futures import ThreadPoolExecutor
import sys
import numpy as np, scipy.ndimage as nd, vtk
from scipy.spatial import cKDTree
from vtk.util.numpy_support import vtk_to_numpy
import base, cranium, face, mend, mesh
from common import CFG

O0 = cranium.ORIGIN


def tube(line, mm):
    """Points every 0.25 mm within mm of a canal's middle line, on a grid: the grid's corner, and which cells are in."""
    lo = np.floor(line.min(0) - mm - 0.5)
    n = ((np.ceil(line.max(0) + mm + 0.5) - lo) * 4).astype(int) + 1
    g = lo + np.stack(np.mgrid[tuple(slice(0, k) for k in n)], -1) / 4
    return g, cKDTree(line).query(g)[0] <= mm


def narrowest(d, on, g, line):
    """Clear width in mm of the widest way from one end of the line to the other, never leaving the tube. 0 if closed."""
    d = np.where(on, d, -9)
    ends = []
    for p in (line[0], line[-1]):
        w = np.where(np.linalg.norm(g - p, axis=-1) <= 1, d, -9)
        ends.append(np.unravel_index(w.argmax(), w.shape))
    r = 0.0
    for t in np.arange(0.05, 8, 0.05):
        pc, _ = nd.label(d > t, np.ones((3, 3, 3)))
        if not pc[ends[0]] or pc[ends[0]] != pc[ends[1]]:
            break
        r = t
    return round(float(2 * r), 1)


def openings(M, kinds=("vFull", "fFull", "v", "f")):
    """Clear width of every opening on the CT and in the meshes, along the canal the CT shows. The way may not leave the canal by more than its reach,
    so an open space next door cannot pass for a canal that is shut."""
    hu, out = cranium.load()[0].astype(np.float32), {}
    O = np.array(CFG["originAt"], float)
    for part in ("base", "face"):
        for n, way in CFG[part]["openings"].items():
            q = CFG[part]["likeCt"].get(n, {"cut": CFG["thresholdHu"], "mm": 7})
            line = mend.lumen(hu, way, q, base.route)[0]
            g, on = tube(line, min(q["mm"], 0.8) if n in CFG[part]["likeCt"] else 1.5)
            h = nd.map_coordinates(hu, np.moveaxis((g - O0) * 2, -1, 0), order=1, mode="nearest")
            r = {"ct": narrowest(nd.distance_transform_edt(h <= q["cut"], sampling=0.25) - 0.125, on, g, line), "cutHu": q["cut"]}
            p = g[on]
            x = np.c_[p[:, 2] - O[2], O[0] - p[:, 0], O[1] - p[:, 1]]
            for a, b in zip(kinds[::2], kinds[1::2]):
                near = [m for m in M.values() if ((m[a].min(0) < x.max(0) + 5) & (m[a].max(0) > x.min(0) - 5)).all()]
                e = np.min([clear(x, m[a], m[b]) for m in near], 0)
                d = np.full(on.shape, -9.0)
                d[on] = e
                r["full" if a == "vFull" else "finished"] = narrowest(d, on, g, line)
            out[n] = r
    return out


def clear(x, v, f):
    """mm from points to a closed surface, negative inside. Only the faces near the points are searched; the side comes from the whole surface."""
    lo, hi = x.min(0) - 8, x.max(0) + 8
    t = v[f]
    k = ((t.min(1) <= hi) & (t.max(1) >= lo)).all(1)
    if not k.any():
        return np.full(len(x), 8.0)
    s = vtk.vtkSelectEnclosedPoints()
    s.SetInputData(mesh.poly(x, np.array([[0, 0, 0]])))
    s.SetSurfaceData(mesh.poly(v, f))
    s.SetTolerance(1e-9)
    s.Update()
    inside = vtk_to_numpy(s.GetOutput().GetPointData().GetArray("SelectedPoints")) > 0
    return mesh.deviation(mesh.poly(x, np.array([[0, 0, 0]])), mesh.poly(v, f[k])) * np.where(inside, -1, 1)


def gaps(M):
    """Width of every cut, halfway between two pieces, wherever the CT or a wall put back gives bone on both sides."""
    names, lab, bone = face.cut_bone()
    lab = np.where(bone, lab, 0)
    for n in range(1, len(names) + 1):  # specks the pieces leave out do not count
        w = nd.find_objects((lab == n).astype(np.uint8))[0]
        pc, _ = nd.label(lab[w] == n)
        lab[w][(pc > 0) & (pc != np.bincount(pc[pc > 0]).argmax())] = 0
    got = {}
    for ax in range(3):
        a, b = lab.swapaxes(0, ax)[:-1], lab.swapaxes(0, ax)[1:]
        p = np.argwhere((a > 0) & (b > 0) & (a != b))
        i, j = np.sort(np.c_[a[tuple(p.T)], b[tuple(p.T)]], 1).T
        p[:, [0, ax]] = p[:, [ax, 0]]
        q = O0 + (p + 0.5 * np.eye(3)[ax]) / 2
        for x, y in np.unique(np.c_[i, j], axis=0).tolist():
            got.setdefault((x, y), []).append(q[(i == x) & (j == y)])
    O = CFG["originAt"]
    def one(k):
        q = np.vstack(got[k])
        area = len(q) / 6
        q = q[::max(1, len(q) // 1500)]
        p = mesh.poly(np.c_[q[:, 2] - O[2], O[0] - q[:, 0], O[1] - q[:, 1]], np.array([[0, 0, 0]]))
        g = sum(mesh.deviation(p, mesh.poly(M[names[n - 1]]["v"], M[names[n - 1]]["f"])) for n in k)
        return f"{names[k[0] - 1]:16s} {names[k[1] - 1]:16s} {area:5.0f} mm2  middle {np.median(g):.2f}  19 in 20 under {np.percentile(g, 95):.2f}  widest {g.max():.1f} at {q[g.argmax()].round().tolist()}  over 1 mm {(g > 1).mean():.0%}"
    with ThreadPoolExecutor(3) as ex:
        print(*ex.map(one, [k for k in sorted(got) if sum(map(len, got[k])) > 30]), sep="\n")


if __name__ == "__main__":
    M = face.bones()[0]
    if "gaps" in sys.argv:
        gaps(M)
        sys.exit()
    for n, r in openings(M).items():
        print(f"{n:22s} narrowest clear width, mm: CT {r['ct']} (cutoff {r['cutHu']} HU)  full mesh {r['full']}  finished {r['finished']}")
