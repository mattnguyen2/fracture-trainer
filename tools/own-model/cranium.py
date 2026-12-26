"""Skull, stage 1: the whole cranium, the mandible with its teeth and the hyoid, from the CT alone. Never opens another model."""
import inspect, os, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk, vtk
from vtk.util.numpy_support import numpy_to_vtk
import mesh, segment
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from common import CACHE, CFG, HERE, sha_file, stage
from segment import C, S, SP

ORIGIN = np.array([C["slices"][0], S["originPosteriorMm"] + C["rows"][0], S["originLeftMm"] + C["cols"][0]])  # slice, back, left of the first voxel
N8 = np.ones((3, 3, 3))


def volume():
    """HU every 0.5 mm. Each slice is placed by its own header; between slices a cubic spline."""
    at = [np.arange((C[k][1] - C[k][0]) * 2) / 2 + o for k, o in (("rows", ORIGIN[1]), ("cols", ORIGIN[2]))]
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        fov, px = (struct.unpack(">f", b[o:o + 4])[0] for o in (2428, 2444))
        v = np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
        return nd.map_coordinates(v, np.meshgrid(*((a + fov / 2) / px - 0.5 for a in at), indexing="ij"), order=3, mode="nearest", output=np.float32)
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(C["slices"][0], C["slices"][1] + 2))))
    c = nd.spline_filter1d(v, 3, axis=0, output=np.float32, mode="mirror")
    n = C["slices"][1] - C["slices"][0]
    out = np.zeros((2 * n, *v.shape[1:]), np.float32)
    out[::2] = v[:n]
    up = np.concatenate([c[1:2], c[:n]])  # the slice before the first is its mirror image
    out[1::2] = (up[:n] + 23 * c[:n] + 23 * c[1:n + 1] + c[2:n + 2]) / 48 if n + 2 <= len(c) else (up[:n] + 23 * c[:n] + 23 * c[1:n + 1] + np.concatenate([c[2:n + 1], c[n:n + 1]])) / 48
    return {"hu": out}


def index(p, o=ORIGIN):
    """Slice, mm back, mm left -> voxel of a block whose first voxel is o."""
    return np.round((np.array(p[:3]) - o) * 2).astype(int)


def box(b, o, shape):
    lo, hi = (np.clip(index([q[j] for q in b], o), 0, shape) for j in (0, 1))
    return tuple(slice(x, y) for x, y in zip(lo, hi))


def separate(hu, L):
    """Watershed from pieces that are apart in hard bone, plus hand-set balls. It can cross bone freely; the dark sheet of a joint stops it."""
    P, names = CFG["separation"], list(CFG["seeds"])
    pc, _ = nd.label(hu > P["markHu"])
    n = np.bincount(pc.ravel())
    marks = np.zeros(hu.shape, np.uint8)
    for i, b in enumerate(names, 1):
        for q in CFG["seeds"][b]:
            c = index(q)
            if len(q) == 3:  # a whole hard piece
                j = pc[tuple(c)]
                if not j:
                    sys.exit(f"{b}: seed {q} is not in hard bone")
                m = pc == j
            else:
                m = segment.ball(hu.shape, c, q[3])
            if (marks[m] % 255 != 0).any() and set(np.unique(marks[m])) - {0, i}:
                sys.exit(f"{b}: seed {q} runs into another bone")
            marks[m] = i
    level = np.clip(1000 - hu, 0, 1100) + P["valleyWeight"] * np.clip(L, 0, 500)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    return {"lab": lab.astype(np.uint8)}


def load():
    a, k = stage("skull-volume", volume, [C, S["huOffset"]], sha_file(f"{CACHE}/raw/{S['pin']}"))
    src = inspect.getsource(segment.valley)
    q = CFG["separation"]["valleySigmaMm"]
    L, kv = stage("skull-valley", lambda h: {"L": segment.valley(h)}, [q, src], k, args=(a["hu"],))
    R, kr = stage("skull-ridge", lambda h: {"R": segment.valley(700 - np.clip(h, 0, 700))}, [q, src], k, args=(a["hu"],))
    return a["hu"], L["L"], R["R"], kv + kr


