"""Skull, stage 5: canals cut to the CT's own edge, and thin walls whose two faces ran through each other. Never opens another model."""
import os, tempfile
import numpy as np, scipy.ndimage as nd, vtk
from vtk.util.numpy_support import numpy_to_vtk
import cranium, mesh
from common import CFG

O0, O = cranium.ORIGIN, np.array(CFG["originAt"], float)


def lumen(hu, way, q, route):
    """Middle line of a canal in scan mm, and its inside on the scan's grid: every voxel under the cutoff that joins the line and lies within reach of it.
    q: cut HU, reach mm, and air HU when a sinus lies next to the canal, so that the line cannot take a short cut through it."""
    ok = (hu <= q["cut"]) & (hu > q.get("air", -9999))
    P = (np.array(way, float) - O0) * 2
    lo = np.maximum(np.floor(P.min(0)).astype(int) - 10, 0)
    at = tuple(slice(a, int(b) + 11) for a, b in zip(lo, np.ceil(P.max(0))))
    ok = ok[at]
    d = nd.distance_transform_edt(ok, sampling=0.5)
    near = np.zeros(ok.shape, bool)
    near[tuple(np.round(np.vstack([a + (b - a) * np.linspace(0, 1, 40)[:, None] for a, b in zip(P[:-1], P[1:])]) - lo).astype(int).T)] = True
    d[nd.distance_transform_edt(~near, sampling=0.5) > q["mm"]] = 0
    ends = []
    for p in np.round(P - lo).astype(int):
        w = tuple(slice(max(x - 2, 0), x + 3) for x in p)
        ends.append(np.array([s.start for s in w]) + np.unravel_index(d[w].argmax(), d[w].shape))
    line = np.vstack([route(d, a, b) for a, b in zip(ends[:-1], ends[1:])])
    if (d[tuple(line.T)] <= 0).any():
        raise SystemExit(f"the CT shows bone across the canal at {(O0 + (lo + line[d[tuple(line.T)] <= 0][0]) / 2).tolist()}")
    on = np.zeros(ok.shape, bool)
    on[tuple(line.T)] = True
    pc, _ = nd.label(ok & (nd.distance_transform_edt(~on, sampling=0.5) <= q["mm"]))
    inside = np.isin(pc, np.unique(pc[on]))
    return O0 + (lo + line) / 2, at, inside


def like_ct(hu, ways, Q, route):
    """mm inside the canals, taken from the scan's own values so the edge falls where the scan has it. Also the middle lines."""
    out, lines = np.full(hu.shape, -9, np.float32), []
    for n, q in Q.items():
        line, at, inside = lumen(hu, ways[n], q, route)
        rim = nd.binary_dilation(inside, np.ones((3, 3, 3)))
        out[at] = np.where(rim, np.maximum(out[at], (q["cut"] - hu[at]) / 600), out[at])
        lines.append(line)
    return {"mm": out.astype(np.float16), "line": np.vstack(lines)}


