"""Skull, stage 3: occipital, both temporals and sphenoid cut from the cranium. Guides are placed by hand on the CT; the CT's own dark line settles the path. Never opens another model."""
import inspect, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
import cranium, mend, mesh, vault
from common import CFG, stage

Q = CFG["base"]
NAMES = list(Q["seeds"])
O0 = cranium.ORIGIN


def surface(rows, step=0.3):
    """A guide as points: rows of points across the joint, joined to each other, and carried 3 mm past both ends of every row."""
    def even(p, n):
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        return np.stack([np.interp(np.linspace(0, d[-1], n), d, p[:, k]) for k in range(3)], 1)
    R = []
    for r in rows:
        r = np.array(r, float)
        a, b = r[0] - r[1], r[-1] - r[-2]
        r = np.vstack([r[0] + 3 * a / np.linalg.norm(a), r, r[-1] + 3 * b / np.linalg.norm(b)])
        R.append(even(r, 160))
    R = np.stack(R)
    out = [R[:1]]
    for a, b in zip(R[:-1], R[1:]):
        n = max(2, int(np.linalg.norm(b - a, axis=1).max() / step))
        out.append(a + (b - a) * (np.arange(1, n + 1) / n)[:, None, None])
    return np.concatenate(out)


def split(hu, free, Q=Q):
    """Which piece every voxel belongs to. Flooding from seeds: it runs through bone first, and a guide or a dark line holds it back.
    free: mm outside what is not to be split, which takes its own share of the flood."""
    NAMES = list(Q["seeds"])
    top = int((Q["from"] - O0[0]) * 2)
    h = hu[top:]
    o = O0 + [top / 2, 0, 0]
    wall = np.ones(h.shape, bool)
    for g in Q["guides"].values():
        i = np.round((surface(g["rows"]).reshape(-1, 3) - o) * 2).astype(int)
        i = i[((i >= 0) & (i < h.shape)).all(1)]
        wall[tuple(i.T)] = False
    d = np.minimum(nd.distance_transform_edt(wall, sampling=0.5), np.abs(free[top:].astype(np.float32)))
    level = np.clip(1000 - h, 0, 1100) + Q["pull"] * np.exp(-d ** 2 / (2 * Q["pullMm"] ** 2))
    marks, bad = np.zeros(h.shape, np.uint8), []
    for n, b in enumerate(NAMES, 1):
        for q in Q["seeds"][b]:
            c = np.round((np.array(q) - o) * 2).astype(int)
            k = int(2 * Q.get("seedMm", 2))
            lo = np.maximum(c - k, 0)
            w = h[tuple(slice(a, x + k + 1) for a, x in zip(lo, c))]
            c = lo + np.unravel_index(w.argmax(), w.shape)
            if h[tuple(c)] < 300:
                bad.append(f"{b}: seed {q} is not in bone")
            marks[tuple(slice(max(x - 1, 0), x + 2) for x in c)] = n
    if bad:
        sys.exit("\n".join(bad))
    marks[free[top:] < -0.5] = len(NAMES) + 1
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False)).astype(np.uint8)
    out = np.empty(hu.shape, np.uint8)
    back = O0[1] + np.arange(hu.shape[1]) / 2 > 0
    out[:top] = np.where(back, NAMES.index("occipital") + 1, NAMES.index("front") + 1)[None, :, None] if "front" in NAMES else 1
    out[top:] = lab
    return {"lab": out}


def openings(hu, ways=Q["openings"]):
    """mm inside the canals the CT shows clear, negative outside. Balls that just fit the free space, strung along the widest way through each canal's waypoints, so no bone the scan shows is touched."""
    free = nd.distance_transform_edt(hu <= CFG["thresholdHu"], sampling=0.5) - 0.25
    out = np.full(hu.shape, -9, np.float32)
    for n, way in ways.items():
        for a, b in zip(way[:-1], way[1:]):
            a, b = ((np.array(p) - O0) * 2 for p in (a, b))
            lo = np.maximum(np.floor(np.minimum(a, b) - [2, 8, 8]).astype(int), 0)
            d = free[tuple(slice(x, y) for x, y in zip(lo, np.ceil(np.maximum(a, b) + [3, 9, 9]).astype(int)))]
            ends = []
            for p in (a, b):
                w = tuple(slice(max(x - 2, 0), x + 3) for x in np.round(p - lo).astype(int))
                ends.append(np.array([s.start for s in w]) + np.unravel_index(d[w].argmax(), d[w].shape))
            for p in route(d, *ends):
                r = min(d[tuple(p)], 3)
                if r <= 0:
                    sys.exit(f"{n}: the CT shows bone across it at {(O0 + (lo + p) / 2).tolist()}")
                c, k = lo + p, int(2 * r) + 3
                w = tuple(slice(max(x - k, 0), x + k + 1) for x in c)
                g = np.ogrid[tuple(slice(s.start, min(s.stop, m)) for s, m in zip(w, hu.shape))]
                out[w] = np.maximum(out[w], r - np.sqrt(sum((x - y) ** 2 for x, y in zip(g, c))) / 2)
    return out