def labels():
    hu, L, R, k = load()
    b, k = stage("skull-separate", separate, [CFG["separation"], CFG["seeds"]], k, args=(hu, L))
    return hu, b["lab"], R, k


def solid(hu, lab, R, i, Q, o):
    """Bone as a filled mask. Nothing is filled slice by slice, so the cranial cavity, the sinuses and the nose stay as open as the scan shows.
    Filled are only: spaces shut in on all sides, marrow, and the small air cells listed under fillAir. Returns mask, thin sheets, log."""
    T, ml, log = CFG["thresholdHu"], SP.prod() / 1000, []
    mine = lab == i
    m = mine & (hu > T)
    pc, _ = nd.label(m, N8)
    m = pc == np.bincount(pc[pc > 0]).argmax()
    # Thin walls: a bright ridge that never reaches the threshold still counts, if it holds on to bone and is no speck
    thin = np.zeros_like(m)
    if Q.get("sheetHu"):
        c = mine & ~m & (hu > Q["sheetHu"]) & (R > Q["ridge"])
        pc, n = nd.label(c | m, N8)
        c &= pc == pc[m][0]
        pc, n = nd.label(c, N8)
        c = (np.bincount(pc.ravel()) * ml * 1000 > Q["sheetMm3"])[pc] & c
        for b in Q.get("noSheet", []):
            c[box(b, o, c.shape)] = False
        if "sheetFrom" in Q:
            c[: index([Q["sheetFrom"], 0, 0], o)[0]] = False
        thin = c
        log.append(f"thin walls under {T} HU kept as sheets: {thin.sum() * ml:.2f} ml")
    m |= thin
    hole = nd.binary_fill_holes(m) & ~m
    pc, n = nd.label(hole)
    air = np.array(nd.minimum(hu, pc, np.arange(1, n + 1))) if n else np.zeros(0)
    size = np.bincount(pc.ravel())[1:] * ml
    keep = [j + 1 for j in range(n) if size[j] > Q["sealedKeepMl"] and air[j] < -500]
    log.append(f"sealed spaces filled: {size.sum() - sum(size[j - 1] for j in keep):.2f} ml; large air spaces left hollow though sealed: {[(round(float(size[j - 1]), 2), (np.array(nd.center_of_mass(pc == j)) / 2 + o).round(0).tolist()) for j in keep]}")
    m |= hole & ~np.isin(pc, keep)
    # Marrow that leaks out through a thin place: a space whose wide part cannot be reached from outside through a gap wider than 2 * gapMm
    d = segment.dist_in(~m)
    pc, n = nd.label(d > Q["gapMm"])
    size = np.bincount(pc.ravel()) * ml
    size[0] = 0
    for ax in range(3):  # what reaches the edge of the block is outside
        size[np.unique(np.take(pc, [0, -1], axis=ax))] = 0
    shut = np.isin(pc, np.flatnonzero((size > 0) & (size < Q["marrowMaxMl"])))
    pa = np.unique(pc[shut & (hu < -500)])  # air spaces are judged by place, not here
    use = shut & ~np.isin(pc, pa)
    back = nd.distance_transform_edt(~use, sampling=SP) <= Q["gapMm"] + 0.3
    log.append(f"marrow behind thin places filled: {(back & ~m).sum() * ml:.2f} ml")
    m |= back & (lab == i)
    for e in Q.get("ears", []):  # mastoid cells and middle ear are filled. The ear canal stays open: air reached from outside without passing the drum
        at = box(e["box"], o, m.shape)
        a = hu < -250
        a &= np.abs(o[2] + np.arange(m.shape[2]) / 2 - CFG["midlineLeft"]) > abs(e["drumLeft"] - CFG["midlineLeft"])
        pc, _ = nd.label(nd.distance_transform_edt(a, sampling=SP) > 1.2)  # wide air only, so the cells do not join the canal through a thin wall
        edge = np.unique(np.r_[pc[:, 0].ravel(), pc[:, -1].ravel(), pc[..., 0].ravel(), pc[..., -1].ravel()])
        canal = (nd.distance_transform_edt(~np.isin(pc, edge[edge > 0]), sampling=SP) <= 1.6)[at] & a[at]
        cells = (hu[at] < -250) & ~nd.binary_dilation(canal, iterations=2)
        w = nd.distance_transform_edt(~cells, sampling=SP) <= 1.3
        w &= ~nd.binary_dilation(canal, iterations=1)
        w |= nd.binary_fill_holes(m[at] | w) & ~m[at]
        log.append(f"air cells and middle ear filled, drum at {e['drumLeft']} mm: {(w & ~m[at]).sum() * ml:.2f} ml")
        m[at] |= w & (lab[at] == i)
    for b in Q.get("marrow", []):
        # Marrow as dark as muscle. In a box: ring-shaped walls seen in at least two of the three directions, with no air inside. A canal is a ring in one only
        at = box(b, o, m.shape)
        got = np.zeros(m[at].shape, np.uint8)
        for ax in range(3):
            a, h = np.moveaxis(m[at], ax, 0), np.moveaxis(hu[at], ax, 0)
            out = np.zeros_like(a)
            for k in range(len(a)):
                pc, n = nd.label(nd.binary_fill_holes(nd.binary_closing(np.pad(a[k], 2))[2:-2, 2:-2] | a[k]) & ~a[k])
                if n:
                    ix = np.arange(1, n + 1)
                    fine = (nd.sum_labels(a[k] | True, pc, ix) * SP[0] ** 2 < Q["marrowMm2"]) & (nd.minimum(h[k], pc, ix) > -300)
                    out[k] = np.r_[False, fine][pc]
            got += np.moveaxis(out, 0, ax)
        w = got >= min(2, Q.get("rings", 2))
        log.append(f"marrow filled in the box from {[q[0] for q in b]}: {w.sum() * ml:.2f} ml")
        m[at] |= w
    if Q.get("anyRing"):  # a small bone with no cavity of its own: every ring in every slice is marrow
        w = segment.dist_in(segment.dist_in(~m) < Q.get("closeMm", 0.5)) > Q.get("closeMm", 0.5)
        for ax in range(3):
            w = np.moveaxis(np.stack([nd.binary_fill_holes(x) for x in np.moveaxis(w, ax, 0)]), 0, ax)
        w &= mine
        log.append(f"marrow filled in slices: {(w & ~m).sum() * ml:.2f} ml")
        m |= w
    pc, _ = nd.label(m)
    big = pc == np.bincount(pc[pc > 0]).argmax()
    log.append(f"loose pieces dropped: {(m & ~big).sum() * ml:.3f} ml")
    # One voxel of bone would be smoothed away, so every wall that thin is drawn at about 1 mm
    core = nd.binary_opening(big, iterations=1)
    weak = big & ~nd.binary_dilation(core, iterations=1)
    log.append(f"walls drawn at about 1 mm because the scan shows them thinner: {weak.sum() * ml:.2f} ml")
    return big, weak | (thin & big), log


