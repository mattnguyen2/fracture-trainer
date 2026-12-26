"""Skull, stage 2: the vault's sutures. Paths come from the photographs and the CT together, surfaces from the CT alone. Never opens another model."""
import inspect, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, vtk
from vtk.util.numpy_support import vtk_to_numpy
from scipy.spatial import cKDTree
import cranium, mesh, skull
from common import CACHE, CFG, sha_file, stage
from skull import G, H, S

Q = CFG["vault"]
O0, O = cranium.ORIGIN, np.array(CFG["originAt"], float)


def solid_of(v, f, shape):
    """The finished cranium as voxels of the CT block."""
    q = np.c_[(v[:, 0] + O[2] - O0[2]) * 2, (O[1] - v[:, 2] - O0[1]) * 2, (O[0] - v[:, 1] - O0[0]) * 2]
    st = vtk.vtkPolyDataToImageStencil()
    st.SetInputData(mesh.poly(q, f))
    st.SetOutputWholeExtent(0, shape[2] - 1, 0, shape[1] - 1, 0, shape[0] - 1)
    st.SetTolerance(0)
    im = vtk.vtkImageData()
    im.SetDimensions(*shape[::-1])
    im.AllocateScalars(vtk.VTK_UNSIGNED_CHAR, 1)
    im.GetPointData().GetScalars().Fill(1)
    s = vtk.vtkImageStencil()
    s.SetInputData(im)
    s.SetStencilConnection(st.GetOutputPort())
    s.SetBackgroundValue(0)
    s.Update()
    return vtk_to_numpy(s.GetOutput().GetPointData().GetScalars()).reshape(shape).astype(np.uint8)


def photographs():
    """The head at full size, 0.33 mm in every direction, rows flipped so the front is up."""
    def read(n):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{n}.raw.Z"], capture_output=True, check=True).stdout
        return np.moveaxis(np.frombuffer(b, np.uint8).reshape(3, 1216, 2048)[:, 200:1000, 600:1500][:, ::-1], 0, -1)[Q["photoRows"][0]:Q["photoRows"][1], Q["photoCols"][0]:Q["photoCols"][1]]
    with ThreadPoolExecutor(8) as ex:
        return np.stack(list(ex.map(read, [n for n in skull.names() if int(n[:-1]) <= Q["photoTo"]])))


def look(a, p, order=1):
    """Values of a CT block at points (slice, back, left)."""
    return nd.map_coordinates(a, ((p - O0) * 2).reshape(-1, 3).T, order=order, output=np.float32, mode="nearest").reshape(p.shape[:-1])


def on_photo(v, p, R):
    """Colours of the photographs at CT points (slice, back, left)."""
    q = skull.moved(R["cranium"], p.reshape(-1, 3)[:, ::-1], R["mid"])[:, ::-1]
    px = H["pixelMm"]
    i = np.c_[(q[:, 0] - H["slices"][0]) * 3, q[:, 1] / px + 400 - 0.5 - Q["photoRows"][0], q[:, 2] / px + 450 - 0.5 - Q["photoCols"][0]]
    with ThreadPoolExecutor(3) as ex:
        return np.stack(list(ex.map(lambda k: nd.map_coordinates(v[..., k], i.T, order=1, output=np.float32), range(3))), -1).reshape(*p.shape[:-1], 3)


def axes(view):
    """Middle, screen right and screen down of a flat map, as (slice, back, left). Every map is seen from outside with the top of the head up."""
    a = np.array(Q["views"][view]["axis"], float)
    a /= np.linalg.norm(a)
    down = np.array([1.0, 0, 0]) - a[0] * a
    down /= np.linalg.norm(down)
    return a, np.cross(a, down), down


def rays(view):
    """A flat map: distance from the middle is the angle from the view's axis, 0.25 mm a pixel at 85 mm. Returns directions and which count."""
    r = np.radians(Q["views"][view]["angleDeg"])
    n = int(r * 85 / 0.25)
    y, x = np.mgrid[-n:n + 1, -n:n + 1] * 0.25 / 85
    a = np.hypot(x, y)
    s = np.where(a > 0, np.sin(a) / np.maximum(a, 1e-9), 1)
    c, right, down = axes(view)
    return np.cos(a)[..., None] * c + (x * s)[..., None] * right + (y * s)[..., None] * down, a <= r