def route(d, a, b):
    """Way from a to b that keeps as far from bone as it can."""
    i = np.arange(d.size).reshape(d.shape)
    c = np.where(d > 0, 1 / np.maximum(d, 0.1) ** 3, 1e6)
    R, C, W = [], [], []
    for s in np.ndindex(3, 3, 3):
        s = np.array(s) - 1
        if tuple(s) > (0, 0, 0):
            p = tuple(slice(max(-x, 0), m - max(x, 0)) for x, m in zip(s, d.shape))
            q = tuple(slice(max(x, 0), m - max(-x, 0)) for x, m in zip(s, d.shape))
            R.append(i[p].ravel()), C.append(i[q].ravel()), W.append(((c[p] + c[q]) * np.linalg.norm(s)).ravel())
    g = csr_matrix((np.concatenate(W), (np.concatenate(R), np.concatenate(C))), (d.size, d.size))
    a, b = i[tuple(a)], i[tuple(b)]
    back = dijkstra(g, directed=False, indices=a, return_predecessors=True)[1]
    way = [b]
    while way[-1] != a:
        way.append(back[way[-1]])
    return np.stack(np.unravel_index(way, d.shape), 1)


def styloid(hu, q):
    """The lower styloid process, a separate bony piece in this donor. The gap above it holds no bone in the scan, so none is drawn."""
    at = cranium.box(q["box"], O0, hu.shape)
    h = np.pad(hu[at], 3, constant_values=0)
    T = CFG["thresholdHu"]
    pc, _ = nd.label(h > T, np.ones((3, 3, 3)))
    m = pc == np.bincount(pc[pc > 0]).argmax()
    f = np.clip(np.where(nd.binary_dilation(m, iterations=2), h, T - 400), T - 400, T + 400)
    return cranium.skin(f, np.array([a.start for a in at]), q["triangles"], [])


def piece(f, off, m, free, Q, n, log, lines=None):
    """One bone out of the bone field: where its label is, half a gap back from its neighbours. lines: middles of canals to keep open."""
    T0, g = CFG["thresholdHu"], Q["gapMm"] / 2
    w = tuple(slice(max(s.start - 12, 0), s.stop + 12) for s in nd.find_objects((m & (f > T0 - 100)).astype(np.uint8))[0])  # work in the piece's own corner of the block
    m, h = m[w], f[w]
    d = np.where(m, nd.distance_transform_edt(m, sampling=0.5) - 0.25, 0.25 - nd.distance_transform_edt(~m, sampling=0.5)).astype(np.float32)
    d = np.minimum(nd.gaussian_filter(d, Q["smoothVoxels"]), free[w])
    o = off + [s.start for s in w]
    h = np.minimum(h, T0 + np.clip((d - g) * 600, -400, 400)).astype(np.float32)
    pc, k = nd.label(h > T0)
    z = np.sort(np.bincount(pc.ravel())[1:])[::-1] / 8
    log.append(f"loose bits left out: {k - 1}, {z[1:].sum():.0f} mm3, largest {z[1] if k > 1 else 0:.0f}")
    w = Q.get("normalWeight", {}).get(n, 0)  # chosen per bone: keeps thin walls whole with the fewest faces crossing
    spec = f"{Q['triangles'][n]}:{w}"
    return mend.mend(cranium.skin(h, o, spec, log), h, o, spec, lines, lambda r: vault.keep_side(r, d, o, log), log)