def simplify(v, f, triangles):
    """Fewer triangles, by the project's own meshoptimizer. Where it leaves two walls sharing an edge or a corner, each gets its own copy."""
    with tempfile.TemporaryDirectory() as d:
        v.astype(np.float32).tofile(f"{d}/v")
        f.astype(np.uint32).tofile(f"{d}/f")
        subprocess.run(["node", os.path.join(HERE, "simplify.mjs"), f"{d}/v", f"{d}/f", str(triangles), f"{d}/o"], check=True, capture_output=True)
        f = np.fromfile(f"{d}/o", np.uint32).reshape(-1, 3).astype(np.int64)
    total = 0
    for _ in range(5):  # parting one place can bring out another beside it
        v, f, k = part(v, f)
        total += k
        e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
        if np.unique(e, axis=0, return_counts=True)[1].max() == 2:
            break
    return mesh.run(vtk.vtkPolyDataConnectivityFilter, mesh.poly(v, f), SetExtractionModeToLargestRegion=None), total


def part(v, f):
    u, g = np.unique(f, return_inverse=True)
    v, f = v[u], g.reshape(-1, 3)
    n = len(f)
    a, b, c, face = f.T.ravel(), f[:, [1, 2, 0]].T.ravel(), f[:, [2, 0, 1]].T.ravel(), np.tile(np.arange(n), 3)
    key = np.minimum(a, b) * len(v) + np.maximum(a, b)
    order = np.argsort(key, kind="stable")
    start = np.flatnonzero(np.r_[True, np.diff(key[order]) > 0])
    many = np.diff(np.r_[start, len(order)])
    if many.min() < 2 or (many % 2).any():
        sys.exit("simplifying opened the surface")
    link, split = [np.c_[order[start[many == 2]], order[start[many == 2] + 1]]], []
    for s, k in zip(start[many > 2], many[many > 2]):  # go round the edge and join the two faces that have bone between them
        h = order[s:s + k]
        p, q = sorted((a[h[0]], b[h[0]]))
        e = (v[q] - v[p]) / np.linalg.norm(v[q] - v[p])
        x = np.cross(e, np.eye(3)[np.abs(e).argmin()])
        w = v[c[h]] - v[p]
        h = h[np.argsort(np.arctan2(w @ np.cross(e, x), w @ x))]
        if (a[h] == p).sum() != k // 2:
            sys.exit("two walls meet in a way that cannot be parted")
        waiting, pairs, done = [], [], set()
        for i in np.r_[h, h]:  # matched like brackets, twice round, so faces folded flat on each other still pair up
            if i in done or i in waiting:
                continue
            if a[i] == q:
                waiting.append(i)
            elif waiting:
                pairs.append((i, waiting.pop()))
                done.update(pairs[-1])
        link.append(np.array(pairs))
        split += pairs
    link = np.vstack(link)
    # corners of faces are one point when they are joined by faces that share a proper edge there
    at = lambda h, end: face[h] + n * ((h // n + end) % 3)
    i, j = np.r_[at(link[:, 0], 0), at(link[:, 0], 1)], np.r_[at(link[:, 1], 1), at(link[:, 1], 0)]
    _, lab = connected_components(coo_matrix((np.ones(len(i)), (i, j)), shape=(3 * n, 3 * n)), directed=False)
    old = np.zeros(lab.max() + 1, np.int64)
    old[lab] = f.T.ravel()
    new, F = v[old], lab.reshape(3, n).T
    twin = np.bincount(old, minlength=len(v))[old] > 1
    mid = v[f].mean(1)
    to = np.stack([np.bincount(lab, np.tile(mid[:, k], 3)) for k in range(3)], 1) / np.bincount(lab)[:, None] - new
    new[twin] += 0.04 * to[twin] / (np.linalg.norm(to[twin], axis=1)[:, None] + 1e-9)
    # a shared edge whose ends stay one point gets its own middle point on each wall
    mids, extra = {}, []
    for i, j in split:
        w = v[[a[i], b[i]]].mean(0)
        to = mid[[face[i], face[j]]].mean(0) - w
        mids[i] = mids[j] = len(new) + len(extra)
        extra.append(w + 0.04 * to / (np.linalg.norm(to) + 1e-9))
    cut = {face[i] for i in mids}
    fan = []
    for t in cut:
        ring = [x for e in range(3) for x in ([F[t, e]] + ([mids[t + n * e]] if t + n * e in mids else []))]
        s = next(k for k, x in enumerate(ring) if x >= len(new))
        ring = ring[s:] + ring[:s]
        fan += [(ring[0], ring[k], ring[k + 1]) for k in range(1, len(ring) - 1)]
    if cut:
        new, F = np.vstack([new, extra]), np.vstack([np.delete(F, list(cut), 0), fan])
    return new, F, int(twin.sum())


def field(hu, lab, R, i, Q):
    """What the surface is cut from: the scan where it shows the wall, a drawn wall of about 1 mm where it is too thin to show. Returns block, offset, log."""
    w = np.argwhere(lab == i)
    at = tuple(slice(max(a - 6, 0), b + 7) for a, b in zip(w.min(0), w.max(0)))
    h, l, r = hu[at], lab[at], R[at]
    T, off = CFG["thresholdHu"], np.array([a.start for a in at])
    m, thin, log = solid(h, l, r, i, Q, ORIGIN + off / 2)
    f = np.where(m, np.maximum(h, T + 150), np.minimum(h, T - 60))
    f[thin] = T + 400
    other = nd.binary_dilation((l > 0) & (l != i) & (h > 100), iterations=Q["clearVoxels"])
    log.append(f"stepped back beside touching neighbours: {(m & other).sum() * SP.prod() / 1000:.2f} ml")
    f[other] = T - 300
    f = np.clip(f, T - 400, T + 400)
    f = np.pad(nd.gaussian_filter(np.pad(f, 2, mode="edge"), CFG["fieldSigmaMm"] / SP), 1, constant_values=T - 400)
    return f, off, log


def skin(f, off, triangles, log):
    """Surface of a field at the bone cutoff, in finished axes, smoothed and simplified."""
    T = CFG["thresholdHu"]
    im = vtk.vtkImageData()
    im.SetDimensions(*f.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(f.ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, T)
    fe.Update()
    v, t = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    sl, ba, le = ((v[:, 2 - k] - 3 + off[k]) / 2 + ORIGIN[k] for k in range(3))
    o = CFG["originAt"]
    raw = mesh.poly(np.c_[le - o[2], o[0] - sl, o[1] - ba], t)
    if mesh.volume(raw) and mesh.volume_sign(*mesh.arrays(raw)) < 0:
        raw = mesh.poly(mesh.arrays(raw)[0], t[:, ::-1])
    sm = mesh.run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"],
                  FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    a, b = mesh.arrays(raw)[0], mesh.arrays(sm)
    d = np.linalg.norm(a - b[0], axis=1)
    log.append(f"smoothing moved points {d.mean():.3f} mm on average, {d.max():.2f} at most; volume {mesh.volume(raw):.2f} to {mesh.volume(sm):.2f} ml")
    nt = sm.GetNumberOfCells()
    lite, n = simplify(*b, triangles)
    log.append(f"places where simplifying pinched two walls together, parted again by 0.04 mm: {n}")
    e = mesh.deviation(mesh.poly(b[0][::max(1, len(b[0]) // 20000)], np.array([[0, 1, 2]])), lite)
    v, t = mesh.arrays(lite)
    log.append(f"simplified {nt} to {len(t)} triangles; error {e.mean():.3f} mm mean, {np.percentile(e, 99):.2f} for 99 in 100, {e.max():.2f} max")
    return {"v": v, "f": t, "vFull": b[0], "fFull": b[1], "log": np.array(log), "simplifyMax": np.array(e.max())}


def surface(hu, lab, R, i, Q):
    f, off, log = field(hu, lab, R, i, Q)
    return skin(f, off, Q["triangles"], log)


def bones(only=None):
    hu, lab, R, k = labels()
    names = list(CFG["seeds"])
    src = [inspect.getsource(x) for x in (solid, box, index, segment.dist_in, simplify, part)]
    def one(b):
        Q = {**CFG["solid"], **CFG["bones"][b]}
        return b, stage(f"skull-mesh-{b}", surface, [Q, CFG["thresholdHu"], CFG["fieldSigmaMm"], CFG["smooth"], CFG["originAt"], src], k, args=(hu, lab, R, names.index(b) + 1, Q))
    with ThreadPoolExecutor(3) as ex:
        got = dict(ex.map(one, only or CFG["bones"]))
    return {b: x[0] for b, x in got.items()}, {b: x[1] for b, x in got.items()}


if __name__ == "__main__":
    if sys.argv[1:2] == ["build"]:
        import qa
        for b, m in bones(sys.argv[2:])[0].items():
            print(b, qa.topology(m["v"], m["f"]), *m["log"], sep="\n   ")