def surfaces(hu, B, view):
    """Distance from the middle to the inner and the outer face of the bone along each ray, where the CT crosses the bone cutoff, a little smoothed."""
    d, ok = rays(view)
    t = np.arange(30, 125, 0.25, dtype=np.float32)
    inn, out = np.full(ok.shape, np.nan), np.full(ok.shape, np.nan)
    T = CFG["thresholdHu"]
    def row(i):
        j = np.flatnonzero(ok[i])
        if not len(j):
            return
        p = np.array(Q["middle"]) + d[i, j, None] * t[None, :, None]
        b = B[tuple(np.moveaxis(np.clip(np.round((p - O0) * 2).astype(int), 0, np.array(B.shape) - 1), -1, 0))] > 0
        first = b.argmax(1)
        off = ~b & (np.arange(len(t)) > first[:, None])
        last = off.argmax(1)
        good = b.any(1) & off.any(1) & (first > 0)
        for edge, sign, to in ((first, 1, inn), (last, -1, out)):  # the crossing itself, looked for within 1 mm
            u = np.arange(-1, 1.01, 0.25)
            q = t[edge][:, None] + u
            h = look(hu, np.array(Q["middle"]) + d[i, j, None] * q[..., None])
            z = ((h[:, 1:] - T) * sign > 0) & ((h[:, :-1] - T) * sign <= 0)
            k = np.where(z, np.abs(u[1:] - 0.125), 9).argmin(1)
            r = np.arange(len(k))
            f = np.clip((T - h[r, k]) / (h[r, k + 1] - h[r, k] + 1e-6), 0, 1)
            to[i, j] = np.where(good, np.where(z.any(1), q[r, k] + 0.25 * f, q[:, 4]), np.nan)
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(row, range(len(ok))))
    def smooth(a):
        a = np.where(np.isfinite(a), nd.median_filter(np.nan_to_num(a), 9), np.nan)
        w = np.isfinite(a).astype(np.float32)
        return np.where(w > 0, nd.gaussian_filter(np.nan_to_num(a), 2.5) / np.maximum(nd.gaussian_filter(w, 2.5), 1e-3), np.nan).astype(np.float32)
    return smooth(inn), smooth(out)


def flat(hu, B, v, R, view):
    """CT and photographs on shells through the bone: depths in mm under the outer face, a share of the way through, and mm above the inner face."""
    d, ok = rays(view)
    inn, out = surfaces(hu, B, view)
    C, P = [], []
    for kind, *at in Q["shells"]:
        r = [{"out": out - a, "in": inn + a, "part": out + (inn - out) * a}[kind] for a in at]
        p = np.array(Q["middle"]) + d * np.nan_to_num(np.stack(r))[..., None]
        C.append(look(hu, p).mean(0))
        P.append(on_photo(v, p, R).mean(0).astype(np.uint8))
    return {"in": inn, "out": out, "ct": np.stack(C).astype(np.int16), "photo": np.stack(P)}


def load():
    hu, _, _, k = cranium.labels()
    M, keys = cranium.bones(["cranium"])
    m = M["cranium"]
    b, kb = stage("skull-voxels", lambda: {"b": solid_of(m["vFull"], m["fFull"], hu.shape)}, [inspect.getsource(solid_of)], keys["cranium"])
    a = skull.load()
    R, kr = skull.fitted(*a)
    F, keep, kf = {}, [], ""
    def photos():
        if not keep:
            keep.append(photographs())
        return keep[0]
    for view in Q["views"]:
        F[view], k = stage(f"skull-flat-{view}", lambda: flat(hu, b["b"], photos(), R, view), [Q[x] for x in ("middle", "shells", "photoRows", "photoCols", "photoTo")] + [Q["views"][view]] + [inspect.getsource(x) for x in (flat, surfaces, axes, rays, on_photo, look)], kb, kr)
        kf += k
    return hu, b["b"], R, F, kf


def to_px(view, u):
    c, right, down = axes(view)
    u = u / np.linalg.norm(u, axis=-1, keepdims=True)
    x, y, z = u @ right, u @ down, u @ c
    a = np.arctan2(np.hypot(x, y), z)
    k = a / np.maximum(np.hypot(x, y), 1e-9) * 85 / 0.25
    return np.stack([x * k, y * k], -1) + int(np.radians(Q["views"][view]["angleDeg"]) * 85 / 0.25)