def crossed(v, f, cell=3.0):
    """Pairs of triangles that pass through each other and share no corner."""
    lo, hi = v[f].min(1), v[f].max(1)
    a, b = np.floor(lo / cell).astype(int), np.floor(hi / cell).astype(int)
    n = b - a + 1
    k = np.repeat(np.arange(len(f)), n.prod(1))
    r = np.arange(len(k)) - np.repeat(np.cumsum(n.prod(1)) - n.prod(1), n.prod(1))
    c = a[k] + np.c_[r % n[k, 0], r // n[k, 0] % n[k, 1], r // (n[k, 0] * n[k, 1])]
    _, g = np.unique(c, axis=0, return_inverse=True)
    o = np.argsort(g.ravel(), kind="stable")
    P = [np.zeros((0, 2), int)]
    for m in np.split(k[o], np.flatnonzero(np.diff(g.ravel()[o])) + 1):
        i, j = np.triu_indices(len(m), 1)
        i, j = m[i], m[j]
        w = ((lo[i] <= hi[j]) & (hi[i] >= lo[j])).all(1)
        P.append(np.c_[i[w], j[w]])
    p = np.unique(np.sort(np.vstack(P), 1), axis=0)
    p = p[~(f[p[:, 0]][:, :, None] == f[p[:, 1]][:, None, :]).any((1, 2))]
    hit = np.zeros(len(p), bool)
    for X, Y in ((v[f[p[:, 0]]], v[f[p[:, 1]]]), (v[f[p[:, 1]]], v[f[p[:, 0]]])):
        nrm = np.cross(Y[:, 1] - Y[:, 0], Y[:, 2] - Y[:, 0])
        s = np.einsum("nkj,nj->nk", X - Y[:, :1], nrm)
        for k in range(3):
            s0, s1 = s[:, k], s[:, (k + 1) % 3]
            q = X[:, k] + (s0 / np.where(s0 == s1, 1, s0 - s1))[:, None] * (X[:, (k + 1) % 3] - X[:, k])
            e = np.stack([np.einsum("nj,nj->n", np.cross(Y[:, (t + 1) % 3] - Y[:, t], q - Y[:, t]), nrm) for t in range(3)], 1)
            hit |= (s0 * s1 <= 0) & (s0 != s1) & (e >= 0).all(1)
    return p[hit]


def unsmoothed(field, off):
    """The points of cranium.skin's surface before it smooths them, in the same order."""
    im = vtk.vtkImageData()
    im.SetDimensions(*field.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(field.ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, CFG["thresholdHu"])
    fe.Update()
    v = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))[0]
    sl, ba, le = ((v[:, 2 - k] - 3 + off[k]) / 2 + O0[k] for k in range(3))
    return np.c_[le - O[2], O[0] - sl, O[1] - ba]


def mend(r, field, off, spec, lines, finish, log, mm=0.8, rounds=12):
    """Full surface: where smoothing ran the two faces of a thin wall through each other, its points go back to where the scan put them.
    Finished surface: simplified again with the points round every canal line and every crossing held still, until no two faces cross."""
    v, f = r["vFull"].copy(), r["fFull"]
    p = first = crossed(v, f)
    if len(p):
        raw = unsmoothed(field, off)
        assert len(raw) == len(v) and np.linalg.norm(raw - v, axis=1).max() < 1.5
        for k in range(rounds):
            if not len(p):
                break
            back = np.zeros(len(v), bool)
            back[f[p]] = True
            for _ in range(k):  # one ring wider each time
                back[f[back[f].any(1)]] = True
            v[back] = raw[back]
            p = crossed(v, f)
        log.append(f"full surface, faces of thin walls crossing: {len(first)} pairs, {len(p)} after putting {(v != r['vFull']).any(1).sum()} points back where the scan has them")
    spots = np.zeros((0, 3)) if lines is None else np.c_[lines[:, 2] - O[2], O[0] - lines[:, 0], O[1] - lines[:, 1]]
    held, new = 0, r
    done = finish(r) if not len(first) and not len(spots) else None
    q = crossed(done["v"], done["f"]) if done else [0]
    before, best = None, None
    for k in range(rounds):
        if done and not len(q):
            break
        if done:
            spots = np.vstack([spots, done["v"][done["f"][q]].reshape(-1, 3)])
        with tempfile.NamedTemporaryFile() as t:
            hold = np.zeros(len(v), np.uint8)
            for s in np.array_split(spots, max(1, len(spots) // 50)):
                hold |= (((v[:, None] - s[None]) ** 2).sum(2) < mm ** 2).any(1)
            hold.tofile(t.name)
            held = int(hold.sum())
            lite, _ = cranium.simplify(v, f, f"{spec}:{t.name}" if held else spec)
        a, b = mesh.arrays(lite)
        done = finish({**r, "v": a, "f": b, "vFull": v})
        q = crossed(done["v"], done["f"])
        before = len(q) if before is None else before
        if best is None or len(q) < best[0]:
            best = len(q), done
    if best:
        done = best[1]
        e = mesh.deviation(mesh.poly(v[::max(1, len(v) // 20000)], np.array([[0, 1, 2]])), mesh.poly(done["v"], done["f"]))
        done["simplifyMax"] = np.array(e.max())
        log.append(f"simplified again with {held} points held still: crossings left {best[0]}, {len(done['f'])} triangles; error {e.mean():.3f} mm mean, {np.percentile(e, 99):.2f} for 99 in 100, {e.max():.2f} max")
    return done