def faint(hu, f, off):
    """Small holes where the scan still shows a faint line of bone right across: inside a ball round each, the wall is drawn from a lower cutoff."""
    out, log = f.copy(), {}
    for n, q in Q["faint"].items():
        c = (np.array(q["at"]) - O0) * 2 - off + 3
        w = tuple(slice(max(int(x - 2 * q["mm"]) - 1, 0), int(x + 2 * q["mm"]) + 3) for x in c)
        g = np.ogrid[w]
        d = np.sqrt(sum((x - y) ** 2 for x, y in zip(g, c))) / 2
        at = tuple(slice(s.start - 3 + o, s.stop - 3 + o) for s, o in zip(w, off))
        h = nd.gaussian_filter(hu[at].astype(np.float32), 0.7)
        gap = (h > q["hu"]) & (d < q["mm"]) & (nd.distance_transform_edt(f[w] <= CFG["thresholdHu"], sampling=0.5) > 1)  # clear of the blur round solid bone
        d = np.where(nd.distance_transform_edt(~gap, sampling=0.5) <= 1, d, 99)
        new = np.where(d < q["mm"], np.maximum(f[w], CFG["thresholdHu"] + np.clip((h - q["hu"]) * 8, -400, 400)), f[w])
        pc, _ = nd.label(new > CFG["thresholdHu"])
        z = np.bincount(pc.ravel())
        z[0] = 0
        new = np.where((pc > 0) & (pc != z.argmax()) & (f[w] <= CFG["thresholdHu"]), f[w], new)  # nothing that hangs free
        log[n] = float(((new > CFG["thresholdHu"]) & (f[w] <= CFG["thresholdHu"])).sum() / 8)
        out[w] = new
    return out, log


def ground():
    """The labels of the five pieces, mm outside the parietals, the bone field with its canals open, and keys."""
    hu, b, F, way, keys = vault.field()
    def outside():
        S = vault.sides(F, vault.trace(F), hu.shape)
        return {"mm": np.clip(-np.maximum(S["right"], S["left"]), -100, 100).astype(np.float16)}
    P0, kp = stage("skull-off-parietals", outside, way, *keys)
    L, kl = stage("skull-base-label", split, [Q[k] for k in ("guides", "seeds", "from", "pull", "pullMm")] + [inspect.getsource(surface)], kp, args=(hu, P0["mm"]))
    C, kc = stage("skull-canals", lambda: {"mm": openings(hu).astype(np.float16)}, [Q["openings"], CFG["thresholdHu"], [inspect.getsource(x) for x in (openings, route)]], *keys)
    K, kk = stage("skull-canals-ct", mend.like_ct, [Q["openings"], Q["likeCt"], [inspect.getsource(x) for x in (mend.lumen, route)]], *keys, args=(hu, Q["openings"], Q["likeCt"], route))
    f, off = b["f"], b["off"].astype(int)
    fit = np.ix_(*[np.clip(np.arange(n) - 3 + o, 0, m - 1) for n, o, m in zip(f.shape, off, hu.shape)])
    f, _ = faint(hu, f, off)
    f = np.minimum(f, CFG["thresholdHu"] - np.clip(np.maximum(C["mm"], K["mm"])[fit].astype(np.float32) * 600, -400, 400))
    return hu, L["lab"], P0["mm"], f, off, fit, way + [kl, kc, kk, *keys]


def lines(Q, n):
    """Middle lines of the canals that run through bone n and are cut to the CT's own edge."""
    L = [mend.lumen(cranium.load()[0], Q["openings"][x], q, route)[0] for x, q in Q["likeCt"].items() if n in q["in"]]
    return np.vstack(L) if L else None


def bones():
    """Five pieces from stage 1's own bone surface, plus the parietals of stage 2."""
    P, _ = vault.bones()
    hu, lab, free, f, off, fit, keys = ground()
    def build():
        a, b = lab[fit], free[fit].astype(np.float32)
        def one(n):
            log = []
            r = piece(f, off, a == NAMES.index(n) + 1, b, Q, n, log, lines(Q, n))
            if n in Q["styloid"]:
                s = styloid(hu, Q["styloid"][n])
                for x, t in (("v", "f"), ("vFull", "fFull")):
                    r[t] = np.vstack([r[t], s[t] + len(r[x])])
                    r[x] = np.vstack([r[x], s[x]])
                log.append(f"lower styloid process added as its own piece: {len(s['f'])} triangles, {s['v'][:, 1].max() - s['v'][:, 1].min():.1f} mm tall")
            return n, r, log
        with ThreadPoolExecutor(3) as ex:
            got = list(ex.map(one, NAMES))
        return {f"{n}/{x}": np.array(y) for n, m, log in got for x, y in {**m, "log": log}.items()}
    a, ka = stage("skull-base", build, [Q, [inspect.getsource(x) for x in (styloid, piece, faint, lines, mend.mend, mend.crossed, mend.unsmoothed)]], *map(str, keys))
    M = {n: P[n] for n in ("parietal-right", "parietal-left")}
    for x, y in a.items():
        n, x = x.split("/")
        M.setdefault(n, {})[x] = y
    return M, ka


if __name__ == "__main__":
    import qa
    for n, m in bones()[0].items():
        print(n, qa.topology(m["v"], m["f"]), *m["log"], sep="\n   ")