def to_ray(view, p):
    q = (np.asarray(p, float) - int(np.radians(Q["views"][view]["angleDeg"]) * 85 / 0.25)) * 0.25 / 85
    a = np.hypot(*q.T)
    s = np.where(a > 0, np.sin(a) / np.maximum(a, 1e-9), 1)
    c, right, down = axes(view)
    return np.cos(a)[:, None] * c + (q[:, 0] * s)[:, None] * right + (q[:, 1] * s)[:, None] * down


def spots(view, pts):
    return np.array([to_px(view, to_ray(Q["named"][p][0], [Q["named"][p][1:]]))[0] if isinstance(p, str) else p for p in pts], float)


def no_ripple(a, view, f):
    """The 1 mm slices leave rings in the map. Around each point, the part of the picture that beats in step with the slices is measured and taken off."""
    s = Q["middle"][0] + rays(view)[0][..., 0] * np.nan_to_num(f["out"])
    ok = np.isfinite(f["out"]).astype(np.float32)
    w = np.maximum(nd.gaussian_filter(ok, 14), 1e-3)
    a = a.astype(np.float32)
    a0 = np.clip(a - nd.gaussian_filter(a * ok, 10) / np.maximum(nd.gaussian_filter(ok, 10), 1e-3), -150, 150) * ok
    for k in (1, 2):
        for wave in (np.cos, np.sin):
            b = wave(2 * np.pi * k * s).astype(np.float32)
            a = a - 2 * nd.gaussian_filter(a0 * b, 14) / w * b
    return a


def dark(f, view):
    """How dark each map point is against its surroundings, in units of the usual spread: CT outer layer, and photographs."""
    def z(a, wide):
        ok = np.isfinite(f["out"])
        w = np.maximum(nd.gaussian_filter(ok.astype(np.float32), wide), 1e-3)
        a = np.where(ok, a, 0).astype(np.float32)
        b = nd.gaussian_filter(a, 1) - nd.gaussian_filter(a, wide) / w
        s = np.sqrt(nd.gaussian_filter(np.clip(b, -300, 300) ** 2 * ok, 40) / np.maximum(nd.gaussian_filter(ok.astype(np.float32), 40), 1e-3)) + 1e-3
        return np.clip(-b / s, -3, 4) * ok
    c = (z(no_ripple(f["ct"][0], view, f), 10) + z(no_ripple(f["ct"][1], view, f), 10)) / 2
    p = z(f["photo"][1].astype(np.float32).mean(-1), 12)
    return c, p


def along(p, step=1.0):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    p, d = p[np.r_[True, np.diff(d) > 0]], d[np.r_[True, np.diff(d) > 0]]
    t = np.linspace(0, d[-1], max(2, int(d[-1] / step) + 1))
    return np.stack([np.interp(t, d, p[:, k]) for k in (0, 1)], 1)


def darkest(cost, way):
    """The cheapest path through the map from one hand-placed point to the next, kept within a corridor round the straight line."""
    from scipy.sparse.csgraph import dijkstra
    out = [way[:1]]
    for a, b in zip(way[:-1], way[1:]):
        w = min(Q["trace"]["corridorPx"], 6 + 0.6 * np.hypot(*(b - a)))
        lo, hi = np.floor(np.minimum(a, b) - w).astype(int), np.ceil(np.maximum(a, b) + w).astype(int) + 1
        lo, hi = np.maximum(lo, 0), np.minimum(hi, cost.shape[0])
        y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]
        q = np.stack([x, y], -1).astype(float)
        t = np.clip(((q - a) @ (b - a)) / max((b - a) @ (b - a), 1e-9), 0, 1)
        ok = np.hypot(*np.moveaxis(q - a - t[..., None] * (b - a), -1, 0)) <= w
        c, n = cost[lo[1]:hi[1], lo[0]:hi[0]], ok.size
        ix = np.arange(n).reshape(ok.shape)
        E = []
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
            s0 = (slice(0, ok.shape[0] - dy), slice(max(0, -dx), ok.shape[1] - max(0, dx)))
            s1 = (slice(dy, None), slice(max(0, dx), ok.shape[1] - max(0, -dx)))
            k = ok[s0] & ok[s1]
            E.append((ix[s0][k], ix[s1][k], ((c[s0] + c[s1]) / 2 * np.hypot(dx, dy))[k]))
        i, j, v = (np.concatenate(e) for e in zip(*E))
        g = cranium.coo_matrix((v, (i, j)), shape=(n, n)).tocsr()
        at = lambda p: ix[tuple(np.clip(np.round(p - lo).astype(int)[::-1], 0, np.array(ok.shape) - 1))]
        prev = dijkstra(g, directed=False, indices=at(a), return_predecessors=True)[1]
        k, path = at(b), []
        while k >= 0 and k != at(a):
            path.append(k)
            k = prev[k]
        out.append(np.stack(np.unravel_index(path[::-1], ok.shape)[::-1], 1) + lo)
    return along(nd.gaussian_filter1d(np.vstack(out).astype(float), 1.2, axis=0, mode="nearest"))


def trace(F):
    """Every suture on the outer face, and for each point whether the CT or the photographs show it better than plain bone beside it does by chance."""
    P, out = Q["trace"], {}
    D = {v: dark(f, v) for v, f in F.items()}
    slack = int(P["photoSlackMm"] / 0.25)
    def job(n):
        s = Q["sutures"][n]
        c, p = D[s["view"]]
        near = nd.maximum_filter(p * (p < 3.9), 2 * slack + 1)  # the photographs may sit a little beside the CT. Full black is a crack or a vessel, not a suture
        cost = np.exp(-(c + P["photoWeight"] * nd.gaussian_filter(p, 2))) + 0.12
        way = spots(s["view"], s["path"])
        def score(path, a):
            x = nd.map_coordinates(a, path.T[::-1], order=1)
            return nd.uniform_filter1d(x, max(3, int(P["windowMm"] / 0.25)), mode="nearest")
        path = darkest(cost, way) if len(way) > 2 else along(way)
        dirs = np.gradient(nd.gaussian_filter1d(way, 1, axis=0, mode="nearest"), axis=0)
        nrm = np.stack([-dirs[:, 1], dirs[:, 0]], 1) / (np.linalg.norm(dirs, axis=1)[:, None] + 1e-9)
        nul = [darkest(cost, np.clip(way + nrm * m / 0.25, 3, len(c) - 4)) if len(way) > 2 else along(way + nrm * m / 0.25) for m in P["nullMm"]]
        r = {"px": path, "null": np.vstack(nul)}
        for k, a in (("ct", c), ("photo", near)):
            r[k], r[k + "Null"] = score(path, a), np.concatenate([score(q, a) for q in nul])
        return n, r
    with ThreadPoolExecutor(6) as ex:
        out = dict(ex.map(job, Q["sutures"]))
    for v in F:  # one limit per map. Comparison lines that touch a real suture, a hole or the map's rim do not count
        real = cKDTree(np.vstack([to_px(v, to_ray(Q["sutures"][n]["view"], r["px"])) for n, r in out.items()]))
        hole = nd.binary_dilation((F[v]["ct"][1] < 300) | ~np.isfinite(F[v]["out"]), iterations=8)
        mine = [r for n, r in out.items() if Q["sutures"][n]["view"] == v]
        q = np.vstack([r["null"] for r in mine])
        ok = (real.query(q)[0] > 16) & ~nd.map_coordinates(hole.astype(np.uint8), q.T[::-1], order=0).astype(bool)
        for k in ("ct", "photo"):
            lim = np.quantile(np.concatenate([r[k + "Null"] for r in mine])[ok], P["nullShare"])
            for r in mine:
                r[k + "Limit"] = lim
    return out


def inner(n, T):
    """The same suture on the inner face: without its zigzag, because the scan does not show it there. The squamous suture has its own inner line, where
    the thick parietal edge ends and the thin temporal plate goes on alone."""
    s, p = Q["sutures"][n], T[n]["px"]
    if "inner" in s:
        q = along(spots(s["view"], s["inner"]))
    else:
        k = Q["innerSmoothMm"] / 0.25
        q = nd.gaussian_filter1d(p, k, axis=0, mode="nearest")
        t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        e = np.minimum(np.minimum(t, t[-1] - t) / (2 * k), 1)[:, None]  # the ends stay where the sutures meet
        q = q * e + p * (1 - e)
    t = np.linspace(0, 1, 1500)
    res = lambda a: np.stack([np.interp(t, np.linspace(0, 1, len(a)), a[:, j]) for j in (0, 1)], 1)
    return to_ray(s["view"], res(p)), to_ray(s["view"], res(q))


def border(side, T, w):
    """The parietal's closed outline on its own map at depth w, 0 outer face to 1 inner face. Near either face the line runs straight in, so no edge is a feather."""
    lo, hi = Q["bevel"]
    t = np.clip((w - lo) / (hi - lo), 0, 1)
    P = []
    for n in Q["borders"][side]:
        a, b = inner(n.lstrip("-"), T)
        q = a * (1 - t) + b * t
        P.append(q[::-1] if n[0] == "-" else q)
    return along(to_px(side, np.vstack(P)), 0.25)


def inside(line, n):
    """Distance to the outline in map mm, positive inside."""
    from PIL import Image, ImageDraw
    im = Image.new("L", (n, n))
    ImageDraw.Draw(im).polygon([tuple(q) for q in line], fill=1)
    m = np.asarray(im) > 0
    d = np.where(m, nd.distance_transform_edt(m), -nd.distance_transform_edt(~m)).astype(np.float32)
    k = np.argwhere(np.abs(d) < 12)
    tan = nd.gaussian_filter1d(np.roll(line, -1, 0) - np.roll(line, 1, 0), 2, axis=0, mode="wrap")
    e, j = cKDTree(line).query(k[:, ::-1])
    v = k[:, ::-1] - line[j]
    turn = np.sign((np.roll(line, -1, 0)[:, 1] * line[:, 0] - np.roll(line, -1, 0)[:, 0] * line[:, 1]).sum())
    side = np.sign(tan[j, 0] * v[:, 1] - tan[j, 1] * v[:, 0]) * turn
    near = e < 1.5  # right at the line the picture's pixels are too coarse, so the line's own direction says which side
    d[tuple(k.T)] = np.where(near, side * e, np.sign(d[tuple(k.T)]) * e)
    return d * 0.25


def sides(F, T, shape):
    """For every voxel of the CT block: mm to each parietal's cut, positive on the parietal's side."""
    W = np.linspace(0, 1, Q["levels"])
    out = {}
    for side in Q["borders"]:
        n = F[side]["out"].shape[0]
        with ThreadPoolExecutor(6) as ex:
            S = np.stack(list(ex.map(lambda w: inside(border(side, T, w), n), W)))
        def fill(a):  # rays that met no bone take the nearest one that did
            i = nd.distance_transform_edt(~np.isfinite(a), return_distances=False, return_indices=True)
            return a[tuple(i)]
        inn, ou = fill(F[side]["in"]), fill(F[side]["out"])
        g = np.empty(shape, np.float32)
        yx = np.stack(np.meshgrid(*(np.arange(k) / 2 + o for k, o in zip(shape[1:], O0[1:])), indexing="ij"), -1)
        def slab(i):
            p = np.concatenate([np.full((*yx.shape[:2], 1), i / 2 + O0[0]), yx], -1) - Q["middle"]
            r = np.linalg.norm(p, axis=-1)
            q = np.moveaxis(to_px(side, p / np.maximum(r, 1e-6)[..., None]), -1, 0)[::-1]
            a, b = nd.map_coordinates(ou, q, order=1, mode="nearest"), nd.map_coordinates(inn, q, order=1, mode="nearest")
            w = np.clip((a - r) / np.maximum(a - b, 0.5), 0, 1) * (len(W) - 1)
            g[i] = nd.map_coordinates(S, np.stack([w, *q]), order=1, mode="nearest")
        with ThreadPoolExecutor(8) as ex:
            list(ex.map(slab, range(shape[0])))
        with ThreadPoolExecutor(3) as ex:
            G2 = sum(ex.map(lambda ax: np.gradient(g, 0.5, axis=ax) ** 2, range(3)))
        out[side] = g / np.clip(np.sqrt(G2), 0.5, 12)  # a slanted cut is nearer than it looks from outside
    return out


def keep_side(m, d, off, log):
    """Simplified triangles can cut a corner across the gap. Their corners go back until every triangle is on its own side of the cut. d: mm to the cut."""
    v, f, o = m["v"].copy(), m["f"], np.array(CFG["originAt"], float)
    share = np.array([(a, b, 6 - a - b) for a in range(7) for b in range(7 - a)]) / 6
    at = lambda p: (np.stack([o[0] - p[..., 1], o[1] - p[..., 2], p[..., 0] + o[2]]) - cranium.ORIGIN.reshape(3, *[1] * (p.ndim - 1))) * 2 - off.reshape(3, *[1] * (p.ndim - 1)) + 3
    val = lambda p: nd.map_coordinates(d, at(p), order=1, mode="nearest")
    for _ in range(40):
        x = val(np.einsum("sk,nkj->nsj", share, v[f]))
        short = np.maximum(Q["sideMm"] - x.min(1), 0)
        bad = np.flatnonzero(short > 0)
        if not len(bad):
            break
        need = np.zeros(len(v))
        np.maximum.at(need, f[bad].ravel(), np.repeat(short[bad], 3))
        k = np.flatnonzero(need)
        e = 0.5 * np.eye(3)
        g = np.stack([val(v[k] + e[j]) - val(v[k] - e[j]) for j in range(3)], 1)
        v[k] += g / np.maximum(np.linalg.norm(g, axis=1), 1e-6)[:, None] * np.minimum(need[k] + 0.01, 0.1)[:, None]
    mv = np.linalg.norm(v - m["v"], axis=1)
    log.append(f"corners put back on their own side of the cut: {(mv > 0).sum()}, {mv.max():.2f} mm at most; triangles still short of it: {len(bad)}")
    return {**m, "v": v}


def cuts(F, b, shape):
    """The bone field's own block, filled with mm to each parietal's cut."""
    f, off = b["f"], b["off"].astype(int)
    def fit(a):  # the bone field is a cropped block with a border of 3, as in cranium.skin
        return a[np.ix_(*[np.clip(np.arange(n) - 3 + o, 0, m - 1) for n, o, m in zip(f.shape, off, a.shape)])]
    return {s: fit(a) for s, a in sides(F, trace(F), shape).items()}


def field():
    """Stage 1's bone field, the block it belongs to, the flat maps, and keys."""
    hu, lab, R0, k = cranium.labels()
    _, B, R, F, kf = load()
    q = {**CFG["solid"], **CFG["bones"]["cranium"]}
    src = [inspect.getsource(x) for x in (cranium.solid, cranium.field, cranium.skin, cranium.simplify, cranium.part)]
    b, kb = stage("skull-field", lambda: dict(zip(("f", "off", "log"), cranium.field(hu, lab, R0, 1, q))), [q, src], k)
    way = [Q[x] for x in ("sutures", "named", "trace", "borders", "bevel", "levels", "innerSmoothMm", "gapMm", "sideMm", "triangles")]
    return hu, b, F, way + src + [inspect.getsource(x) for x in (trace, dark, no_ripple, darkest, inner, border, inside, sides, cuts, keep_side)], (kb, kf)


def bones():
    """The two parietals and the rest of the cranium, all from stage 1's own bone surface. Only the cuts are new."""
    hu, b, F, way, keys = field()
    def build():
        f, off, S = b["f"], b["off"].astype(int), cuts(F, b, hu.shape)
        T0, g = CFG["thresholdHu"], Q["gapMm"] / 2
        part = {"parietal-right": S["right"], "parietal-left": S["left"], "rest": -np.maximum(S["right"], S["left"])}
        if (np.minimum(S["right"], S["left"]) > g).any():
            sys.exit("the two parietals claim the same bone")
        def one(n):
            log = []
            m = cranium.skin(np.minimum(f, T0 + np.clip((part[n] - g) * 600, -400, 400)).astype(np.float32), off, Q["triangles"][n], log)
            return n, keep_side(m, part[n], off, log), log
        with ThreadPoolExecutor(3) as ex:
            got = list(ex.map(one, part))
        return {f"{n}/{x}": np.array(y) for n, m, log in got for x, y in {**m, "log": log}.items()}
    a, ka = stage("skull-vault", build, way, *keys)
    M = {}
    for x, y in a.items():
        n, x = x.split("/")
        M.setdefault(n, {})[x] = y
    return M, ka


if __name__ == "__main__":
    if sys.argv[1:] == ["build"]:
        import qa
        for n, m in bones()[0].items():
            print(n, qa.topology(m["v"], m["f"]), *m["log"], sep="\n   ")
        sys.exit()
    hu, B, R, F, _ = load()
    T = trace(F)
    for n, r in T.items():
        a, b = r["ct"] > r["ctLimit"], r["photo"] > r["photoLimit"]
        mm = np.linalg.norm(np.diff(to_ray(Q["sutures"][n]["view"], r["px"]), axis=0), axis=1).sum() * 85
        print(f"{n}: about {mm:.0f} mm; seen on the CT {a.mean():.0%}, in the photographs {b.mean():.0%}, in either {(a | b).mean():.0%}, in both {(a & b).mean():.0%}")
